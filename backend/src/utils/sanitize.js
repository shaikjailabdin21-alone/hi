const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeValue(value) {
  if (typeof value === 'string') {
    // Strip null bytes and trim outer control characters while preserving multiline formatting
    return value.replace(/\0/g, '').trim();
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith('$')) {
        continue;
      }
      const safeKey = key.replace(/\./g, '_');
      clean[safeKey] = sanitizeValue(val);
    }
    return clean;
  }

  return value;
}

export function escapeRegex(input = '') {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
