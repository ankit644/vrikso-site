import { SITE } from "@/lib/site";
import { DISTRIBUTION } from "@/lib/content/verticals/distribution";
import { BILLING } from "@/lib/content/verticals/billing";
import { RESTAURANT } from "@/lib/content/verticals/restaurant";
import { FMCG } from "@/lib/content/verticals/fmcg";
import { WHOLESALE } from "@/lib/content/verticals/wholesale";
import { SUPER_STOCKIST } from "@/lib/content/verticals/super-stockist";
import { JEWELLERY } from "@/lib/content/verticals/jewellery";
import { PLANS, PRICING_FAQS, PRICING_VERTICALS } from "@/lib/content/pricing";
import { POSTS_BY_DATE } from "@/lib/content/blog";
import { TERMS_SORTED, plainTerm } from "@/lib/content/glossary";
import type { VerticalContent } from "@/components/vertical-page";

export const dynamic = "force-static";

/** llms.txt — a plain-text site summary for AI assistants and crawlers
    (https://llmstxt.org). Built from the same content files as the pages,
    so it stays in sync automatically. */

const VERTICALS: VerticalContent[] = [DISTRIBUTION, FMCG, WHOLESALE, SUPER_STOCKIST, BILLING, RESTAURANT, JEWELLERY];

function vertical(v: VerticalContent) {
  const lines = [
    `### [${v.metaTitle}](${SITE.url}/${v.slug})`,
    "",
    v.metaDescription,
    "",
    "Key features:",
    ...v.features.map((f) => `- ${f.h}: ${f.p}`),
    "",
    "Frequently asked questions:",
    ...v.faqs.map((f) => `- Q: ${f.q}\n  A: ${f.a}`),
  ];
  return lines.join("\n");
}

export function GET() {
  const text = `# Vrikso

> Cloud CRM and GST billing software for Indian trade — distributors, wholesalers, retailers and restaurants. Everything runs in the browser on any phone or laptop: orders, GST invoicing, stock, payments and outstanding. No desktop installation, no licence fee, no AMC. Free plan available; paid plans Shop ₹2,999/year (≈₹250/month, or ₹349 month-to-month) and Business ₹8,999/year (≈₹750/month, or ₹999 month-to-month) — same price for every product. Built inside a real FMCG distribution business.

- Website: ${SITE.url}
- Web app (free signup): ${SITE.appUrl}
- Support: ${SITE.supportEmail}
- Languages: English and Hindi (हिन्दी)
- Market: India (GST-compliant invoicing, GSTR-1 export, e-way bill workflows)

## Products

${VERTICALS.map(vertical).join("\n\n")}

## Pricing

All plans include hosting, automatic backups, updates and support. No setup fee, licence fee or AMC. Full details: ${SITE.url}/pricing

${PLANS.map((p) =>
  p.prices
    ? `- ${p.name} — ₹${p.prices.yearly.toLocaleString("en-IN")}/year (≈₹${Math.round(p.prices.yearly / 12)}/month; monthly plan ₹${p.prices.monthly}/month; 3-year ₹${p.prices.threeYear.toLocaleString("en-IN")}): ${p.pitch}`
    : `- ${p.name} — ₹0 forever: ${p.pitch}`,
).join("\n")}

Same plans and prices for all four products (Distribution, Billing, Restaurant, Jewellery — Business is per outlet for restaurants and per showroom for jewellery); only the features differ:

${PRICING_VERTICALS.map(
  (v) =>
    `- ${v.label}: Business plan includes ${v.features.business
      .flatMap((g) => g.items)
      .filter((i) => !i.out)
      .map((i) => i.text)
      .join(", ")}.`,
).join("\n")}

${PRICING_FAQS.map((f) => `- Q: ${f.q}\n  A: ${f.a}`).join("\n")}

## Guides & articles

Practical guides for Indian distributors, wholesalers, retailers and restaurants: ${SITE.url}/blog

${POSTS_BY_DATE.map((p) => `- [${p.title}](${SITE.url}/blog/${p.slug}): ${p.description}`).join("\n")}

## Free tools

Free, no-signup calculators for Indian trade: ${SITE.url}/tools

- [Distributor ROI calculator](${SITE.url}/tools/distributor-roi-calculator): computes return on investment as annual net earnings ÷ (average stock + retailer credit + deposits), judged against the 12–20% band FMCG companies consider healthy.
- [Scheme discount calculator](${SITE.url}/tools/scheme-discount-calculator): converts any buy-X-get-Y-free trade scheme to its true effective discount (10+1 = 9.09%, not 10%) and compares it with a flat percentage discount.

## Trade glossary

Plain-English definitions of the terms Indian distribution, wholesale and retail trade runs on: ${SITE.url}/glossary

${TERMS_SORTED.map((t) => `- [${t.term}](${SITE.url}/glossary/${t.slug})${t.aka?.length ? ` (also: ${t.aka.join(", ")})` : ""}: ${plainTerm(t.short)}`).join("\n")}

## Contact

- Try it free: ${SITE.appUrl}
- Pricing: ${SITE.url}/pricing
- Contact & demo: ${SITE.url}/contact
- Email: ${SITE.supportEmail}
`;

  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
