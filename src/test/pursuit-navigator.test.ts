import { describe, expect, it } from "vitest";
import { DEFAULT_CRITERIA, pnScore, answerFor, validCriteria, type ClientPn } from "@/lib/pursuit-navigator";

const q = (id: string) => DEFAULT_CRITERIA.find((c) => c.id === id)!.question;
const data = (answers: Record<string, "Yes" | "No" | "Not yet">): ClientPn => ({
  followUps: [],
  responses: Object.fromEntries(Object.entries(answers).map(([id, answer]) => [id, { answer, evidence: "", question: q(id) }])),
});

describe("pursuit navigator", () => {
  it("scores a stage as Yes weights over all weights", () => {
    expect(pnScore(DEFAULT_CRITERIA, data({ e1: "Yes" }), "Early")).toBe(60);
  });
  it("No and Not yet earn zero", () => {
    expect(pnScore(DEFAULT_CRITERIA, data({ e1: "No", e2: "Not yet" }), "Early")).toBe(0);
  });
  it("overall score spans all stages", () => {
    expect(pnScore(DEFAULT_CRITERIA, data({ e1: "Yes", m1: "Yes" }))).toBe(40);
  });
  it("rewording a question clears its old answer", () => {
    const reworded = { ...DEFAULT_CRITERIA[0]!, question: "New wording?" };
    expect(answerFor(reworded, data({ e1: "Yes" })).answer).toBe("Not yet");
  });
  it("weights must be whole numbers from 1 to 20", () => {
    expect(validCriteria([{ ...DEFAULT_CRITERIA[0]!, weight: 21 }])).toBe(false);
    expect(validCriteria([{ ...DEFAULT_CRITERIA[0]!, weight: 0 }])).toBe(false);
    expect(validCriteria([{ ...DEFAULT_CRITERIA[0]!, weight: 20 }])).toBe(true);
  });
});
