import dotenv from 'dotenv';
dotenv.config({ path: new URL('../.env', import.meta.url), quiet: true });
import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z, ZodError } from 'zod';
import { User, Resume, Otp, Session } from './models.js';
import { clearAuth, requireAuth, setAccess, setRefresh, sha, verifyRefreshToken } from './security.js';
import { sendCode } from './mailer.js';
import { templates } from './templates.js';
import mongoose from 'mongoose';
import { createCorsMiddleware } from './corsConfig.js';

const app = express();
app.set('trust proxy', 1);
const corsMiddleware = createCorsMiddleware(process.env);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(corsMiddleware);
app.options(/.*/, corsMiddleware);
app.use(express.json({ limit: '1mb' })); app.use(cookieParser());
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 25, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many attempts. Please wait a little and try again.' } });
const refreshLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many session checks. Please wait a little and try again.' } });
const emailSchema = z.string().trim().email().max(254).transform(v => v.toLowerCase());
const passwordSchema = z.string().min(10).max(128).regex(/[A-Za-z]/, 'Password must include a letter.').regex(/[0-9]/, 'Password must include a number.');
const object = z.object({}).passthrough();
const ok = (res, data, status=200) => res.status(status).json({ success: true, data });
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const OTP_TTL_MS = 3 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const otp = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');
const hashOtp = code => crypto.createHmac('sha256', process.env.JWT_SECRET).update(code).digest('hex');
async function issueCode(user,purpose,{enforceCooldown=false}={}) {
  if(enforceCooldown){
    const latest=await Otp.findOne({userId:user._id,purpose}).sort({createdAt:-1});
    if(latest){
      const elapsed=Date.now()-latest.createdAt.getTime();
      if(elapsed<OTP_RESEND_COOLDOWN_MS){
        const waitSec=Math.ceil((OTP_RESEND_COOLDOWN_MS-elapsed)/1000);
        const err=new Error(`Please wait ${waitSec}s before requesting another OTP.`);
        err.status=429;err.expose=true;throw err;
      }
    }
  }
  const code=otp();
  const created=await Otp.create({userId:user._id,hashedOtp:hashOtp(code),purpose,expiresAt:new Date(Date.now()+OTP_TTL_MS)});
  try { await sendCode(user.email,code,purpose); } catch(err) { await Otp.deleteOne({_id:created._id}).catch(()=>{}); throw err; }
  await Otp.deleteMany({userId:user._id,purpose,_id:{$ne:created._id}});
}
const publicUser = user => ({id:user._id,name:user.name,email:user.email,emailVerified:user.emailVerified,profile:user.profile,createdAt:user.createdAt});

app.get('/api/health', (_req,res)=>ok(res,{status:'ok',db:mongoose.connection.readyState===1?'connected':'disconnected'}));
app.post('/api/auth/register',authLimiter,asyncRoute(async(req,res)=>{
  const data=z.object({name:z.string().trim().min(2).max(100),email:emailSchema,password:passwordSchema,acceptedTerms:z.literal(true)}).parse(req.body);
  if(await User.exists({email:data.email})) return fail(res,409,'An account with this email already exists.');
  const user=await User.create({name:data.name,email:data.email,passwordHash:await bcrypt.hash(data.password,12)});
  try { await issueCode(user,'verify-email'); } catch(e) { await Otp.deleteMany({userId:user._id}).catch(()=>{}); await User.deleteOne({_id:user._id}); throw e; }
  ok(res,{message:'OTP sent successfully.',cooldownSeconds:60},201);
}));
app.post('/api/auth/verify-otp',authLimiter,asyncRoute(async(req,res)=>{
  const {email,otp:code}=z.object({email:emailSchema,otp:z.string().trim().regex(/^\d{6}$/)}).parse(req.body);
  const user=await User.findOne({email}); if(!user)return fail(res,400,'Invalid OTP.');
  const entry=await Otp.findOne({userId:user._id,purpose:'verify-email'}).sort({createdAt:-1});
  if(!entry&&user.emailVerified)return fail(res,400,'This email is already verified. Please sign in.');
  if(!entry)return fail(res,400,'OTP expired.');
  if(entry.expiresAt.getTime()<Date.now())return fail(res,400,'OTP expired.');
  if(entry.attempts>=5)return fail(res,429,'Too many invalid attempts. Please request a new OTP.');
  const submittedHash=hashOtp(code);
  if(!crypto.timingSafeEqual(Buffer.from(entry.hashedOtp,'hex'),Buffer.from(submittedHash,'hex'))){entry.attempts++;await entry.save();return fail(res,400,'Invalid OTP.');}
  user.emailVerified=true;await user.save();await Otp.deleteMany({userId:user._id,purpose:'verify-email'});setAccess(res,user.id);await setRefresh(res,user.id);ok(res,{user:publicUser(user),message:'Account created successfully.'});
}));
app.post('/api/auth/resend-otp',authLimiter,asyncRoute(async(req,res)=>{
  const {email}=z.object({email:emailSchema}).parse(req.body);
  const user=await User.findOne({email});
  if(user&&user.emailVerified)return fail(res,400,'This email is already verified. Please sign in.');
  if(!user)return fail(res,404,'No pending account was found for this email. Please create your account first.');
  await issueCode(user,'verify-email',{enforceCooldown:true});
  ok(res,{message:'OTP sent successfully.',cooldownSeconds:60});
}));
app.post('/api/auth/login',authLimiter,asyncRoute(async(req,res)=>{
  const {email,password}=z.object({email:emailSchema,password:z.string().min(1).max(128)}).parse(req.body);const user=await User.findOne({email}).select('+passwordHash');
  if(!user||typeof user.passwordHash!=='string'||!await bcrypt.compare(password,user.passwordHash))return fail(res,401,'Email or password is incorrect.');if(!user.emailVerified)return fail(res,403,'Please verify your email before signing in.');
  setAccess(res,user.id);await setRefresh(res,user.id);ok(res,{user:publicUser(user)});
}));
app.post('/api/auth/refresh',refreshLimiter,asyncRoute(async(req,res)=>{const token=req.cookies?.refreshToken;if(!token)return fail(res,401,'Please sign in again.');let payload;try{payload=verifyRefreshToken(token)}catch{clearAuth(res);return fail(res,401,'Please sign in again.')}const old=await Session.findOne({refreshTokenHash:sha(token),expiresAt:{$gt:new Date()}});if(!old||String(old.userId)!==String(payload.sub)){if(old)await old.deleteOne();clearAuth(res);return fail(res,401,'Please sign in again.')}const user=await User.findById(old.userId);if(!user){await old.deleteOne();clearAuth(res);return fail(res,401,'Please sign in again.')}await old.deleteOne();setAccess(res,user.id);await setRefresh(res,user.id);ok(res,{user:publicUser(user)});}));
app.post('/api/auth/logout',asyncRoute(async(req,res)=>{const token=req.cookies?.refreshToken;if(token)await Session.deleteOne({refreshTokenHash:sha(token)});clearAuth(res);ok(res,{message:'Signed out.'});}));
app.get('/api/auth/me',requireAuth,(req,res)=>ok(res,publicUser(req.user)));
app.post('/api/auth/forgot-password',authLimiter,asyncRoute(async(req,res)=>{const {email}=z.object({email:emailSchema}).parse(req.body);const user=await User.findOne({email});if(user)await issueCode(user,'reset-password',{enforceCooldown:true});ok(res,{message:'If an account matches that address, reset instructions have been sent.'});}));
app.post('/api/auth/reset-password',authLimiter,asyncRoute(async(req,res)=>{const {email,otp:code,password}=z.object({email:emailSchema,otp:z.string().trim().regex(/^\d{6}$/),password:passwordSchema}).parse(req.body);const user=await User.findOne({email});const entry=user&&await Otp.findOne({userId:user._id,purpose:'reset-password'}).sort({createdAt:-1});if(!entry)return fail(res,400,'Invalid OTP.');if(entry.expiresAt.getTime()<Date.now())return fail(res,400,'OTP expired.');if(entry.attempts>=5)return fail(res,429,'Too many invalid attempts. Please request a new OTP.');const submittedHash=hashOtp(code);if(!crypto.timingSafeEqual(Buffer.from(entry.hashedOtp,'hex'),Buffer.from(submittedHash,'hex'))){entry.attempts++;await entry.save();return fail(res,400,'Invalid OTP.');}user.passwordHash=await bcrypt.hash(password,12);await user.save();await Otp.deleteMany({userId:user._id,purpose:'reset-password'});await Session.deleteMany({userId:user.id});clearAuth(res);ok(res,{message:'Password reset. Please sign in.'});}));

app.get('/api/users/profile',requireAuth,(req,res)=>ok(res,publicUser(req.user)));
app.patch('/api/users/profile',requireAuth,asyncRoute(async(req,res)=>{const data=z.object({name:z.string().trim().min(2).max(100).optional(),profile:z.object({avatarUrl:z.string().url().max(500).optional(),preferences:z.record(z.string(),z.unknown()).optional(),notifications:z.record(z.string(),z.unknown()).optional()}).optional()}).strict().parse(req.body);if(data.name!==undefined)req.user.name=data.name;if(data.profile)req.user.profile={...(req.user.profile?.toObject?.()||req.user.profile||{}),...data.profile};await req.user.save();ok(res,publicUser(req.user));}));
app.patch('/api/users/password',requireAuth,authLimiter,asyncRoute(async(req,res)=>{const {currentPassword,newPassword}=z.object({currentPassword:z.string().min(1),newPassword:passwordSchema}).parse(req.body);const user=await User.findById(req.user.id).select('+passwordHash');if(!user||typeof user.passwordHash!=='string'||!await bcrypt.compare(currentPassword,user.passwordHash))return fail(res,400,'Current password is incorrect.');user.passwordHash=await bcrypt.hash(newPassword,12);await user.save();await Session.deleteMany({userId:user.id});clearAuth(res);ok(res,{message:'Password changed. Please sign in again.'});}));

const resumeFields=['title','category','templateId','status','personalInformation','summary','education','experience','projects','skills','certifications','achievements','languages','additionalSections'];
const resumePayload=z.object({title:z.string().trim().min(1).max(120).optional(),category:z.string().trim().min(1).max(80),templateId:z.string().max(40).optional(),status:z.enum(['draft','completed']).optional(),personalInformation:z.record(z.string(),z.unknown()).optional(),summary:z.string().max(5000).optional(),education:z.array(object).max(50).optional(),experience:z.array(object).max(50).optional(),projects:z.array(object).max(50).optional(),skills:z.array(z.union([z.string().max(100),object])).max(200).optional(),certifications:z.array(object).max(50).optional(),achievements:z.array(object).max(50).optional(),languages:z.array(object).max(50).optional(),additionalSections:z.array(object).max(50).optional()});
const resumeRouter=express.Router();resumeRouter.use(requireAuth);
resumeRouter.get('/',asyncRoute(async(req,res)=>{const docs=await Resume.find({userId:req.user.id}).sort({updatedAt:-1}).limit(100);ok(res,docs)}));
resumeRouter.post('/',asyncRoute(async(req,res)=>{const data=resumePayload.parse(req.body);const doc=await Resume.create({...data,userId:req.user.id});ok(res,doc,201)}));
resumeRouter.param('id',(req,res,next,id)=>{if(!/^[a-f\d]{24}$/i.test(id))return fail(res,400,'Invalid resume ID.');next()});
resumeRouter.get('/:id',asyncRoute(async(req,res)=>{const doc=await Resume.findOne({_id:req.params.id,userId:req.user.id});if(!doc)return fail(res,404,'Resume not found.');ok(res,doc)}));
resumeRouter.patch('/:id',asyncRoute(async(req,res)=>{const data=resumePayload.partial().parse(req.body);const update=Object.fromEntries(Object.entries(data).filter(([key])=>resumeFields.includes(key)));const doc=await Resume.findOneAndUpdate({_id:req.params.id,userId:req.user.id},{$set:update},{returnDocument:'after',runValidators:true});if(!doc)return fail(res,404,'Resume not found.');ok(res,doc)}));
resumeRouter.post('/:id/duplicate',asyncRoute(async(req,res)=>{const src=await Resume.findOne({_id:req.params.id,userId:req.user.id});if(!src)return fail(res,404,'Resume not found.');const raw=src.toObject();delete raw._id;delete raw.createdAt;delete raw.updatedAt;delete raw.__v;raw.title=`${src.title} (copy)`.slice(0,120);const copy=await Resume.create(raw);ok(res,copy,201)}));
resumeRouter.delete('/:id',asyncRoute(async(req,res)=>{const doc=await Resume.findOneAndDelete({_id:req.params.id,userId:req.user.id});if(!doc)return fail(res,404,'Resume not found.');ok(res,{id:req.params.id})}));
app.use('/api/resumes',resumeRouter);
app.get('/api/templates',(_req,res)=>ok(res,templates));app.get('/api/templates/:id',(req,res)=>{const t=templates.find(x=>x.id===req.params.id);return t?ok(res,t):fail(res,404,'Template not found.')});

app.post('/api/ai/improve',requireAuth,asyncRoute(async(req,res)=>{const {action,text}=z.object({action:z.enum(['Improve','Rewrite','Shorten','Expand','Professionalize','Generate suggestions']),text:z.string().trim().min(10).max(5000)}).parse(req.body);if(!process.env.OPENAI_API_KEY)return fail(res,503,'AI writing is not configured yet. Please try again later.');const response=await fetch(`${(process.env.OPENAI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'')}/chat/completions`,{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',temperature:.4,messages:[{role:'system',content:'You are a resume writing assistant. Only rewrite or improve facts explicitly present in the user content. Never invent employers, skills, achievements, dates, credentials, or metrics. Return only the suggested text. If information is missing, ask the user to provide it.'},{role:'user',content:`${action} this resume content while preserving all factual claims:\n\n${text}`} ]})});if(!response.ok)throw Error('AI provider could not complete the request.');const result=await response.json();const output=result.choices?.[0]?.message?.content?.trim();if(!output)throw Error('AI provider returned an empty suggestion.');ok(res,{text:output});}));
app.post('/api/ai/analyze',requireAuth,asyncRoute(async(req,res)=>{const {resume,jobDescription=''}=z.object({resume:z.record(z.string(),z.unknown()),jobDescription:z.string().max(10000).optional()}).parse(req.body);if(!process.env.OPENAI_API_KEY)return fail(res,503,'Resume analysis is not configured yet. Please try again later.');const content=JSON.stringify({resume,jobDescription});const response=await fetch(`${(process.env.OPENAI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'')}/chat/completions`,{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',temperature:.2,response_format:{type:'json_object'},messages:[{role:'system',content:'Analyze resume completeness, contact details, readability, and relevance to the optional job description. Never infer qualifications. Return JSON with score (0-100), feedback array of {section, message, severity}, missingSections array, and suggestions array. Do not promise ATS compatibility or hiring outcomes.'},{role:'user',content}]})});if(!response.ok)throw Error('Resume analysis is temporarily unavailable.');const result=await response.json();let analysis;try{analysis=JSON.parse(result.choices?.[0]?.message?.content||'{}')}catch{throw Error('Resume analysis returned an unreadable result.')}ok(res,analysis);}));

app.use((req,res)=>fail(res,404,'This endpoint does not exist.'));
app.use((err,req,res,_next)=>{if(err instanceof ZodError)return res.status(400).json({success:false,message:'Please check the information you entered.',errors:err.issues.map(i=>({field:i.path.join('.'),message:i.message}))});if(err?.name==='ValidationError'||err?.name==='CastError')return fail(res,400,'Please check the information you entered.');if(err?.code===11000)return fail(res,409,'That email address is already registered.');if(process.env.NODE_ENV!=='production')console.error('Request failed:',err?.name||'Error',err?.status||500);return fail(res,err.status||500,err.expose?err.message:'Something went wrong. Please try again.');});
export default app;
