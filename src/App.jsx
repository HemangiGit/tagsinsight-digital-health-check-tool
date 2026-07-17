import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Rocket, ShieldCheck, Search, Instagram, Globe, Zap, Sparkles, Target,
  ArrowRight, Copy, Printer, RotateCcw, ChevronDown, MapPin, Mail,
  Building2, Star, MessageCircle, CheckCircle2, XCircle, TrendingUp,
  Sun, Moon, Activity, Gauge, Award, PhoneCall, Send, Quote
} from "lucide-react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from "recharts";

/* ============================================================
   DESIGN TOKENS
   ============================================================ */
const BRAND = {
  primary: "#2563EB",
  secondary: "#0F172A",
  accent: "#38BDF8",
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
};

const THEMES = {
  dark: {
    pageBg: "radial-gradient(circle at 15% 0%, #142248 0%, #0B1120 45%, #060a16 100%)",
    surface: "rgba(255,255,255,0.045)",
    surfaceStrong: "rgba(255,255,255,0.075)",
    border: "rgba(255,255,255,0.10)",
    borderStrong: "rgba(255,255,255,0.18)",
    text: "#F1F5F9",
    textMuted: "#94A3B8",
    textFaint: "#64748B",
    heroGlow: "rgba(56,189,248,0.18)",
  },
  light: {
    pageBg: "radial-gradient(circle at 15% 0%, #EAF2FF 0%, #F8FAFC 45%, #FFFFFF 100%)",
    surface: "rgba(15,23,42,0.035)",
    surfaceStrong: "rgba(15,23,42,0.06)",
    border: "rgba(15,23,42,0.09)",
    borderStrong: "rgba(15,23,42,0.16)",
    text: "#0F172A",
    textMuted: "#475569",
    textFaint: "#94A3B8",
    heroGlow: "rgba(37,99,235,0.10)",
  },
};

const CATEGORY_META = {
  website: { label: "Website", icon: Globe, color: BRAND.primary },
  branding: { label: "Branding", icon: Sparkles, color: "#A855F7" },
  seo: { label: "SEO", icon: Search, color: BRAND.accent },
  social: { label: "Social media", icon: Instagram, color: "#EC4899" },
  performance: { label: "Performance", icon: Zap, color: BRAND.warning },
  trust: { label: "Trust", icon: ShieldCheck, color: BRAND.success },
};

const CATEGORY_ORDER = ["website", "branding", "seo", "social", "performance", "trust"];

/* ============================================================
   MOCK ANALYSIS ENGINE
   ============================================================ */
function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATEGORY_INDUSTRY_BASE = {
  website: 6.4, branding: 6.0, seo: 5.6, social: 6.1, performance: 6.3, trust: 6.7,
};

const CATEGORY_ADJUST_BY_INDUSTRY = {
  Technology: { seo: 0.8, performance: 0.6, website: 0.4 },
  Restaurant: { social: 0.9, trust: 0.3 },
  Fashion: { social: 1.0, branding: 0.5 },
  Healthcare: { trust: 0.7, seo: 0.2 },
  "Real Estate": { trust: 0.4, website: 0.3 },
  Education: { trust: 0.3, seo: 0.3 },
  Manufacturing: { seo: -0.3, social: -0.4 },
  Retail: { social: 0.4, seo: 0.2 },
  Service: { trust: 0.5 },
  Other: {},
};

function scoreBand(score10) {
  if (score10 >= 8) return "excellent";
  if (score10 >= 6) return "good";
  if (score10 >= 4) return "average";
  return "poor";
}

const REASONS = {
  website: {
    excellent: (b) => `${b}'s homepage loads fast, adapts cleanly to every screen size, and guides visitors toward a clear next step.`,
    good: (b) => `${b}'s website covers the essentials well, though a few friction points are quietly costing conversions.`,
    average: (b) => `${b}'s website works, but navigation and calls-to-action need sharpening to turn visits into leads.`,
    poor: (b) => `${b}'s website is holding the business back — slow load times and unclear navigation are pushing visitors away early.`,
  },
  branding: {
    excellent: (b) => `${b} shows strong visual consistency across touchpoints, making the brand instantly recognizable.`,
    good: (b) => `${b}'s brand identity is mostly consistent, with room to tighten color and typography use across channels.`,
    average: (b) => `${b}'s branding is inconsistent between the website and social profiles, which softens recognition.`,
    poor: (b) => `${b} lacks a cohesive visual identity — colors, fonts and messaging vary noticeably across channels.`,
  },
  seo: {
    excellent: (b) => `${b} is well optimized for search, with strong technical fundamentals in place.`,
    good: (b) => `${b} has decent SEO groundwork, but missing metadata and structure are limiting organic visibility.`,
    average: (b) => `${b}'s SEO has real gaps — several on-page basics are missing or incomplete.`,
    poor: (b) => `${b} is largely invisible to search engines due to missing metadata, weak structure and no indexing signals.`,
  },
  social: {
    excellent: (b) => `${b}'s social presence is active, consistent and clearly optimized for engagement.`,
    good: (b) => `${b} posts reasonably often, but engagement and profile optimization could go further.`,
    average: (b) => `${b}'s social accounts are inconsistent in posting and messaging, limiting reach.`,
    poor: (b) => `${b}'s social presence is minimal or inactive, missing an easy channel for new customers.`,
  },
  performance: {
    excellent: (b) => `${b}'s site is fast and technically solid across all core performance metrics.`,
    good: (b) => `${b}'s site performs adequately, with some speed and accessibility improvements available.`,
    average: (b) => `${b}'s site has noticeable performance issues that likely affect mobile visitors most.`,
    poor: (b) => `${b}'s site is slow to load and fails several core web vitals, hurting both users and rankings.`,
  },
  trust: {
    excellent: (b) => `${b} projects strong trust signals — reviews, contact details and security are all in order.`,
    good: (b) => `${b} has reasonable trust signals in place, with a few gaps like limited reviews or missing policies.`,
    average: (b) => `${b}'s trust signals are thin — visitors have limited proof of credibility before converting.`,
    poor: (b) => `${b} is missing basic trust signals like reviews, verified contact details or a privacy policy.`,
  },
};

const CHECK_DEFS = {
  website: ["Mobile friendly", "SSL enabled", "Fast loading", "Clear navigation", "Strong call to action", "Contact form present"],
  seo: ["Meta title", "Meta description", "Heading structure", "Image ALT tags", "Schema markup", "Sitemap", "Robots.txt", "Keyword targeting"],
  social: ["Posting frequency", "Profile optimization", "Brand consistency", "Bio clarity", "Highlights used", "Reels / video content", "Engagement rate"],
  performance: ["Speed", "Accessibility", "Best practices", "Core web vitals"],
  trust: ["Contact information", "Testimonials", "Google reviews", "Privacy policy", "HTTPS"],
  branding: ["Logo consistency", "Color palette", "Typography", "Visual hierarchy", "Brand messaging"],
};

const RECOMMENDATION_POOL = [
  { id: "meta-desc", category: "seo", title: "Add a meta description", description: "Search engines are pulling a generic snippet instead of a written summary, which quietly lowers your click-through rate from search results.", impact: "High", Icon: Search },
  { id: "cta", category: "website", title: "Strengthen your homepage call-to-action", description: "Visitors land on the site without one clear next step. A single bold CTA above the fold typically lifts conversions fast.", impact: "High", Icon: Target },
  { id: "images", category: "seo", title: "Compress and optimize images", description: "Several images are unnecessarily large, adding load time that hurts both SEO and the mobile experience.", impact: "Medium", Icon: Zap },
  { id: "headings", category: "seo", title: "Fix heading structure", description: "Page headings skip levels and repeat keywords inconsistently, making it harder for search engines to read the page.", impact: "Medium", Icon: Search },
  { id: "gbp", category: "trust", title: "Improve your Google Business Profile", description: "The Google Business listing is incomplete, reducing visibility in local search and Maps results.", impact: "High", Icon: MapPin },
  { id: "reels", category: "social", title: "Post short-form video weekly", description: "Reels and short video are outperforming static posts industry-wide. A weekly cadence can meaningfully grow reach.", impact: "Medium", Icon: Instagram },
  { id: "reviews", category: "trust", title: "Actively collect customer reviews", description: "A limited number of reviews is holding back trust signals. Prompting recent customers compounds quickly.", impact: "High", Icon: Star },
  { id: "speed", category: "performance", title: "Improve page loading speed", description: "The site takes longer than ideal to become interactive, increasing bounce rate on mobile connections especially.", impact: "High", Icon: Gauge },
  { id: "schema", category: "seo", title: "Enable schema markup", description: "Structured data is missing, so search engines can't display rich results like ratings or business hours.", impact: "Low", Icon: Search },
  { id: "whatsapp", category: "trust", title: "Add a WhatsApp or live chat button", description: "There's no fast way for a visitor to ask a quick question, losing warm leads who'd rather message than call.", impact: "Medium", Icon: MessageCircle },
  { id: "contact-form", category: "website", title: "Add a dedicated contact form", description: "Visitors have to hunt for a way to reach the business. A simple on-page form reduces friction and captures leads.", impact: "High", Icon: Mail },
  { id: "bio", category: "social", title: "Rewrite the social bio with a clear offer", description: "The bio doesn't communicate what the business does or why to follow, missing an easy conversion moment.", impact: "Low", Icon: Instagram },
  { id: "consistency", category: "branding", title: "Standardize colors and fonts", description: "Colors and typography vary across the website and social channels, quietly weakening brand recognition.", impact: "Medium", Icon: Sparkles },
  { id: "alt-tags", category: "seo", title: "Add descriptive image ALT tags", description: "Most images are missing ALT text, hurting accessibility and losing out on image search traffic.", impact: "Low", Icon: Search },
  { id: "privacy", category: "trust", title: "Publish a privacy policy page", description: "A visible privacy policy builds legal trust and is often expected by customers and ad platforms alike.", impact: "Low", Icon: ShieldCheck },
  { id: "nav", category: "website", title: "Simplify site navigation", description: "The menu structure buries key pages, making it harder for visitors to find services or contact details.", impact: "Medium", Icon: Globe },
  { id: "posting", category: "social", title: "Post on a consistent schedule", description: "Posting frequency is irregular, which lowers algorithmic reach and makes the account look inactive.", impact: "Medium", Icon: Instagram },
  { id: "accessibility", category: "performance", title: "Fix accessibility gaps", description: "Several elements lack sufficient contrast or labels, excluding some visitors and slightly hurting rankings.", impact: "Low", Icon: ShieldCheck },
  { id: "sitemap", category: "seo", title: "Submit an XML sitemap", description: "Search engines are discovering new pages inconsistently without a submitted sitemap, slowing down indexing.", impact: "Low", Icon: Search },
  { id: "messaging", category: "branding", title: "Sharpen brand messaging", description: "Homepage copy describes features rather than the outcome customers actually want, softening its impact.", impact: "Medium", Icon: Sparkles },
];

const IMPACT_WEIGHT = { High: 3, Medium: 2, Low: 1 };

function generateReport(form) {
  const seed = hashString(`${form.businessName.toLowerCase()}|${form.website.toLowerCase()}`);
  const rng = mulberry32(seed);

  const industryAdjust = CATEGORY_ADJUST_BY_INDUSTRY[form.category] || {};
  const hasInstagram = !!form.instagram && form.instagram.trim().length > 0;

  const scores = {};
  CATEGORY_ORDER.forEach((cat) => {
    let base = 4.2 + rng() * 5.2; // 4.2 - 9.4
    base += (industryAdjust[cat] || 0);
    if (cat === "social" && !hasInstagram) base -= 2.6;
    base = Math.max(1.2, Math.min(9.8, base));
    scores[cat] = Math.round(base * 10) / 10;
  });

  const overall = Math.round((CATEGORY_ORDER.reduce((s, c) => s + scores[c], 0) / 60) * 100);

  let status = "Poor";
  if (overall >= 85) status = "Excellent";
  else if (overall >= 70) status = "Good";
  else if (overall >= 50) status = "Average";

  const checks = {};
  CATEGORY_ORDER.forEach((cat) => {
    const defs = CHECK_DEFS[cat];
    const passProbability = 0.35 + (scores[cat] / 10) * 0.55;
    checks[cat] = defs.map((label) => ({ label, pass: rng() < passProbability }));
  });

  const reasons = {};
  CATEGORY_ORDER.forEach((cat) => {
    reasons[cat] = REASONS[cat][scoreBand(scores[cat])](form.businessName);
  });

  const industryAvg = {};
  CATEGORY_ORDER.forEach((cat) => {
    industryAvg[cat] = Math.round((CATEGORY_INDUSTRY_BASE[cat] + (industryAdjust[cat] || 0) * 0.4) * 10) / 10;
  });

  const ranked = [...RECOMMENDATION_POOL].sort((a, b) => {
    const scoreDiff = scores[a.category] - scores[b.category];
    if (Math.abs(scoreDiff) > 0.6) return scoreDiff;
    const impactDiff = IMPACT_WEIGHT[b.impact] - IMPACT_WEIGHT[a.impact];
    if (impactDiff !== 0) return impactDiff;
    return rng() - 0.5;
  });
  const recommendations = ranked.slice(0, 10);

  const potential = Math.min(97, overall + 28 + Math.round(rng() * 10));

  const sortedCats = [...CATEGORY_ORDER].sort((a, b) => scores[a] - scores[b]);
  const weakest = sortedCats.slice(0, 2).map((c) => CATEGORY_META[c].label);
  const strongest = [...sortedCats].reverse().slice(0, 1).map((c) => CATEGORY_META[c].label);

  const summary = `${form.businessName} has ${status.toLowerCase() === "excellent" ? "an exceptionally strong" : status.toLowerCase() === "good" ? "a solid" : status.toLowerCase() === "average" ? "a workable" : "a fragile"} online foundation, scoring ${overall}/100 overall. ${strongest[0]} stands out as the strongest area, while ${weakest.join(" and ")} present the clearest opportunities for improvement. Strengthening ${weakest[0].toLowerCase()}, tightening homepage messaging and building more consistent ${hasInstagram ? "social engagement" : "social presence"} could meaningfully improve visibility and customer conversions over the next quarter.`;

  const immediate = recommendations.filter((r) => r.impact === "High").slice(0, 3);
  const remaining1 = recommendations.filter((r) => !immediate.includes(r));
  const next30 = remaining1.filter((r) => r.impact === "Medium").slice(0, 4);
  const remaining2 = remaining1.filter((r) => !next30.includes(r));
  const next90 = remaining2.slice(0, 5);

  return {
    form, scores, overall, status, checks, reasons, industryAvg,
    recommendations, potential, summary, hasInstagram,
    nextSteps: { immediate, next30, next90 },
  };
}

/* ============================================================
   SMALL UI PRIMITIVES
   ============================================================ */
function GlassCard({ children, t, className = "", style = {}, hoverable = true }) {
  return (
    <div
      className={`rounded-3xl backdrop-blur-xl transition-all duration-300 ${hoverable ? "hover:-translate-y-1" : ""} ${className}`}
      style={{
        background: t.surface,
        border: `1px solid ${t.border}`,
        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function EKGDivider({ color = BRAND.accent }) {
  return (
    <div className="w-full flex justify-center py-2 select-none" aria-hidden="true">
      <svg viewBox="0 0 600 60" className="w-full max-w-2xl h-10 opacity-70">
        <polyline
          points="0,30 140,30 165,30 178,8 190,52 202,30 230,30 245,18 258,42 270,30 600,30"
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: 620,
            strokeDashoffset: 620,
            animation: "ekgDraw 3.2s ease-in-out infinite",
          }}
        />
      </svg>
    </div>
  );
}

function Badge({ children, tone = "accent", t }) {
  const toneColor = { accent: BRAND.accent, success: BRAND.success, warning: BRAND.warning, danger: BRAND.danger, primary: BRAND.primary }[tone];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
      style={{ background: `${toneColor}1A`, color: toneColor, border: `1px solid ${toneColor}40` }}
    >
      {children}
    </span>
  );
}

function AnimatedCounter({ value, duration = 1200, suffix = "" }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    let start = null;
    let raf;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span ref={ref}>{display}{suffix}</span>;
}

function ProgressBar({ value, max = 10, color, t }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setWidth((value / max) * 100), 100);
    return () => clearTimeout(timer);
  }, [value, max]);
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: t.surfaceStrong }}>
      <div
        className="h-full rounded-full transition-all duration-1000 ease-out"
        style={{ width: `${width}%`, background: `linear-gradient(90deg, ${color}99, ${color})` }}
      />
    </div>
  );
}

/* ============================================================
   LANDING / FORM
   ============================================================ */
function Hero({ t, onStart }) {
  return (
    <section className="relative pt-20 pb-10 px-6 text-center overflow-hidden">
      <div
        className="absolute inset-0 -z-10"
        style={{ background: `radial-gradient(circle at 50% 0%, ${t.heroGlow}, transparent 60%)` }}
      />
      <div className="inline-flex items-center gap-2 mb-6">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: `linear-gradient(135deg, ${BRAND.primary}, ${BRAND.accent})` }}
        >
          <Activity className="w-5 h-5 text-white" />
        </div>
        <span className="text-sm font-semibold tracking-wide" style={{ color: t.textMuted, fontFamily: "Poppins, sans-serif" }}>
          TAGSINSIGHT
        </span>
      </div>

      <h1
        className="text-4xl sm:text-5xl md:text-6xl font-semibold leading-[1.08] max-w-4xl mx-auto"
        style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}
      >
        Know your business's{" "}
        <span
          style={{
            background: `linear-gradient(90deg, ${BRAND.primary}, ${BRAND.accent})`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          digital health
        </span>{" "}
        in 60 seconds
      </h1>

      <p className="mt-6 text-base sm:text-lg max-w-xl mx-auto" style={{ color: t.textMuted }}>
        Discover how your website, branding, SEO and social media perform with an AI-powered digital audit.
      </p>

      <button
        onClick={onStart}
        className="mt-9 inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-semibold text-white transition-transform hover:scale-105 active:scale-95"
        style={{ background: `linear-gradient(90deg, ${BRAND.primary}, ${BRAND.accent})`, boxShadow: `0 10px 40px ${BRAND.primary}55`, fontFamily: "Poppins, sans-serif" }}
      >
        <Rocket className="w-5 h-5" /> Get my digital score <ArrowRight className="w-4 h-4" />
      </button>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {["Free", "No signup required", "AI powered"].map((b) => (
          <span key={b} className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: t.textMuted }}>
            <CheckCircle2 className="w-3.5 h-3.5" style={{ color: BRAND.success }} /> {b}
          </span>
        ))}
      </div>

      <EKGDivider color={BRAND.accent} />
    </section>
  );
}

const CATEGORIES = ["Retail", "Restaurant", "Education", "Manufacturing", "Healthcare", "Real Estate", "Fashion", "Service", "Technology", "Other"];

function AnalysisForm({ t, onAnalyze }) {
  const [form, setForm] = useState({ businessName: "", website: "", instagram: "", category: "Retail", city: "", email: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const inputStyle = {
    background: t.surfaceStrong,
    border: `1px solid ${t.border}`,
    color: t.text,
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.businessName.trim()) nextErrors.businessName = "Enter your business name.";
    if (!form.website.trim()) nextErrors.website = "Enter your website URL.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setLoading(true);
    onAnalyze(form);
  };

  return (
    <section id="analysis-form" className="px-6 pb-24 max-w-2xl mx-auto">
      <GlassCard t={t} hoverable={false} className="p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-6">
          <Building2 className="w-5 h-5" style={{ color: BRAND.accent }} />
          <h2 className="text-xl font-semibold" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>
            Tell us about your business
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1.5" style={{ color: t.textMuted }}>Business name *</label>
            <input
              value={form.businessName}
              onChange={update("businessName")}
              placeholder="e.g. Northgate Coffee Roasters"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 transition"
              style={{ ...inputStyle, "--tw-ring-color": BRAND.accent }}
            />
            {errors.businessName && <p className="text-xs mt-1" style={{ color: BRAND.danger }}>{errors.businessName}</p>}
          </div>

          <div>
            <label className="block text-sm mb-1.5" style={{ color: t.textMuted }}>Website URL *</label>
            <input
              value={form.website}
              onChange={update("website")}
              placeholder="https://yourbusiness.com"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 transition"
              style={inputStyle}
            />
            {errors.website && <p className="text-xs mt-1" style={{ color: BRAND.danger }}>{errors.website}</p>}
          </div>

          <div>
            <label className="block text-sm mb-1.5" style={{ color: t.textMuted }}>Instagram username (optional)</label>
            <input
              value={form.instagram}
              onChange={update("instagram")}
              placeholder="@yourbusiness"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 transition"
              style={inputStyle}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1.5" style={{ color: t.textMuted }}>Business category</label>
              <select
                value={form.category}
                onChange={update("category")}
                className="w-full rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 transition"
                style={inputStyle}
              >
                {CATEGORIES.map((c) => <option key={c} value={c} style={{ background: BRAND.secondary }}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1.5" style={{ color: t.textMuted }}>City (optional)</label>
              <input
                value={form.city}
                onChange={update("city")}
                placeholder="e.g. Pune"
                className="w-full rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 transition"
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1.5" style={{ color: t.textMuted }}>Email (optional)</label>
            <input
              value={form.email}
              onChange={update("email")}
              placeholder="you@business.com"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 transition"
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99]"
            style={{ background: `linear-gradient(90deg, ${BRAND.primary}, ${BRAND.accent})`, fontFamily: "Poppins, sans-serif" }}
          >
            {loading ? "Starting analysis..." : <>Analyze my business <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>
      </GlassCard>
    </section>
  );
}

/* ============================================================
   LOADING SCREEN
   ============================================================ */
const LOADING_MESSAGES = [
  "Checking website...", "Scanning homepage...", "Analyzing branding...",
  "Checking mobile experience...", "Reviewing SEO...", "Checking Google presence...",
  "Analyzing social media...", "Calculating score...", "Preparing AI report...",
];

function LoadingScreen({ t, onDone, businessName }) {
  const [progress, setProgress] = useState(0);
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const progressTimer = setInterval(() => {
      setProgress((p) => {
        const next = Math.min(100, p + 100 / 55);
        return next;
      });
    }, 100);
    const msgTimer = setInterval(() => {
      setMsgIndex((i) => Math.min(LOADING_MESSAGES.length - 1, i + 1));
    }, 2000);
    return () => { clearInterval(progressTimer); clearInterval(msgTimer); };
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const t2 = setTimeout(onDone, 500);
      return () => clearTimeout(t2);
    }
  }, [progress, onDone]);

  const pct = Math.round(progress);

  return (
    <section className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
      <div className="relative w-40 h-40 mb-8">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke={t.surfaceStrong} strokeWidth="8" />
          <circle
            cx="50" cy="50" r="42" fill="none"
            stroke={BRAND.accent} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 42}
            strokeDashoffset={2 * Math.PI * 42 * (1 - progress / 100)}
            style={{ transition: "stroke-dashoffset 0.15s linear" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          <span className="text-3xl font-semibold" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>{pct}%</span>
        </div>
        <Activity
          className="absolute -top-2 -right-2 w-8 h-8 p-1.5 rounded-full"
          style={{ background: BRAND.secondary, color: BRAND.accent, animation: "pulseHeart 1.2s ease-in-out infinite" }}
        />
      </div>

      <p className="text-lg font-medium mb-2" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>
        Analyzing {businessName || "your business"}
      </p>
      <p className="text-sm transition-opacity duration-300" style={{ color: BRAND.accent, minHeight: 20 }}>
        {LOADING_MESSAGES[msgIndex]}
      </p>

      <div className="w-full max-w-xs h-1.5 rounded-full overflow-hidden mt-8" style={{ background: t.surfaceStrong }}>
        <div className="h-full rounded-full" style={{ width: `${progress}%`, background: `linear-gradient(90deg, ${BRAND.primary}, ${BRAND.accent})`, transition: "width 0.15s linear" }} />
      </div>
    </section>
  );
}

/* ============================================================
   RESULTS DASHBOARD
   ============================================================ */
function ScoreRing({ overall, status, t }) {
  const statusColor = { Excellent: BRAND.success, Good: BRAND.accent, Average: BRAND.warning, Poor: BRAND.danger }[status];
  const circumference = 2 * Math.PI * 54;
  const [dash, setDash] = useState(circumference);
  useEffect(() => {
    const timer = setTimeout(() => setDash(circumference * (1 - overall / 100)), 200);
    return () => clearTimeout(timer);
  }, [overall, circumference]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-44 h-44">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke={t.surfaceStrong} strokeWidth="10" />
          <circle
            cx="60" cy="60" r="54" fill="none" stroke={statusColor} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={dash}
            style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(0.22,1,0.36,1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-semibold" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>
            <AnimatedCounter value={overall} />
          </span>
          <span className="text-xs" style={{ color: t.textMuted }}>out of 100</span>
        </div>
      </div>
      <div className="mt-4">
        <Badge tone={status === "Excellent" ? "success" : status === "Good" ? "accent" : status === "Average" ? "warning" : "danger"} t={t}>
          <Award className="w-3.5 h-3.5" /> {status}
        </Badge>
      </div>
    </div>
  );
}

function CategoryCard({ catKey, score, reason, checkList, t }) {
  const meta = CATEGORY_META[catKey];
  const Icon = meta.icon;
  return (
    <GlassCard t={t} className="p-5 sm:p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${meta.color}22` }}>
            <Icon className="w-4.5 h-4.5" style={{ color: meta.color }} />
          </div>
          <h3 className="font-semibold" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>{meta.label}</h3>
        </div>
        <span className="text-lg font-semibold" style={{ color: meta.color }}>{score.toFixed(1)}<span className="text-xs font-normal" style={{ color: t.textMuted }}>/10</span></span>
      </div>
      <ProgressBar value={score} color={meta.color} t={t} />
      <p className="text-sm mt-3 leading-relaxed" style={{ color: t.textMuted }}>{reason}</p>
      {checkList && (
        <ul className="mt-4 space-y-1.5">
          {checkList.map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-sm" style={{ color: c.pass ? t.text : t.textMuted }}>
              {c.pass ? <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: BRAND.success }} /> : <XCircle className="w-4 h-4 shrink-0" style={{ color: BRAND.danger }} />}
              {c.label}
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}

function ImpactBadge({ impact, t }) {
  const tone = impact === "High" ? "danger" : impact === "Medium" ? "warning" : "accent";
  return <Badge tone={tone} t={t}>{impact} impact</Badge>;
}

function RecommendationsList({ recommendations, t }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {recommendations.map((r, i) => {
        const Icon = r.Icon;
        return (
          <GlassCard key={r.id} t={t} className="p-5 flex gap-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${BRAND.primary}1F` }}>
              <Icon className="w-5 h-5" style={{ color: BRAND.accent }} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium" style={{ color: t.textFaint }}>#{i + 1}</span>
                <h4 className="font-semibold text-sm" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>{r.title}</h4>
              </div>
              <p className="text-sm mt-1.5 leading-relaxed" style={{ color: t.textMuted }}>{r.description}</p>
              <div className="mt-2.5"><ImpactBadge impact={r.impact} t={t} /></div>
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}

function OpportunityScore({ current, potential, t }) {
  return (
    <GlassCard t={t} className="p-6 sm:p-8 text-center">
      <h3 className="text-sm uppercase tracking-wide mb-4" style={{ color: t.textMuted, fontFamily: "Poppins, sans-serif" }}>Opportunity score</h3>
      <div className="flex items-center justify-center gap-4 sm:gap-6">
        <div>
          <p className="text-4xl font-semibold" style={{ color: t.textMuted, fontFamily: "Poppins, sans-serif" }}><AnimatedCounter value={current} /></p>
          <p className="text-xs mt-1" style={{ color: t.textFaint }}>Current</p>
        </div>
        <ArrowRight className="w-7 h-7 shrink-0" style={{ color: BRAND.accent, animation: "arrowNudge 1.6s ease-in-out infinite" }} />
        <div>
          <p className="text-4xl font-semibold" style={{ background: `linear-gradient(90deg, ${BRAND.primary}, ${BRAND.success})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", fontFamily: "Poppins, sans-serif" }}>
            <AnimatedCounter value={potential} />
          </p>
          <p className="text-xs mt-1" style={{ color: t.textFaint }}>Potential</p>
        </div>
      </div>
      <p className="text-sm mt-5" style={{ color: t.textMuted }}>
        Acting on the recommendations below could lift your score by up to <span style={{ color: BRAND.success, fontWeight: 600 }}>{potential - current} points</span>.
      </p>
    </GlassCard>
  );
}

function ChartsSection({ scores, industryAvg, t }) {
  const radarData = CATEGORY_ORDER.map((c) => ({ subject: CATEGORY_META[c].label, You: scores[c], Industry: industryAvg[c] }));
  const barData = CATEGORY_ORDER.map((c) => ({ name: CATEGORY_META[c].label, You: scores[c], Industry: industryAvg[c] }));
  const gridColor = t.border;
  const tickColor = t.textMuted;

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <GlassCard t={t} className="p-5 sm:p-6" hoverable={false}>
        <h3 className="font-semibold mb-4" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>Score breakdown</h3>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <RadarChart data={radarData} outerRadius="72%">
              <PolarGrid stroke={gridColor} />
              <PolarAngleAxis dataKey="subject" tick={{ fill: tickColor, fontSize: 11 }} />
              <PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fill: tickColor, fontSize: 9 }} axisLine={false} />
              <Radar name="You" dataKey="You" stroke={BRAND.accent} fill={BRAND.accent} fillOpacity={0.35} />
              <Radar name="Industry avg" dataKey="Industry" stroke={t.textFaint} fill={t.textFaint} fillOpacity={0.12} />
              <Legend wrapperStyle={{ fontSize: 12, color: tickColor }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <GlassCard t={t} className="p-5 sm:p-6" hoverable={false}>
        <h3 className="font-semibold mb-4" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>You vs industry average</h3>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={barData} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis domain={[0, 10]} tick={{ fill: tickColor, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: BRAND.secondary, border: `1px solid ${t.border}`, borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, color: tickColor }} />
              <Bar dataKey="You" fill={BRAND.primary} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Industry" fill={t.borderStrong} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </div>
  );
}

function NextSteps({ nextSteps, t }) {
  const columns = [
    { label: "Immediate", items: nextSteps.immediate, color: BRAND.danger },
    { label: "Next 30 days", items: nextSteps.next30, color: BRAND.warning },
    { label: "Next 90 days", items: nextSteps.next90, color: BRAND.accent },
  ];
  return (
    <div className="grid sm:grid-cols-3 gap-4">
      {columns.map((col) => (
        <GlassCard key={col.label} t={t} className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2 h-2 rounded-full" style={{ background: col.color }} />
            <h4 className="font-semibold text-sm" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>{col.label}</h4>
          </div>
          <ul className="space-y-2.5">
            {col.items.length === 0 && <li className="text-sm" style={{ color: t.textFaint }}>Nothing queued here.</li>}
            {col.items.map((it) => (
              <li key={it.id} className="text-sm flex items-start gap-2" style={{ color: t.textMuted }}>
                <span className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ background: col.color }} />
                {it.title}
              </li>
            ))}
          </ul>
        </GlassCard>
      ))}
    </div>
  );
}

const FAQ_ITEMS = [
  { q: "What is a Digital Health Score?", a: "It's a single number, out of 100, that summarizes how well your business performs online across six areas: website, branding, SEO, social media, performance and trust." },
  { q: "How is this score calculated?", a: "We analyze your website, social presence and public business signals against best-practice checklists in each category, then weight the results into category scores and one overall score." },
  { q: "How accurate is this report?", a: "This MVP report uses representative scoring logic to give a directional view of your digital presence. For a full technical audit, book a consultation with our team." },
  { q: "Is it free?", a: "Yes. Running your Digital Health Check is completely free, with no signup required." },
];

function FAQSection({ t }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="max-w-2xl mx-auto space-y-3">
      {FAQ_ITEMS.map((item, i) => (
        <GlassCard key={item.q} t={t} hoverable={false} className="overflow-hidden">
          <button
            onClick={() => setOpen(open === i ? -1 : i)}
            className="w-full flex items-center justify-between px-5 py-4 text-left"
          >
            <span className="font-medium text-sm sm:text-base" style={{ color: t.text }}>{item.q}</span>
            <ChevronDown className="w-4 h-4 shrink-0 transition-transform duration-300" style={{ color: t.textMuted, transform: open === i ? "rotate(180deg)" : "rotate(0)" }} />
          </button>
          <div style={{ maxHeight: open === i ? 200 : 0, overflow: "hidden", transition: "max-height 0.3s ease" }}>
            <p className="px-5 pb-4 text-sm leading-relaxed" style={{ color: t.textMuted }}>{item.a}</p>
          </div>
        </GlassCard>
      ))}
    </div>
  );
}

function ActionBar({ t, report, onReset }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = `${report.form.businessName} — Digital Health Score: ${report.overall}/100 (${report.status})\n\n${report.summary}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {}
  };

  const handleShare = async () => {
    const text = `${report.form.businessName} scored ${report.overall}/100 on their Digital Health Check.`;
    if (navigator.share) {
      try { await navigator.share({ title: "Digital Health Check", text }); } catch (e) {}
    } else {
      handleCopy();
    }
  };

  const btnStyle = { background: t.surfaceStrong, border: `1px solid ${t.border}`, color: t.text };

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <button onClick={handleCopy} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-80" style={btnStyle}>
        <Copy className="w-4 h-4" /> {copied ? "Copied!" : "Copy report"}
      </button>
      <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-80" style={btnStyle}>
        <Printer className="w-4 h-4" /> Print report
      </button>
      <button onClick={handleShare} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-80" style={btnStyle}>
        <Send className="w-4 h-4" /> Share report
      </button>
      <button onClick={onReset} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition hover:opacity-80" style={{ ...btnStyle, color: BRAND.danger }}>
        <RotateCcw className="w-4 h-4" /> Reset analysis
      </button>
    </div>
  );
}

function ResultsDashboard({ report, t, onReset }) {
  const { form, scores, overall, status, checks, reasons, industryAvg, recommendations, potential, summary, nextSteps } = report;

  return (
    <section className="px-6 pb-24 max-w-6xl mx-auto space-y-10">
      <GlassCard t={t} hoverable={false} className="p-6 sm:p-10">
        <div className="grid sm:grid-cols-[auto_1fr] gap-8 items-center">
          <ScoreRing overall={overall} status={status} t={t} />
          <div>
            <h2 className="text-2xl font-semibold mb-2" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>{form.businessName}</h2>
            <p className="text-sm mb-4" style={{ color: t.textMuted }}>{form.website} {form.city && `• ${form.city}`} • {form.category}</p>
            <p className="leading-relaxed text-sm sm:text-base" style={{ color: t.textMuted }}>{summary}</p>
          </div>
        </div>
      </GlassCard>

      <div>
        <h3 className="text-xl font-semibold mb-5" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>Category scores</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CATEGORY_ORDER.map((cat) => (
            <CategoryCard key={cat} catKey={cat} score={scores[cat]} reason={reasons[cat]} checkList={checks[cat]} t={t} />
          ))}
        </div>
      </div>

      <OpportunityScore current={overall} potential={potential} t={t} />

      <ChartsSection scores={scores} industryAvg={industryAvg} t={t} />

      <div>
        <h3 className="text-xl font-semibold mb-5" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>Top 10 recommendations</h3>
        <RecommendationsList recommendations={recommendations} t={t} />
      </div>

      <div>
        <h3 className="text-xl font-semibold mb-5 text-center" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>What should you fix first?</h3>
        <NextSteps nextSteps={nextSteps} t={t} />
      </div>

      <ActionBar t={t} report={report} onReset={onReset} />
    </section>
  );
}

/* ============================================================
   CTA + FOOTER
   ============================================================ */
function CTASection({ t }) {
  return (
    <section className="px-6 py-20">
      <GlassCard t={t} hoverable={false} className="max-w-4xl mx-auto p-10 sm:p-14 text-center" style={{ background: `linear-gradient(135deg, ${BRAND.primary}22, ${BRAND.accent}11)` }}>
        <h2 className="text-2xl sm:text-3xl font-semibold mb-4" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>
          Ready to improve your digital presence?
        </h2>
        <p className="mb-8" style={{ color: t.textMuted }}>Our team can turn this report into a step-by-step action plan built for your business.</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-white transition hover:scale-105" style={{ background: `linear-gradient(90deg, ${BRAND.primary}, ${BRAND.accent})` }}>
            <PhoneCall className="w-4 h-4" /> Book free consultation
          </button>
          <button className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold transition hover:opacity-80" style={{ background: BRAND.success, color: "#052e16" }}>
            <MessageCircle className="w-4 h-4" /> WhatsApp now
          </button>
          <button className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold transition hover:opacity-80" style={{ background: t.surfaceStrong, border: `1px solid ${t.border}`, color: t.text }}>
            <Quote className="w-4 h-4" /> Get custom quote
          </button>
        </div>
      </GlassCard>
    </section>
  );
}

function Footer({ t }) {
  return (
    <footer className="px-6 py-10" style={{ borderTop: `1px solid ${t.border}` }}>
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${BRAND.primary}, ${BRAND.accent})` }}>
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>TagsInsight IT Solutions</span>
        </div>
        <nav className="flex gap-6 text-sm" style={{ color: t.textMuted }}>
          {["Home", "Services", "Portfolio", "Contact"].map((l) => <a key={l} href="#" className="hover:opacity-80">{l}</a>)}
        </nav>
        <div className="flex gap-3" style={{ color: t.textMuted }}>
          <Instagram className="w-4 h-4" /> <Mail className="w-4 h-4" /> <PhoneCall className="w-4 h-4" />
        </div>
      </div>
    </footer>
  );
}

/* ============================================================
   ROOT APP
   ============================================================ */
export default function TagsInsightApp() {
  const [stage, setStage] = useState("landing");
  const [themeName, setThemeName] = useState("dark");
  const [report, setReport] = useState(null);
  const [pendingForm, setPendingForm] = useState(null);
  const t = THEMES[themeName];
  const formRef = useRef(null);

  const scrollToForm = () => {
    document.getElementById("analysis-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleAnalyze = useCallback((form) => {
    setPendingForm(form);
    setStage("loading");
  }, []);

  const handleLoadingDone = useCallback(() => {
    const r = generateReport(pendingForm);
    setReport(r);
    setStage("results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pendingForm]);

  const handleReset = useCallback(() => {
    setReport(null);
    setPendingForm(null);
    setStage("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div style={{ background: t.pageBg, minHeight: "100%", fontFamily: "Inter, sans-serif", transition: "background 0.4s ease" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap');
        @keyframes ekgDraw { 0% { stroke-dashoffset: 620; } 55% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -620; } }
        @keyframes pulseHeart { 0%,100% { transform: scale(1); } 50% { transform: scale(1.15); } }
        @keyframes arrowNudge { 0%,100% { transform: translateX(0); } 50% { transform: translateX(6px); } }
        * { box-sizing: border-box; }
        ::selection { background: ${BRAND.accent}55; }
      `}</style>

      <div className="fixed top-4 right-4 z-50">
        <button
          onClick={() => setThemeName((n) => (n === "dark" ? "light" : "dark"))}
          className="w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-xl transition hover:scale-105"
          style={{ background: t.surfaceStrong, border: `1px solid ${t.border}`, color: t.text }}
          aria-label="Toggle theme"
        >
          {themeName === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {stage === "landing" && (
        <>
          <Hero t={t} onStart={scrollToForm} />
          <AnalysisForm t={t} onAnalyze={handleAnalyze} />
          <CTASection t={t} />
          <section className="px-6 pb-16">
            <h3 className="text-xl font-semibold mb-6 text-center" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>Frequently asked questions</h3>
            <FAQSection t={t} />
          </section>
          <Footer t={t} />
        </>
      )}

      {stage === "loading" && (
        <LoadingScreen t={t} businessName={pendingForm?.businessName} onDone={handleLoadingDone} />
      )}

      {stage === "results" && report && (
        <>
          <div className="pt-16" />
          <ResultsDashboard report={report} t={t} onReset={handleReset} />
          <CTASection t={t} />
          <section className="px-6 pb-16">
            <h3 className="text-xl font-semibold mb-6 text-center" style={{ color: t.text, fontFamily: "Poppins, sans-serif" }}>Frequently asked questions</h3>
            <FAQSection t={t} />
          </section>
          <Footer t={t} />
        </>
      )}
    </div>
  );
}
