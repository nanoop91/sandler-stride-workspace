// Generic team template until real accounts and shared storage exist.
import { defaultState, monthDays, monthKey, monthScore, score, total, type WeekLog } from "@/lib/cookbook";

export type Rep = { id: string; name: string; week: WeekLog; lastWeekScore: number; accomplishments: string[]; monthFactor: number; lastMonthScore: number };

const d = (n: number) => [n, n, n, n, n];

export const metrics = defaultState.metrics;

export const team: Rep[] = [
  { id: "alex", monthFactor: 4.1, lastMonthScore: 78, name: "Alex Rivera", lastWeekScore: 82, week: { dials: d(11), convos: d(3), ufc: d(1), referrals: [1, 0, 1, 0, 1] }, accomplishments: ["Hit dials target 3 weeks in a row", "Closed Greenleaf Landscaping"] },
  { id: "sam", monthFactor: 3.6, lastMonthScore: 60, name: "Sam Patel", lastWeekScore: 64, week: { dials: d(8), convos: d(2), ufc: [1, 0, 1, 1, 0], referrals: [0, 1, 0, 0, 0] }, accomplishments: ["Most up-front contracts last month"] },
  { id: "maria", monthFactor: 4.3, lastMonthScore: 74, name: "Maria Gomez", lastWeekScore: 71, week: { dials: d(10), convos: d(4), ufc: d(1), referrals: d(1) }, accomplishments: ["Top referral asks this week", "Booked 6 demos"] },
  { id: "chris", monthFactor: 3.2, lastMonthScore: 58, name: "Chris Owens", lastWeekScore: 55, week: { dials: d(6), convos: d(1), ufc: [0, 1, 0, 0, 1], referrals: [0, 0, 0, 0, 0] }, accomplishments: ["Completed Sandler onboarding"] },
];

export const repScore = (r: Rep) => score(metrics, r.week);

/** Sample month totals: weekly pace scaled up (placeholder until real team data). */
export const repMonth = (r: Rep) => Object.fromEntries(metrics.map((m) => [m.id, Math.round(total(r.week[m.id]) * r.monthFactor)]));
export const workdaysThisMonth = () => monthDays(monthKey(new Date())).length;
export const repMonthScore = (r: Rep) => monthScore(metrics, repMonth(r), workdaysThisMonth());
