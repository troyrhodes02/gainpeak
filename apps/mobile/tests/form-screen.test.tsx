/**
 * GAIN-385 — FormScreen insets. Profile's Save sat half under the keyboard
 * (and its bottom padding counted the home indicator twice) because the form
 * was a scroll view nested in a KeyboardAvoidingView. FormScreen is now the
 * screen's root scroll view and lets UIKit compute one bottom inset from the
 * safe area, the tab bar and the keyboard, like every other in-tab form.
 */
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { FormScreen } from "../src/ui/FormScreen";
import { Button } from "../src/ui/Button";
import { spacing } from "../src/ui/theme";
import { Providers } from "./harness";

async function renderForm() {
  await render(
    <Providers>
      <FormScreen testID="form-screen">
        <Button label="Save" onPress={() => {}} />
      </FormScreen>
    </Providers>,
  );
  return screen.getByTestId("form-screen");
}

describe("FormScreen (GAIN-385)", () => {
  it("is one root scroll view that adjusts for the keyboard natively", async () => {
    const scroll = await renderForm();
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(true);
    expect(scroll.props.contentInsetAdjustmentBehavior).toBe("automatic");
    expect(scroll.props.keyboardShouldPersistTaps).toBe("handled");
    // The scroll view is the outermost view: nothing wraps it to pad for the keyboard.
    expect(scroll.parent).toBe(screen.root);
  });

  it("adds no safe-area padding of its own (UIKit's automatic inset already has it)", async () => {
    const scroll = await renderForm();
    const content = StyleSheet.flatten(scroll.props.contentContainerStyle);
    // The harness's safe area has a 34 pt bottom inset; it must not be added.
    expect(content.paddingBottom).toBeUndefined();
    expect(content.padding).toBe(spacing.lg);
  });

  it("keeps the primary button inside the scroll view, so it can scroll clear", async () => {
    const scroll = await renderForm();
    const save = screen.getByRole("button", { name: "Save" });
    let node: typeof save | null = save;
    while (node && node !== scroll) node = node.parent;
    expect(node).toBe(scroll);
  });
});
