export function sendSuccess(res, statusCode = 200, message = 'OK', data = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(
  res,
  statusCode = 500,
  code = 'INTERNAL_ERROR',
  message = 'Something went wrong',
  details = []
) {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
    },
  });
}
