// Mock session until real accounts are wired in. The role comes from the
// account, never from a choice on the sign-in screen.
export type Role = "rep" | "manager";
export type Session = { email: string; name: string; role: Role };

const KEY = "mercury-session";

const ACCOUNTS: Record<string, Omit<Session, "email">> = {
  "rep@mercury.com": { name: "Alex Rivera", role: "rep" },
  "manager@mercury.com": { name: "Jordan Lee", role: "manager" },
};

export function resolveAccount(email: string): Session | null {
  const e = email.trim().toLowerCase();
  const acct = ACCOUNTS[e];
  return acct ? { email: e, ...acct } : null;
}

export function saveSession(s: Session) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(KEY);
}
