const DashboardRepository = require('./dashboard.repository');

class DashboardService {
  async getOverview({ workspaceId, userId, userRole }) {
    const [summary, dueSoonOrOverdue, projectProgress, memberWorkload] = await Promise.all([
      DashboardRepository.getMyTasksSummary(userId, workspaceId),
      DashboardRepository.getDueSoonOrOverdue(userId, workspaceId, 6),
      DashboardRepository.getProjectProgress(workspaceId, userId, userRole),
      DashboardRepository.getMemberWorkload(workspaceId),
    ]);

    return {
      summary,
      dueSoonOrOverdue,
      projectProgress,
      memberWorkload,
    };
  }
}

module.exports = new DashboardService();
