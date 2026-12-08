const ACTIVE_USER_KEY = 'lifehub_active_user_id';
const SCOPED_PREFIX = 'lifehub_user_';

const rawGetItem = Storage.prototype.getItem;
const rawSetItem = Storage.prototype.setItem;
const rawRemoveItem = Storage.prototype.removeItem;

let installed = false;

export function getActiveUserId() {
  try {
    return rawGetItem.call(window.localStorage, ACTIVE_USER_KEY) || null;
  } catch {
    return null;
  }
}

export function setActiveUserId(userId) {
  try {
    if (userId) {
      rawSetItem.call(window.localStorage, ACTIVE_USER_KEY, String(userId));
    } else {
      rawRemoveItem.call(window.localStorage, ACTIVE_USER_KEY);
    }
  } catch {}
}

export function clearActiveUserId() {
  try {
    rawRemoveItem.call(window.localStorage, ACTIVE_USER_KEY);
  } catch {}
}

export function resetUserLocalData(userId) {
  if (!userId) return;
  try {
    const prefix = `lifehub_u_${String(userId)}__`;
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => rawRemoveItem.call(window.localStorage, k));
  } catch {}
}

function resolveScopedKey(key) {
  if (typeof key !== 'string' || !key.startsWith(SCOPED_PREFIX)) {
    return key;
  }
  const uid = getActiveUserId();
  if (!uid) {
    return null;
  }
  return `lifehub_u_${uid}__${key}`;
}

export function installUserScopedStorage() {
  if (installed || typeof window === 'undefined' || !window.localStorage) return;
  installed = true;

  // Clean up legacy unscoped lifehub_user_* keys once so old shared data cannot leak
  try {
    const legacyKeys = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(SCOPED_PREFIX)) {
        legacyKeys.push(k);
      }
    }
    legacyKeys.forEach((k) => rawRemoveItem.call(window.localStorage, k));
  } catch {}

  Storage.prototype.getItem = function (key) {
    if (this === window.localStorage && typeof key === 'string' && key.startsWith(SCOPED_PREFIX)) {
      const scoped = resolveScopedKey(key);
      if (!scoped) return null;
      return rawGetItem.call(this, scoped);
    }
    return rawGetItem.call(this, key);
  };

  Storage.prototype.setItem = function (key, value) {
    if (this === window.localStorage && typeof key === 'string' && key.startsWith(SCOPED_PREFIX)) {
      const scoped = resolveScopedKey(key);
      if (!scoped) return;
      return rawSetItem.call(this, scoped, value);
    }
    return rawSetItem.call(this, key, value);
  };

  Storage.prototype.removeItem = function (key) {
    if (this === window.localStorage && typeof key === 'string' && key.startsWith(SCOPED_PREFIX)) {
      const scoped = resolveScopedKey(key);
      if (!scoped) return;
      return rawRemoveItem.call(this, scoped);
    }
    return rawRemoveItem.call(this, key);
  };
}
