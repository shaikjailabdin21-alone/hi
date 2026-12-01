import { AppError } from '../utils/AppError.js';
import { sanitizeValue } from '../utils/sanitize.js';

export function validateRequest(schemas = {}) {
  return function validateMiddleware(req, _res, next) {
    try {
      if (schemas.params) {
        const sanitizedParams = sanitizeValue(req.params);
        const parsedParams = schemas.params.safeParse(sanitizedParams);
        if (!parsedParams.success) {
          throw formatZodError(parsedParams.error, 'Invalid route parameters');
        }
        req.params = parsedParams.data;
      }

      if (schemas.query) {
        const sanitizedQuery = sanitizeValue(req.query);
        const parsedQuery = schemas.query.safeParse(sanitizedQuery);
        if (!parsedQuery.success) {
          throw formatZodError(parsedQuery.error, 'Invalid query parameters');
        }
        req.query = parsedQuery.data;
      }

      if (schemas.body) {
        const sanitizedBody = sanitizeValue(req.body);
        const parsedBody = schemas.body.safeParse(sanitizedBody);
        if (!parsedBody.success) {
          throw formatZodError(parsedBody.error, 'Validation failed');
        }
        req.body = parsedBody.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

function formatZodError(zodError, message) {
  const details = zodError.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
  return new AppError(message, 400, 'VALIDATION_ERROR', details);
}
