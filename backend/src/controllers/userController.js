import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  getUserProfile,
  updateUserProfile,
  changeUserPassword,
  deleteUserAccount,
} from '../services/userService.js';
import { getClearCookieOptions } from '../services/tokenService.js';

export const getProfile = asyncHandler(async (req, res) => {
  const data = await getUserProfile(req.user._id);
  return sendSuccess(res, 200, 'Profile loaded', data);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.body);
  return sendSuccess(res, 200, 'Profile updated successfully', { user });
});

export const changePassword = asyncHandler(async (req, res) => {
  await changeUserPassword(req.user._id, req.body);
  res.clearCookie('fl_refresh_token', getClearCookieOptions());
  return sendSuccess(
    res,
    200,
    'Password updated successfully. Please log in again if your session expires.',
    {}
  );
});

export const deleteAccount = asyncHandler(async (req, res) => {
  await deleteUserAccount(req.user._id, req.body);
  res.clearCookie('fl_refresh_token', getClearCookieOptions());
  return sendSuccess(res, 200, 'Account and associated resumes deleted permanently', {});
});
