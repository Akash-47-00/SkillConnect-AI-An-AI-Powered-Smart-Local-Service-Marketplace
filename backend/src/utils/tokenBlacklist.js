// Keeps logged-out JWT ids until the token would have expired anyway.
// In-memory storage is enough for this project (it is cleared when the server restarts).
const blacklist = new Map(); // jti -> expiry time in ms

export function blacklistToken(jti, expSeconds) {
  blacklist.set(jti, expSeconds * 1000);
  // Remove expired entries so the map does not grow forever
  const now = Date.now();
  for (const [id, exp] of blacklist) if (exp < now) blacklist.delete(id);
}

export const isBlacklisted = (jti) => blacklist.has(jti);
