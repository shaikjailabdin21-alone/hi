import { apiRequest } from './client.js';

export const templateApi = {
  list: () => apiRequest('/templates', { skipAuth: true }),
  getById: (id) => apiRequest(`/templates/${id}`, { skipAuth: true }),
};
