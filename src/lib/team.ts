// Generic team template until real accounts and shared storage exist.
import { defaultState, score, type WeekLog } from "@/lib/cookbook";

export type Rep = { id: string; name: string; week: WeekLog; lastWeekScore: number; accomplishments: string[] };

const d = (n: number) => [n, n, n, n, n];

export const metrics = defaultState.metrics;

export const team: Rep[] = [
  { id: "alex", name: "Alex Rivera", lastWeekScore: 82, week: { dials: d(11), convos: d(3), ufc: d(1), referrals: [1, 0, 1, 0, 1] }, accomplishments: ["Hit dials target 3 weeks in a row", "Closed Greenleaf Landscaping"] },
  { id: "sam", name: "Sam Patel", lastWeekScore: 64, week: { dials: d(8), convos: d(2), ufc: [1, 0, 1, 1, 0], referrals: [0, 1, 0, 0, 0] }, accomplishments: ["Most up-front contracts last month"] },
  { id: "maria", name: "Maria Gomez", lastWeekScore: 71, week: { dials: d(10), convos: d(4), ufc: d(1), referrals: d(1) }, accomplishments: ["Top referral asks this week", "Booked 6 demos"] },
  { id: "chris", name: "Chris Owens", lastWeekScore: 55, week: { dials: d(6), convos: d(1), ufc: [0, 1, 0, 0, 1], referrals: [0, 0, 0, 0, 0] }, accomplishments: ["Completed Sandler onboarding"] },
];

export const repScore = (r: Rep) => score(metrics, r.week);
