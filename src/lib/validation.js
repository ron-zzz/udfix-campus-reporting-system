// Shared so every auth form accepts the same email addresses.
export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

export const MIN_PASSWORD_LENGTH = 8;
