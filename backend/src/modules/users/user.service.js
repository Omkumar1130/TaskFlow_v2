const UserRepository = require('./user.repository');
const pool = require('../../config/db');
const AppError = require('../../utils/AppError');

class UserService {
  static async getProfile(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return user;
  }

  static async updateProfile(userId, { fullName, avatarUrl, timezone }) {
    if (avatarUrl && typeof avatarUrl === 'string' && avatarUrl.length > 500000) {
      throw new AppError('photo size should be smaller', 400);
    }
    await UserRepository.updateProfile(userId, { fullName, avatarUrl, timezone });
    return await UserRepository.findById(userId);
  }

  static async deleteAccount(userId) {
    const [owned] = await pool.query(
      `SELECT w.id, w.name FROM workspaces w WHERE w.owner_id = ?`,
      [userId]
    );
    if (owned.length > 0) {
      throw new AppError(
        `Cannot delete account: You are the owner of workspace "${owned[0].name}". Please transfer ownership or delete the workspace first.`,
        400,
        'OWNER_CANNOT_DELETE_ACCOUNT'
      );
    }

    await pool.query(`DELETE FROM users WHERE id = ?`, [userId]);
    return { success: true, message: 'Account deleted successfully.' };
  }
}

module.exports = UserService;
