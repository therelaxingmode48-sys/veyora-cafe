import type { Config } from "tailwindcss";
export default { content: ["./src/**/*.{ts,tsx}"], theme: { extend: {
  colors: { cream: "#FBF5EA", latte: "#F1E4D0", beige: "#E5D2B8", coffee: "#3A2216", mocha: "#6B4129", caramel: "#B9803F", sage: "#7E8B6A" },
  fontFamily: { display: ["var(--font-display)", "Georgia", "serif"], sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
  boxShadow: { soft: "0 1px 0 rgba(255,255,255,.8) inset, 0 20px 50px -20px rgba(58,34,22,.25)", lift: "0 1px 0 rgba(255,255,255,.9) inset, 0 30px 60px -20px rgba(58,34,22,.35)" },
  keyframes: { steam: { "0%": { opacity: "0", transform: "translateY(8px) scaleX(1)" }, "50%": { opacity: ".7" }, "100%": { opacity: "0", transform: "translateY(-26px) scaleX(1.4)" } },
    float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
    rise: { from: { opacity: "0", transform: "translateY(18px)" }, to: { opacity: "1", transform: "none" } },
    marquee: { to: { transform: "translateX(-50%)" } }, shimmer: { to: { backgroundPosition: "200% center" } }, drift: { "0%,100%": { transform: "translate(0,0)" }, "50%": { transform: "translate(40px,-30px)" } } },
  animation: { steam: "steam 3.2s ease-in-out infinite", float: "float 6s ease-in-out infinite", rise: "rise .8s cubic-bezier(.2,.8,.2,1) both", marquee: "marquee 30s linear infinite", shimmer: "shimmer 6s linear infinite", drift: "drift 18s ease-in-out infinite" } } }, plugins: [] } satisfies Config;
