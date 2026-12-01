import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  return sendError(
    res,
    404,
    'NOT_FOUND',
    `Route not found: ${req.method} ${req.originalUrl}`
  );
}

export function errorHandler(err, _req, res, _next) {
  if (err?.isOperational) {
    return sendError(res, err.statusCode, err.code, err.message, err.details || []);
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, 400, 'INVALID_ID', 'Invalid resource identifier format');
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed', details);
  }

  if (err?.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(
      res,
      409,
      'DUPLICATE_RESOURCE',
      `An entry with that ${duplicateField} already exists`
    );
  }

  if (err?.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON payload');
  }

  if (err?.type === 'entity.too.large') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request payload exceeds size limit');
  }

  if (!env.isProduction && !env.isTest) {
    console.error('[Unhandled Error]', err);
  }

  return sendError(
    res,
    500,
    'INTERNAL_ERROR',
    env.isProduction
      ? 'An unexpected server error occurred'
      : err?.message || 'An unexpected server error occurred'
  );
}
