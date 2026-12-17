const MANAGEMENT_PERMISSIONS = new Set(['ACCESS_MANAGE', 'MEMBERS_MANAGE', 'STRUCTURE_MANAGE']);

/**
 * Lấy toàn bộ ID các đơn vị con/cháu (descendants) của một tổ chức.
 */
export function getDescendantOrgIds(organizations = [], rootId) {
  const result = new Set();
  if (rootId == null) return result;
  const childrenByParent = new Map();
  for (const org of organizations || []) {
    if (org?.parent_id == null) continue;
    const parentKey = String(org.parent_id);
    if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, []);
    childrenByParent.get(parentKey).push(String(org.id));
  }
  const rootKey = String(rootId);
  const queue = [rootKey];
  const visited = new Set([rootKey]);
  while (queue.length) {
    const current = queue.shift();
    for (const childId of childrenByParent.get(current) || []) {
      if (visited.has(childId)) continue;
      visited.add(childId);
      result.add(childId);
      queue.push(childId);
    }
  }
  return result;
}

/**
 * Lấy toàn bộ ID các đơn vị cấp trên (ancestors) của một tổ chức.
 */
export function getAncestorOrgIds(organizations = [], orgId) {
  const result = new Set();
  if (orgId == null) return result;
  const byId = new Map((organizations || []).map(o => [String(o.id), o]));
  let cursor = byId.get(String(orgId));
  const seen = new Set([String(orgId)]);
  while (cursor?.parent_id != null) {
    const parentKey = String(cursor.parent_id);
    if (seen.has(parentKey)) break;
    seen.add(parentKey);
    result.add(parentKey);
    cursor = byId.get(parentKey);
  }
  return result;
}

/**
 * Lấy đường dẫn từ đơn vị gốc tới đơn vị hiện tại: [root, ..., current].
 */
export function getOrganizationPath(organizations = [], orgId) {
  if (orgId == null) return [];
  const byId = new Map((organizations || []).map(o => [String(o.id), o]));
  const path = [];
  const seen = new Set();
  let cursor = byId.get(String(orgId));
  while (cursor && !seen.has(String(cursor.id))) {
    seen.add(String(cursor.id));
    path.unshift(cursor);
    cursor = cursor.parent_id != null ? byId.get(String(cursor.parent_id)) : null;
  }
  return path;
}

/**
 * Lọc danh sách tổ chức hợp lệ cho dropdown "Tổ chức cha đề nghị":
 * Loại bỏ chính nó, tổ chức cha hiện tại và toàn bộ cây con/cháu (tránh vòng lặp).
 */
export function filterCandidateParents(organizations = [], orgId) {
  if (orgId == null) return [];
  const orgKey = String(orgId);
  const current = (organizations || []).find(o => String(o.id) === orgKey);
  const currentParentKey = current?.parent_id != null ? String(current.parent_id) : null;
  const descendants = getDescendantOrgIds(organizations, orgId);
  return (organizations || []).filter(o => {
    const key = String(o.id);
    return key !== orgKey && key !== currentParentKey && !descendants.has(key);
  });
}

/**
 * Lọc danh sách tổ chức hợp lệ cho dropdown "Mời đơn vị trực thuộc":
 * Loại bỏ chính nó, toàn bộ đơn vị đã nằm trong cây con/cháu (descendants)
 * và toàn bộ đơn vị cấp trên (ancestors).
 */
export function filterCandidateChildren(organizations = [], orgId) {
  if (orgId == null) return [];
  const orgKey = String(orgId);
  const ancestors = getAncestorOrgIds(organizations, orgId);
  const descendants = getDescendantOrgIds(organizations, orgId);
  return (organizations || []).filter(o => {
    const key = String(o.id);
    return key !== orgKey && !ancestors.has(key) && !descendants.has(key);
  });
}

/**
 * Lọc danh sách tổ chức hợp lệ để người dùng gửi yêu cầu "Xin gia nhập".
 * Loại trừ:
 * - Toàn bộ tổ chức nếu tài khoản có quyền quản trị hệ thống (SYSTEM_ADMIN)
 * - Các tổ chức người dùng đã là thành viên hiện tại
 * - Các tổ chức đang có yêu cầu xin gia nhập ở trạng thái chờ duyệt (PENDING)
 * - Các tổ chức người dùng trực tiếp quản lý (ACCESS_MANAGE / MEMBERS_MANAGE / STRUCTURE_MANAGE)
 * - Toàn bộ tổ chức con/cháu nằm dưới tổ chức người dùng quản lý có phạm vi đơn vị con (include_descendants)
 */
export function filterJoinableOrganizations({
  organizations = [],
  memberships = [],
  orgGrants = [],
  joinRequests = [],
  isSystemAdmin = false,
} = {}) {
  if (isSystemAdmin) return [];

  const excluded = new Set();

  for (const m of memberships || []) {
    if (m?.organization_id != null) excluded.add(String(m.organization_id));
  }

  for (const r of joinRequests || []) {
    if (r?.organization_id != null && r.status === 'PENDING') {
      excluded.add(String(r.organization_id));
    }
  }

  for (const g of orgGrants || []) {
    if (g?.organization_id == null) continue;
    if (!MANAGEMENT_PERMISSIONS.has(g.permission_code)) continue;
    const orgKey = String(g.organization_id);
    excluded.add(orgKey);
    if (g.include_descendants) {
      for (const descendantId of getDescendantOrgIds(organizations, orgKey)) {
        excluded.add(descendantId);
      }
    }
  }

  return (organizations || []).filter(org => !excluded.has(String(org.id)));
}
