"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { signInWithGoogle } from "@/lib/auth/google";

const HEADLINE = "Calm, statistical clarity for your portfolio.";
const TYPE_INTERVAL_MS = 45;

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Risk Engine", href: "#risk-engine" },
  { label: "Methodology", href: "#methodology" },
  { label: "Security", href: "#security" },
];

function useTypewriter(text: string, intervalMs: number): string {
  const [length, setLength] = useState(0);

  useEffect(() => {
    if (length >= text.length) return;
    const timer = window.setTimeout(() => setLength((current) => current + 1), intervalMs);
    return () => window.clearTimeout(timer);
  }, [length, text, intervalMs]);

  return text.slice(0, length);
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const typed = useTypewriter(HEADLINE, TYPE_INTERVAL_MS);
  const [pending, setPending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  async function startGoogleAuth() {
    setPending(true);
    setAuthError(null);
    const message = await signInWithGoogle();
    if (message) {
      setAuthError(message);
      setPending(false);
    }
  }
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 0.6], [0, -80]);
  const cardsScale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);

  return (
    <section ref={sectionRef} className="relative min-h-[200vh] bg-cream">
      <div className="sticky top-0 isolate flex min-h-screen flex-col overflow-hidden">
        <Image
          src="/images/hero-lifestyle.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(250,246,240,0.6) 0%, rgba(250,246,240,0.85) 60%, rgba(250,246,240,0.97) 100%)",
          }}
        />
        <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
          <span className="text-lg font-bold tracking-tight text-slate-950">FINSI</span>
          <nav aria-label="Primary" className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            {NAV_LINKS.map((link) => (
              <a key={link.label} className="hover:text-slate-950" href={link.href}>{link.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <button type="button" disabled={pending} onClick={startGoogleAuth} className="font-medium text-slate-700 hover:text-slate-950 disabled:opacity-60">
              Sign in
            </button>
            <button type="button" disabled={pending} onClick={startGoogleAuth} className="rounded-full bg-coral px-4 py-2 font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-60">
              Get Started
            </button>
          </div>
        </header>

        <motion.div
          style={{ opacity: contentOpacity, y: contentY }}
          className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 pb-12 text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">Portfolio analytics</p>
          <h1 className="mt-5 min-h-[2.4em] max-w-3xl text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
            <span aria-label={HEADLINE}>{typed}</span>
            <span aria-hidden="true" className="ml-1 inline-block w-[0.08em] animate-pulse bg-slate-950 align-middle">&nbsp;</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
            Record your holdings and review transparent, deterministic analytics built on your own data.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button type="button" disabled={pending} onClick={startGoogleAuth} className="rounded-full bg-coral px-6 py-3 font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-60">
              {pending ? "Redirecting..." : "Get Started with Google"}
            </button>
            <button type="button" disabled={pending} onClick={startGoogleAuth} className="rounded-full border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
              Sign in with Google
            </button>
          </div>
          {authError && <p role="alert" className="mt-4 text-sm text-red-700">{authError}</p>}

          <div className="relative mt-14 h-[320px] w-full max-w-4xl overflow-hidden rounded-3xl sm:h-[380px]">
            <motion.div style={{ scale: cardsScale }} className="absolute inset-0">
              <FloatingCard className="left-4 top-8 sm:left-10" title="Portfolio Risk Score" value="62 / 100" note="Moderate" accent="text-amber" />
              <FloatingCard className="bottom-8 right-4 sm:right-10" title="Downside Protection" value="Max drawdown −18%" note="Rolling 1 year" accent="text-teal" />
              <p className="absolute bottom-3 left-4 text-xs text-slate-500">Sample data</p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

type FloatingCardProps = {
  className: string;
  title: string;
  value: string;
  note: string;
  accent: string;
};

function FloatingCard({ className, title, value, note, accent }: FloatingCardProps) {
  return (
    <div className={`glass-card absolute w-56 p-4 text-left ${className}`}>
      <p className="text-xs font-medium text-slate-500">{title}</p>
      <p className="mt-2 text-xl font-bold text-slate-950">{value}</p>
      <p className={`mt-1 text-xs font-semibold ${accent}`}>{note}</p>
    </div>
  );
}
