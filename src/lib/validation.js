// Shared so every auth form accepts the same email addresses.
export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

// Every account is a DLSU-D account: the database refuses other email domains
// (handle_new_user), and the sign-in forms only accept these addresses.
export function isDlsudEmail(value) {
  return isValidEmail(value) && String(value).trim().toLowerCase().endsWith('@dlsud.edu.ph');
}

export const MIN_PASSWORD_LENGTH = 8;
