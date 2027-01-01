"use client";

import { useId, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowRight, BadgeCheck, Check, ChevronDown, FlaskConical, Gauge, Loader2, Lock, MessageSquarePlus, ScrollText, Trophy, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/shared/CountryFlag";

/**
 * CK Labs: a waitlist page for the experimental challenge programme, before
 * the first drop. Experiments are shown locked, with no rules or prices.
 *
 * Theme: matches the homepage (.home-purple-theme in globals.css): navy with a
 * violet glow, heavy Jakarta headings, purple labels and icons, gold buttons.
 * Keep the --l-* values below in step with the --home-* ones there.
 */

type FormState = { status: "idle" | "sending" | "done" | "error"; message?: string; duplicate?: boolean };

function WaitlistForm({ source }: { source: string }) {
  const locale = useLocale();
  const id = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<FormState>({ status: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.status === "sending") return;
    setState({ status: "sending" });
    const website = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
    try {
      const res = await fetch("/api/labs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale, source, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setState({ status: "done", duplicate: Boolean(data.duplicate) });
    } catch (error) {
      setState({ status: "error", message: (error as Error).message });
    }
  }

  if (state.status === "done") {
    return (
      <div role="status" className="l-card l-pop flex items-center gap-4 px-5 py-4 text-left">
        <span className="l-icon shrink-0">
          <Check size={18} aria-hidden />
        </span>
        <div>
          <p className="font-bold">{state.duplicate ? "You're already on the list." : "You're on the list."}</p>
          <p className="l-muted text-sm">We'll email you before the first CK Labs drop opens.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="w-full">
      <div className="l-field flex flex-col gap-2 p-2 sm:flex-row sm:items-center">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${id}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state.status === "error") setState({ status: "idle" });
          }}
          placeholder="Enter your email address"
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? `${id}-err` : undefined}
          className="h-12 w-full min-w-0 bg-transparent px-5 text-base focus:outline-none"
        />
        {/* Honeypot: hidden from people, filled by bots. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <button type="submit" disabled={state.status === "sending"} className="l-btn brand-gradient-btn group">
          {state.status === "sending" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : null}
          {state.status === "sending" ? "Joining..." : "Join the waitlist"}
          {state.status !== "sending" && (
            <ArrowRight size={17} aria-hidden className="transition-transform duration-200 group-hover:translate-x-1" />
          )}
        </button>
      </div>
      {state.status === "error" && (
        <p id={`${id}-err`} role="alert" className="l-error mt-3 text-center text-sm">
          {state.message}
        </p>
      )}
      <p className="l-muted mt-4 text-center text-[13px]">
        Free to join. Only CK Labs news, and you can unsubscribe at any time.
      </p>
    </form>
  );
}

const EXPERIMENTS = [
  { id: "LAB-001", icon: Gauge, kind: "Evaluation experiment", status: "In testing", teaser: "A challenge built around the rule traders ask us about most." },
  { id: "LAB-002", icon: Trophy, kind: "Reward experiment", status: "Locked", teaser: "A different rhythm for performance rewards on simulated accounts." },
  { id: "LAB-003", icon: Lock, kind: "Classified", status: "Classified", teaser: "Not announced yet. Waitlist members hear about it first." },
];

const STEPS = [
  { n: "01", title: "Drop", text: "A new challenge model opens to a limited group, with its full rules published before it opens." },
  { n: "02", title: "Trade", text: "Traders take it on with simulated capital, exactly as they would a standard CK challenge." },
  { n: "03", title: "Measure", text: "We study what worked, what didn't, and what traders told us about it." },
  { n: "04", title: "Keep or retire", text: "The best experiments join the main CK line-up. The rest are retired, and we say why." },
];

const PERKS = [
  { icon: Zap, title: "First access", text: "The waitlist hears about every drop before it's announced anywhere else." },
  { icon: MessageSquarePlus, title: "Shape what we build", text: "Reply to any Labs email with the rule you'd change. The best ideas become experiments." },
  { icon: ScrollText, title: "Rules up front", text: "Each drop's full rules are published before it opens. They apply to that drop only." },
];

const FAQ = [
  {
    q: "What is CK Labs?",
    a: "CK Labs is where we test new challenge models before deciding whether they become part of the standard CK line-up. Each experiment is released as a limited drop with its own rules.",
  },
  {
    q: "When does the first drop open?",
    a: "We haven't announced a date yet. Join the waitlist and we'll email you before the first drop opens.",
  },
  {
    q: "Does joining the waitlist cost anything?",
    a: "No. Joining is free and doesn't commit you to buying anything. Each drop is priced separately when it's announced.",
  },
  {
    q: "Are CK Labs accounts real money?",
    a: "No. Like all CK challenges, Labs experiments are traded on simulated accounts. Performance rewards are paid under each drop's published rules.",
  },
  {
    q: "Will an experiment's rules change after I join it?",
    a: "No. The rules published for a drop stay the same for every account bought in that drop, even if the model is changed or retired later.",
  },
];

export interface TopPayout {
  id: number;
  name: string;
  amount: number;
  currency: string;
  countryCode: string | null;
  countryName: string | null;
}

/** Centred section heading with the homepage's purple label above it. */
function Heading({ id, label, text }: { id: string; label: string; text: string }) {
  return (
    <div className="text-center">
      <p className="l-label mb-3">{label}</p>
      <h2 id={id} className="l-h2">
        {text}
      </h2>
    </div>
  );
}

function PayoutCard({ p }: { p: TopPayout }) {
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency || "USD", minimumFractionDigits: 2 }).format(p.amount);
  return (
    <li className="l-card w-[232px] shrink-0 p-2">
      <div className="l-tile px-4 py-4">
        <span className="l-tag">Paid</span>
        <p className="mt-4 l-figure text-[25px] leading-none tabular-nums">{money}</p>
        <p className="l-muted mt-2.5 flex items-center gap-1.5 text-[13px]">
          <BadgeCheck size={14} aria-hidden className="text-[#A98BFF]" />
          Payout certificate
        </p>
      </div>
      <div className="flex items-center gap-2.5 px-3 pt-3.5 pb-2">
        <CountryFlag code={p.countryCode} name={p.countryName} size={22} />
        <span className="truncate text-[15px] font-semibold">{p.name}</span>
      </div>
    </li>
  );
}

/** Highest published payouts, scrolling without end. Pauses on hover. */
function PayoutsMarquee({ payouts }: { payouts: TopPayout[] }) {
  if (payouts.length < 3) return null;
  // Two copies side by side: the track slides one copy's width, then repeats seamlessly.
  const loop = [...payouts, ...payouts];
  return (
    <section className="l-sec py-16 sm:py-24" aria-labelledby="labs-payouts">
      <div className="px-4 text-center sm:px-6">
        <Heading id="labs-payouts" label="Proof" text="Our biggest payouts so far" />
        <p className="l-muted mx-auto mt-3 max-w-xl text-base">
          Labs is new. The team behind it isn't. These are the largest rewards paid to traders on CK challenges.
        </p>
      </div>
      {/* Focusable because it scrolls by hand when motion is reduced. */}
      <div className="l-marquee mt-6 overflow-hidden" role="group" aria-label="Biggest payouts" tabIndex={0}>
        <ul className="l-track flex w-max gap-4 py-8" style={{ ["--n" as string]: payouts.length }}>
          {loop.map((p, i) => (
            <PayoutCard key={`${p.id}-${i}`} p={p} />
          ))}
        </ul>
        <span className="sr-only">
          {payouts.map((p) => `${p.name}: ${p.currency} ${p.amount.toFixed(2)}`).join(". ")}
        </span>
      </div>
      <div className="mt-2 text-center">
        <Link href="/payouts" className="l-link">
          See every payout certificate <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function LabsPage({ payouts = [] }: { payouts?: TopPayout[] }) {
  return (
    // The copy is English in every locale, so keep it left-to-right on /ar too.
    <div dir="ltr" lang="en" className="labs relative isolate overflow-hidden">
      <style>{LABS_CSS}</style>

      {/* ── Hero ── */}
      <section className="relative isolate overflow-hidden px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
        {/* Same glow layers as the homepage hero */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="fx-aurora-a absolute inset-0" />
          <div className="fx-aurora-b absolute inset-0" />
          <div className="fx-aurora-core absolute inset-0" />
          <div className="fx-aurora-dots absolute inset-0 opacity-40" />
        </div>
        <div className="l-rise mx-auto max-w-4xl text-center">
          <span className="l-app mx-auto">
            <FlaskConical strokeWidth={1.5} aria-hidden />
          </span>
          <p className="l-pill mt-8">
            <span className="size-2 rounded-full bg-[#894CEF] shadow-[0_0_8px_#894CEF]" aria-hidden />
            CK Labs · Coming soon
          </p>
          <h1 className="l-h1 mt-5">
            The next challenge
            <br />
            is being built here.
          </h1>
          <p className="l-muted mx-auto mt-5 max-w-2xl text-base text-balance leading-relaxed font-medium sm:text-lg">
            New challenge models, tested in limited drops. Be first to hear when one opens.
          </p>
          <div className="mx-auto mt-9 max-w-xl">
            <WaitlistForm source="hero" />
          </div>
        </div>
      </section>

      {/* ── Locked experiments ── */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-24" aria-labelledby="labs-exp">
        <div className="l-reveal mx-auto max-w-5xl">
          <div className="l-panel p-3 sm:p-4">
            <div className="flex items-center justify-between px-2 pt-1 pb-4 sm:px-3">
              <span className="flex items-center gap-2.5 text-[15px] font-bold">
                <FlaskConical size={18} aria-hidden className="text-[#A98BFF]" />
                CK Labs
              </span>
              <span className="l-muted text-sm">Coming soon</span>
            </div>
            <div className="l-tile grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_260px] md:items-stretch">
              <div className="self-center">
                <p className="l-label mb-3">In the lab</p>
                <h2 id="labs-exp" className="l-h2">
                  Experiments in progress
                </h2>
                <p className="l-muted mt-4 max-w-md text-base leading-relaxed">
                  Three models are being tested now. Their rules stay locked until each one is ready to drop.
                </p>
              </div>
              <div className="l-dark flex min-h-[180px] flex-col justify-between p-6">
                <p className="l-figure text-2xl leading-tight">
                  Rules unlock
                  <br />
                  at launch
                </p>
                <div className="space-y-2.5" aria-hidden>
                  <span className="l-bar w-4/5" />
                  <span className="l-bar w-3/5" />
                </div>
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 md:grid-cols-3">
              {EXPERIMENTS.map(({ id, icon: Icon, kind, status, teaser }) => (
                <article key={id} className="l-tile p-6">
                  <div className="flex items-start justify-between">
                    <span className="l-icon">
                      <Icon size={18} strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="l-tag">{status}</span>
                  </div>
                  <p className="l-label mt-6">{id}</p>
                  <h3 className="mt-1.5 text-xl font-extrabold">{kind}</h3>
                  <p className="l-muted mt-2 text-[15px] leading-relaxed">{teaser}</p>
                  {/* Blank spec lines: the rules stay hidden until the drop is announced. */}
                  <div className="mt-6 space-y-2.5" aria-hidden>
                    <span className="l-bar w-4/5" />
                    <span className="l-bar w-3/5" />
                    <span className="l-bar w-3/4" />
                  </div>
                  <p className="sr-only">Rules and pricing are locked until this experiment is announced.</p>
                </article>
              ))}
            </div>
          </div>
          <div className="l-card mt-3 px-6 py-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Experiments in the lab</span>
              <span className="l-figure text-3xl leading-none">{EXPERIMENTS.length}</span>
            </div>
            <div className="mt-4 flex gap-2" aria-hidden>
              {EXPERIMENTS.map((e) => (
                <span key={e.id} className="l-seg" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="l-sec px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="labs-how">
        <div className="l-reveal mx-auto max-w-3xl">
          <Heading id="labs-how" label="Process" text="How CK Labs works" />
          <div className="l-card mt-12 px-6 py-2 sm:px-9 sm:py-4">
            <p className="l-rule flex items-center gap-2.5 py-5 text-sm font-semibold">
              <FlaskConical size={16} aria-hidden className="text-[#A98BFF]" /> From drop to decision
            </p>
            <ol>
              {STEPS.map((s) => (
                <li key={s.n} className="l-rule grid grid-cols-[44px_1fr] py-6 sm:grid-cols-[72px_1fr]">
                  <span className="l-num" aria-hidden>
                    {s.n}
                  </span>
                  <div>
                    <h3 className="text-lg font-bold">{s.title}</h3>
                    <p className="l-muted mt-1.5 text-[15px] leading-relaxed">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Why join ── */}
      <section className="l-sec px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="labs-why">
        <div className="l-reveal mx-auto max-w-5xl">
          <Heading id="labs-why" label="Benefits" text="Why join the waitlist" />
          <div className="l-card mt-12 grid gap-3 p-3 sm:gap-4 sm:p-4 md:grid-cols-3">
            {PERKS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="l-tile p-6 sm:p-7">
                <span className="l-icon">
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-6 text-xl font-extrabold">{title}</h3>
                <p className="l-muted mt-2 text-[15px] leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="l-sec px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="labs-faq">
        <div className="l-reveal mx-auto max-w-3xl">
          <Heading id="labs-faq" label="FAQ" text="Good questions" />
          <div className="mt-12 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="l-card l-faq group px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown size={17} aria-hidden className="l-muted shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="l-muted pb-5 text-sm leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <PayoutsMarquee payouts={payouts} />

      {/* ── Final CTA ── */}
      <section className="l-sec px-4 pt-16 pb-20 sm:px-6 sm:pt-24" aria-labelledby="labs-join">
        <div className="l-reveal l-panel mx-auto max-w-2xl px-5 py-12 text-center sm:px-14 sm:py-16">
          <span className="l-app l-app-sm mx-auto">
            <FlaskConical strokeWidth={1.5} aria-hidden />
          </span>
          <div className="mt-8">
            <Heading id="labs-join" label="Be first" text={"Get early access to CK\u00a0Labs"} />
          </div>
          <div className="mt-9">
            <WaitlistForm source="footer" />
          </div>
        </div>
        <p className="l-muted mx-auto mt-12 max-w-3xl text-center text-xs leading-relaxed">
          CK Labs experiments are evaluations on simulated accounts and do not involve trading real money. Each drop has
          its own rules, published before it opens, and may be limited in number or time. Experiments may be changed,
          paused or retired, and a drop is not guaranteed to return. Payouts shown are performance rewards paid on standard
          CK challenges, not Labs drops, and past rewards do not guarantee future results. Nothing on this page is
          investment advice.
        </p>
      </section>
    </div>
  );
}

const LABS_CSS = `
.labs{--l-bg:#030A1C;--l-section:#070B1D;--l-surface:#0B1328;--l-raised:#121D37;--l-text:#F8FAFC;--l-muted:#AEB8CB;--l-border:#26324A;background:var(--l-bg);color:var(--l-text)}
.labs :is(h1,h2,h3,.l-figure){font-family:var(--font-jakarta),var(--font-inter),sans-serif;letter-spacing:-.025em;text-wrap:balance}
.l-h1{font-weight:900;font-size:clamp(31px,5.2vw,60px);line-height:1.08;text-transform:uppercase}
.l-h2{font-weight:800;font-size:clamp(30px,3.4vw,40px);line-height:1.1}
.l-figure{font-weight:800}
.l-muted{color:var(--l-muted)}
.l-label{font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#A98BFF}
.l-pill{display:inline-flex;align-items:center;gap:8px;padding:5px 13px;border:1px solid rgba(255,255,255,.1);border-radius:999px;background:rgba(255,255,255,.04);font-size:12px;font-weight:900;letter-spacing:.2em;text-transform:uppercase;color:#999BA3}
.l-sec{border-top:1px solid rgba(139,92,246,.16);background:radial-gradient(circle at 82% 10%,rgba(124,58,237,.14),transparent 34%),linear-gradient(180deg,var(--l-section),var(--l-bg))}
.l-panel{border:1px solid rgba(139,92,246,.28);border-radius:24px;background:radial-gradient(circle at 24% 42%,rgba(124,58,237,.16),transparent 38%),linear-gradient(145deg,var(--l-raised),var(--l-surface) 52%,#070B1D);box-shadow:0 30px 80px -38px rgba(124,58,237,.6)}
.l-card{border:1px solid var(--l-border);border-radius:16px;background:var(--l-surface)}
.l-tile{border:1px solid rgba(255,255,255,.1);border-radius:16px;background:linear-gradient(180deg,#16171D,#0D0E12)}
.l-dark{border:1px solid rgba(139,92,246,.4);border-radius:16px;background:rgba(124,58,237,.2)}
.l-rule:not(:last-child){border-bottom:1px solid rgba(255,255,255,.08)}
.l-num{padding-top:5px;font-family:var(--font-mono),ui-monospace,monospace;font-size:14px;font-weight:700;line-height:1.3;color:#A98BFF}
.l-tag{display:inline-block;padding:4px 10px;border:1px solid rgba(137,76,239,.35);border-radius:999px;background:rgba(137,76,239,.14);font-size:11px;font-weight:700;line-height:1.3;letter-spacing:.06em;text-transform:uppercase;color:#CDBBFF}
.l-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:rgba(137,76,239,.16);color:#A98BFF}
.l-bar{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.14)}
.l-seg{flex:1;height:8px;border-radius:4px;background:linear-gradient(90deg,#703AD7,#894CEF)}
.l-app{display:grid;place-items:center;width:112px;height:112px;border-radius:28px;background:linear-gradient(135deg,#894CEF,#703AD7 55%,#3B1C7A);color:#fff;box-shadow:0 0 70px rgba(139,76,239,.5),inset 0 1px 0 rgba(255,255,255,.3)}
.l-app svg{width:54px;height:54px}
.l-app-sm{width:76px;height:76px;border-radius:20px}
.l-app-sm svg{width:36px;height:36px}
.l-field{border:1px solid rgba(255,255,255,.14);border-radius:18px;background:rgba(8,14,36,.85);transition:border-color .2s,box-shadow .2s}
.l-field:focus-within{border-color:#894CEF;box-shadow:0 0 0 3px rgba(137,76,239,.25)}
.labs input{color:var(--l-text)}
.labs input::placeholder{color:#8B93A7;opacity:1}
.l-btn{gap:8px;height:48px;padding:0 24px;flex-shrink:0;border-radius:12px;font-size:15px}
.l-btn:disabled{opacity:.8}
.l-link{display:inline-flex;align-items:center;gap:6px;border-radius:4px;font-size:15px;font-weight:700;text-underline-offset:4px}
.l-link:hover{color:#A98BFF;text-decoration:underline}
.l-faq{transition:border-color .2s}
.l-faq:hover{border-color:rgba(137,76,239,.45)}
.l-error{color:#FCA5A5}
.labs :is(a,button,summary,.l-marquee):focus-visible{outline:2px solid #A78BFA;outline-offset:3px}
.l-rise{animation:l-rise .7s both cubic-bezier(.22,1,.36,1)}
.l-pop{animation:l-rise .45s both}
@keyframes l-rise{from{opacity:0;transform:translateY(16px)}}
@supports (animation-timeline:view()){.l-reveal{animation:l-reveal linear both;animation-timeline:view();animation-range:entry 0% entry 220px}}
@keyframes l-reveal{from{opacity:.2;transform:translateY(36px)}}
.l-marquee{mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent)}
.l-track{animation:l-marquee calc(var(--n) * 3.2s) linear infinite}
.l-marquee:hover .l-track{animation-play-state:paused}
@keyframes l-marquee{to{transform:translateX(calc(-50% - .5rem))}}
@media (prefers-reduced-motion:reduce){.l-marquee{overflow-x:auto}.labs *{animation:none!important;transition:none!important}}
`;
