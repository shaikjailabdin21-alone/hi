import { apiRequest } from './client.js';

export const resumeApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.status) query.set('status', params.status);
    const qs = query.toString();
    return apiRequest(`/resumes${qs ? `?${qs}` : ''}`);
  },
  create: (payload) => apiRequest('/resumes', { method: 'POST', body: payload }),
  getById: (id) => apiRequest(`/resumes/${id}`),
  update: (id, payload) =>
    apiRequest(`/resumes/${id}`, { method: 'PATCH', body: payload }),
  duplicate: (id) =>
    apiRequest(`/resumes/${id}/duplicate`, { method: 'POST' }),
  remove: (id) => apiRequest(`/resumes/${id}`, { method: 'DELETE' }),
};
