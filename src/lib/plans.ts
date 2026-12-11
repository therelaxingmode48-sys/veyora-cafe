export type Plan = { name: string; cents: number; aiDaily: number; rooms: number; custom: boolean; advanced: boolean; tasks: boolean; perks: string[] };
// Prices are placeholders: change them here. All limits below are enforced on the server.
export const PLANS: Record<string, Plan> = {
  free: { name: "Free", cents: 0, aiDaily: 20, rooms: 3, custom: false, advanced: false, tasks: false, perks: ["20 AI calls a day", "3 private rooms", "Everyday, research, writing, study and planning agents", "Standard avatars, beanie hat, cozy cafe"] },
  plus: { name: "Plus", cents: 499, aiDaily: 100, rooms: 10, custom: true, advanced: false, tasks: false, perks: ["100 AI calls a day", "10 private rooms", "All hats, cafe environments and decorations"] },
  pro: { name: "Pro", cents: 1299, aiDaily: 400, rooms: 50, custom: true, advanced: true, tasks: true, perks: ["400 AI calls a day", "50 private rooms", "Advanced agents: coding, design, business, marketing", "Multi-agent team tasks"] },
  business: { name: "Business", cents: 2999, aiDaily: 1500, rooms: 200, custom: true, advanced: true, tasks: true, perks: ["1,500 AI calls a day", "200 private rooms", "Everything in Pro", "Team admin tools: planned for a later release"] },
};
export const PACKS: Record<string, { credits: number; cents: number }> = { "100": { credits: 100, cents: 299 }, "500": { credits: 500, cents: 999 } };
export const ADVANCED = ["coding", "design", "business", "marketing"];
export const money = (c: number) => `$${(c / 100).toFixed(2)}`;
