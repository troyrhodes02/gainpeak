"use server";

import { revalidatePath } from "next/cache";
import { requireAccount } from "@/lib/data/account";
import {
  DomainError,
  toActionResult,
  type ActionResult,
} from "@/lib/actions/result";
import { setVisibility } from "@/lib/profile/showcase";
import type { VisibilitySettingsDto } from "@overload/shared/contracts/visibility";
import {
  isShowcaseCategory,
  parseVisibility,
} from "@overload/shared/profile/showcase";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";

/*
 * Overload 2.0 C (spec §8.7): one showcase category's visibility. The auth
 * session is checked FIRST; the two arguments are client input and only
 * select one of the session account's own settings.
 */
export async function setVisibilityAction(
  category: unknown,
  visibility: unknown,
): Promise<ActionResult<VisibilitySettingsDto>> {
  const account = await requireAccount();
  const result = await toActionResult(async () => {
    if (!isShowcaseCategory(category)) {
      throw new DomainError("validation_error", "There's no such setting.");
    }
    const value = parseVisibility(visibility);
    if (!value) {
      throw new DomainError(
        "validation_error",
        VISIBILITY_COPY.invalidVisibility,
        { visibility: VISIBILITY_COPY.invalidVisibility },
      );
    }
    return setVisibility(account, category, value);
  });
  if (result.ok) {
    revalidatePath("/settings/privacy");
    revalidatePath("/you");
  }
  return result;
}
