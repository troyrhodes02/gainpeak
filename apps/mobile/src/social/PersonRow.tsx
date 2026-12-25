import type { ComponentRef, Ref, RefObject } from "react";
import {
  AccessibilityInfo,
  Pressable,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import type { PersonDto } from "@overload/shared/contracts/social";
import { icons } from "@overload/shared/design/icons";
import { personName } from "@overload/shared/profile/copy";
import { PlaceholderAvatar } from "../ui/Avatar";
import { buttonAppearance } from "../ui/Button";
import { Symbol } from "../ui/Symbol";
import { Text } from "../ui/Text";
import { fontFamily, inputTextSize, spacing } from "../ui/theme";
import { useTheme } from "../ui/ThemeProvider";

/** The host view of a control focus can return to. */
export type FocusTarget = ComponentRef<typeof Pressable>;

/**
 * Put VoiceOver focus back on the control a confirmation or menu was opened
 * from, when it is still on screen (Overload 2.0 B, RD-B-94's iPhone form;
 * A6: focus is never left on nothing). A control that went away with the
 * change (Accept replaced by Friends ▾) leaves focus to iOS.
 */
export function focusBack(ref: RefObject<FocusTarget | null>): void {
  const el = ref.current;
  if (el) AccessibilityInfo.sendAccessibilityEvent(el, "focus");
}

/** A person row's avatar, in points (`PlaceholderAvatar` size). */
const PERSON_AVATAR = 40;

/** Row padding, the avatar, the gap: where a person row's divider starts. */
export const PERSON_ROW_INSET = spacing.lg + PERSON_AVATAR + spacing.md;

/**
 * A person in a list (Overload 2.0 B design §6.6, §6.7, §13 `PersonRow`;
 * `p3s-friends-*`): the 40-point placeholder avatar, the name as typed (or
 * `@username`, RD-B-21) and a subtitle, at least 60 points tall. The body
 * opens the profile (a chevron when nothing trails it); a trailing control
 * sits beside the body, never inside it, so VoiceOver reaches both. It takes
 * the shipped `PersonDto` only (RD-B-61).
 */
export function PersonRow({
  person,
  subtitle,
  trailing,
  onPress,
  testID,
}: {
  person: PersonDto;
  subtitle: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
  testID?: string;
  /** Read by GroupedList: the hairline starts under the text. */
  dividerInset?: number;
}) {
  const { colors, spacing } = useTheme();
  const name = personName(person);
  const body = (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        minHeight: 44,
      }}
    >
      <PlaceholderAvatar size={PERSON_AVATAR} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" tone="muted">
          {subtitle}
        </Text>
      </View>
      {onPress && !trailing ? (
        <Symbol
          name={icons.disclosure.sf as never}
          size={14}
          color={colors.mutedForeground}
        />
      ) : null}
    </View>
  );
  return (
    <View
      testID={testID}
      style={{
        minHeight: 60,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        paddingLeft: spacing.lg,
        paddingRight: trailing ? spacing.sm : spacing.lg,
        paddingVertical: spacing.sm,
      }}
    >
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${subtitle}`}
          onPress={onPress}
          style={({ pressed }) => ({
            flex: 1,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          {body}
        </Pressable>
      ) : (
        <View
          accessible
          accessibilityLabel={`${name}, ${subtitle}`}
          style={{ flex: 1 }}
        >
          {body}
        </View>
      )}
      {trailing}
    </View>
  );
}

/**
 * A row's pill (design §6.6–§6.8; contract `Button sm`): Accept, Open and
 * Add in `accentSoft` with `accentText`, Cancel and Unblock on the raised
 * secondary surface. A 32-point pill inside a 44-point touch target made of
 * padding (A6: padding, not dead hit slop). The whole target is one button.
 */
export function Pill({
  label,
  onPress,
  tone = "soft",
  icon,
  accessibilityLabel,
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  tone?: "soft" | "secondary";
  icon?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  testID?: string;
}) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: 44, justifyContent: "center" }}
    >
      {({ pressed }) => {
        const look =
          tone === "secondary"
            ? buttonAppearance(theme, "secondary", { pressed, disabled })
            : null;
        const fg = disabled
          ? colors.textSecondary
          : tone === "soft"
            ? colors.accentText
            : (look?.label ?? colors.foreground);
        return (
          <View
            style={{
              minHeight: 32,
              paddingHorizontal: spacing.md + 2,
              borderRadius: radius.full,
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.xs,
              backgroundColor: disabled
                ? colors.surfaceInset
                : tone === "soft"
                  ? colors.accentSoft
                  : look?.background,
              borderWidth: 1,
              borderColor:
                tone === "soft"
                  ? pressed && !disabled
                    ? colors.accentEdge
                    : "transparent"
                  : colors.edgeStrong,
            }}
          >
            {icon ? <Symbol name={icon as never} size={14} color={fg} /> : null}
            <Text
              variant="callout"
              style={{ color: fg, fontFamily: fontFamily.semibold }}
            >
              {label}
            </Text>
          </View>
        );
      }}
    </Pressable>
  );
}

/** A request's × (design §6.6, §10): 44 points, named "Decline {name}". */
export function DeclineButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? colors.surfaceInset : "transparent",
      })}
    >
      <Symbol
        name={icons.close.sf as never}
        size={16}
        color={disabled ? colors.textSecondary : colors.foreground}
      />
    </Pressable>
  );
}

/**
 * A search field in the Layered shape (`p3s-friends-*`, `p3s-states-*`
 * frame 6): the search glyph, the words typed, the system clear button.
 * VoiceOver reads `label`, then `hint`.
 */
export function SearchBox({
  label,
  placeholder,
  value,
  onChangeText,
  hint,
  autoFocus,
  inputRef,
  ...rest
}: Omit<TextInputProps, "ref"> & {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (s: string) => void;
  hint?: string;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        minHeight: 44,
        borderRadius: radius.control,
        borderWidth: 1,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceRaised,
        paddingHorizontal: spacing.md,
      }}
    >
      <Symbol
        name={icons.search.sf as never}
        size={16}
        color={colors.textSecondary}
      />
      <TextInput
        {...rest}
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={label}
        accessibilityHint={hint}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        returnKeyType="search"
        style={{
          flex: 1,
          minHeight: 44,
          color: colors.foreground,
          fontFamily: fontFamily.regular,
          ...inputTextSize("base"),
        }}
      />
    </View>
  );
}

/** A neutral tag at a row's end: "Friends", "Requested" (design §6.7). */
export function RowTag({ label }: { label: string }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={{
        minHeight: 24,
        paddingHorizontal: spacing.sm + 2,
        marginRight: spacing.sm,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.edgeStrong,
        backgroundColor: colors.surfaceRaised,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text size="xs" weight="semibold" tone="muted">
        {label}
      </Text>
    </View>
  );
}
