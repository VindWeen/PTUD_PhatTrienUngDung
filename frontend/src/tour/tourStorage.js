const STORAGE_PREFIX = 'ptud-tour-v1:user:';

const DEFAULT_STATE = () => ({
  overviewDone: false,
  dismissedAt: null,
  seenPages: [],
});

function getStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function getTourStorageKey(userId) {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

export function readTourState(userId, storage) {
  const store = getStorage(storage);
  if (!store) return DEFAULT_STATE();
  try {
    const raw = store.getItem(getTourStorageKey(userId));
    if (!raw) return DEFAULT_STATE();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_STATE();
    return {
      overviewDone: Boolean(parsed.overviewDone),
      dismissedAt: typeof parsed.dismissedAt === 'string' ? parsed.dismissedAt : null,
      seenPages: Array.isArray(parsed.seenPages) ? [...new Set(parsed.seenPages.filter(Boolean))] : [],
    };
  } catch {
    return DEFAULT_STATE();
  }
}

function writeTourState(userId, nextState, storage) {
  const store = getStorage(storage);
  if (!store) return nextState;
  try {
    store.setItem(getTourStorageKey(userId), JSON.stringify(nextState));
  } catch {
    // Ignore storage quota / private mode errors
  }
  return nextState;
}

export function markOverviewDone(userId, storage) {
  const current = readTourState(userId, storage);
  return writeTourState(userId, { ...current, overviewDone: true }, storage);
}

export function dismissFirstTimePrompt(userId, storage) {
  const current = readTourState(userId, storage);
  return writeTourState(
    userId,
    { ...current, dismissedAt: new Date().toISOString() },
    storage
  );
}

export function markPageSeen(userId, pageKey, storage) {
  const current = readTourState(userId, storage);
  if (!pageKey || current.seenPages.includes(pageKey)) return current;
  return writeTourState(
    userId,
    { ...current, seenPages: [...current.seenPages, pageKey] },
    storage
  );
}

export function resetTourState(userId, storage) {
  const store = getStorage(storage);
  if (store) {
    try {
      store.removeItem(getTourStorageKey(userId));
    } catch {
      // Ignore storage errors
    }
  }
  return DEFAULT_STATE();
}

export function shouldPromptFirstTimeTour(userId, storage) {
  const state = readTourState(userId, storage);
  return !state.overviewDone && !state.dismissedAt;
}
