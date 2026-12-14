"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, X } from "lucide-react";
import { toast } from "sonner";
import { sendToPersonAction } from "@/app/(app)/people/actions";
import type { SendSourceItem, SendSources } from "@/lib/profile/send-sources";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FOCUS_SEND_KEY, focusBack } from "./relationship-actions";
import { HEADER_CAPSULE } from "./person-profile";
import { SendSourcesList, sourceKey } from "./send-sources-list";

/**
 * The send page's Cancel (design §6.10, §8 "Keyboard"): back to the
 * profile, where focus lands on Send a workout.
 */
export function CancelSendLink({
  username,
  profileHref,
}: {
  username: string;
  profileHref: string;
}) {
  return (
    <Link
      href={profileHref}
      aria-label={PROFILE_COPY.cancel}
      onClick={() => {
        try {
          window.sessionStorage.setItem(FOCUS_SEND_KEY, username);
        } catch {
          // Storage can be unavailable; the link still goes back.
        }
      }}
      className={HEADER_CAPSULE}
    >
      <X aria-hidden strokeWidth={2} className="size-[18px]" />
    </Link>
  );
}

/**
 * S1 Send a workout (Overload 2.0 B, spec §10.1, §8.6; design §6.10;
 * RD-B-16, RD-B-42, RD-B-60): the lifter's own sources, then the shipped
 * confirmation ("{Name} gets {title} under Shared with me and decides
 * whether to add it.") with Send, through `sendToPersonAction`, which calls
 * the unchanged `sendInvitation` as the session's account. Nothing here
 * knows whether the person accepts workouts: a refusal (not accepting, the
 * cap, the rate limit, not found) is the shipped message, shown at the top
 * after Send, and the picker stays open. Success says "Sent to @{username}."
 * and returns to the profile, whose Between you gains the row.
 */
export function SendPicker({
  username,
  name,
  sources,
  profileHref,
}: {
  username: string;
  name: string;
  sources: SendSources;
  profileHref: string;
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState<SendSourceItem | null>(null);
  // The words stay while the dialog closes; the row it was opened from gets
  // focus back when it does (RD-B-94).
  const [shown, setShown] = useState<SendSourceItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  function send(item: SendSourceItem) {
    setError(null);
    start(async () => {
      const r = await sendToPersonAction(username, item.kind, item.sourceId);
      setChosen(null);
      if (r.ok) {
        toast(
          r.data.refreshed
            ? SOCIAL_COPY.refreshed(username)
            : SOCIAL_COPY.sent(username),
        );
        router.push(profileHref);
      } else {
        setError(r.error.message);
      }
    });
  }

  return (
    <div className="grid gap-4">
      {error ? (
        <p
          role="alert"
          data-testid="send-refused"
          className="layered-panel rounded-panel px-3.5 py-3 text-[15px] leading-[21px]"
        >
          {error}
        </p>
      ) : null}
      <div ref={listRef}>
        <SendSourcesList
          sources={sources}
          disabled={pending}
          onPick={(item) => {
            setError(null);
            returnTo.current =
              [
                ...(listRef.current?.querySelectorAll<HTMLElement>(
                  "[data-send-source]",
                ) ?? []),
              ].find((el) => el.dataset.sendSource === sourceKey(item)) ?? null;
            setShown(item);
            setChosen(item);
          }}
        />
      </div>
      <AlertDialog
        open={chosen !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setChosen(null);
        }}
      >
        {shown ? (
          <AlertDialogContent onCloseAutoFocus={(e) => focusBack(e, returnTo)}>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {SOCIAL_COPY.sendTo(shown.title)}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {SOCIAL_COPY.confirmBody(name, shown.title)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>
                {PROFILE_COPY.cancel}
              </AlertDialogCancel>
              <Button
                type="button"
                disabled={pending}
                onClick={() => send(shown)}
              >
                <Send aria-hidden strokeWidth={2} />
                {SOCIAL_COPY.send}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        ) : null}
      </AlertDialog>
    </div>
  );
}
