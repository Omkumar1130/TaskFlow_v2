/**
 * Hierarchy Policy Enforcement
 * Conforms to Section 5 of AI_CODER_SPEC.md (The 7 Hierarchy Laws)
 */

const AppError = require('../utils/AppError');
const { ROLE_WEIGHTS, ROLES } = require('./permissions');

class HierarchyPolicy {
  /**
   * Law 1: Only Act Downward
   * A user can modify or remove only members whose role_weight is strictly less than their own.
   */
  static assertCanActOnMember(actor, target) {
    if (actor.id === target.user_id || actor.id === target.id) {
      // Self-modification is governed by Law 3
      throw new AppError('You cannot perform this administrative action on yourself.', 403, 'SELF_ACTION_FORBIDDEN');
    }

    const actorWeight = actor.weight !== undefined ? actor.weight : (ROLE_WEIGHTS[actor.role] || 0);
    const targetWeight = target.role_weight !== undefined ? target.role_weight : (ROLE_WEIGHTS[target.role] || 0);

    if (actorWeight <= targetWeight) {
      throw new AppError(
        `Insufficient hierarchy rank. You cannot modify or remove a member with rank ${target.role} (${targetWeight}).`,
        403,
        'HIERARCHY_RANK_TOO_LOW'
      );
    }
  }

  /**
   * Law 2: Only Grant Downward
   * A user can grant only roles strictly below their own rank.
   */
  static assertCanGrantRole(actor, targetRole) {
    const actorWeight = actor.weight !== undefined ? actor.weight : (ROLE_WEIGHTS[actor.role] || 0);
    const targetRoleWeight = ROLE_WEIGHTS[targetRole] || 0;

    if (targetRoleWeight >= actorWeight) {
      throw new AppError(
        `You cannot assign a role equal to or higher than your own rank (${targetRole}).`,
        403,
        'CANNOT_GRANT_EQUAL_OR_HIGHER_ROLE'
      );
    }
  }

  /**
   * Law 3: No Self-Role Modification
   * No user (including Owner) can change their own role directly.
   */
  static assertNotSelf(actorId, targetUserId) {
    if (String(actorId) === String(targetUserId)) {
      throw new AppError('You cannot change your own role.', 403, 'CANNOT_MODIFY_OWN_ROLE');
    }
  }

  /**
   * Law 4: Last Owner Lock
   * Owner cannot leave the workspace without transferring ownership or deleting the workspace.
   */
  static assertCanLeave(member) {
    if (member.role === ROLES.OWNER || member.role_weight === 100) {
      throw new AppError(
        'As the Workspace Owner, you cannot leave the workspace. You must transfer ownership first or delete the workspace.',
        409,
        'OWNER_CANNOT_LEAVE'
      );
    }
  }

  /**
   * Law 6: Invite Link Ceiling
   * Shareable invite links can ONLY ever grant the Member role, never Admin.
   */
  static assertInviteLinkRole(role, isPublicLink = false) {
    if (isPublicLink && role !== ROLES.MEMBER) {
      throw new AppError('Shareable invite links can only grant the Member role.', 400, 'INVALID_LINK_ROLE');
    }
  }
}

module.exports = HierarchyPolicy;
