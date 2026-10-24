/**
 * Email Normalization and Comparison Utilities
 * Handles Gmail / Googlemail dot-insensitivity and alias normalization
 */

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return '';
  const clean = email.toLowerCase().trim();
  const [localPart, domain] = clean.split('@');
  if (!domain) return clean;

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    // Remove dots and ignore plus tags for canonical identity
    const cleanLocal = localPart.replace(/\./g, '').split('+')[0];
    return `${cleanLocal}@gmail.com`;
  }

  return clean;
}

function areEmailsEqual(email1, email2) {
  if (!email1 || !email2) return false;
  return normalizeEmail(email1) === normalizeEmail(email2);
}

module.exports = {
  normalizeEmail,
  areEmailsEqual,
};
