const DashboardService = require('./dashboard.service');
const { apiResponse } = require('../../utils/apiResponse');

class DashboardController {
  async getOverview(req, res, next) {
    try {
      const overview = await DashboardService.getOverview({
        workspaceId: req.workspace.id,
        userId: req.user.id,
        userRole: req.membership.role,
      });
      return apiResponse.success(res, 200, overview);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new DashboardController();
