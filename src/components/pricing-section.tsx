"use client";

import { useState } from "react";
import Image from "next/image";
import razorpayLogo from "../../public/brand/razorpay.png";
import upiLogo from "../../public/brand/upi.png";
import {
  CYCLES,
  PLANS,
  PRICING_VERTICALS,
  EXTRA_USER,
  type ComparisonValue,
  type CycleKey,
  type VerticalKey,
  type Plan,
} from "@/lib/content/pricing";
import { SITE } from "@/lib/site";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Days covered by one payment on each cycle — drives the "a day" line. */
const DAYS: Record<CycleKey, number> = { monthly: 30, yearly: 365, threeYear: 1095 };

/**
 * One grid template shared by the comparison matrix header and every body row.
 * Keeping it in a single constant is what guarantees the pinned header stays
 * lined up with the columns it labels — they cannot drift apart.
 */
const MATRIX_COLS =
  "grid grid-cols-[minmax(0,1fr)_4.25rem_4.25rem_4.75rem] md:grid-cols-[minmax(220px,410fr)_repeat(3,minmax(0,256fr))]";

/**
 * The plan block only adopts the matrix grid from md up. Those ~4.5rem phone
 * columns are sized for a tick, and a price, a badge and a button cannot live
 * in them — they collide and clip. On a phone the block stacks instead, and the
 * plans get the full width as three cards (see `md:contents` below).
 */
const HEADER_COLS = "md:grid md:grid-cols-[minmax(220px,410fr)_repeat(3,minmax(0,256fr))]";

/** Offset of the sticky site header: the 3.75rem pill plus its 0.75rem top padding. */
const STICKY_TOP = "top-[4.5rem]";

/**
 * Everything a card says about one plan on one cycle — computed, so the maths
 * is always honest and never drifts from the numbers in content/pricing.ts.
 */
function priceLines(plan: Plan, cycle: CycleKey) {
  if (!plan.prices) {
    return {
      was: null,
      headline: "₹0",
      unit: "forever",
      sub: "No card, no time limit.",
      perDay: null,
    };
  }
  const { monthly, yearly, threeYear } = plan.prices;
  const paid = cycle === "monthly" ? monthly : cycle === "yearly" ? yearly : threeYear;
  const perDay = `≈ ${inr(Math.round(paid / DAYS[cycle]))} a day`;

  if (cycle === "monthly") {
    return {
      was: null,
      headline: inr(monthly),
      unit: "/month",
      sub: "Month to month · UPI Autopay · cancel anytime",
      perDay,
    };
  }
  if (cycle === "yearly") {
    const strike = monthly * 12;
    return {
      was: { strike: inr(strike), note: `save ${inr(strike - yearly)} — like 3 months free` },
      headline: inr(Math.round(yearly / 12)),
      unit: "/month",
      sub: `One payment of ${inr(yearly)} a year`,
      perDay,
    };
  }
  const threeYearsOfYearly = yearly * 3;
  return {
    was: {
      strike: inr(threeYearsOfYearly),
      note: `save ${inr(threeYearsOfYearly - threeYear)} vs paying yearly`,
    },
    headline: inr(Math.round(threeYear / 36)),
    unit: "/month",
    sub: `One payment of ${inr(threeYear)} for 3 full years`,
    perDay,
  };
}

/**
 * Payment trust row under the plan intro.
 *
 * Razorpay is the real rail — subscriptions are collected through Razorpay
 * payment links and the reference is recorded against the tenant — so these
 * marks are a statement of fact, not decoration. If the provider ever changes,
 * change this row with it.
 *
 */
function PaymentTrust() {
  return (
    /* The hairline separators are hidden below sm: the row wraps on a 360px
       phone and a divider left stranded at the end of a line reads as a
       mistake. The gap alone keeps the three marks apart there. */
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 sm:gap-x-3">
      <RazorpayMark />
      <span aria-hidden className="hidden h-3.5 w-px bg-line sm:inline-block" />
      <span className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold text-ink-soft">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M12 3 5 6v5.5c0 4.3 2.9 7.6 7 9.5 4.1-1.9 7-5.2 7-9.5V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        Secure payments
      </span>
      <span aria-hidden className="hidden h-3.5 w-px bg-line sm:inline-block" />
      <UpiMark />
    </div>
  );
}

/**
 * The official marks, supplied by the brand owners and committed to
 * public/brand. Both were trimmed of their transparent margins and stored at
 * 64px tall, so they stay sharp on a 3× phone while costing a few KB.
 *
 * UPI is set slightly taller than Razorpay on purpose: its artwork carries the
 * "UNIFIED PAYMENTS INTERFACE" line under the letters, so matching the box
 * heights would leave its wordmark visibly smaller than Razorpay's.
 *
 * Static imports, so the intrinsic size travels with the file and the row
 * reserves its space before the images decode — no shift as the page settles.
 */
function RazorpayMark() {
  return <Image src={razorpayLogo} alt="Razorpay" className="h-[0.95rem] w-auto" />;
}

function UpiMark() {
  return <Image src={upiLogo} alt="UPI" className="h-[1.2rem] w-auto" />;
}

function TogglePill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      /* Full-width cell inside the phone grid, free-floating pill from sm up.
         flex-wrap lets a label + badge break into two centred lines in a
         narrow cell instead of forcing the pill wider than its column. */
      className={`inline-flex min-h-11 w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0 rounded-full px-3 text-sm font-semibold transition-colors sm:w-auto sm:px-4 ${
        active ? "bg-ink text-paper shadow-[var(--shadow-sm)]" : "text-ink-soft hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export default function PricingSection() {
  const [vertical, setVertical] = useState<VerticalKey>("distribution");
  const [cycle, setCycle] = useState<CycleKey>("yearly");

  const activeVertical = PRICING_VERTICALS.find((v) => v.key === vertical) ?? PRICING_VERTICALS[0];

  return (
    <div>
      {/* Two independent choices — business, then billing cycle.
          On a phone each group is a full-width segmented grid (2×2 for the four
          products, 3-up for the cycles): free-flowing pills wrap there and strand
          "Jewellery" or "3 years" alone on a second line, which reads as broken.
          From sm up they go back to centred inline pill rails. */}
      <div className="mt-10 flex flex-col items-stretch gap-6 sm:flex-row sm:flex-wrap sm:items-start sm:justify-center sm:gap-x-8">
        <div className="text-center">
          <p className="text-[0.68rem] font-bold tracking-wider text-ink-faint uppercase">
            Your business
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-[22px] border border-line bg-paper-3 p-1 shadow-[var(--shadow-sm)] sm:inline-flex sm:flex-wrap sm:justify-center sm:rounded-full">
            {PRICING_VERTICALS.map((v) => (
              <TogglePill key={v.key} active={v.key === vertical} onClick={() => setVertical(v.key)}>
                {v.label}
              </TogglePill>
            ))}
          </div>
        </div>

        <div className="text-center">
          <p className="text-[0.68rem] font-bold tracking-wider text-ink-faint uppercase">
            How you pay
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-[22px] border border-line bg-paper-3 p-1 shadow-[var(--shadow-sm)] sm:inline-flex sm:flex-wrap sm:justify-center sm:rounded-full">
            {CYCLES.map((cyc) => (
              <TogglePill key={cyc.key} active={cyc.key === cycle} onClick={() => setCycle(cyc.key)}>
                {cyc.label}
                {cyc.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[0.52rem] font-bold tracking-wide whitespace-nowrap uppercase sm:px-2 sm:text-[0.6rem] ${
                      cyc.key === cycle ? "bg-paper/20 text-paper" : "bg-violet/10 text-violet-deep"
                    }`}
                  >
                    {cyc.badge}
                  </span>
                )}
              </TogglePill>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-ink-faint">
        Same price for every product — only the features change.
        {activeVertical.note ? ` ${activeVertical.note}` : ""}
      </p>


      {/* One table: the plans ARE the top row and they pin while every feature
          scrolls underneath, so the price and the Start-free button stay
          reachable from anywhere in the matrix.
          overflow-clip, not overflow-hidden: `hidden` would make this a scroll
          container, which silently stops the row below from sticking. */}
      <div className="mt-12 overflow-clip rounded-[var(--radius-card)] border border-line bg-paper-3">
        {/* Sticky only from md up: the block is tall, and on a phone pinning it
            would cover most of the screen. */}
        <div
          className={`${HEADER_COLS} ${STICKY_TOP} z-20 border-b border-line bg-paper-3 md:sticky md:shadow-[0_14px_22px_-20px_rgba(17,12,34,0.6)]`}
        >
          <div className="border-line px-5 py-6 md:border-r md:px-7">
            <h2 className="font-display text-2xl font-semibold">Choose your plan</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Same price for Distribution, Billing, Restaurant and Jewellery.{" "}
              <span className="font-semibold text-ink">Everything each plan includes.</span>
            </p>
            <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[0.7rem] font-semibold text-ink-faint">
              <span>No card needed</span>
              <span aria-hidden>·</span>
              <span>Cancel anytime</span>
            </p>
            <PaymentTrust />
          </div>

          {/* `md:contents` dissolves this wrapper from md up, so each plan goes
              back to being a direct child of the matrix grid and stays locked to
              the column it labels. On a phone it is a real 3-up row instead. */}
          <div className="grid grid-cols-3 md:contents">
            {PLANS.map((plan) => {
              const line = priceLines(plan, cycle);
              const feat = plan.featured;
              return (
                <div
                  key={plan.key}
                  className={`flex flex-col items-center border-line px-2 py-5 text-center md:px-3 md:py-6 md:border-l ${
                    feat ? "bg-lilac/40" : ""
                  }`}
                >
                  <p
                    className={`font-display text-base font-semibold md:text-lg ${
                      feat ? "text-violet-deep" : "text-ink"
                    }`}
                  >
                    {plan.name}
                  </p>
                  <p className="mt-1 min-h-4 text-[0.65rem] text-ink-faint md:text-xs">
                    {line.was ? <s>{line.was.strike}</s> : " "}
                  </p>
                  {/* The unit drops under the figure on a phone — "₹750/month" on
                      one line overruns a third of a 390px screen and clips. */}
                  <p className="font-display mt-0.5 text-xl leading-tight font-semibold tracking-tight tabular-nums md:text-3xl">
                    {line.headline}
                    <span className="block text-[0.65rem] font-normal text-ink-faint md:ml-1 md:inline md:align-middle md:text-sm">
                      {line.unit}
                    </span>
                  </p>
                  <p className="mt-1.5 min-h-8 text-[0.68rem] leading-relaxed text-ink-soft md:text-[0.72rem]">
                    {line.sub}
                  </p>
                  <p className="mt-1.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold ${
                        feat
                          ? "bg-violet/15 text-violet-deep"
                          : "bg-lilac text-violet-deep ring-1 ring-lilac-line"
                      }`}
                    >
                      {line.perDay ?? "Free forever"}
                    </span>
                  </p>
                  <a
                    href={SITE.appUrl}
                    className={
                      /* btn-primary's 1.85rem padding-inline eats a third of a
                         phone column and wraps the label to "Start / free", so
                         it is trimmed back until there is room for it. */
                      feat
                        ? "btn-primary mt-4 !min-h-10 w-full !px-2 !text-xs whitespace-nowrap md:!px-[1.85rem] md:!text-sm"
                        : "mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-full border border-ink/20 px-2 text-xs font-semibold whitespace-nowrap text-ink transition-transform hover:scale-[1.02] hover:bg-paper active:scale-95 md:text-sm"
                    }
                  >
                    {plan.cta}
                  </a>
                </div>
              );
            })}
          </div>
        </div>

        {/* Phones never pin the plan block — it would swallow the screen — and
            its cards no longer sit above the matrix columns. This hairline bar
            carries the column names down the table instead, so a tick five
            groups later still says which plan it belongs to. */}
        <div
          className={`${MATRIX_COLS} ${STICKY_TOP} sticky z-10 border-b border-line bg-paper-3/95 backdrop-blur md:hidden`}
        >
          <span aria-hidden />
          {PLANS.map((plan) => (
            <span
              key={plan.key}
              className={`py-1.5 text-center text-[0.7rem] font-semibold ${
                plan.featured ? "bg-lilac/40 text-violet-deep" : "text-ink-soft"
              }`}
            >
              {plan.name}
            </span>
          ))}
        </div>

        {/* Every row renders a cell per column — group headers included — so the
            tint on the featured column runs unbroken down the whole table. */}
        {activeVertical.comparison.map((group) => (
          <div key={group.title}>
            <div className={`${MATRIX_COLS} border-b border-line bg-paper`}>
              <p className="px-4 py-2.5 text-[0.7rem] font-bold tracking-wider text-ink-faint uppercase sm:px-6">
                {group.title}
                <span className="ml-2 font-medium tracking-normal text-ink-faint/70 normal-case">
                  {group.rows.length} {group.rows.length === 1 ? "item" : "items"}
                </span>
              </p>
              {PLANS.map((plan) => (
                <span
                  key={plan.key}
                  className={`border-line md:border-l ${plan.featured ? "bg-lilac/40" : ""}`}
                />
              ))}
            </div>
            {group.rows.map((row) => (
              <div
                key={row.label}
                className={`${MATRIX_COLS} items-stretch border-b border-line/60 text-sm last:border-b-0`}
              >
                <span className="px-4 py-2.5 text-ink-soft sm:px-6 md:pl-10">{row.label}</span>
                <Cell value={row.free} />
                <Cell value={row.shop} />
                <Cell value={row.business} featured />
              </div>
            ))}
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-xs text-ink-faint">
        Business includes everything in Shop; Shop includes everything in Free. A &ldquo;—&rdquo;
        means honestly not included; &ldquo;Soon&rdquo; means it&apos;s being rolled out.
      </p>
      <p className="mt-3 text-center text-sm text-ink-soft">
        Extra users on Business: {inr(EXTRA_USER.yearly)}/year or {inr(EXTRA_USER.monthly)}/month
        each. All prices + 18% GST.
      </p>
      <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-ink-soft">
        {activeVertical.compare}
      </p>
    </div>
  );
}

/**
 * One matrix cell. The featured column tints the whole cell rather than an
 * inner pill, so the stripe joins up row to row into one continuous column.
 */
function Cell({ value, featured = false }: { value: ComparisonValue; featured?: boolean }) {
  const base = `flex items-center justify-center border-line px-2 py-2.5 text-center md:border-l ${
    featured ? "bg-lilac/40" : ""
  }`;
  if (value === true) {
    return (
      <span className={base}>
        <span className={featured ? "font-semibold text-violet-deep" : "text-violet"}>✓</span>
      </span>
    );
  }
  if (value === false) {
    return (
      <span className={base}>
        <span className="text-ink-faint/60">—</span>
      </span>
    );
  }
  return (
    <span
      className={`${base} text-[0.7rem] leading-tight font-medium ${
        featured ? "text-violet-deep" : "text-ink-soft"
      }`}
    >
      {value}
    </span>
  );
}
