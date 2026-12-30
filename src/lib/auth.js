// Demo-only credential check. Passwords are never stored: each account keeps a SHA-256 hash of
// "volve:<email>:<password>". Phase 2 replaces this with a real auth provider (hashed server-side, e.g. bcrypt/argon2).
export async function hashPassword(email, password) {
  const data = new TextEncoder().encode(`volve:${email.trim().toLowerCase()}:${password}`);
  const buf = await globalThis.crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const DEMO_PASSWORD = 'volvedemo';
