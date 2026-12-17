import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterJoinableOrganizations,
  filterCandidateParents,
  filterCandidateChildren,
  getOrganizationPath,
} from '../src/pages/organizationJoin.js';

const orgTree = [
  { id: 1, parent_id: null, code: 'LHU', name: 'Trường Đại học Lạc Hồng' },
  { id: 2, parent_id: 1, code: 'LHU-CNTT', name: 'Khoa Công nghệ thông tin' },
  { id: 3, parent_id: 1, code: 'LHU-AI', name: 'Khoa Trí tuệ nhân tạo' },
  { id: 4, parent_id: 1, code: 'LHU-KTQT', name: 'Khoa Quản trị - Kinh tế Quốc tế' },
  { id: 5, parent_id: 1, code: 'LHU-DUOC', name: 'Khoa Dược' },
  { id: 6, parent_id: 2, code: 'LHU-CNTT-PM', name: 'Bộ môn Công nghệ phần mềm' },
  { id: 7, parent_id: null, code: 'EXT-UNI', name: 'Trường Đại học Đối tác' },
  { id: 8, parent_id: 7, code: 'EXT-FAC', name: 'Khoa Đối tác' },
];

test('school manager with include_descendants sees only external organizations', () => {
  const result = filterJoinableOrganizations({
    organizations: orgTree,
    memberships: [],
    orgGrants: [{ organization_id: 1, permission_code: 'ACCESS_MANAGE', include_descendants: true }],
    joinRequests: [],
    isSystemAdmin: false,
  });
  assert.deepEqual(result.map(o => o.id), [7, 8]);
});

test('faculty manager without descendant grant excludes self but can join outside units', () => {
  const result = filterJoinableOrganizations({
    organizations: orgTree,
    memberships: [],
    orgGrants: [{ organization_id: 2, permission_code: 'MEMBERS_MANAGE', include_descendants: false }],
    joinRequests: [],
    isSystemAdmin: false,
  });
  assert.equal(result.some(o => o.id === 2), false);
  assert.equal(result.some(o => o.id === 1), true);
  assert.equal(result.some(o => o.id === 3), true);
  assert.equal(result.some(o => o.id === 7), true);
});

test('regular member excludes current memberships and pending requests, keeps declined ones', () => {
  const result = filterJoinableOrganizations({
    organizations: orgTree,
    memberships: [{ organization_id: 2 }],
    orgGrants: [],
    joinRequests: [
      { organization_id: 3, status: 'PENDING' },
      { organization_id: 4, status: 'DECLINED' },
    ],
    isSystemAdmin: false,
  });
  assert.deepEqual(result.map(o => o.id), [1, 4, 5, 6, 7, 8]);
});

test('system admin has no joinable external organizations', () => {
  const result = filterJoinableOrganizations({
    organizations: orgTree,
    memberships: [],
    orgGrants: [],
    joinRequests: [],
    isSystemAdmin: true,
  });
  assert.deepEqual(result, []);
});

test('handles malformed cyclic parent references safely', () => {
  const cyclic = [
    { id: 10, parent_id: 11, name: 'A' },
    { id: 11, parent_id: 10, name: 'B' },
    { id: 12, parent_id: null, name: 'External' },
  ];
  const result = filterJoinableOrganizations({
    organizations: cyclic,
    orgGrants: [{ organization_id: 10, permission_code: 'STRUCTURE_MANAGE', include_descendants: true }],
  });
  assert.deepEqual(result.map(o => o.id), [12]);
});

test('narrow non-management grant still allows requesting membership in that organization', () => {
  const result = filterJoinableOrganizations({
    organizations: orgTree,
    orgGrants: [{ organization_id: 1, permission_code: 'REGULATIONS_CREATE', include_descendants: false }],
  });
  assert.equal(result.some(o => o.id === 1), true);
});

test('filterCandidateParents excludes self, current parent, and all descendants', () => {
  // School (id=1) has 4 faculties (2..5) and department (6): none of them can become its parent.
  assert.deepEqual(
    filterCandidateParents(orgTree, 1).map(o => o.id),
    [7, 8]
  );
  // Faculty CNTT (id=2) has parent=1 and child=6: excludes 1, 2, 6.
  assert.deepEqual(
    filterCandidateParents(orgTree, 2).map(o => o.id),
    [3, 4, 5, 7, 8]
  );
});

test('filterCandidateChildren excludes self, all descendants, and all ancestors', () => {
  // School (id=1) already owns 2..6 in its subtree; only external units 7, 8 remain.
  assert.deepEqual(
    filterCandidateChildren(orgTree, 1).map(o => o.id),
    [7, 8]
  );
  // Faculty CNTT (id=2) has parent=1 and child=6: excludes 1, 2, 6.
  assert.deepEqual(
    filterCandidateChildren(orgTree, 2).map(o => o.id),
    [3, 4, 5, 7, 8]
  );
  // Department (id=6) under Faculty (2) under School (1): excludes ancestors 1, 2 and self 6.
  assert.deepEqual(
    filterCandidateChildren(orgTree, 6).map(o => o.id),
    [3, 4, 5, 7, 8]
  );
});

test('getOrganizationPath builds ordered root-to-current breadcrumb path', () => {
  assert.deepEqual(
    getOrganizationPath(orgTree, 6).map(o => o.id),
    [1, 2, 6]
  );
  assert.deepEqual(
    getOrganizationPath(orgTree, 1).map(o => o.id),
    [1]
  );
});
