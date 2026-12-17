/**
 * Overload 2.0 A1: the Layered native primitives — the card surface (the
 * dark gradient, the card radius and elevation), the ring's words, the type
 * roles, the tag pairs, and the elevation mapping (design.md §2–§5).
 */
import { useEffect } from "react";
import { act, render, screen } from "@testing-library/react-native";
import { colors, elevation, typeScale } from "@overload/shared/design/tokens";
import { Ring } from "../src/ui/Ring";
import { SectionLabel } from "../src/ui/SectionLabel";
import { Chip, Surface } from "../src/ui/Surface";
import { Text } from "../src/ui/Text";
import { buildTheme, elevationStyle, roleStyle } from "../src/ui/theme";
import { ThemeProvider, useThemeContext } from "../src/ui/ThemeProvider";

function Scheme({
  scheme,
  children,
}: {
  scheme: "light" | "dark";
  children: React.ReactNode;
}) {
  const { setPreference } = useThemeContext();
  useEffect(() => setPreference(scheme), [scheme, setPreference]);
  return <>{children}</>;
}

async function renderIn(scheme: "light" | "dark", ui: React.ReactElement) {
  const out = await render(
    <ThemeProvider>
      <Scheme scheme={scheme}>{ui}</Scheme>
    </ThemeProvider>,
  );
  await act(async () => {});
  return out;
}

const flat = (s: unknown): Record<string, unknown> =>
  Array.isArray(s)
    ? Object.assign({}, ...s.map(flat))
    : s && typeof s === "object"
      ? (s as Record<string, unknown>)
      : {};

describe("Surface (the Balanced card)", () => {
  // GainPeak E2 (design.md §3.4, §4.3; RD-E-13): Balanced cards are flat.
  // `surfaceTop` equals `surface`, so the Layered SVG gradient is gone in
  // both themes; the card keeps its radius (24), the 1-point ring and one
  // neutral shadow.
  it("dark: the card radius, edge, a flat surface and no gradient", async () => {
    await renderIn(
      "dark",
      <Surface testID="card">
        <Text>Upper B</Text>
      </Surface>,
    );
    const card = screen.getByTestId("card");
    const style = flat(card.props.style);
    expect(style.borderRadius).toBe(24);
    expect(style.backgroundColor).toBe(colors.dark.surface);
    expect(style.borderColor).toBe(colors.dark.cardRing);
    expect(style.shadowOpacity).toBeGreaterThan(0);
    expect(colors.dark.surfaceTop).toBe(colors.dark.surface);
    expect(JSON.stringify(screen.toJSON())).not.toContain(
      "RNSVGLinearGradient",
    );
    expect(screen.queryByTestId("card-gradient")).toBeNull();
    expect(screen.getByText("Upper B")).toBeTruthy();
  });

  it("light: a flat white card, no gradient", async () => {
    await renderIn(
      "light",
      <Surface testID="card">
        <Text>Upper B</Text>
      </Surface>,
    );
    expect(flat(screen.getByTestId("card").props.style).backgroundColor).toBe(
      colors.light.surface,
    );
    expect(JSON.stringify(screen.toJSON())).not.toContain(
      "RNSVGLinearGradient",
    );
  });

  it("hero: the top light, a 1-point line inset 28 on the top edge", async () => {
    await renderIn(
      "dark",
      <Surface testID="card" hero>
        <Text>Upper B</Text>
      </Surface>,
    );
    // Decoration, hidden from VoiceOver.
    const line = flat(
      screen.getByTestId("top-light", { includeHiddenElements: true }).props
        .style,
    );
    expect(line).toMatchObject({
      position: "absolute",
      top: -1,
      left: 28,
      right: 28,
      height: 1,
    });
    expect(line.width).toBeUndefined();
  });

  it("no hero: no top light", async () => {
    await renderIn(
      "dark",
      <Surface testID="card">
        <Text>Upper B</Text>
      </Surface>,
    );
    expect(
      screen.queryByTestId("top-light", { includeHiddenElements: true }),
    ).toBeNull();
  });
});

describe("Surface edge cases (A1 review)", () => {
  it("unpadded: the outer view casts the shadow, an inner view clips the rows", async () => {
    await renderIn(
      "light",
      <Surface testID="card" padded={false} style={{ marginTop: 8 }}>
        <Text>Row</Text>
      </Surface>,
    );
    const outer = screen.getByTestId("card");
    const o = flat(outer.props.style);
    expect(o.shadowOpacity).toBeGreaterThan(0);
    expect(o.overflow).toBeUndefined();
    expect(o.marginTop).toBe(8);
    const inner = outer.children[0] as unknown as { props: { style: unknown } };
    const i = flat(inner.props.style);
    expect(i.overflow).toBe("hidden");
    expect(i.borderRadius).toBe(24);
    expect(i.borderColor).toBe(colors.light.cardRing);
    expect(i.marginTop).toBeUndefined();
  });

  it("a caller's own fill replaces the surface color", async () => {
    await renderIn(
      "dark",
      <Surface testID="card" style={{ backgroundColor: "#1f232b" }}>
        <Text>Editing</Text>
      </Surface>,
    );
    expect(flat(screen.getByTestId("card").props.style).backgroundColor).toBe(
      "#1f232b",
    );
    expect(JSON.stringify(screen.toJSON())).not.toContain(
      "RNSVGLinearGradient",
    );
  });
});

describe("Ring", () => {
  it("shows one line and says it in words", async () => {
    await renderIn(
      "light",
      <Ring value={0.86} label="86%" accessibilityLabel="86 percent of goal" />,
    );
    const ring = screen.getByLabelText("86 percent of goal");
    // One label, said once (A6 RD-A6-30, RD-A6-111): no separate value
    // repeats the number, and the ring is one element for VoiceOver.
    expect(ring.props.accessibilityValue).toBeUndefined();
    expect(ring.props.accessible).toBe(true);
    expect(screen.getByText("86%").props.numberOfLines).toBe(1);
  });
});

describe("type roles and section labels", () => {
  it("a role sets size, line height, Geist weight and tracking", () => {
    // Balanced (GainPeak E1, design.md §4.2): display 46 / 52 at 500.
    expect(roleStyle("display")).toEqual({
      fontSize: 46,
      lineHeight: 52,
      fontFamily: "Geist_500Medium",
      letterSpacing: -1.84,
    });
    // Labels are sentence case at 500 now, never uppercase.
    expect(roleStyle("label")).toEqual({
      fontSize: typeScale.label.size,
      lineHeight: 16,
      fontFamily: "Geist_500Medium",
      letterSpacing: 0,
    });
    // The greeting is the one role in Geist Light (300).
    expect(roleStyle("greeting")).toMatchObject({
      fontSize: 24,
      fontFamily: "Geist_300Light",
    });
  });

  // GainPeak E2 (design.md §3.2, §7 rule 2): on a screen a section header is
  // the sentence-case sectionTitle (17 / 500) in the text color; inside a
  // card it is the 12.5 / 500 label in the secondary color. Never uppercase.
  it("a section header is the sectionTitle role in the text color", async () => {
    await renderIn("dark", <SectionLabel>Goals</SectionLabel>);
    const label = screen.getByRole("header", { name: "Goals" });
    const style = flat(label.props.style);
    expect(style.color).toBe(colors.dark.foreground);
    expect(style.fontSize).toBe(typeScale.sectionTitle.size);
    expect(style.fontFamily).toBe("Geist_500Medium");
    expect(style.textTransform).toBeUndefined();
  });

  it("an in-card label is the label role in the secondary text color", async () => {
    await renderIn("dark", <SectionLabel variant="label">Trend</SectionLabel>);
    const label = screen.getByRole("header", { name: "Trend" });
    const style = flat(label.props.style);
    expect(style.color).toBe(colors.dark.textSecondary);
    expect(style.fontSize).toBe(typeScale.label.size);
    expect(style.textTransform).toBeUndefined();
  });
});

describe("tags use the Layered status pairs", () => {
  it.each([
    ["progress", "progressFill", "progressText"],
    ["deload", "deloadFill", "deloadText"],
    ["primary", "accentSoft", "accentText"],
  ] as const)("%s", async (tone, fill, text) => {
    await renderIn("dark", <Chip label="Tag" tone={tone} />);
    const label = screen.getByText("Tag");
    expect(flat(label.props.style).color).toBe(colors.dark[text]);
    expect(JSON.stringify(screen.toJSON())).toContain(colors.dark[fill]);
  });
});

describe("elevationStyle", () => {
  // PR #533 review: iOS has no spread, so the web's tucked shadow (negative
  // spread) is cast at the card's full size and read heavier than the board
  // in light. The mapping now tucks it: radius shortened by the spread, the
  // offset lifted by half of it, the opacity faded by the share of the blur
  // the spread hides.
  it("maps the token's largest shadow to iOS shadow props, tucked by a negative spread", () => {
    const dark = elevation.dark.card[0];
    expect(elevationStyle(buildTheme("dark"), "card")).toEqual({
      shadowColor: "#000000",
      shadowOpacity:
        Math.round((0xd9 / 255) * (1 + dark.spread / dark.blur) * 1000) / 1000,
      shadowRadius: (dark.blur + dark.spread) / 2,
      shadowOffset: { width: 0, height: dark.y + dark.spread / 2 },
    });
    // Light: 0 14 32 −20 at 30% becomes radius 6, offset 4, opacity 0.113.
    expect(elevationStyle(buildTheme("light"), "card")).toEqual({
      shadowColor: "#101114",
      shadowOpacity: 0.113,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 4 },
    });
  });
});
