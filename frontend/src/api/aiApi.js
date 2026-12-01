import { apiRequest } from './client.js';

export const aiApi = {
  improveSummary: (payload) =>
    apiRequest('/ai/improve-summary', { method: 'POST', body: payload }),
  rewriteExperience: (payload) =>
    apiRequest('/ai/rewrite-experience', { method: 'POST', body: payload }),
  generateSuggestions: (payload) =>
    apiRequest('/ai/generate-suggestions', { method: 'POST', body: payload }),
  analyzeAts: (payload) =>
    apiRequest('/ai/ats-analysis', { method: 'POST', body: payload }),
};
