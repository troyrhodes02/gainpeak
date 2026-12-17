import { useMemo, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import type { TrendPointDto } from "@overload/shared/contracts/exercise-history";
import { announce } from "../ui/announce";
import { CHART_AXIS_MAX_SCALE, useLargeText } from "../ui/dynamic-type";
import { haptic } from "../ui/haptics";
import { Text } from "../ui/Text";
import { tint } from "../ui/theme";
import { useTheme } from "../ui/ThemeProvider";
import { useWeightUnit } from "../units/weight-unit";
import {
  axisLabels,
  chartGeometry,
  chartSummary,
  PLOT_HEIGHT,
  pointReadout,
  pointSpoken,
  touchedPoint,
  Y_AXIS_WIDTH,
  type SeriesUnit,
} from "./chart-model";

const LABEL_ROW = 20;
const DOT = 8;

/**
 * The one native line chart (Pitch 21i design X2; RD-5–RD-7): the server's
 * trend points, drawn with plain Views — a line of rotated segments, a dot
 * per finished workout, a hollow square for a scheduled-deload week — so it
 * needs no native module and the installed development build keeps working.
 * Tokens only, so it follows light and dark. A tap selects the nearest point
 * within its 44-point column (A6 RD-A6-32), so close points never overlap as
 * targets; the newest is selected first, the readout under the chart says
 * its date, value, and sets (spoken on each choice, A6 RD-A6-29), and a long
 * history scrolls sideways, opening at the newest point. VoiceOver reads one
 * summary sentence; "Show values" lists every point as text. At
 * accessibility text sizes each axis keeps three labels (A6 RD-A6-31).
 *
 * Balanced (GainPeak design.md §3.8, §7 rule 6): the frame is the inner
 * panel inside its card (raised, a 1 pt `edge`, radius 16); the line and
 * points are `brand` in both themes, grid lines `edgeStrong`, axis labels
 * `textSecondary`; the selected point keeps a flat `brand` halo at 20%
 * (a filled circle, never a blur or glow).
 */
export function TrendChart({
  points,
  unit,
  title,
}: {
  points: readonly TrendPointDto[];
  /** The series' unit: the account's weight unit, or "reps" (Weight Units). */
  unit: SeriesUnit;
  title: string;
}) {
  const { colors, radius, spacing } = useTheme();
  // The loads in each point's sets, as VoiceOver says them (Weight Units).
  const loadUnit = useWeightUnit();
  const large = useLargeText();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const geometry = useMemo(
    () => (width > 0 ? chartGeometry(points, width) : null),
    [points, width],
  );
  const current = geometry
    ? geometry.points[selected ?? geometry.points.length - 1]
    : null;
  const labels = geometry ? axisLabels(geometry, large) : null;

  function select(index: number | null) {
    if (index === null || !geometry || index === current?.index) return;
    void haptic.selection();
    setSelected(index);
    // iOS ignores the readout's live region: say the new choice in words
    // (A6 RD-A6-119), replacing the last one rather than queueing behind it.
    announce(pointSpoken(geometry.points[index], unit, loadUnit), {
      queue: false,
    });
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        testID="trend-chart"
        // One element for VoiceOver: the summary sentence. Every value is
        // also listed as text under "Show values" (design X2).
        accessible
        accessibilityRole="image"
        accessibilityLabel={chartSummary(title, unit, points)}
        onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}
        style={{
          height: PLOT_HEIGHT + LABEL_ROW + spacing.sm * 2,
          paddingVertical: spacing.sm,
          borderRadius: radius.panel,
          borderWidth: 1,
          borderColor: colors.edge,
          backgroundColor: colors.surfaceRaised,
          flexDirection: "row",
          overflow: "hidden",
        }}
      >
        {geometry && labels ? (
          <>
            {/* The y axis stays put while a long history scrolls. */}
            <View
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              style={{ width: Y_AXIS_WIDTH, height: PLOT_HEIGHT }}
            >
              {labels.yTicks.map((t) => (
                <Text
                  key={t.value}
                  size="xs"
                  tone="muted"
                  maxFontSizeMultiplier={CHART_AXIS_MAX_SCALE}
                  style={{
                    position: "absolute",
                    right: spacing.xs,
                    top: t.y - 8,
                  }}
                >
                  {String(t.value)}
                </Text>
              ))}
            </View>
            <ScrollView
              ref={scroll}
              horizontal
              scrollEnabled={geometry.scrolls}
              showsHorizontalScrollIndicator={geometry.scrolls}
              onContentSizeChange={() =>
                scroll.current?.scrollToEnd({ animated: false })
              }
            >
              <View
                style={{
                  width: geometry.contentWidth,
                  height: PLOT_HEIGHT + LABEL_ROW,
                }}
              >
                {geometry.ticks.map((t) => (
                  <View
                    key={`grid-${t.value}`}
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: t.y,
                      height: 1,
                      backgroundColor: colors.edgeStrong,
                    }}
                  />
                ))}
                {geometry.segments.map((s, i) => (
                  <View
                    key={`seg-${i}`}
                    testID="trend-segment"
                    style={{
                      position: "absolute",
                      left: s.cx - s.length / 2,
                      top: s.cy - 1,
                      width: s.length,
                      height: 2,
                      borderRadius: 1,
                      backgroundColor: colors.brand,
                      transform: [{ rotate: `${s.angle}rad` }],
                    }}
                  />
                ))}
                {geometry.points.map((p) => {
                  const isSelected = current?.index === p.index;
                  return (
                    <View
                      key={`pt-${p.index}`}
                      testID="trend-point"
                      // Drawn only: the chart is one VoiceOver element, so a
                      // point has no label of its own (A6 RD-A6-122).
                      pointerEvents="none"
                      style={{
                        position: "absolute",
                        left: p.x - 14,
                        top: p.y - 14,
                        width: 28,
                        height: 28,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {isSelected ? (
                        <View
                          testID="trend-point-halo"
                          style={{
                            position: "absolute",
                            width: 20,
                            height: 20,
                            borderRadius: 10,
                            backgroundColor: tint(colors.brand, 0.2),
                          }}
                        />
                      ) : null}
                      <View
                        style={
                          p.deload
                            ? {
                                width: DOT,
                                height: DOT,
                                borderWidth: 1.5,
                                borderColor: colors.textSecondary,
                                backgroundColor: colors.surfaceRaised,
                              }
                            : {
                                width: DOT,
                                height: DOT,
                                borderRadius: DOT / 2,
                                backgroundColor: colors.brand,
                              }
                        }
                      />
                    </View>
                  );
                })}
                {labels.xLabels.map((l) => (
                  <Text
                    key={`x-${l.index}`}
                    size="xs"
                    tone="muted"
                    numberOfLines={1}
                    maxFontSizeMultiplier={CHART_AXIS_MAX_SCALE}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    style={{
                      position: "absolute",
                      top: PLOT_HEIGHT + 2,
                      left: l.x - 32,
                      width: 64,
                      textAlign: "center",
                    }}
                  >
                    {l.label}
                  </Text>
                ))}
                {/* One touch layer over the plot: a tap selects the nearest
                    point within its 44-point column (A6 RD-A6-32). On top
                    and childless, so the touch's x is the plot's. */}
                <Pressable
                  testID="trend-plot"
                  accessible={false}
                  onPress={(e) =>
                    select(touchedPoint(geometry, e.nativeEvent.locationX))
                  }
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: geometry.contentWidth,
                    height: PLOT_HEIGHT + LABEL_ROW,
                  }}
                />
              </View>
            </ScrollView>
          </>
        ) : null}
      </View>
      {current ? (
        <Text
          size="sm"
          accessibilityLiveRegion="polite"
          accessibilityLabel={pointSpoken(current, unit, loadUnit)}
        >
          {pointReadout(current, unit)}
        </Text>
      ) : null}
    </View>
  );
}
