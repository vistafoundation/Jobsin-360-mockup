"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface WelcomeStat {
  value: string;
  label: string;
}

export interface WelcomeSplashProps {
  eyebrow: string;
  /** First line, revealed word by word (e.g. "Hi Demo,"). */
  greeting: string;
  /** Second line, revealed after the greeting. */
  headline: string;
  /** The hero number that counts up from 0. */
  count: number;
  countLabel: string;
  /** "jobs": job titles glide in the background. "credits": a 3D coin; on close, coins fly into the header wallet. */
  variant: "jobs" | "credits";
  /** Job titles for the background marquee (jobs variant). */
  marquee?: string[];
  stats?: WelcomeStat[];
  cta: string;
  onClose: () => void;
}

const THEME = {
  jobs: {
    stage: "bg-[#04110f]",
    auroraA: "bg-[#0d9488]",
    auroraB: "bg-[#2563eb]",
    auroraC: "bg-[#10b981]",
    number: "from-white via-[#ccfbf1] to-[#5eead4]",
    accent: "text-[#5eead4]",
    button: "bg-white text-[#04110f] hover:bg-[#ccfbf1]",
  },
  credits: {
    stage: "bg-[#0a0718]",
    auroraA: "bg-[#7c3aed]",
    auroraB: "bg-[#f59e0b]",
    auroraC: "bg-[#4f46e5]",
    number: "from-[#fffbeb] via-[#fde68a] to-[#f59e0b]",
    accent: "text-[#fcd34d]",
    button: "bg-[#fbbf24] text-[#1c1206] hover:bg-[#fcd34d]",
  },
};

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCountUp(to: number, delay: number, duration = 1600) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reducedMotion()) {
      setN(to);
      return;
    }
    let raf = 0;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / duration);
        setN(Math.round(to * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [to, delay, duration]);
  return n;
}

/** Words fade up from a blur, one after another. */
function Reveal({ text, start, className }: { text: string; start: number; className?: string }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span className="cine-word inline-block" style={{ animationDelay: `${start + i * 90}ms` }}>
            {w}&nbsp;
          </span>
        </span>
      ))}
    </span>
  );
}

/** Sends a stream of coins from the centre of the screen into the header wallet, then pulses it. */
function flyCoinsToWallet(): number {
  const wallet = document.querySelector<HTMLElement>("[data-credit-wallet]");
  if (!wallet || reducedMotion()) return 0;
  const to = wallet.getBoundingClientRect();
  const tx = to.left + to.width / 2;
  const ty = to.top + to.height / 2;
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2 - 40;
  const COINS = 14;
  for (let i = 0; i < COINS; i += 1) {
    const coin = document.createElement("div");
    coin.className = "cine-fly-coin";
    document.body.appendChild(coin);
    const spread = (i - COINS / 2) * 14;
    const midX = (cx + tx) / 2 + spread * 2;
    const midY = Math.min(cy, ty) - 120 - Math.random() * 80;
    const anim = coin.animate(
      [
        { transform: `translate(${cx + spread}px, ${cy}px) scale(1)`, opacity: 0 },
        { transform: `translate(${cx + spread}px, ${cy - 10}px) scale(1.1)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${midX}px, ${midY}px) scale(0.9)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${tx}px, ${ty}px) scale(0.35)`, opacity: 0.9 },
      ],
      { duration: 900 + i * 15, delay: i * 55, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" }
    );
    anim.onfinish = () => coin.remove();
  }
  const total = 900 + COINS * 70;
  window.setTimeout(() => {
    wallet.animate(
      [
        { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(245,158,11,0.0)" },
        { transform: "scale(1.15)", boxShadow: "0 0 0 10px rgba(245,158,11,0.25)" },
        { transform: "scale(1)", boxShadow: "0 0 0 0 rgba(245,158,11,0.0)" },
      ],
      { duration: 650, easing: "cubic-bezier(0.34,1.56,0.64,1)" }
    );
  }, total - 250);
  return total;
}

/** Full-screen first-visit welcome: dark aurora stage, word-by-word greeting, giant count-up, cinematic exit. */
export function WelcomeSplash({ eyebrow, greeting, headline, count, countLabel, variant, marquee = [], stats = [], cta, onClose }: WelcomeSplashProps) {
  const t = THEME[variant];
  const greetWords = greeting.split(" ").length;
  const headlineAt = 500 + greetWords * 90 + 150;
  const numberAt = headlineAt + headline.split(" ").length * 90 + 250;
  const n = useCountUp(count, numberAt + 200);
  const settled = n === count;
  const [phase, setPhase] = useState<"in" | "out">("in");
  const button = useRef<HTMLButtonElement>(null);

  function close() {
    if (phase === "out") return;
    setPhase("out");
    if (variant === "credits") {
      const total = flyCoinsToWallet();
      window.setTimeout(onClose, Math.max(700, total));
    } else {
      window.setTimeout(onClose, 700);
    }
  }

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focus = window.setTimeout(() => button.current?.focus({ preventScroll: true }), numberAt);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(focus);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = marquee.length ? [marquee, [...marquee].reverse(), marquee.slice(Math.floor(marquee.length / 2)).concat(marquee.slice(0, Math.floor(marquee.length / 2)))] : [];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      className={`fixed inset-0 z-[100] overflow-hidden text-white ${t.stage} ${phase === "out" ? "cine-stage-out" : "cine-stage-in"}`}
    >
      {/* aurora */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className={`cine-aurora-a absolute -top-1/4 -left-1/4 h-[70vmax] w-[70vmax] rounded-full ${t.auroraA} opacity-40 blur-[120px]`} />
        <div className={`cine-aurora-b absolute -right-1/4 -bottom-1/3 h-[65vmax] w-[65vmax] rounded-full ${t.auroraB} opacity-30 blur-[130px]`} />
        <div className={`cine-aurora-c absolute top-1/3 left-1/3 h-[40vmax] w-[40vmax] rounded-full ${t.auroraC} opacity-25 blur-[110px]`} />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
        <div className="absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.65)_100%)]" />
      </div>

      {/* job titles gliding behind */}
      {rows.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-6 opacity-[0.045] [mask-image:linear-gradient(90deg,transparent,black_20%,black_80%,transparent)]">
          {rows.map((row, i) => (
            <div key={i} className="flex w-max whitespace-nowrap" style={{ animation: `cine-marquee ${60 + i * 12}s linear infinite ${i % 2 ? "reverse" : ""}` }}>
              {[...row, ...row].map((title, j) => (
                <span key={j} className="px-6 text-5xl font-bold tracking-tight sm:text-7xl">
                  {title}
                  <span className={`px-6 ${t.accent}`}>·</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* skip */}
      <button
        type="button"
        onClick={close}
        className="cine-fade absolute top-5 right-5 z-10 cursor-pointer rounded-full px-4 py-2 text-xs font-medium text-white/60 ring-1 ring-white/15 transition hover:bg-white/10 hover:text-white"
        style={{ animationDelay: "900ms" }}
      >
        Skip
      </button>

      <div className={`relative z-[1] flex h-full flex-col items-center justify-center px-6 text-center ${phase === "out" ? "cine-content-out" : ""}`}>
        {variant === "credits" && <Coin settled={settled} />}

        <p className="cine-fade text-[11px] font-semibold tracking-[0.35em] text-white/55 uppercase" style={{ animationDelay: "250ms" }}>
          {eyebrow}
        </p>
        <h2 id="welcome-title" className="mt-4 max-w-4xl text-4xl leading-[1.05] font-semibold tracking-[-0.03em] sm:text-6xl">
          <Reveal text={greeting} start={500} className="block text-white/70" />
          <Reveal text={headline} start={headlineAt} className="block" />
        </h2>

        <div className="cine-fade mt-10 sm:mt-12" style={{ animationDelay: `${numberAt}ms` }}>
          <div
            aria-live="polite"
            className={`bg-linear-to-b ${t.number} bg-clip-text text-[88px] leading-none font-bold tracking-[-0.06em] text-transparent tabular-nums sm:text-[140px] ${settled ? "cine-settle" : ""}`}
          >
            {variant === "credits" ? "+" : ""}
            {n.toLocaleString("en-IN")}
          </div>
          <p className="mt-3 text-sm font-medium tracking-wide text-white/70 sm:text-base">{countLabel}</p>
        </div>

        {stats.length > 0 && (
          <div className="mt-8 flex items-center divide-x divide-white/15">
            {stats.map((s, i) => (
              <div key={s.label} className="cine-fade px-5 sm:px-8" style={{ animationDelay: `${numberAt + 900 + i * 140}ms` }}>
                <div className="text-xl font-semibold tracking-tight sm:text-2xl">{s.value}</div>
                <div className="mt-0.5 text-[11px] tracking-wide text-white/50 uppercase">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="cine-fade mt-12 flex flex-col items-center gap-3" style={{ animationDelay: `${numberAt + 1500}ms` }}>
          <button
            ref={button}
            type="button"
            onClick={close}
            className={`group inline-flex cursor-pointer items-center gap-2 rounded-full px-8 py-4 text-sm font-semibold shadow-[0_20px_60px_-15px_rgba(255,255,255,0.35)] transition duration-300 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${t.button}`}
          >
            {cta}
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </button>
          <span className="text-[11px] tracking-wide text-white/40">
            Press <kbd className="rounded border border-white/20 px-1.5 py-0.5 font-sans text-white/60">Enter</kbd> to continue
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Coin({ settled }: { settled: boolean }) {
  return (
    <div aria-hidden="true" className="cine-coin-enter relative mb-10 [perspective:800px]">
      <div className="absolute inset-0 -m-10 rounded-full bg-[#f59e0b] opacity-40 blur-3xl" />
      <div className={`cine-coin relative h-28 w-28 [transform-style:preserve-3d] sm:h-32 sm:w-32 ${settled ? "cine-coin-glow" : ""}`}>
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff7d6_0%,#fcd34d_25%,#f59e0b_60%,#b45309_100%)] shadow-[inset_0_-8px_16px_rgba(120,53,15,0.45),inset_0_6px_10px_rgba(255,255,255,0.6)] [backface-visibility:hidden]">
          <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full border-2 border-[#fff3c4]/60 shadow-[inset_0_2px_6px_rgba(120,53,15,0.35)]">
            <span className="text-3xl font-black tracking-tight text-[#7c3d0a] drop-shadow-[0_1px_0_rgba(255,255,255,0.5)] sm:text-4xl">CR</span>
          </div>
        </div>
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-[radial-gradient(circle_at_65%_30%,#fff7d6_0%,#fcd34d_25%,#f59e0b_60%,#b45309_100%)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full border-2 border-[#fff3c4]/60">
            <span className="text-2xl font-black text-[#7c3d0a] sm:text-3xl">100</span>
          </div>
        </div>
      </div>
    </div>
  );
}
