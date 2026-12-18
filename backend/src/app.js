import crypto from 'node:crypto';
import zlib from 'node:zlib';
import dotenv from 'dotenv';
dotenv.config({ path: new URL('../.env', import.meta.url), quiet: true });
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z, ZodError } from 'zod';
import { MediaAsset, Resume, Session, User } from './models.js';
import { clearAuth, requireAuth, setAccess, setRefresh, sha, verifyRefreshToken } from './security.js';
import { templates } from './templates.js';
import mongoose from 'mongoose';
import { createCorsMiddleware } from './corsConfig.js';
import { ensureDatabaseConnected } from './db.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  const startNs = process.hrtime.bigint();
  const origWriteHead = res.writeHead;
  res.writeHead = function writeHeadWithTiming(...args) {
    if (!res.headersSent) {
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      res.setHeader('X-Response-Time', `${elapsedMs.toFixed(1)}ms`);
      res.setHeader('Server-Timing', `app;dur=${elapsedMs.toFixed(1)}`);
    }
    return origWriteHead.apply(this, args);
  };
  next();
});
const corsMiddleware = createCorsMiddleware(process.env);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(corsMiddleware);
app.options(/.*/, corsMiddleware);

const healthPayload = () => ({
  success: true,
  message: 'Resume Builder API is running',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
});

// Handle health probes before JSON body parsing, cookies, or DB middleware
app.get('/', (_req, res) => res.status(200).json(healthPayload()));
app.get('/api', (_req, res) => res.status(200).json(healthPayload()));
app.get('/health', (_req, res) => res.status(200).json(healthPayload()));
app.get('/api/health', (_req, res) => res.status(200).json(healthPayload()));

app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  const accept = String(req.headers['accept-encoding'] || '');
  if (!/\bgzip\b/i.test(accept)) return next();
  const origJson = res.json.bind(res);
  res.json = (body) => {
    const jsonStr = JSON.stringify(body);
    if (!jsonStr || Buffer.byteLength(jsonStr) < 1024 || res.headersSent) {
      return origJson(body);
    }
    zlib.gzip(Buffer.from(jsonStr), (err, compressed) => {
      if (err || res.headersSent) return origJson(body);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.send(compressed);
    });
    return res;
  };
  next();
});
app.use((req, _res, next) => {
  // Collapse accidental duplicate /api/api prefixes caused by misconfigured client base URLs
  if (req.url === '/api/api' || req.url.startsWith('/api/api/')) {
    req.url = req.url.replace(/^\/api\/api(?=\/|$)/, '/api');
  }
  next();
});

const BCRYPT_ROUNDS = 10;

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 25, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many attempts. Please wait a little and try again.' } });
const refreshLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many session checks. Please wait a little and try again.' } });
const emailSchema = z.string().trim().email().max(254).transform(v => v.toLowerCase());
const passwordSchema = z.string().min(10).max(128).regex(/[A-Za-z]/, 'Password must include a letter.').regex(/[0-9]/, 'Password must include a number.');
const object = z.object({}).passthrough();
const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const requireDb = asyncRoute(async (_req, res, next) => {
  if (!(await ensureDatabaseConnected())) {
    return fail(res, 503, 'Database service temporarily unavailable. Please try again.');
  }
  next();
});
const publicUser = user => ({ id: user._id, name: user.name, email: user.email, profile: user.profile, createdAt: user.createdAt });

app.post('/api/auth/register', authLimiter, asyncRoute(async (req, res) => {
  const data = z.object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    password: passwordSchema,
    acceptedTerms: z.literal(true),
  }).parse(req.body);

  if (!(await ensureDatabaseConnected())) {
    return fail(res, 503, 'Database service temporarily unavailable. Please try again.');
  }

  if (await User.exists({ email: data.email })) {
    return fail(res, 409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  const user = await User.create({ name: data.name, email: data.email, passwordHash });
  setAccess(res, user.id);
  await setRefresh(res, user.id);
  ok(res, { user: publicUser(user), message: 'Account created successfully.' }, 201);
}));

app.post('/api/auth/login', authLimiter, asyncRoute(async (req, res) => {
  const { email, password } = z.object({
    email: emailSchema,
    password: z.string().min(1).max(128),
  }).parse(req.body);

  if (!(await ensureDatabaseConnected())) {
    return fail(res, 503, 'Database service temporarily unavailable. Please try again.');
  }

  const user = await User.findOne({ email }).select('_id name email profile createdAt passwordHash').lean();
  if (!user || typeof user.passwordHash !== 'string' || !(await bcrypt.compare(password, user.passwordHash))) {
    return fail(res, 401, 'Email or password is incorrect.');
  }

  const userId = String(user._id);
  setAccess(res, userId);
  await setRefresh(res, userId);
  ok(res, { user: publicUser(user) });
}));

app.post('/api/auth/refresh', refreshLimiter, requireDb, asyncRoute(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return fail(res, 401, 'Please sign in again.');
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    clearAuth(res);
    return fail(res, 401, 'Please sign in again.');
  }
  const old = await Session.findOne({ refreshTokenHash: sha(token), expiresAt: { $gt: new Date() } }).select('_id userId').lean();
  if (!old || String(old.userId) !== String(payload.sub)) {
    if (old) await Session.deleteOne({ _id: old._id });
    clearAuth(res);
    return fail(res, 401, 'Please sign in again.');
  }
  const user = await User.findById(old.userId).select('_id name email profile createdAt').lean();
  if (!user) {
    await Session.deleteOne({ _id: old._id });
    clearAuth(res);
    return fail(res, 401, 'Please sign in again.');
  }
  const userId = String(user._id);
  await Session.deleteOne({ _id: old._id });
  setAccess(res, userId);
  await setRefresh(res, userId);
  ok(res, { user: publicUser(user) });
}));

app.post('/api/auth/logout', asyncRoute(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token && (await ensureDatabaseConnected())) {
    await Session.deleteOne({ refreshTokenHash: sha(token) });
  }
  clearAuth(res);
  ok(res, { message: 'Signed out.' });
}));

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.setHeader('Cache-Control', 'private, no-cache');
  ok(res, publicUser(req.user));
});

app.get('/api/users/profile', requireAuth, (req, res) => {
  res.setHeader('Cache-Control', 'private, no-cache');
  ok(res, publicUser(req.user));
});
app.patch('/api/users/profile', requireAuth, asyncRoute(async (req, res) => {
  const data = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    profile: z.object({
      avatarUrl: z.string().url().max(500).optional(),
      preferences: z.record(z.string(), z.unknown()).optional(),
      notifications: z.record(z.string(), z.unknown()).optional(),
    }).optional(),
  }).strict().parse(req.body);
  const update = {};
  if (data.name !== undefined) update.name = data.name;
  if (data.profile) update.profile = { ...(req.user.profile || {}), ...data.profile };
  const updated = await User.findByIdAndUpdate(
    req.user.id,
    { $set: update },
    { returnDocument: 'after', runValidators: true }
  ).select('_id name email profile createdAt').lean();
  if (!updated) return fail(res, 404, 'User not found.');
  ok(res, publicUser(updated));
}));
app.patch('/api/users/password', requireAuth, authLimiter, asyncRoute(async (req, res) => {
  const { currentPassword, newPassword } = z.object({ currentPassword: z.string().min(1), newPassword: passwordSchema }).parse(req.body);
  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user || typeof user.passwordHash !== 'string' || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return fail(res, 400, 'Current password is incorrect.');
  }
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
  await Session.deleteMany({ userId: user.id });
  clearAuth(res);
  ok(res, { message: 'Password changed. Please sign in again.' });
}));

const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;

function isMatchingImageSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

app.post('/api/uploads/profile-image', requireAuth, asyncRoute(async (req, res) => {
  const { dataUrl } = z.object({
    dataUrl: z.string().min(32).max(4 * 1024 * 1024),
  }).parse(req.body);

  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    return fail(res, 400, 'Please upload a valid JPG, JPEG, PNG, or WEBP image.');
  }

  const normalizedMime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');

  if (!buffer.length || buffer.length > MAX_PROFILE_IMAGE_BYTES) {
    return fail(res, 400, 'Profile image must be 2 MB or smaller.');
  }
  if (!isMatchingImageSignature(buffer, normalizedMime)) {
    return fail(res, 400, 'Uploaded image content does not match JPG, PNG, or WEBP format.');
  }

  const token = crypto.randomBytes(24).toString('hex');
  const asset = await MediaAsset.create({
    userId: req.user.id,
    token,
    mimeType: normalizedMime,
    size: buffer.length,
    data: buffer,
  });

  ok(res, {
    id: asset.token,
    url: `/api/uploads/profile-image/${asset.token}`,
    mimeType: asset.mimeType,
    size: asset.size,
  }, 201);
}));

app.get('/api/uploads/profile-image/:token', requireAuth, asyncRoute(async (req, res) => {
  const { token } = req.params;
  if (!/^[a-f0-9]{48}$/i.test(token)) {
    return fail(res, 400, 'Invalid image token.');
  }
  const asset = await MediaAsset.findOne({ token, userId: req.user.id }).select('mimeType data').lean();
  if (!asset) {
    return fail(res, 404, 'Profile image not found.');
  }
  const bytes = Buffer.isBuffer(asset.data) ? asset.data : Buffer.from(asset.data?.buffer || asset.data);
  res.setHeader('Content-Type', asset.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
  res.send(bytes);
}));

app.delete('/api/uploads/profile-image/:token', requireAuth, asyncRoute(async (req, res) => {
  const { token } = req.params;
  if (!/^[a-f0-9]{48}$/i.test(token)) {
    return fail(res, 400, 'Invalid image token.');
  }
  await MediaAsset.deleteOne({ token, userId: req.user.id });
  ok(res, { deleted: true });
}));

const resumeFields = [
  'title',
  'category',
  'resumePurpose',
  'templateId',
  'selectedTemplate',
  'status',
  'personalInformation',
  'profileImage',
  'summary',
  'education',
  'experience',
  'projects',
  'skills',
  'certifications',
  'additionalInformation',
  'achievements',
  'languages',
  'additionalSections',
];
const resumePayload = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().min(1).max(80).default('Custom'),
  resumePurpose: z.string().trim().min(1).max(80).optional(),
  templateId: z.string().max(40).optional(),
  selectedTemplate: z.string().max(40).optional(),
  status: z.enum(['draft', 'completed']).optional(),
  personalInformation: z.record(z.string(), z.unknown()).optional(),
  profileImage: z.string().max(2048).optional(),
  summary: z.string().max(5000).optional(),
  education: z.array(object).max(50).optional(),
  experience: z.array(object).max(50).optional(),
  projects: z.array(object).max(50).optional(),
  skills: z.array(z.union([z.string().max(100), object])).max(200).optional(),
  certifications: z.array(object).max(50).optional(),
  additionalInformation: z.record(z.string(), z.unknown()).optional(),
  achievements: z.array(object).max(50).optional(),
  languages: z.array(object).max(50).optional(),
  additionalSections: z.array(object).max(50).optional(),
});
const resumeRouter = express.Router();
resumeRouter.use(requireAuth);
resumeRouter.get('/', asyncRoute(async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-cache');
  const docs = await Resume.find({ userId: req.user.id }).sort({ updatedAt: -1 }).limit(100).select('-__v').lean();
  ok(res, docs);
}));
resumeRouter.post('/', asyncRoute(async (req, res) => {
  const data = resumePayload.parse(req.body);
  const chosenTemplate = data.selectedTemplate || data.templateId || 'modern';
  const doc = await Resume.create({
    ...data,
    templateId: chosenTemplate,
    selectedTemplate: chosenTemplate,
    userId: req.user.id,
  });
  ok(res, doc, 201);
}));
resumeRouter.param('id', (req, res, next, id) => { if (!/^[a-f\d]{24}$/i.test(id)) return fail(res, 400, 'Invalid resume ID.'); next(); });
resumeRouter.get('/:id', asyncRoute(async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-cache');
  const doc = await Resume.findOne({ _id: req.params.id, userId: req.user.id }).select('-__v').lean();
  if (!doc) return fail(res, 404, 'Resume not found.');
  ok(res, doc);
}));
resumeRouter.patch('/:id', asyncRoute(async (req, res) => {
  const data = resumePayload.partial().parse(req.body);
  const update = Object.fromEntries(Object.entries(data).filter(([key]) => resumeFields.includes(key)));
  const chosenTemplate = update.selectedTemplate || update.templateId;
  if (chosenTemplate) {
    update.templateId = chosenTemplate;
    update.selectedTemplate = chosenTemplate;
  }
  const doc = await Resume.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: update }, { returnDocument: 'after', runValidators: true }).select('-__v').lean();
  if (!doc) return fail(res, 404, 'Resume not found.');
  ok(res, doc);
}));
resumeRouter.post('/:id/duplicate', asyncRoute(async (req, res) => {
  const src = await Resume.findOne({ _id: req.params.id, userId: req.user.id }).lean();
  if (!src) return fail(res, 404, 'Resume not found.');
  const { _id, createdAt, updatedAt, __v, ...rest } = src;
  rest.title = `${src.title || 'Untitled resume'} (copy)`.slice(0, 120);
  const copy = await Resume.create(rest);
  ok(res, copy, 201);
}));
resumeRouter.delete('/:id', asyncRoute(async (req, res) => { const doc = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.user.id }).select('_id').lean(); if (!doc) return fail(res, 404, 'Resume not found.'); ok(res, { id: req.params.id }); }));
app.use('/api/resumes', resumeRouter);
app.get('/api/templates', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  ok(res, templates);
});
app.get('/api/templates/:id', (req, res) => {
  const t = templates.find(x => x.id === req.params.id);
  if (!t) return fail(res, 404, 'Template not found.');
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  return ok(res, t);
});

app.post('/api/ai/improve', requireAuth, asyncRoute(async (req, res) => { const { action, text } = z.object({ action: z.enum(['Improve', 'Rewrite', 'Shorten', 'Expand', 'Professionalize', 'Generate suggestions']), text: z.string().trim().min(10).max(5000) }).parse(req.body); if (!process.env.OPENAI_API_KEY) return fail(res, 503, 'AI writing is not configured yet. Please try again later.'); const response = await fetch(`${(process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', temperature: .4, messages: [{ role: 'system', content: 'You are a resume writing assistant. Only rewrite or improve facts explicitly present in the user content. Never invent employers, skills, achievements, dates, credentials, or metrics. Return only the suggested text. If information is missing, ask the user to provide it.' }, { role: 'user', content: `${action} this resume content while preserving all factual claims:\n\n${text}` }] }) }); if (!response.ok) throw Error('AI provider could not complete the request.'); const result = await response.json(); const output = result.choices?.[0]?.message?.content?.trim(); if (!output) throw Error('AI provider returned an empty suggestion.'); ok(res, { text: output }); }));
app.post('/api/ai/analyze', requireAuth, asyncRoute(async (req, res) => { const { resume, jobDescription = '' } = z.object({ resume: z.record(z.string(), z.unknown()), jobDescription: z.string().max(10000).optional() }).parse(req.body); if (!process.env.OPENAI_API_KEY) return fail(res, 503, 'Resume analysis is not configured yet. Please try again later.'); const content = JSON.stringify({ resume, jobDescription }); const response = await fetch(`${(process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', temperature: .2, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: 'Analyze resume completeness, contact details, readability, and relevance to the optional job description. Never infer qualifications. Return JSON with score (0-100), feedback array of {section, message, severity}, missingSections array, and suggestions array. Do not promise ATS compatibility or hiring outcomes.' }, { role: 'user', content }] }) }); if (!response.ok) throw Error('Resume analysis is temporarily unavailable.'); const result = await response.json(); let analysis; try { analysis = JSON.parse(result.choices?.[0]?.message?.content || '{}'); } catch { throw Error('Resume analysis returned an unreadable result.'); } ok(res, analysis); }));

app.use((req, res) => fail(res, 404, 'This endpoint does not exist.'));
app.use((err, req, res, _next) => {
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return fail(res, 400, 'Invalid JSON request payload.');
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: 'Please check the information you entered.',
      errors: err.issues.map(i => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  if (err?.name === 'ValidationError' || err?.name === 'CastError') {
    return fail(res, 400, 'Please check the information you entered.');
  }
  if (err?.code === 11000) {
    return fail(res, 409, 'An account with this email already exists.');
  }
  if (err?.name === 'MongoServerSelectionError' || err?.name === 'MongoNetworkError') {
    return fail(res, 503, 'Database service temporarily unavailable. Please try again.');
  }
  const isProd = String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
  if (!isProd) console.error('Request failed:', err?.name || 'Error', err?.status || 500);
  const exposedMessage = err.expose ? (!isProd && err.devHint ? `${err.message} (${err.devHint})` : err.message) : 'Something went wrong. Please try again.';
  return fail(res, err.status || 500, exposedMessage);
});

export default app;
