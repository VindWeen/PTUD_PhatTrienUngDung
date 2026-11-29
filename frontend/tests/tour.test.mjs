import test from 'node:test';
import assert from 'node:assert/strict';

import {
  dismissFirstTimePrompt,
  getTourStorageKey,
  markOverviewDone,
  markPageSeen,
  readTourState,
  resetTourState,
  shouldPromptFirstTimeTour,
} from '../src/tour/tourStorage.js';
import {
  DRAWER_TOURS,
  PAGE_TOURS,
  PAGE_TOUR_LABELS,
  getDemoFlowSteps,
  getOverviewSteps,
  resolvePageTourKey,
} from '../src/tour/tourSteps.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
  };
}

test('tourStorage: isolates state per user and handles first-time prompt lifecycle', () => {
  const storage = createMemoryStorage();

  assert.equal(getTourStorageKey(42), 'ptud-tour-v1:user:42');
  assert.equal(shouldPromptFirstTimeTour(42, storage), true);
  assert.equal(shouldPromptFirstTimeTour(99, storage), true);

  dismissFirstTimePrompt(42, storage);
  assert.equal(shouldPromptFirstTimeTour(42, storage), false);
  assert.equal(shouldPromptFirstTimeTour(99, storage), true);

  markOverviewDone(99, storage);
  assert.equal(shouldPromptFirstTimeTour(99, storage), false);
  assert.equal(readTourState(99, storage).overviewDone, true);

  markPageSeen(99, 'achievements', storage);
  markPageSeen(99, 'achievements', storage);
  markPageSeen(99, 'profile-cv', storage);
  assert.deepEqual(readTourState(99, storage).seenPages, ['achievements', 'profile-cv']);

  resetTourState(99, storage);
  assert.equal(shouldPromptFirstTimeTour(99, storage), true);
  assert.deepEqual(readTourState(99, storage), {
    overviewDone: false,
    dismissedAt: null,
    seenPages: [],
  });
});

test('tourStorage: recovers safely from corrupted JSON', () => {
  const storage = createMemoryStorage();
  storage.setItem(getTourStorageKey(7), '{bad-json');
  assert.deepEqual(readTourState(7, storage), {
    overviewDone: false,
    dismissedAt: null,
    seenPages: [],
  });
});

test('resolvePageTourKey: maps routes, tabs, and sub-views accurately', () => {
  assert.equal(resolvePageTourKey('/me/dashboard', ''), 'dashboard');
  assert.equal(resolvePageTourKey('/achievements', ''), 'achievements');
  assert.equal(resolvePageTourKey('/me/ai-forecast', '', { discoveryScope: 'personal' }), 'discovery-personal');
  assert.equal(resolvePageTourKey('/me/ai-forecast', '', { discoveryScope: 'organization' }), 'discovery-org');
  assert.equal(resolvePageTourKey('/kpi', ''), 'goals');
  assert.equal(resolvePageTourKey('/regulations', ''), 'regulations-list');
  assert.equal(resolvePageTourKey('/regulations/123', ''), 'regulations-detail');
  assert.equal(resolvePageTourKey('/me/profile', ''), 'profile-personal');
  assert.equal(resolvePageTourKey('/me/profile', '?tab=cv'), 'profile-cv');
  assert.equal(resolvePageTourKey('/me/profile', '?tab=security'), 'profile-security');
  assert.equal(resolvePageTourKey('/reports', ''), 'reports');
  assert.equal(resolvePageTourKey('/organizations', ''), 'organizations-list');
  assert.equal(resolvePageTourKey('/organizations', '?organization=5'), 'organizations-detail');
  assert.equal(resolvePageTourKey('/admin', ''), 'admin');
});

test('tourSteps: every page key has labels and non-empty steps', () => {
  for (const key of Object.keys(PAGE_TOUR_LABELS)) {
    assert.ok(Array.isArray(PAGE_TOURS[key]) && PAGE_TOURS[key].length > 0, `Missing steps for ${key}`);
  }
  assert.ok(DRAWER_TOURS['achievement-drawer'].length === 4);
  assert.ok(DRAWER_TOURS['regulation-drawer'].length === 2);

  const desktopSteps = getOverviewSteps({ isAdmin: true, isMobile: false });
  const mobileSteps = getOverviewSteps({ isAdmin: false, isMobile: true });
  assert.equal(desktopSteps.length, 8);
  assert.equal(mobileSteps.length, 8);
  assert.equal(desktopSteps[1].element, '[data-tour="nav-sidebar"]');
  assert.equal(mobileSteps[1].element, '[data-tour="nav-mobile"]');

  const demoSteps = getDemoFlowSteps({ canCheckOrg: true });
  assert.equal(demoSteps.length, 7);
  assert.ok(demoSteps.every(s => s.route && s.popover?.title && s.popover?.description));
});
