const ACCOUNTS_KEY = 'lhasa_studio_accounts';
const SESSION_KEY = 'lhasa_studio_session';

type StudioAccount = { name: string; email: string; passwordHash: string };

function readAccounts(): StudioAccount[] {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
  } catch {
    return [];
  }
}

async function hashPassword(password: string) {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function registerStudioAccount(name: string, email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const accounts = readAccounts();
  if (accounts.some((account) => account.email === normalizedEmail)) {
    throw new Error('An account with this email already exists. Try signing in instead.');
  }
  accounts.push({ name: name.trim(), email: normalizedEmail, passwordHash: await hashPassword(password) });
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  localStorage.setItem(SESSION_KEY, normalizedEmail);
}

export async function signInStudioAccount(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const account = readAccounts().find((entry) => entry.email === normalizedEmail);
  if (!account || account.passwordHash !== await hashPassword(password)) {
    throw new Error('The email or password doesn’t match an account on this device.');
  }
  localStorage.setItem(SESSION_KEY, normalizedEmail);
}

export function hasStudioSession() {
  return typeof window !== 'undefined' && Boolean(localStorage.getItem(SESSION_KEY));
}

export function signOutStudioAccount() {
  localStorage.removeItem(SESSION_KEY);
}
