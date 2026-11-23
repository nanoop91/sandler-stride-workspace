import { describe, it, expect } from "vitest";
import { buildReviewedCall, usableClarifications } from "@/lib/transcript-review";
import type { AiResult } from "@/lib/ai/transcript-ai.server";

const raw = "Alex: Is it okay if we set an agenda?\nDana: Sure.\nDana: No-shows cost us $12k a month.";
const ai: AiResult = {
  synopsis: "s", sentiment: "Neutral",
  gates: [{ id: "ufc", met: true, line: 1, quote: "agenda" }, { id: "pain", met: true, line: 3, quote: "$12k" }],
  moments: [{ line: 3, type: "Pain", text: "No-shows cost us $12k a month." }],
  nextSteps: ["Follow up"],
  clarifications: [
    { kind: "gate", gateId: "ufc", criterionId: null, question: "Agreed UFC?", excerpt: "Sure.", line: 2, options: ["Pass", "Missed"], recommended: "Pass" },
    { kind: "pursuit", gateId: null, criterionId: "e2", question: "Impact quantified?", excerpt: "$12k a month", line: 3, options: ["Yes", "No", "Not yet"], recommended: "Yes" },
    { kind: "pursuit", gateId: null, criterionId: "zzz", question: "bad id", excerpt: null, line: null, options: ["Yes", "No"], recommended: "Yes" },
  ],
};

describe("transcript review", () => {
  it("drops clarifications pointing at unknown Pursuit questions", () => {
    expect(usableClarifications(ai, ["e1", "e2"]).length).toBe(2);
  });
  it("rep changing a gate to Missed overrides the AI", () => {
    const cl = usableClarifications(ai, ["e2"]);
    const { call } = buildReviewedCall(raw, "t", ai, cl, ["Missed", "Yes"]);
    expect(call.gates.ufc).toBe(false);
    expect(call.transcript[0]?.flag).toBeUndefined();
    expect(call.reviewed?.[0]?.changed).toBe(true);
  });
  it("confirmed Pursuit answer is passed on with its quote as evidence", () => {
    const cl = usableClarifications(ai, ["e2"]);
    const { pn } = buildReviewedCall(raw, "t", ai, cl, ["Pass", "Yes"]);
    expect(pn).toEqual([{ criterionId: "e2", answer: "Yes", evidence: "#3 · $12k a month" }]);
  });
});
