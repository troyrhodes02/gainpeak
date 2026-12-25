/**
 * Overload 2.0 D PR 1 (spec §8.1, design §9; RD-D-30): the admin overview's
 * campaign tile uses neutral historical words and never names the retired
 * page. The count it shows is unchanged (accounts recorded with
 * `signup_campaign = blizzy`).
 */
import { renderToStaticMarkup } from "react-dom/server";
import { OverviewTiles } from "@/components/admin/overview";
import type { AdminOverviewDto } from "@/lib/admin/types";

const data: AdminOverviewDto = {
  timeZone: "UTC",
  registered: 40,
  suspended: 0,
  active7: 10,
  active30: 20,
  newThisMonth: 5,
  signupsLastHour: 0,
  signupsLast24h: 1,
  withPlan: 30,
  loggedWorkout: 25,
  fromBlizzy: 3,
  pct: { active7: 25, active30: 50, withPlan: 75, loggedWorkout: 63 },
  monthStart: "2026-12-01",
  cohorts: [],
};

/** Each tile as its label, value and caption, read from the markup. */
function tiles(html: string) {
  const out: { label: string; value: string; caption: string }[] = [];
  const re =
    /<dd[^>]*>([^<]*)<\/dd><dt[^>]*>([^<]*)<\/dt><p[^>]*>([^<]*)<\/p>/g;
  for (const m of html.matchAll(re)) {
    out.push({ value: m[1], label: m[2], caption: m[3] });
  }
  return out;
}

describe("admin overview: the campaign tile (RD-D-30)", () => {
  const html = renderToStaticMarkup(<OverviewTiles data={data} />);

  it("reads 'Creator campaign signups' with the historical caption and the count", () => {
    expect(tiles(html)).toContainEqual({
      label: "Creator campaign signups",
      value: "3",
      caption: "Historical: recorded until the campaign page closed",
    });
  });

  it("never names the retired page", () => {
    expect(html).not.toMatch(/\/blizzy/i);
    expect(html).not.toMatch(/Signed up via/);
  });
});
