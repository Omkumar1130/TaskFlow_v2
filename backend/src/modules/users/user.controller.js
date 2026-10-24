const UserService = require('./user.service');
const { successResponse } = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

class UserController {
  static getProfile = asyncHandler(async (req, res) => {
    const user = await UserService.getProfile(req.user.id);
    return successResponse(res, user, 'User profile fetched', 200);
  });

  static updateProfile = asyncHandler(async (req, res) => {
    const { full_name, avatar_url, timezone } = req.body;
    const updated = await UserService.updateProfile(req.user.id, {
      fullName: full_name,
      avatarUrl: avatar_url,
      timezone,
    });
    return successResponse(res, updated, 'Profile updated successfully', 200);
  });

  static deleteAccount = asyncHandler(async (req, res) => {
    const result = await UserService.deleteAccount(req.user.id);
    return successResponse(res, result, 'Account deleted successfully', 200);
  });
}

module.exports = UserController;
