import { useEffect, useRef } from "react";
import { Pressable, View } from "react-native";
import { icons } from "@overload/shared/design/icons";
import {
  PAGER_COPY,
  pageLabel,
  pageShortLabel,
  pageSlots,
  showsPager,
  type PageMeta,
} from "@overload/shared/pagination/pager";
import { announce } from "./announce";
import { useLargeText } from "./dynamic-type";
import { haptic } from "./haptics";
import { Symbol } from "./Symbol";
import { Text } from "./Text";
import { useTheme } from "./ThemeProvider";

/**
 * The pager (GainPeak 2.0 E5a; design.md §10.1, RD-E-70; preview.tsx §1),
 * the native twin of the web's: `‹ 1 … 3 [4] 5 … 7 ›` under a list, outside
 * its card, hidden with one page. Previous and Next are 44 × 44 icon-only
 * chevrons in `textSecondary` (the map's `pagePrevious` / `pageNext`),
 * disabled at the ends in `edgeStrong`, never faded; the numbers are 44 × 44
 * Pressables, the current one a flat `primary` circle with its foreground
 * (no glow, OD-15) and the selected state. "Page 2 of 7" sits under the row.
 * At the largest text sizes the numbers collapse to "2 of 7".
 *
 * Choosing a page calls `onChange` (the screen REPLACES its items and
 * scrolls to the list's top), gives the selection haptic, and VoiceOver says
 * "Page 3 of 7" once the new page is shown.
 */
export function Pager({
  meta,
  onChange,
  label = PAGER_COPY.label,
  testID,
}: {
  meta: PageMeta;
  onChange: (page: number) => void;
  /** Names the control when a screen has two (Sessions, Rep records). */
  label?: string;
  testID?: string;
}) {
  const { colors, spacing } = useTheme();
  const large = useLargeText();
  const { page, totalPages } = meta;
  // Speak the page once the new one is shown (not on first render).
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    announce(pageLabel(page, totalPages));
  }, [page, totalPages]);

  if (!showsPager(meta)) return null;

  const go = (target: number) => {
    if (target < 1 || target > totalPages || target === page) return;
    void haptic.selection();
    onChange(target);
  };

  const edge = (dir: "prev" | "next") => {
    const target = dir === "prev" ? page - 1 : page + 1;
    const disabled = target < 1 || target > totalPages;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          dir === "prev" ? PAGER_COPY.previousPage : PAGER_COPY.nextPage
        }
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => go(target)}
        testID={testID ? `${testID}-${dir}` : undefined}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor:
            pressed && !disabled ? colors.surfaceRaised : "transparent",
        })}
      >
        <Symbol
          name={
            (dir === "prev"
              ? icons.pagePrevious.sf
              : icons.pageNext.sf) as never
          }
          size={20}
          color={disabled ? colors.edgeStrong : colors.textSecondary}
        />
      </Pressable>
    );
  };

  return (
    <View
      accessibilityLabel={label}
      testID={testID}
      style={{ marginTop: spacing.sm, gap: spacing.xxs }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {edge("prev")}
        {large ? (
          <Text weight="medium" style={{ paddingHorizontal: spacing.sm }}>
            {pageShortLabel(page, totalPages)}
          </Text>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {pageSlots(page, totalPages).map((s) =>
              s.kind === "gap" ? (
                <Text
                  key={s.key}
                  tone="muted"
                  importantForAccessibility="no"
                  accessibilityElementsHidden
                  style={{ width: 14, textAlign: "center" }}
                >
                  …
                </Text>
              ) : (
                <Pressable
                  key={s.page}
                  accessibilityRole="button"
                  accessibilityLabel={PAGER_COPY.page(s.page)}
                  accessibilityState={{ selected: s.current }}
                  onPress={() => go(s.page)}
                  testID={testID ? `${testID}-page-${s.page}` : undefined}
                  style={({ pressed }) => ({
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: s.current
                      ? colors.primary
                      : pressed
                        ? colors.surfaceRaised
                        : "transparent",
                  })}
                >
                  <Text
                    weight={s.current ? "semibold" : "medium"}
                    maxFontSizeMultiplier={1.35}
                    style={{
                      color: s.current
                        ? colors.primaryForeground
                        : colors.foreground,
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {String(s.page)}
                  </Text>
                </Pressable>
              ),
            )}
          </View>
        )}
        {edge("next")}
      </View>
      {large ? null : (
        <Text
          variant="caption"
          tone="muted"
          align="center"
          importantForAccessibility="no"
          accessibilityElementsHidden
        >
          {pageLabel(page, totalPages)}
        </Text>
      )}
    </View>
  );
}
