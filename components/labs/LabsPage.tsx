"use client";

import { useId, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowRight, BadgeCheck, Check, FlaskConical, Loader2, Lock, Mail, MessageSquarePlus, ScrollText, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CountryFlag } from "@/components/shared/CountryFlag";

/**
 * CK Labs: a waitlist page for the experimental challenge programme, before
 * the first drop. Experiments are shown locked, with no rules or prices.
 */

type FormState = { status: "idle" | "sending" | "done" | "error"; message?: string; duplicate?: boolean };

function WaitlistForm({ source, compact = false }: { source: string; compact?: boolean }) {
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
      <div
        role="status"
        className="labs-pop flex items-center gap-3 rounded-2xl border border-[#3DF5B0]/40 bg-[#3DF5B0]/[0.07] px-5 py-4 text-left"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#3DF5B0]/15 text-[#3DF5B0]">
          <Check size={18} aria-hidden />
        </span>
        <div>
          <p className="font-semibold text-white">{state.duplicate ? "You're already on the list." : "You're on the list."}</p>
          <p className="text-sm text-white/60">We'll email you before the first CK Labs drop opens.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="w-full">
      <div
        className={`labs-input group flex flex-col gap-2 rounded-2xl border border-white/12 bg-[#0B0F24]/80 p-2 backdrop-blur sm:flex-row sm:items-center ${
          compact ? "" : "sm:p-2.5"
        }`}
      >
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <div className="flex flex-1 items-center gap-3 px-3">
          <Mail size={18} aria-hidden className="shrink-0 text-[#A98BFF]" />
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
            className="h-12 w-full bg-transparent text-[15px] text-white placeholder:text-white/35 focus:outline-none"
          />
        </div>
        {/* Honeypot: hidden from people, filled by bots. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <button
          type="submit"
          disabled={state.status === "sending"}
          className="labs-cta relative inline-flex h-12 shrink-0 items-center justify-center gap-2 overflow-hidden rounded-xl px-6 text-[15px] font-bold text-[#0A0620] transition-transform active:scale-[0.98] disabled:opacity-80"
        >
          {state.status === "sending" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : null}
          {state.status === "sending" ? "Joining..." : "Join the waitlist"}
          {state.status !== "sending" && <ArrowRight size={17} aria-hidden />}
        </button>
      </div>
      {state.status === "error" && (
        <p id={`${id}-err`} role="alert" className="mt-2 pl-2 text-left text-sm text-[#FF8A9B]">
          {state.message}
        </p>
      )}
      <p className="mt-3 pl-2 text-left text-xs text-white/40">
        Free to join. Only CK Labs news, and you can unsubscribe at any time.
      </p>
    </form>
  );
}

const EXPERIMENTS = [
  {
    id: "LAB-001",
    kind: "Evaluation experiment",
    status: "In testing",
    tone: "#A98BFF",
    teaser: "A challenge built around the rule traders ask us about most.",
  },
  {
    id: "LAB-002",
    kind: "Reward experiment",
    status: "Locked",
    tone: "#F5C451",
    teaser: "A different rhythm for performance rewards on simulated accounts.",
  },
  {
    id: "LAB-003",
    kind: "Classified",
    status: "Classified",
    tone: "#3DF5B0",
    teaser: "Not announced yet. Waitlist members hear about it first.",
  },
];

function ExperimentCard({ e, i }: { e: (typeof EXPERIMENTS)[number]; i: number }) {
  return (
    <article
      className="labs-card group relative flex min-h-[340px] snap-center flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.015] p-6 backdrop-blur"
      style={{ ["--tone" as string]: e.tone, animationDelay: `${i * 120}ms` }}
    >
      <div className="labs-card-glow pointer-events-none absolute -top-24 right-[-30%] size-64 rounded-full opacity-40 blur-3xl" />
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs tracking-[0.25em] text-white/55">{e.id}</span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] uppercase"
          style={{ borderColor: `${e.tone}55`, color: e.tone, background: `${e.tone}12` }}
        >
          <span className="labs-blink size-1.5 rounded-full" style={{ background: e.tone }} />
          {e.status}
        </span>
      </div>

      <h3 className="mt-6 text-xl font-bold text-white">{e.kind}</h3>
      <p className="mt-2 text-sm leading-relaxed text-white/60">{e.teaser}</p>

      {/* Redacted spec lines: the rules stay hidden until the drop is announced. */}
      <div className="relative mt-6 flex-1 space-y-3" aria-hidden>
        {[78, 56, 68, 44].map((w, j) => (
          <div key={j} className="flex items-center justify-between gap-4">
            <span className="h-2.5 rounded-full bg-white/10" style={{ width: `${28 + j * 6}%` }} />
            <span className="labs-redact h-2.5 rounded-full" style={{ width: `${w - 30}%` }} />
          </div>
        ))}
        <div className="absolute inset-0 grid place-items-center">
          <span className="labs-lock grid size-14 place-items-center rounded-2xl border border-white/15 bg-[#0A0D20]/85 shadow-[0_0_40px_-6px_var(--tone)]">
            <Lock size={22} style={{ color: e.tone }} />
          </span>
        </div>
      </div>
      <p className="sr-only">Rules and pricing are locked until this experiment is announced.</p>

      <p className="mt-6 border-t border-white/[0.08] pt-4 font-mono text-[11px] tracking-[0.18em] text-white/40 uppercase">
        Rules unlock at launch
      </p>
    </article>
  );
}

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

function PayoutCard({ p }: { p: TopPayout }) {
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency || "USD", minimumFractionDigits: 2 }).format(p.amount);
  return (
    <li className="w-[220px] shrink-0 rounded-[22px] border border-white/[0.07] bg-[#15161C] p-2 sm:w-[236px]">
      <div className="rounded-2xl border border-white/[0.06] bg-[#1B1C23] px-4 py-3.5">
        <span className="inline-block rounded-md bg-gradient-to-r from-[#1E9E5A] to-[#3B4BDB] px-2 py-0.5 text-[11px] font-bold tracking-wide text-white">
          PAID
        </span>
        <p className="mt-2.5 text-[22px] font-extrabold tabular-nums tracking-tight text-white">{money}</p>
        <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-white/55">
          <BadgeCheck size={13} aria-hidden className="text-[#3DF5B0]" />
          Verified certificate
        </p>
      </div>
      <div className="flex items-center gap-2.5 px-3 pt-3.5 pb-2">
        <CountryFlag code={p.countryCode} name={p.countryName} size={22} />
        <span className="truncate text-[15px] font-semibold text-white">{p.name}</span>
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
    <section className="relative py-20" aria-labelledby="labs-payouts">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <p className="font-mono text-[11px] tracking-[0.3em] text-[#3DF5B0] uppercase">Proof, not promises</p>
        <h2 id="labs-payouts" className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-[44px]">
          Our biggest payouts so far
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-white/60">
          Labs is new. The team behind it isn't. These are the largest rewards paid to traders on CK challenges.
        </p>
      </div>
      <div className="labs-marquee relative mt-12 overflow-hidden">
        <ul className="labs-track flex w-max gap-4" style={{ ["--n" as string]: payouts.length }}>
          {loop.map((p, i) => (
            <PayoutCard key={`${p.id}-${i}`} p={p} />
          ))}
        </ul>
        <span className="sr-only">
          {payouts.map((p) => `${p.name}: ${p.currency} ${p.amount.toFixed(2)}`).join(". ")}
        </span>
      </div>
      <div className="mt-8 text-center">
        <Link
          href="/payouts"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#CDBBFF] hover:text-white"
        >
          See every payout certificate <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function LabsPage({ payouts = [] }: { payouts?: TopPayout[] }) {
  return (
    <div className="labs relative isolate overflow-hidden bg-[#04060F] text-white">
      <style>{LABS_CSS}</style>

      {/* ── Hero ── */}
      <section className="relative px-4 pt-16 pb-24 sm:px-6 sm:pt-24 lg:pt-28">
        <div className="labs-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />
        <div className="labs-aurora pointer-events-none absolute left-1/2 top-[-260px] -z-10 h-[620px] w-[1100px] -translate-x-1/2" aria-hidden />
        <div className="labs-scan pointer-events-none absolute inset-x-0 top-0 -z-10 h-40" aria-hidden />

        <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="labs-rise text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#A98BFF]/30 bg-[#A98BFF]/[0.08] px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.28em] text-[#CDBBFF] uppercase">
              <FlaskConical size={14} aria-hidden />
              CK Labs · Coming soon
            </span>
            <h1 className="mt-6 font-display text-[42px] leading-[1.02] font-extrabold tracking-tight sm:text-6xl lg:text-[68px]">
              The next challenge
              <br />
              <span className="labs-gradient-text">is being built here.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-white/65 lg:mx-0">
              CK Labs is our testing ground for new challenge models. Limited drops, new rules, and a say in what we
              build next. Join the waitlist to hear first when the first experiment opens.
            </p>
            <div className="mx-auto mt-9 max-w-xl lg:mx-0">
              <WaitlistForm source="hero" />
            </div>
          </div>

          {/* Reactor: the Labs emblem, pure CSS. */}
          <div className="labs-rise relative mx-auto aspect-square w-full max-w-[420px]" style={{ animationDelay: "150ms" }} aria-hidden>
            <div className="labs-ring absolute inset-0 rounded-full border border-[#A98BFF]/25" />
            <div className="labs-ring labs-ring-rev absolute inset-[9%] rounded-full border border-dashed border-[#F5C451]/30" />
            <div className="labs-ring absolute inset-[19%] rounded-full border border-[#3DF5B0]/20" style={{ animationDuration: "22s" }} />
            <span className="labs-orbit absolute inset-0">
              <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5C451] shadow-[0_0_18px_#F5C451]" />
            </span>
            <span className="labs-orbit labs-ring-rev absolute inset-[9%]" style={{ animationDuration: "16s" }}>
              <span className="absolute bottom-0 left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#3DF5B0] shadow-[0_0_16px_#3DF5B0]" />
            </span>
            <div className="labs-core absolute inset-[29%] grid place-items-center rounded-full">
              <div className="text-center">
                <FlaskConical size={44} className="mx-auto text-white drop-shadow-[0_0_18px_rgba(169,139,255,0.9)]" />
                <p className="mt-2 font-mono text-[11px] font-bold tracking-[0.4em] text-white/85">CK·LABS</p>
              </div>
            </div>
            {["LAB-001", "LAB-002", "LAB-003"].map((t, i) => (
              <span
                key={t}
                className="labs-tag absolute rounded-md border border-white/12 bg-[#0A0D20]/90 px-2 py-1 font-mono text-[10px] tracking-[0.2em] text-white/70 backdrop-blur"
                style={{
                  top: ["12%", "58%", "82%"][i],
                  left: ["74%", "-4%", "62%"][i],
                  animationDelay: `${i * 0.9}s`,
                }}
              >
                <Lock size={9} className="mr-1 inline -translate-y-px" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Locked experiments ── */}
      <section className="relative px-4 py-20 sm:px-6" aria-labelledby="labs-exp">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="font-mono text-[11px] tracking-[0.3em] text-[#A98BFF] uppercase">In the lab</p>
            <h2 id="labs-exp" className="font-display text-3xl font-extrabold tracking-tight sm:text-[44px]">
              Experiments in progress
            </h2>
            <p className="max-w-xl text-white/60">
              Three models are being tested now. Their rules stay locked until each one is ready to drop.
            </p>
          </div>
          <div className="-mx-4 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 [&>*]:w-[82%] [&>*]:shrink-0 md:[&>*]:w-auto">
            {EXPERIMENTS.map((e, i) => (
              <ExperimentCard key={e.id} e={e} i={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="relative px-4 py-20 sm:px-6" aria-labelledby="labs-how">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="font-mono text-[11px] tracking-[0.3em] text-[#F5C451] uppercase">The process</p>
            <h2 id="labs-how" className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-[44px]">
              How CK Labs works
            </h2>
          </div>
          <ol className="relative mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <span
              className="labs-line pointer-events-none absolute left-[12%] right-[12%] top-7 hidden h-px lg:block"
              aria-hidden
            />
            {STEPS.map((s) => (
              <li
                key={s.n}
                className="relative rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-[#A98BFF]/40"
              >
                <span className="relative grid size-14 place-items-center rounded-2xl border border-[#A98BFF]/35 bg-[#0B0F24] font-mono text-lg font-bold text-[#CDBBFF] shadow-[0_0_30px_-8px_#7C5CFF]">
                  {s.n}
                </span>
                <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Why join ── */}
      <section className="relative px-4 py-20 sm:px-6" aria-labelledby="labs-why">
        <div className="mx-auto max-w-6xl">
          <h2 id="labs-why" className="text-center font-display text-3xl font-extrabold tracking-tight sm:text-[44px]">
            Why join the waitlist
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PERKS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#7C5CFF]/[0.10] to-transparent p-7">
                <span className="grid size-11 place-items-center rounded-xl bg-[#7C5CFF]/20 text-[#CDBBFF]">
                  <Icon size={20} aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="relative px-4 py-20 sm:px-6" aria-labelledby="labs-faq">
        <div className="mx-auto max-w-3xl">
          <h2 id="labs-faq" className="text-center font-display text-3xl font-extrabold tracking-tight sm:text-[44px]">
            Questions
          </h2>
          <div className="mt-10 divide-y divide-white/[0.08] rounded-3xl border border-white/10 bg-white/[0.02]">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/15 text-white/60 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-white/60">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <PayoutsMarquee payouts={payouts} />

      {/* ── Final CTA ── */}
      <section className="relative px-4 pt-10 pb-24 sm:px-6">
        <div className="labs-final relative mx-auto max-w-4xl overflow-hidden rounded-[32px] border border-[#A98BFF]/25 px-6 py-14 text-center sm:px-14">
          <div className="labs-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
          <p className="relative font-mono text-[11px] tracking-[0.3em] text-[#A98BFF] uppercase">Be first through the door</p>
          <h2 className="relative mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Get early access to <span className="labs-gradient-text">CK Labs</span>
          </h2>
          <div className="relative mx-auto mt-9 max-w-xl">
            <WaitlistForm source="footer" compact />
          </div>
        </div>
        <p className="mx-auto mt-10 max-w-3xl text-center text-xs leading-relaxed text-white/35">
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
.labs-grid{background-image:linear-gradient(rgba(169,139,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(169,139,255,.09) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse 70% 60% at 50% 30%,#000 30%,transparent 75%);-webkit-mask-image:radial-gradient(ellipse 70% 60% at 50% 30%,#000 30%,transparent 75%)}
.labs-aurora{background:radial-gradient(closest-side,rgba(124,92,255,.45),transparent),radial-gradient(closest-side at 70% 60%,rgba(245,196,81,.16),transparent),radial-gradient(closest-side at 25% 65%,rgba(61,245,176,.12),transparent);filter:blur(30px);animation:labs-breathe 9s ease-in-out infinite}
.labs-scan{background:linear-gradient(180deg,transparent,rgba(169,139,255,.10),transparent);animation:labs-scan 7s linear infinite}
.labs-gradient-text{background:linear-gradient(100deg,#CDBBFF 0%,#A98BFF 35%,#F5C451 70%,#FFE3A3 100%);background-size:200% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:labs-shine 6s linear infinite}
.labs-cta{background:linear-gradient(100deg,#F5C451,#FFE3A3 45%,#F5C451);background-size:200% auto;box-shadow:0 0 30px -6px rgba(245,196,81,.7);animation:labs-shine 5s linear infinite}
.labs-cta:hover{box-shadow:0 0 44px -4px rgba(245,196,81,.9)}
.labs-input:focus-within{border-color:rgba(169,139,255,.6);box-shadow:0 0 0 4px rgba(124,92,255,.15),0 0 40px -10px rgba(124,92,255,.7)}
.labs-ring{animation:labs-spin 30s linear infinite}
.labs-ring-rev{animation-direction:reverse}
.labs-orbit{animation:labs-spin 12s linear infinite}
.labs-core{background:radial-gradient(circle at 35% 30%,#8F72FF,#3B1FA8 55%,#140A3A);box-shadow:0 0 80px -6px rgba(124,92,255,.85),inset 0 0 40px rgba(255,255,255,.12);animation:labs-pulse 4s ease-in-out infinite}
.labs-tag{animation:labs-float 5s ease-in-out infinite}
.labs-card{animation:labs-rise .7s both cubic-bezier(.2,.7,.2,1)}
.labs-card:hover{border-color:color-mix(in srgb,var(--tone) 45%,transparent);transform:translateY(-4px);transition:transform .35s,border-color .35s}
.labs-card-glow{background:var(--tone)}
.labs-redact{background:linear-gradient(90deg,rgba(255,255,255,.18),rgba(255,255,255,.05),rgba(255,255,255,.18));background-size:200% 100%;filter:blur(1.5px);animation:labs-shimmer 2.4s linear infinite}
.labs-lock{animation:labs-float 4s ease-in-out infinite}
.labs-blink{animation:labs-blink 1.6s ease-in-out infinite}
.labs-line{background:linear-gradient(90deg,transparent,rgba(169,139,255,.5),rgba(245,196,81,.5),transparent)}
.labs-final{background:radial-gradient(ellipse at 50% 0%,rgba(124,92,255,.28),transparent 65%),#070A1C}
.labs-rise{animation:labs-rise .8s both cubic-bezier(.2,.7,.2,1)}
.labs-pop{animation:labs-rise .45s both}
@keyframes labs-spin{to{transform:rotate(360deg)}}
@keyframes labs-pulse{50%{box-shadow:0 0 110px 0 rgba(124,92,255,.95),inset 0 0 40px rgba(255,255,255,.18)}}
@keyframes labs-float{50%{transform:translateY(-8px)}}
@keyframes labs-breathe{50%{opacity:.75;transform:translateX(-50%) scale(1.05)}}
@keyframes labs-scan{0%{transform:translateY(-160px)}100%{transform:translateY(900px)}}
@keyframes labs-shine{to{background-position:200% center}}
@keyframes labs-shimmer{to{background-position:-200% 0}}
@keyframes labs-blink{50%{opacity:.3}}
@keyframes labs-rise{from{opacity:0;transform:translateY(18px)}}
.labs-marquee{mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent)}
.labs-track{animation:labs-marquee calc(var(--n) * 3.2s) linear infinite}
.labs-marquee:hover .labs-track{animation-play-state:paused}
@keyframes labs-marquee{to{transform:translateX(calc(-50% - .5rem))}}
@media (prefers-reduced-motion:reduce){.labs-marquee{overflow-x:auto}}
@media (prefers-reduced-motion:reduce){.labs *{animation:none!important;transition:none!important}}
`;
