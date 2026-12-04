import crypto from 'node:crypto';

function safeEquals(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isAdminAuthEnabled() {
  return Boolean((process.env.ADMIN_KEY || '').trim());
}

export function requireAdmin(req, res, next) {
  const configuredKey = (process.env.ADMIN_KEY || '').trim();
  if (!configuredKey) {
    return next();
  }

  const providedKey = (req.header('x-admin-key') || '').trim();
  if (!providedKey || !safeEquals(providedKey, configuredKey)) {
    return res.status(403).json({
      error: 'Admin access required. Use the Admin app or enter a valid Admin Key.',
    });
  }

  return next();
}
