const SearchService = require('./search.service');

class SearchController {
  static async globalSearch(req, res, next) {
    try {
      const { q } = req.query;
      const results = await SearchService.globalSearch({
        workspaceId: req.workspace.id,
        userId: req.user.id,
        userRole: req.workspace.role,
        query: q || '',
      });

      res.status(200).json({
        success: true,
        data: results,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = SearchController;
