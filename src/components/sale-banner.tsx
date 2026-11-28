"use client";

import { useEffect, useState } from "react";
import { PLANS } from "@/lib/content/pricing";
import { waLink } from "@/lib/site";

/**
 * The founding-member offer, in one place.
 *
 * This is the only genuinely scarce thing on the pricing page — a fixed number
 * of businesses, at half price, for as long as they stay. The standing yearly
 * discount is true all year, so a clock next to it would be invented urgency;
 * a clock next to this one is not.
 *
 * ⚠️ Three values here are commercial, not design, decisions:
 *
 * 1. `endsAt` must be a real deadline. Let it pass and every piece of this
 *    disappears site-wide — ending the sale needs no code change.
 * 2. `seatsTaken` fills the ticket number: № {seatsTaken + 1} / 50 — the number
 *    the NEXT business would get. Keep it honest as members sign.
 * 3. The discount must be honoured at checkout. The Razorpay link has to match
 *    what this says, or the banner writes a cheque the payment page bounces.
 */
export const SALE = {
  endsAt: "2026-11-30T23:59:59+05:30",
  seats: 50,
  /** Founding members already signed — the ticket shows the next number. */
  seatsTaken: 0,
  waMessage: "Hi! I want the Vrikso founding-member offer.",
} as const;

/** Half price, derived from the real plan so the two can never drift apart. */
const BUSINESS = PLANS.find((p) => p.key === "business")!.prices!;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const FULL = inr(BUSINESS.yearly);
const HALF = inr(Math.round(BUSINESS.yearly / 2));

type Remaining = { days: number; hours: number; minutes: number; seconds: number };

function remaining(endsAt: string): Remaining | null {
  const ms = new Date(endsAt).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/**
 * `undefined` until the first client tick — the server has no clock it can
 * agree with, so both renders start blank and hydration stays quiet.
 * `null` means the offer is over and every caller renders nothing.
 */
function useCountdown(endsAt: string) {
  const [left, setLeft] = useState<Remaining | null | undefined>(undefined);
  useEffect(() => {
    const tick = () => setLeft(remaining(endsAt));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return left;
}

const END_LABEL = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  timeZone: "Asia/Kolkata",
}).format(new Date(SALE.endsAt));

/* ── Countdown digits ──────────────────────────────────────────────────── */

/**
 * One digit on its own tile. `key` is the digit itself, so React swaps the node
 * when the number changes and the lift animation replays — the tick is a
 * consequence of the data changing, not a timer of its own.
 */
function Tile({ d, big }: { d: string; big?: boolean }) {
  return (
    <span
      key={d}
      className={`tile-tick relative grid place-items-center overflow-hidden rounded-[8px] bg-[#0D0820] font-semibold text-white tabular-nums ring-1 ring-white/12 ${
        big ? "h-10 w-7 text-lg" : "h-6 w-[1.1rem] text-[0.78rem]"
      }`}
    >
      <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
      {d}
    </span>
  );
}

function Unit({ value, label, big }: { value: number; label: string; big?: boolean }) {
  const [tens, ones] = String(Math.min(value, 99)).padStart(2, "0").split("");
  return (
    <div className="flex flex-col items-center">
      <span className="flex gap-0.5">
        <Tile d={tens} big={big} />
        <Tile d={ones} big={big} />
      </span>
      <span
        className={`mt-1.5 font-semibold tracking-[0.12em] text-white/45 uppercase ${
          big ? "text-[0.55rem]" : "text-[0.48rem]"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function Clock({ left, big }: { left: Remaining; big?: boolean }) {
  return (
    <div aria-hidden className={`flex items-start ${big ? "gap-2" : "gap-1.5"}`}>
      <Unit value={left.days} label="Days" big={big} />
      <Unit value={left.hours} label="Hours" big={big} />
      <Unit value={left.minutes} label="Minutes" big={big} />
      <Unit value={left.seconds} label="Seconds" big={big} />
    </div>
  );
}

/* ── Ticket furniture ──────────────────────────────────────────────────── */

/**
 * A short run of thin bars, like the species mark on a printed ticket — and at
 * home here, on software whose day job is bills and barcodes. Pure decoration,
 * hidden from readers.
 */
function Barcode({ className = "" }: { className?: string }) {
  const bars = [2, 1, 3, 1, 2, 2, 1, 3, 2, 1, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 1, 2];
  return (
    <span aria-hidden className={`flex items-stretch gap-[2px] ${className}`}>
      {bars.map((w, i) => (
        <span key={i} className="h-5 bg-white/30" style={{ width: w }} />
      ))}
    </span>
  );
}

/**
 * The punched holes where the perforation meets the ticket's edge — centred on
 * the stub's dashed border: its left edge from md up, its top edge stacked.
 */
function Notches({ horizontal }: { horizontal?: boolean }) {
  const base = "absolute z-10 h-5 w-5 rounded-full bg-paper";
  return horizontal ? (
    <>
      <span aria-hidden className={`${base} -top-2.5 -left-2.5`} />
      <span aria-hidden className={`${base} -top-2.5 -right-2.5`} />
    </>
  ) : (
    <>
      <span aria-hidden className={`${base} -top-2.5 -left-2.5`} />
      <span aria-hidden className={`${base} -bottom-2.5 -left-2.5`} />
    </>
  );
}

/* ── The ticket ────────────────────────────────────────────────────────── */

/**
 * The offer as a numbered founding ticket with a tear-off stub.
 *
 * The design argument: this offer IS fifty numbered places, so the banner is
 * the fiftieth-scale object everyone in Indian trade already knows — a
 * numbered ticket. The body carries the deal and your number; the stub,
 * across a perforation, carries the deadline and the claim button, the two
 * things you'd tear off and keep.
 */
export function SaleBanner() {
  const left = useCountdown(SALE.endsAt);
  if (!left) return null;

  const nextSeat = String(Math.min(SALE.seatsTaken + 1, SALE.seats)).padStart(2, "0");

  return (
    <section
      aria-label="Black Friday founding-member offer"
      className="relative isolate flex flex-col overflow-visible rounded-[20px] text-white shadow-[var(--shadow-lg)] md:flex-row"
    >
      {/* ── Ticket body ── */}
      <div className="relative flex-1 overflow-hidden rounded-t-[20px] bg-[#150D2E] bg-[radial-gradient(760px_420px_at_-8%_125%,rgba(124,58,237,0.5),transparent_62%),radial-gradient(520px_300px_at_70%_-30%,rgba(224,138,43,0.14),transparent_60%)] px-6 py-7 sm:px-9 sm:py-8 md:rounded-t-none md:rounded-l-[20px]">
        {/* Oversized ghost of the seat count — the ticket's watermark. */}
        <span
          aria-hidden
          className="font-display pointer-events-none absolute -right-3 -bottom-10 text-[11rem] leading-none font-bold tracking-tighter text-white/[0.05] select-none"
        >
          50
        </span>

        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="inline-flex items-center gap-2 text-[0.62rem] font-bold tracking-[0.22em] text-[#F3B26A] uppercase">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--saffron)]" />
              Black Friday · Founding member
            </p>
            {/* Your number, stamped like a serial. */}
            <p className="font-display text-[0.72rem] font-semibold tracking-[0.18em] text-white/50 tabular-nums uppercase">
              № <span className="text-white/90">{nextSeat}</span> / {SALE.seats}
            </p>
          </div>

          <h2 className="font-display mt-5 max-w-md text-[1.7rem] leading-[1.08] font-semibold tracking-tight sm:text-[2.15rem]">
            Half price.
            <br />
            <span className="text-[#F3B26A]">And it stays half price.</span>
          </h2>

          {/* The halving, in rupees — the argument this site already makes. */}
          <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <s className="text-lg text-white/35 tabular-nums decoration-[var(--saffron)]/70 decoration-2">
              {FULL}
            </s>
            <span className="font-display text-[2.6rem] leading-none font-semibold tracking-tight tabular-nums">
              {HALF}
            </span>
            <span className="text-sm text-white/65">a year, Business plan</span>
          </p>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#D6CCF2]">
            The first {SALE.seats} businesses keep 50% off every plan — not for the first year,
            for as long as they stay with us.
          </p>
        </div>
      </div>

      {/* ── Tear-off stub, across the perforation ── */}
      <div className="relative flex flex-col justify-center gap-5 rounded-b-[20px] border-t-2 border-dashed border-white/25 bg-[#1C1136] bg-[radial-gradient(420px_260px_at_110%_-20%,rgba(224,138,43,0.3),transparent_65%)] px-6 py-7 sm:px-9 md:w-[21.5rem] md:rounded-b-none md:rounded-r-[20px] md:border-t-0 md:border-l-2 md:py-8">
        {/* The punched holes where the perforation meets the ticket's edge. */}
        <span className="hidden md:block">
          <Notches />
        </span>
        <span className="md:hidden">
          <Notches horizontal />
        </span>
        <div>
          <p className="text-[0.62rem] font-semibold tracking-[0.18em] text-white/45 uppercase">
            Offer ends in
          </p>
          <div className="mt-3">
            <Clock left={left} big />
          </div>
          <p className="sr-only">This offer ends on {END_LABEL}.</p>
        </div>

        <a
          href={waLink(SALE.waMessage)}
          className="flex min-h-11 items-center justify-center rounded-full bg-[var(--saffron)] px-6 text-sm font-semibold whitespace-nowrap text-[#2A1704] shadow-[0_10px_26px_-8px_rgba(224,138,43,0.6)] transition-transform hover:scale-[1.02] active:scale-95"
        >
          Claim ticket № {nextSeat}
        </a>

        <div className="flex items-center justify-between">
          <Barcode />
          <p className="text-[0.6rem] font-semibold tracking-[0.16em] text-white/35 uppercase">
            Admit one business
          </p>
        </div>
      </div>
    </section>
  );
}

/* ── Site-wide strip ───────────────────────────────────────────────────── */

/**
 * The slim strip. It sits above the sticky header in the page flow, so it
 * scrolls away instead of permanently eating a band of a phone screen.
 */
export function SaleStrip() {
  const left = useCountdown(SALE.endsAt);
  if (!left) return null;

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <a
      href="/pricing"
      className="block bg-[linear-gradient(100deg,#150D2E_28%,#2B1550_72%,#3A1D4F)] px-4 py-2 text-white transition-opacity hover:opacity-95"
    >
      <span className="mx-auto flex max-w-6xl flex-col items-center gap-y-1 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-4 sm:gap-y-2">
        <span className="text-center text-[0.78rem] leading-snug font-semibold">
          <span aria-hidden className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[var(--saffron)] align-middle" />
          Black Friday — {SALE.seats} founding tickets at{" "}
          <span className="text-[#F3B26A]">half price, for life</span>
        </span>

        {/* Tiles need a desk; a phone strip gets the time as plain figures. */}
        <span className="hidden sm:block">
          <Clock left={left} />
        </span>
        <span className="text-[0.72rem] font-semibold text-white/75 tabular-nums sm:hidden">
          Ends in {pad(left.days)}d : {pad(left.hours)}h : {pad(left.minutes)}m :{" "}
          {pad(left.seconds)}s
          <span className="ml-2 text-[#F3B26A]">Claim yours →</span>
        </span>

        <span className="hidden text-[0.72rem] font-semibold text-[#F3B26A] underline-offset-4 hover:underline sm:block">
          Claim yours →
        </span>
      </span>
    </a>
  );
}
