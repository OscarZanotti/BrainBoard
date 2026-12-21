// Intentionally blank. Fill with the controller's approved public details
// before deployment. Worker refuses account registration while incomplete.
export const CONTROLLER_NAME = '';
export const CONTACT_EMAIL = '';
export const LEGAL_VERSION = '2026-12-21-draft1';
export function legalReady(name = CONTROLLER_NAME, email = CONTACT_EMAIL) {
  return typeof name === 'string' && name.trim().length >= 3 &&
    typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    !/example\.(com|org|net)$/i.test(email);
}
