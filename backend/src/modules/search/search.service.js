const SearchRepository = require('./search.repository');
const { hasPermission } = require('../../policies/permissions');

class SearchService {
  static async globalSearch({ workspaceId, userId, userRole, query }) {
    if (!query || !query.trim()) {
      return {
        people: [],
        projects: [],
        tasks: [],
      };
    }

    const cleanQuery = query.trim();
    const [people, projects, tasks] = await Promise.all([
      SearchRepository.searchMembers(workspaceId, userRole, cleanQuery),
      SearchRepository.searchProjects(workspaceId, userId, userRole, cleanQuery),
      SearchRepository.searchTasks(workspaceId, userId, userRole, cleanQuery),
    ]);

    const canViewEmails = hasPermission(userRole, 'member:view_emails');
    const sanitizedPeople = people.map((p) => ({
      id: p.id,
      user_id: p.user_id,
      full_name: p.full_name,
      email: canViewEmails ? p.email : undefined,
      avatar_url: p.avatar_url,
      role: p.role,
      role_weight: p.role_weight,
    }));

    return {
      people: sanitizedPeople,
      projects,
      tasks,
    };
  }
}

module.exports = SearchService;
