// Shared so every auth form accepts the same email addresses.
export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

// Student, faculty and staff accounts are DLSU-D accounts: the database refuses other
// domains (handle_new_user) unless an admin invited the address as an FMO admin.
export function isDlsudEmail(value) {
  return isValidEmail(value) && String(value).trim().toLowerCase().endsWith('@dlsud.edu.ph');
}

export const MIN_PASSWORD_LENGTH = 8;
