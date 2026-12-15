const TAB_TOKEN_KEY = 'sanjeevani_tab_token';
const TAB_ID_KEY = 'sanjeevani_tab_id';
const LEGACY_LOCAL_TOKEN_KEY = 'sanjeevani_token';

/**
 * Ensures any legacy shared localStorage auth token is removed so tabs never
 * share or overwrite each other's session across the same origin.
 */
export function purgeLegacySharedToken() {
  try {
    localStorage.removeItem(LEGACY_LOCAL_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getTabId() {
  try {
    let tabId = sessionStorage.getItem(TAB_ID_KEY);
    if (!tabId) {
      tabId = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `tab_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(TAB_ID_KEY, tabId);
    }
    return tabId;
  } catch {
    return 'tab_memory_fallback';
  }
}

export function getSessionToken() {
  purgeLegacySharedToken();
  try {
    return sessionStorage.getItem(TAB_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setSessionToken(token) {
  purgeLegacySharedToken();
  try {
    if (token) {
      getTabId();
      sessionStorage.setItem(TAB_TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearSessionToken() {
  purgeLegacySharedToken();
  try {
    sessionStorage.removeItem(TAB_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getDashboardPathForRole(role) {
  switch ((role || '').toUpperCase()) {
    case 'ADMIN':
      return '/admin';
    case 'DOCTOR':
      return '/doctor';
    case 'PATIENT':
      return '/patient';
    default:
      return '/';
  }
}
