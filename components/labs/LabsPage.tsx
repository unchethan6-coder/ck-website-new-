"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Instrument_Serif } from "next/font/google";
import { useLocale } from "next-intl";
import { ArrowRight, BadgeCheck, Check, FlaskConical, Gauge, Loader2, Lock, MessageSquarePlus, ScrollText, Trophy, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/shared/CountryFlag";

/**
 * CK Labs: a waitlist page for the experimental challenge programme, before
 * the first drop. Experiments are shown locked, with no rules or prices.
 *
 * Colour rule: brand purple (--l-accent) is only for things people can click: buttons,
 * links, FAQ toggles and focus rings. Everything else is black, white or grey,
 * so the eye goes headline, one line, button. Flags and form errors are exempt.
 *
 * Styles live in LABS_CSS under .l-* names rather than utilities such as
 * bg-white, because globals.css remaps those to the site's dark theme.
 */

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-labs-serif", display: "swap" });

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
          <p className="font-medium">{state.duplicate ? "You're already on the list." : "You're on the list."}</p>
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
        <button type="submit" disabled={state.status === "sending"} data-eye="button" className="l-btn">
          {state.status === "sending" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : null}
          {state.status === "sending" ? "Joining..." : "Join the waitlist"}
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

/** Thin sans heading that ends in one slanted serif phrase. */
function Heading({ id, text, accent }: { id: string; text: string; accent: string }) {
  return (
    <h2 id={id} className="l-h2 text-center">
      {text} <em>{accent}</em>
    </h2>
  );
}

/** Headline words that blur into place one after another. */
function Words({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(" ").map((w, i) => (
    <span key={i}>
      <span className="l-word" style={{ animationDelay: `${(from + i) * 110}ms` }}>
        {w}
      </span>{" "}
    </span>
  ));
}

/**
 * A small eye marker that travels once from headline to line to button along a
 * dotted path, then fades. Decorative: skipped on phones and reduced motion.
 */
function EyePath({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const marker = useRef<HTMLSpanElement>(null);
  const path = useRef<SVGPolylineElement>(null);

  useEffect(() => {
    const box = root.current;
    const dot = marker.current;
    const line = path.current;
    if (!box || !dot || !line) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 767px)").matches) return;

    let frame = 0;
    const timer = window.setTimeout(() => {
      const base = box.getBoundingClientRect();
      const stops = ["headline", "line", "button"].flatMap((name) => {
        const r = box.querySelector(`[data-eye="${name}"]`)?.getBoundingClientRect();
        if (!r) return [];
        // Stop beside text, and just below the button so its label stays clear.
        return name === "button"
          ? [{ x: r.left + r.width / 2 - base.left, y: r.bottom - base.top + 26 }]
          : [{ x: r.left - base.left - 30, y: r.top + r.height / 2 - base.top }];
      });
      if (stops.length < 3) return;
      const points = [{ x: stops[0].x - 90, y: stops[0].y - 80 }, ...stops];
      const MOVE = 650;
      const HOLD = 550;
      const start = performance.now();
      const tick = (now: number) => {
        // A frame's timestamp can be slightly earlier than start.
        const t = Math.max(now - start, 0);
        const leg = Math.min(Math.floor(t / (MOVE + HOLD)), points.length - 2);
        const k = Math.min((t - leg * (MOVE + HOLD)) / MOVE, 1);
        const e = 1 - Math.pow(1 - k, 3);
        const a = points[leg];
        const b = points[leg + 1];
        const x = a.x + (b.x - a.x) * e;
        const y = a.y + (b.y - a.y) * e;
        dot.style.transform = `translate(${x}px, ${y}px)`;
        line.setAttribute("points", `${a.x},${a.y} ${x},${y}`);
        const done = t > (MOVE + HOLD) * (points.length - 1) + 500;
        dot.style.opacity = line.style.opacity = done ? "0" : "1";
        if (!done) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, 1500);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [root]);

  return (
    <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden>
      <svg className="absolute inset-0 size-full overflow-visible">
        <polyline ref={path} className="l-path" />
      </svg>
      <span ref={marker} className="l-eye" />
    </div>
  );
}

function PayoutCard({ p }: { p: TopPayout }) {
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency || "USD", minimumFractionDigits: 2 }).format(p.amount);
  return (
    <li className="l-card w-[232px] shrink-0 p-2">
      <div className="l-tile px-4 py-4">
        <span className="l-tag">Paid</span>
        <p className="mt-4 text-[28px] leading-none font-light tracking-tight tabular-nums">{money}</p>
        <p className="l-muted mt-2.5 flex items-center gap-1.5 text-[13px]">
          <BadgeCheck size={14} aria-hidden />
          Payout certificate
        </p>
      </div>
      <div className="flex items-center gap-2.5 px-3 pt-3.5 pb-2">
        <CountryFlag code={p.countryCode} name={p.countryName} size={22} />
        <span className="truncate text-[15px]">{p.name}</span>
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
    <section className="py-16 sm:py-24" aria-labelledby="labs-payouts">
      <div className="px-4 text-center sm:px-6">
        <Heading id="labs-payouts" text="Our biggest payouts" accent="so far" />
        <p className="l-muted mx-auto mt-4 max-w-xl text-[17px]">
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
  const hero = useRef<HTMLDivElement>(null);
  return (
    // The copy is English in every locale, so keep it left-to-right on /ar too.
    <div dir="ltr" lang="en" className={`labs ${serif.variable} relative isolate overflow-hidden`}>
      <style>{LABS_CSS}</style>

      {/* ── Hero: headline, one line, button ── */}
      <section className="px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
        <div ref={hero} className="relative mx-auto max-w-4xl text-center">
          <div className="l-drop mx-auto w-fit">
            <span className="l-app mx-auto">
              <FlaskConical strokeWidth={1.5} aria-hidden />
            </span>
            <p className="l-caps mt-4">CK Labs · Coming soon</p>
          </div>
          <h1 className="l-h1 mt-8">
            <span data-eye="headline" className="inline-block">
              <Words text="The next challenge" />
            </span>
            <br />
            <em>
              <Words text="is being built here." from={3} />
            </em>
          </h1>
          <p className="l-lead mx-auto mt-6 max-w-2xl">
            <span data-eye="line" className="inline-block">
              New challenge models, tested in limited drops.
            </span>{" "}
            <span className="inline-block">Be first to hear when one opens.</span>
          </p>
          <div className="mx-auto mt-9 max-w-xl">
            <WaitlistForm source="hero" />
          </div>
          <EyePath root={hero} />
        </div>
      </section>

      {/* ── Locked experiments ── */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-24" aria-labelledby="labs-exp">
        <div className="l-reveal mx-auto max-w-5xl">
          <div className="l-card p-3 sm:p-4">
            <div className="flex items-center justify-between px-2 pt-1 pb-4 sm:px-3">
              <span className="flex items-center gap-2.5 text-[17px]">
                <span className="l-logo" aria-hidden />
                CK Labs
              </span>
              <span className="l-muted text-sm">Coming soon</span>
            </div>
            <div className="l-tile grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_260px] md:items-stretch">
              <div className="self-center">
                <h2 id="labs-exp" className="l-h2-left">
                  Experiments <em>in progress</em>
                </h2>
                <p className="l-muted mt-4 max-w-md text-[17px] leading-relaxed">
                  Three models are being tested now. Their rules stay locked until each one is ready to drop.
                </p>
              </div>
              <div className="l-dark flex min-h-[180px] flex-col justify-between p-6">
                <p className="text-2xl leading-tight font-light">
                  Rules unlock
                  <br />
                  at launch
                </p>
                <div className="space-y-2.5" aria-hidden>
                  <span className="l-bar l-bar-dark w-4/5" />
                  <span className="l-bar l-bar-dark w-3/5" />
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
                  <p className="l-caps mt-6">{id}</p>
                  <h3 className="mt-1.5 text-xl">{kind}</h3>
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
          <div className="l-dark l-lift mt-3 px-6 py-5">
            <div className="flex items-center justify-between">
              <span className="l-caps l-caps-dark">Experiments in the lab</span>
              <span className="text-4xl leading-none font-light">{EXPERIMENTS.length}</span>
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
      <section className="px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="labs-how">
        <div className="l-reveal mx-auto max-w-3xl">
          <Heading id="labs-how" text="How CK Labs" accent="works" />
          <div className="l-dark l-lift mt-12 px-6 py-2 sm:px-9 sm:py-4">
            <p className="l-caps l-rule flex items-center gap-2.5 py-5" style={{ color: "#fff" }}>
              <FlaskConical size={15} aria-hidden /> From drop to decision
            </p>
            <ol>
              {STEPS.map((s) => (
                <li key={s.n} className="l-rule grid grid-cols-[44px_1fr] py-6 sm:grid-cols-[72px_1fr]">
                  <span className="l-num" aria-hidden>
                    {s.n}
                  </span>
                  <div>
                    <h3 className="l-caps l-caps-dark">{s.title}</h3>
                    <p className="mt-2 text-xl leading-snug font-light sm:text-2xl">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Why join ── */}
      <section className="px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="labs-why">
        <div className="l-reveal mx-auto max-w-5xl">
          <Heading id="labs-why" text="Why join" accent="the waitlist" />
          <div className="l-card mt-12 grid gap-3 p-3 sm:gap-4 sm:p-4 md:grid-cols-3">
            {PERKS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="l-tile p-6 sm:p-7">
                <span className="l-icon">
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-6 text-xl">{title}</h3>
                <p className="l-muted mt-2 text-[15px] leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="labs-faq">
        <div className="l-reveal mx-auto max-w-3xl">
          <Heading id="labs-faq" text="Good" accent="questions" />
          <div className="l-card mt-12 px-6 sm:px-8">
            {FAQ.map((f) => (
              <details key={f.q} className="l-faq group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[17px] [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="l-plus transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="l-muted pb-6 text-[15px] leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <PayoutsMarquee payouts={payouts} />

      {/* ── Final CTA ── */}
      <section className="px-4 pt-16 pb-20 sm:px-6 sm:pt-24" aria-labelledby="labs-join">
        <div className="l-reveal l-card mx-auto max-w-2xl px-5 py-12 text-center sm:px-14 sm:py-16">
          <span className="l-app l-app-sm mx-auto">
            <FlaskConical strokeWidth={1.5} aria-hidden />
          </span>
          <div className="mt-8">
            <Heading id="labs-join" text="Get early access to" accent={"CK\u00a0Labs"} />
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
.labs{--l-accent:#703AD7;--l-ink:#1A1C1E;--l-muted:#5A5E62;--l-tile:#F3F3F3;--l-dark:#2D3232;color-scheme:light;color:var(--l-ink);font-family:"Helvetica Neue",var(--font-inter),Arial,sans-serif;background:linear-gradient(rgba(26,28,30,.045) 1px,transparent 1px) 50% 0/80px 80px,linear-gradient(90deg,rgba(26,28,30,.045) 1px,transparent 1px) 50% 0/80px 80px,linear-gradient(180deg,#FCFEFB 0,#FCFEFB 480px,#E6E9E6 1500px,#FCFEFB 2300px,#FCFEFB 70%,#E2E5E2 100%)}
.labs :is(h1,h2,h3,.l-lead){text-wrap:balance}
.labs :is(h1,h2,h3){font-family:inherit;font-weight:400;letter-spacing:-.025em}
.labs em{font-family:var(--font-labs-serif),Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.02em;font-size:1.1em}
.labs .l-h1{font-weight:300;font-size:clamp(42px,7.4vw,84px);line-height:1;letter-spacing:-.045em}
.labs :is(.l-h2,.l-h2-left){font-weight:300;font-size:clamp(34px,4.6vw,54px);line-height:1.06;letter-spacing:-.04em}
.l-lead{font-size:clamp(19px,2.2vw,24px);line-height:1.4;letter-spacing:-.015em}
.l-muted{color:var(--l-muted)}
.labs .l-caps{font-size:12px;font-weight:400;letter-spacing:.07em;text-transform:uppercase;color:var(--l-muted)}
.labs .l-caps-dark{color:#B9BFBF}
.l-card{background:#FDFEFD;border-radius:16px;box-shadow:0 0 0 1px rgba(26,28,30,.06),0 22px 50px -14px rgba(26,28,30,.2)}
.l-tile{background:var(--l-tile);border-radius:14px}
.l-dark{background:var(--l-dark);color:#FDFEFD;border-radius:12px}
.l-lift{box-shadow:0 22px 50px -14px rgba(26,28,30,.38)}
.l-rule:not(:last-child){border-bottom:1px solid rgba(255,255,255,.1)}
.l-num{font-size:24px;font-weight:300;line-height:1;color:#8E9696}
.l-tag{display:inline-block;padding:5px 9px;border-radius:4px;background:#FDFEFD;box-shadow:0 2px 8px rgba(26,28,30,.16);font-size:11px;line-height:1.2;letter-spacing:.05em;text-transform:uppercase;color:var(--l-ink)}
.l-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#65686C;color:#fff}
.l-logo{width:26px;height:26px;border-radius:7px;background:var(--l-ink)}
.l-bar{display:block;height:6px;border-radius:3px;background:#D2D3D4}
.l-bar-dark{background:rgba(255,255,255,.35)}
.l-seg{flex:1;height:10px;border-radius:5px;background:#DFE3E3}
.l-app{display:grid;place-items:center;width:128px;height:128px;border-radius:30%;background:linear-gradient(180deg,#31373B,#121517);color:#fff;box-shadow:0 24px 48px -12px rgba(26,28,30,.45),inset 0 1px 0 rgba(255,255,255,.14)}
.l-app svg{width:60px;height:60px}
.l-app-sm{width:84px;height:84px}
.l-app-sm svg{width:40px;height:40px}
.l-field{background:#FDFEFD;border-radius:30px;box-shadow:0 0 0 1px rgba(26,28,30,.14),0 16px 36px -14px rgba(26,28,30,.25);transition:box-shadow .2s}
.l-field:focus-within{box-shadow:0 0 0 2px var(--l-accent),0 16px 36px -14px rgba(26,28,30,.25)}
.labs input{color:var(--l-ink)}
.labs input::placeholder{color:#686C70;opacity:1}
.l-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 26px;flex-shrink:0;border-radius:24px;background:var(--l-accent);color:#fff;font-size:17px;letter-spacing:-.01em;cursor:pointer;transition:background .2s,transform .1s}
.l-btn:hover{background:#5733A0}
.l-btn:active{transform:scale(.98)}
.l-btn:disabled{opacity:.8}
.l-link{display:inline-flex;align-items:center;gap:6px;border-radius:4px;color:var(--l-accent);font-size:17px;text-underline-offset:4px}
.l-link:hover{text-decoration:underline}
.l-plus{display:grid;place-items:center;flex-shrink:0;width:28px;height:28px;border:1px solid var(--l-accent);border-radius:50%;color:var(--l-accent)}
.l-faq:not(:last-child){border-bottom:1px solid rgba(26,28,30,.1)}
.l-error{color:#B3161F}
.labs :is(a,button,summary,.l-marquee):focus-visible{outline:2px solid var(--l-accent);outline-offset:4px}
.l-eye{position:absolute;left:-19px;top:-19px;width:38px;height:38px;border-radius:50%;background:radial-gradient(circle,#1A1C1E 0 4px,#FDFEFD 4.5px);border:2px solid var(--l-ink);box-shadow:0 4px 12px rgba(26,28,30,.25);opacity:0;transition:opacity .4s}
.l-path{fill:none;stroke:var(--l-ink);stroke-width:2;stroke-dasharray:2 6;stroke-linecap:round;opacity:0;transition:opacity .4s}
.l-word{display:inline-block;animation:l-word .6s both cubic-bezier(.2,.7,.2,1)}
.l-drop{animation:l-drop .9s both cubic-bezier(.2,.8,.2,1)}
.l-pop{animation:l-word .45s both}
@keyframes l-word{from{opacity:0;filter:blur(8px);transform:translateY(12px)}}
@keyframes l-drop{from{opacity:0;transform:translateY(18px) rotate(8deg) scale(.8)}}
@supports (animation-timeline:view()){.l-reveal{animation:l-reveal linear both;animation-timeline:view();animation-range:entry 0% entry 220px}}
@keyframes l-reveal{from{opacity:.2;transform:translateY(36px)}}
.l-marquee{mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent)}
.l-track{animation:l-marquee calc(var(--n) * 3.2s) linear infinite}
.l-marquee:hover .l-track{animation-play-state:paused}
@keyframes l-marquee{to{transform:translateX(calc(-50% - .5rem))}}
@media (prefers-reduced-motion:reduce){.l-marquee{overflow-x:auto}.labs *{animation:none!important;transition:none!important}}
`;
