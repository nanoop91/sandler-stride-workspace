// Real sign-in via Lovable Cloud. The role and company come from the account
// in the database; the cached copy below is for display only — every data
// permission is enforced on the server.
import { supabase } from "@/integrations/supabase/client";

export type Role = "rep" | "manager";
export type Session = { email: string; name: string; role: Role };

const KEY = "stride-session";

export async function signIn(email: string, password: string): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error || !data.user) throw new Error("Wrong email or password.");
  const uid = data.user.id;
  const [{ data: member }, { data: roles }] = await Promise.all([
    supabase.from("company_members").select("display_name").eq("user_id", uid).eq("active", true).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", uid),
  ]);
  if (!member) {
    const { data: agencies } = await supabase.from("agency_members").select("agency_id").eq("user_id", uid).eq("role", "agency_admin").limit(1);
    if (!agencies?.length) {
      await supabase.auth.signOut();
      throw new Error("This account isn't linked to a company yet.");
    }
  }
  const s: Session = {
    email: data.user.email ?? email,
    name: member?.display_name || (data.user.email ?? ""),
    role: roles?.some((r) => r.role === "manager") ? "manager" : "rep",
  };
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export async function clearSession() {
  localStorage.removeItem(KEY);
  await supabase.auth.signOut();
}
