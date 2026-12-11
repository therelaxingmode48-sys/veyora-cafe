import { describe, it, expect } from "vitest"; import { PLANS, PACKS, ADVANCED, money } from "./plans";
describe("plans", () => {
  const order = ["free", "plus", "pro", "business"];
  it("limits and prices increase with each tier", () => { for (let i = 1; i < order.length; i++) { expect(PLANS[order[i]].aiDaily).toBeGreaterThan(PLANS[order[i - 1]].aiDaily); expect(PLANS[order[i]].rooms).toBeGreaterThan(PLANS[order[i - 1]].rooms); expect(PLANS[order[i]].cents).toBeGreaterThan(PLANS[order[i - 1]].cents); } });
  it("free is free and has no paid-only perks", () => { expect(PLANS.free.cents).toBe(0); expect(PLANS.free.advanced).toBe(false); expect(PLANS.free.tasks).toBe(false); expect(PLANS.free.custom).toBe(false); });
  it("credit packs are positive and formatted", () => { Object.values(PACKS).forEach(p => { expect(p.credits).toBeGreaterThan(0); expect(p.cents).toBeGreaterThan(0); }); expect(money(499)).toBe("$4.99"); expect(ADVANCED.length).toBeGreaterThan(0); });
});
