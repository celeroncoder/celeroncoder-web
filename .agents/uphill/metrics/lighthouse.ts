/**
 * Audits the deployed site with Lighthouse on mobile and desktop. For each page and category it
 * writes a check that passes only at a score of 100, and a check per scored audit that passes when
 * Lighthouse colors it green (0.9 or more). The site is a Next.js + Payload app that
 * needs its database to build, so the script audits a deployment instead of a local build.
 *
 * UPHILL_URL picks the deployment, such as a Vercel preview of the branch under test. It defaults
 * to production at the canonical www host (the apex 308-redirects there).
 */

import * as fs from "node:fs";

import * as ChromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";

// `||`, not `??`: CI can pass a defined but empty variable.
const base = (process.env.UPHILL_URL || "https://www.celeroncoder.com").replace(/\/$/, "");

/** Each page template: home, the post list, and two posts (one with code blocks). */
const pages = ["/", "/blog", "/blog/trpc", "/blog/rest-apis-with-rust"];

const categories = ["performance", "accessibility", "best-practices", "seo"] as const;

/**
 * Audits left out on purpose:
 * - meta-description: the site deliberately has no site-wide description (AGENTS.md).
 * - is-crawlable on Vercel previews: Vercel sends `X-Robots-Tag: noindex` on every preview URL,
 *   so it can only pass in production.
 */
const ignored = new Set(["meta-description"]);
if (new URL(base).hostname.endsWith(".vercel.app")) ignored.add("is-crawlable");

const lines: string[] = [];

const chrome = await ChromeLauncher.launch({
  chromeFlags: ["--headless=new", "--no-sandbox"],
});

try {
  // Sequential on purpose: Lighthouse can't run concurrently on one Chrome, and parallel runs
  // would compete for CPU and skew the performance timings.
  for (const formFactor of ["mobile", "desktop"] as const) {
    for (const page of pages) {
      const result = await lighthouse(
        `${base}${page}`,
        { logLevel: "error", onlyCategories: [...categories], port: chrome.port },
        formFactor === "desktop" ? desktopConfig : undefined,
      );
      const report = result?.lhr;
      // A page Lighthouse can't load fails its categories; the other pages still count.
      if (!report || report.runtimeError) {
        const reason = quote(`Lighthouse error: ${report?.runtimeError?.message ?? "no report"}`);
        for (const category of categories)
          lines.push(`${formFactor}: ${category}-score ${quote(page)} fail note ${reason}`);
        continue;
      }

      for (const category of categories) {
        const entry = report.categories[category]!;
        const failing: string[] = [];
        let errored = false;

        for (const reference of entry.auditRefs) {
          if (reference.weight === 0 || ignored.has(reference.id)) continue;
          const audit = report.audits[reference.id]!;
          const item = quote(`${page} ${reference.id}`);
          // An audit that errored (e.g. no LCP element) fails, with its error as the note.
          if (audit.scoreDisplayMode === "error") {
            errored = true;
            failing.push(reference.id);
            lines.push(
              `${formFactor}: ${category}-audits ${item} fail note ${quote(`error: ${audit.errorMessage ?? "unknown"}`)}`,
            );
            continue;
          }
          if (audit.score === null) {
            lines.push(`${formFactor}: ${category}-audits ${item} skip`);
            continue;
          }
          if (audit.score < 1) failing.push(reference.id);
          if (audit.score >= 0.9) {
            lines.push(`${formFactor}: ${category}-audits ${item} pass`);
          } else {
            const reason = [audit.title, audit.displayValue, `score ${audit.score}`]
              .filter(Boolean)
              .join(". ");
            lines.push(`${formFactor}: ${category}-audits ${item} fail note ${quote(reason)}`);
          }
        }

        // The category score Lighthouse shows, with the ignored audits removed from its weights.
        const counted = entry.auditRefs.filter(
          (reference) =>
            reference.weight > 0 &&
            !ignored.has(reference.id) &&
            report.audits[reference.id]!.score !== null,
        );
        const weight = counted.reduce((sum, reference) => sum + reference.weight, 0);
        const score = weight
          ? Math.round(
              (100 *
                counted.reduce(
                  (sum, reference) =>
                    sum + reference.weight * (report.audits[reference.id]!.score ?? 0),
                  0,
                )) /
                weight,
            )
          : 100;
        // Perfect is the goal: anything under 100 fails, with the audits that cost points.
        const below = failing.length ? `; below 1: ${failing.join(", ")}` : "";
        lines.push(
          score === 100 && !errored
            ? `${formFactor}: ${category}-score ${quote(page)} pass`
            : `${formFactor}: ${category}-score ${quote(page)} fail note ${quote(`score ${score}${below}`)}`,
        );
      }
    }
  }
} finally {
  chrome.kill();
}

fs.appendFileSync(process.env.UPHILL_METRICS!, `${lines.join("\n")}\n`);

function quote(text: string): string {
  return `"${text.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}
