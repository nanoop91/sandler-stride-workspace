import { GATES, type GateId } from "@/lib/sales-intel";

export type PortfolioCall = { companyId: string; repId: string; clientId: string; createdAt: string; gates: Partial<Record<GateId, boolean>>; confirmations: number; aiAnalyzed: boolean };
export type PortfolioCompany = { id: string; name: string };
export type PortfolioMember = { companyId: string; userId: string; name: string; active: boolean };
export type GateStat = { id: GateId; label: string; assessed: number; passed: number; missed: number; rate: number | null };

export function gateStats(calls: PortfolioCall[]): GateStat[] {
  return GATES.map((gate) => {
    const passed = calls.filter((c) => c.gates[gate.id] === true).length;
    const missed = calls.filter((c) => c.gates[gate.id] === false).length;
    const assessed = passed + missed;
    return { ...gate, passed, missed, assessed, rate: assessed ? Math.round(passed / assessed * 100) : null };
  });
}

function metrics(calls: PortfolioCall[]) {
  const gates = gateStats(calls);
  const assessed = gates.reduce((sum, g) => sum + g.assessed, 0);
  const passed = gates.reduce((sum, g) => sum + g.passed, 0);
  return { calls: calls.length, aiCalls: calls.filter((c) => c.aiAnalyzed).length, confirmations: calls.reduce((sum, c) => sum + c.confirmations, 0), gateRate: assessed ? Math.round(passed / assessed * 100) : null, gaps: gates.reduce((sum, g) => sum + g.missed, 0), gates };
}

export function buildPortfolio(companies: PortfolioCompany[], members: PortfolioMember[], calls: PortfolioCall[], days: number, now: number) {
  const ids = new Set(companies.map((c) => c.id));
  const start = now - days * 86400000;
  const previousStart = start - days * 86400000;
  const scoped = calls.filter((c) => ids.has(c.companyId));
  const current = scoped.filter((c) => { const t = Date.parse(c.createdAt); return t >= start && t <= now; });
  const previous = scoped.filter((c) => { const t = Date.parse(c.createdAt); return t >= previousStart && t < start; });
  const rows = companies.map((company) => {
    const own = current.filter((c) => c.companyId === company.id);
    const prior = previous.filter((c) => c.companyId === company.id);
    const roster = members.filter((m) => m.companyId === company.id);
    const reps = new Set([...roster.map((m) => m.userId), ...own.map((c) => c.repId)]);
    return { ...company, ...metrics(own), activeMembers: roster.filter((m) => m.active).length, accounts: new Set(own.map((c) => c.clientId)).size, previousCalls: prior.length,
      reps: [...reps].map((id) => ({ id, name: roster.find((m) => m.userId === id)?.name || "Former / unassigned member", ...metrics(own.filter((c) => c.repId === id)) })) };
  });
  return { ...metrics(current), previousCalls: previous.length, activeMembers: members.filter((m) => ids.has(m.companyId) && m.active).length, activeSubaccounts: rows.filter((c) => c.calls > 0).length, companies: rows,
    coaching: gateStats(current).filter((g) => g.missed > 0).sort((a, b) => b.missed - a.missed) };
}