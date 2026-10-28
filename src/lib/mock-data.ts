// Placeholder data until a CRM (e.g. GoHighLevel) is connected.
export type Stage = "Lead" | "Qualified" | "Proposal" | "Negotiation" | "Closed Won";
export const STAGES: Stage[] = ["Lead", "Qualified", "Proposal", "Negotiation", "Closed Won"];

export type Client = {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  industry: string;
  stage: Stage;
  value: number;
  lastActivity: string;
  lastActivityAt: string;
  owner: string;
  synopsis: string;
  nextSteps: string[];
  stats: { label: string; value: string }[];
};

export const clients: Client[] = [
  {
    id: "brightline",
    name: "Brightline Dental",
    contact: "Sarah Kim",
    email: "sarah@brightline.com",
    phone: "(512) 555-0142",
    industry: "Healthcare",
    stage: "Proposal",
    value: 18000,
    lastActivity: "Proposal sent",
    lastActivityAt: "2h ago",
    owner: "You",
    synopsis:
      "Three-location dental group looking to cut no-shows and automate patient follow-up. Sarah is the decision maker and responded well to the ROI walkthrough. Proposal is out; pricing is the main open question.",
    nextSteps: ["Follow up on proposal Friday", "Send case study on no-show reduction", "Loop in their office manager"],
    stats: [
      { label: "Deal value", value: "$18,000" },
      { label: "Days in stage", value: "4" },
      { label: "Meetings", value: "3" },
      { label: "Win probability", value: "60%" },
    ],
  },
  {
    id: "harbor",
    name: "Harbor Roofing Co.",
    contact: "Mike Alvarez",
    email: "mike@harborroofing.com",
    phone: "(737) 555-0199",
    industry: "Home Services",
    stage: "Qualified",
    value: 9500,
    lastActivity: "Discovery call",
    lastActivityAt: "Yesterday",
    owner: "You",
    synopsis:
      "Regional roofer struggling with lead response time. Budget confirmed, timeline is before storm season. Needs a demo focused on missed-call text back.",
    nextSteps: ["Book demo for next week", "Prepare missed-call workflow example"],
    stats: [
      { label: "Deal value", value: "$9,500" },
      { label: "Days in stage", value: "2" },
      { label: "Meetings", value: "1" },
      { label: "Win probability", value: "35%" },
    ],
  },
  {
    id: "peak",
    name: "Peak Fitness Studio",
    contact: "Jordan Lee",
    email: "jordan@peakfit.com",
    phone: "(512) 555-0111",
    industry: "Fitness",
    stage: "Negotiation",
    value: 6200,
    lastActivity: "Contract redlines",
    lastActivityAt: "3d ago",
    owner: "Alex P.",
    synopsis:
      "Boutique studio ready to move forward. Negotiating a 12-month term vs. month-to-month. Strong champion in Jordan.",
    nextSteps: ["Offer annual discount option", "Send final contract"],
    stats: [
      { label: "Deal value", value: "$6,200" },
      { label: "Days in stage", value: "6" },
      { label: "Meetings", value: "4" },
      { label: "Win probability", value: "80%" },
    ],
  },
  {
    id: "northside",
    name: "Northside Law Group",
    contact: "Priya Shah",
    email: "priya@northsidelaw.com",
    phone: "(214) 555-0123",
    industry: "Legal",
    stage: "Lead",
    value: 12000,
    lastActivity: "Inbound form",
    lastActivityAt: "5h ago",
    owner: "You",
    synopsis: "Inbound lead from website. Small firm interested in intake automation. No conversation yet.",
    nextSteps: ["Intro call", "Research firm size and practice areas"],
    stats: [
      { label: "Deal value", value: "$12,000" },
      { label: "Days in stage", value: "0" },
      { label: "Meetings", value: "0" },
      { label: "Win probability", value: "10%" },
    ],
  },
  {
    id: "greenleaf",
    name: "Greenleaf Landscaping",
    contact: "Tom Burke",
    email: "tom@greenleaf.com",
    phone: "(830) 555-0177",
    industry: "Home Services",
    stage: "Closed Won",
    value: 7800,
    lastActivity: "Signed contract",
    lastActivityAt: "1w ago",
    owner: "Alex P.",
    synopsis: "Closed last week. Onboarding scheduled. Good upsell candidate for reviews automation.",
    nextSteps: ["Kickoff onboarding", "Schedule 30-day check-in"],
    stats: [
      { label: "Deal value", value: "$7,800" },
      { label: "Days in stage", value: "7" },
      { label: "Meetings", value: "5" },
      { label: "Win probability", value: "100%" },
    ],
  },
];

export const getClient = (id: string) => clients.find((c) => c.id === id);

export const events = [
  { time: "9:30 AM", title: "Discovery — Northside Law" },
  { time: "11:00 AM", title: "Demo — Harbor Roofing" },
  { time: "2:00 PM", title: "Team pipeline review" },
  { time: "4:15 PM", title: "Follow-up — Brightline" },
];

export const weeklyActivity = [
  { day: "Mon", calls: 12, meetings: 3 },
  { day: "Tue", calls: 18, meetings: 4 },
  { day: "Wed", calls: 9, meetings: 2 },
  { day: "Thu", calls: 15, meetings: 5 },
  { day: "Fri", calls: 20, meetings: 3 },
];
