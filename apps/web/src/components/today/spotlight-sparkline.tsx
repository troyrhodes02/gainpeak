"use client";

import { useId } from "react";
import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  YAxis,
} from "recharts";
import type { SpotlightDto } from "@overload/shared/contracts/views";

type Point = NonNullable<SpotlightDto["sparkline"]>[number];

/**
 * The Spotlight's sparkline (design.md §10.3; RD-A3-35): the server's last
 * trend points, no axes and no tooltip, drawn with Recharts (the one web
 * chart library). Balanced (GainPeak design.md §3.8): a 2.25 `brand` line,
 * a `brand` area fading from 22% (light 10%) to nothing, scheduled-deload
 * points hollow, and the latest point a `brand` dot with a `surface` stroke
 * and the flat 20% halo (a filled circle, not blur; OD-15).
 * Drawn at its final state (no animation), which is also the Reduce Motion
 * behaviour. Hidden from assistive technology: the card's sentence says it.
 */
export function SpotlightSparkline({ points }: { points: Point[] }) {
  const data = points.map((p, i) => ({ i, v: p.value, d: p.scheduledDeload }));
  const last = data.length - 1;
  const fillId = `spark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div
      aria-hidden
      data-testid="spotlight-sparkline"
      data-points={points.length}
      className="h-[84px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 6, bottom: 2, left: 6 }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0"
                stopColor="var(--color-brand)"
                className="[stop-opacity:0.1] dark:[stop-opacity:0.22]"
              />
              <stop offset="1" stopColor="var(--color-brand)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area
            type="linear"
            dataKey="v"
            stroke="none"
            fill={`url(#${fillId})`}
            fillOpacity={1}
            isAnimationActive={false}
            baseValue="dataMin"
          />
          <Line
            type="linear"
            dataKey="v"
            stroke="var(--color-brand)"
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            isAnimationActive={false}
            activeDot={false}
            dot={(props: {
              cx?: number;
              cy?: number;
              index?: number;
              payload?: { d: boolean };
            }) => {
              const { cx, cy, index, payload } = props;
              const key = `dot-${index}`;
              if (cx === undefined || cy === undefined) return <g key={key} />;
              if (index === last)
                return (
                  <g key={key}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={10}
                      fill="var(--color-brand)"
                      fillOpacity={0.2}
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={4.5}
                      fill="var(--color-brand)"
                      stroke="var(--color-surface)"
                      strokeWidth={2}
                    />
                  </g>
                );
              if (payload?.d)
                return (
                  <circle
                    key={key}
                    cx={cx}
                    cy={cy}
                    r={3.5}
                    fill="var(--color-surface)"
                    stroke="var(--color-brand)"
                    strokeWidth={1.5}
                  />
                );
              return <g key={key} />;
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
