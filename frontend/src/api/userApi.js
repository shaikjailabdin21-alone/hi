import { apiRequest } from './client.js';

export const userApi = {
  getProfile: () => apiRequest('/users/profile'),
  updateProfile: (payload) =>
    apiRequest('/users/profile', { method: 'PATCH', body: payload }),
  changePassword: (payload) =>
    apiRequest('/users/change-password', { method: 'PATCH', body: payload }),
  deleteAccount: (payload) =>
    apiRequest('/users/account', { method: 'DELETE', body: payload }),
};
