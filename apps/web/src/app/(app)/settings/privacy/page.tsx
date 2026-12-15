import { requireAccount } from "@/lib/data/account";
import { getMyVisibility } from "@/lib/profile/showcase";
import { getMySocial } from "@/lib/social/profiles";
import { SETTINGS_COPY } from "@overload/shared/settings/rows";
import { HELP_CONTEXTS } from "@overload/shared/help/contextual";
import { HelpButton } from "@/components/help/help-button";
import { SettingsSubpage } from "@/components/settings/settings-subpage";
import { PrivacyForm } from "@/components/social/privacy-form";
import { VisibilityLoadFailed } from "@/components/social/visibility-rows";
import { VisibilitySection } from "@/components/social/visibility-section";
import { settle } from "../../you/reads";

export const metadata = { title: "Profile & privacy · Overload" };

/**
 * Settings → Profile & privacy (Pitch 27B W3; its own page since Overload
 * 2.0 A4, RD-A4-17): the shipped form, unchanged in behaviour. You's Edit
 * profile and the People pages link here; an old `/settings#profile-privacy`
 * link is carried over by Settings.
 *
 * Overload 2.0 C (spec §10.1; design §6.1): SHOWN TO FRIENDS sits between
 * the form's search switch and who can send you workouts, from the
 * account's own settings (`getMyVisibility`). That read fails on its own:
 * the section then shows its line with Retry and no control, never a
 * guessed state, and the form is unaffected.
 */
export default async function ProfilePrivacyPage() {
  const account = await requireAccount();
  const [initial, visibility] = await Promise.all([
    getMySocial(account),
    settle("visibility", getMyVisibility(account)),
  ]);
  return (
    <SettingsSubpage
      title={SETTINGS_COPY.privacyTitle}
      intro={SETTINGS_COPY.privacyIntro}
    >
      <PrivacyForm
        initial={initial}
        between={
          visibility.ok ? (
            <VisibilitySection initial={visibility.value} />
          ) : (
            <VisibilityLoadFailed />
          )
        }
      />
      {/* A5 CX3 (`settings.privacy`): the footer's "?". */}
      <div className="-mt-2 flex items-center justify-end gap-0.5 text-[13px] text-text-secondary">
        <span aria-hidden>{HELP_CONTEXTS["settings.privacy"].label}</span>
        <HelpButton context="settings.privacy" />
      </div>
    </SettingsSubpage>
  );
}
