"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  Ban,
  ChevronDown,
  Flag,
  Clock,
  Ellipsis,
  Send,
  UserPlus,
  Users,
} from "lucide-react";
import {
  relationshipAction,
  type RelationshipOp,
} from "@/app/(app)/people/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button, buttonVariants } from "@/components/ui/button";
import type { RelationshipValue } from "@overload/shared/social/copy";
import { SOCIAL_COPY } from "@overload/shared/social/copy";
import { PROFILE_COPY } from "@overload/shared/profile/copy";
import { cn } from "@/lib/utils";
import { ReportDialog } from "./report-dialog";

/** One relationship action button (the shared invitation page, Blocked accounts). */
export function RelationshipButton({
  username,
  op,
  label,
  variant = "outline",
  size = "default",
  confirm,
}: {
  username: string;
  op: RelationshipOp;
  label: string;
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary";
  size?: "default" | "sm";
  confirm?: { title: string; body: string; action: string };
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  function run() {
    setError(null);
    start(async () => {
      const r = await relationshipAction({ op, username });
      if (!r.ok) setError(r.error.message);
    });
  }
  const button = (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={pending}
      onClick={confirm ? undefined : run}
      className={
        variant === "ghost" && op === "block"
          ? "text-destructive hover:text-destructive"
          : undefined
      }
    >
      {op === "request" ? <UserPlus aria-hidden /> : null}
      {label}
    </Button>
  );
  return (
    <span className="inline-flex flex-col gap-1">
      {confirm ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>{button}</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
              <AlertDialogDescription>{confirm.body}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={run}>
                {confirm.action}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        button
      )}
      {error ? (
        <span role="alert" className="text-sm text-destructive-text">
          {error}
        </span>
      ) : null}
    </span>
  );
}

/** The relationship states a person's profile draws (design §6.9). */
export type ProfileRelationship = Exclude<RelationshipValue, "self">;

/** A confirmed write: Remove friend or Block (the shipped words). */
type Confirmable = "end" | "block";

function confirmWords(op: Confirmable, username: string) {
  return op === "end"
    ? {
        title: SOCIAL_COPY.removeFriendTitle(username),
        body: SOCIAL_COPY.removeFriendBody,
        action: SOCIAL_COPY.removeFriend,
      }
    : {
        title: SOCIAL_COPY.blockTitle(username),
        body: SOCIAL_COPY.blockBody,
        action: "Block",
      };
}

/**
 * Runs the shipped relationship action for one username, with a confirm
 * step for Remove friend and Block (design §6.9, §8 "Destructive actions").
 * The auth session decides who acts; the username only selects the other
 * person. A refusal is the shipped message, inline; success refreshes the
 * page (the action calls `refresh()`), so the state, the list and the badges
 * move.
 */
function useRelationship(username: string) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirmable | null>(null);
  // The words stay while the dialog closes; the control it was asked from
  // gets focus back when it does (RD-B-94).
  const [shown, setShown] = useState<Confirmable>("block");
  const returnTo = useRef<HTMLElement | null>(null);
  const run = (op: RelationshipOp) => {
    setError(null);
    start(async () => {
      const r = await relationshipAction({ op, username });
      if (!r.ok) setError(r.error.message);
    });
  };
  const ask = (op: Confirmable, from: HTMLElement | null) => {
    returnTo.current = from;
    setShown(op);
    setConfirm(op);
  };
  const dialog = (
    <ConfirmDialog
      open={confirm !== null}
      words={confirmWords(shown, username)}
      onCancel={() => setConfirm(null)}
      onConfirm={() => {
        const op = confirm;
        setConfirm(null);
        if (op) run(op);
      }}
      returnTo={returnTo}
    />
  );
  return { pending, error, run, ask, dialog };
}

/**
 * Focus back on the control a dialog was opened from, when it is still in
 * the page (A6: focus never falls to the document body). Otherwise Radix's
 * default applies.
 */
export function focusBack(
  event: Event,
  returnTo: { current: HTMLElement | null },
) {
  const el = returnTo.current;
  if (el && el.isConnected) {
    event.preventDefault();
    el.focus();
  }
}

function ConfirmDialog({
  open,
  words,
  onCancel,
  onConfirm,
  returnTo,
}: {
  open: boolean;
  words: { title: string; body: string; action: string };
  onCancel: () => void;
  onConfirm: () => void;
  returnTo: { current: HTMLElement | null };
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => (o ? null : onCancel())}>
      <AlertDialogContent onCloseAutoFocus={(e) => focusBack(e, returnTo)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{words.title}</AlertDialogTitle>
          <AlertDialogDescription>{words.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{PROFILE_COPY.cancel}</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={buttonVariants({ variant: "destructive" })}
          >
            {words.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-center text-sm text-destructive-text">
      {error}
    </p>
  ) : null;
}

/** A menu item at least 44 tall (A1 contract §4). */
const MENU_ITEM = "min-h-11 px-3 text-[15px]";

/** The session key Cancel on the send page leaves for the profile's Send. */
export const FOCUS_SEND_KEY = "overload:people:focus-send";

/**
 * A person's two controls (design §6.8 item 6, §6.9; `p3s-friend-*`,
 * `p3s-states-*` frames 1–3): the relationship control on the left and
 * Send a workout on the right, two equal buttons.
 *
 * - Friends: "Friends ▾" (Remove friend, Block; both confirm) and Send a
 *   workout, primary.
 * - Their request: Accept (primary) and Decline replace both.
 * - Your request: "Requested ▾" (Cancel request, Block) and Send a workout,
 *   secondary.
 * - None: Add friend and Send a workout, secondary.
 * - You blocked them: Unblock, full width; no Send.
 *
 * Send a workout is always enabled where it is shown: nothing here knows
 * whether the person accepts workouts from you. The shipped refusal appears
 * only after a send is confirmed (RD-B-42). It takes only the username, the
 * name as typed and the relationship (RD-B-61).
 */
export function RelationshipControl({
  username,
  relationship,
  sendHref,
}: {
  username: string;
  relationship: ProfileRelationship;
  sendHref: string;
}) {
  const { pending, error, run, ask, dialog } = useRelationship(username);
  const sendRef = useRef<HTMLAnchorElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  // Back from the send page's Cancel: focus returns to Send a workout
  // (design §8 "Keyboard").
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(FOCUS_SEND_KEY) === username) {
        window.sessionStorage.removeItem(FOCUS_SEND_KEY);
        sendRef.current?.focus();
      }
    } catch {
      // Storage can be unavailable (private mode); focus simply stays put.
    }
  }, [username]);

  const send = (primary: boolean) => (
    <Button
      asChild
      variant={primary ? "default" : "secondary"}
      className="min-w-0 flex-1"
    >
      <Link ref={sendRef} href={sendHref} data-testid="send-a-workout">
        <Send aria-hidden strokeWidth={2} />
        {SOCIAL_COPY.sendWorkout}
      </Link>
    </Button>
  );

  const menu = (label: string, icon: "friends" | "requested") => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={menuRef}
          type="button"
          variant="secondary"
          disabled={pending}
          className="min-w-0 flex-1"
        >
          {icon === "friends" ? (
            <Users aria-hidden strokeWidth={2} />
          ) : (
            <Clock aria-hidden strokeWidth={2} />
          )}
          {label}
          <ChevronDown aria-hidden strokeWidth={2} className="size-3.5!" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52 rounded-panel">
        {icon === "friends" ? (
          <DropdownMenuItem
            className={MENU_ITEM}
            onSelect={() => ask("end", menuRef.current)}
          >
            {SOCIAL_COPY.removeFriend}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem className={MENU_ITEM} onSelect={() => run("end")}>
            {SOCIAL_COPY.cancelRequest}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={cn(MENU_ITEM, "text-destructive-text")}
          onSelect={() => ask("block", menuRef.current)}
        >
          <Ban aria-hidden strokeWidth={2} />
          {SOCIAL_COPY.block(username)}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  let controls: React.ReactNode;
  if (relationship === "friends") {
    controls = (
      <>
        {menu(PROFILE_COPY.friendsMenu, "friends")}
        {send(true)}
      </>
    );
  } else if (relationship === "incoming") {
    controls = (
      <>
        <Button
          type="button"
          disabled={pending}
          className="min-w-0 flex-1"
          onClick={() => run("accept")}
        >
          <UserPlus aria-hidden strokeWidth={2} />
          {SOCIAL_COPY.accept}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          className="min-w-0 flex-1"
          onClick={() => run("decline")}
        >
          {SOCIAL_COPY.decline}
        </Button>
      </>
    );
  } else if (relationship === "outgoing") {
    controls = (
      <>
        {menu(PROFILE_COPY.requestedMenu, "requested")}
        {send(false)}
      </>
    );
  } else if (relationship === "blocked") {
    controls = (
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        className="w-full"
        onClick={() => run("unblock")}
      >
        {SOCIAL_COPY.unblock}
      </Button>
    );
  } else {
    controls = (
      <>
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          className="min-w-0 flex-1"
          onClick={() => run("request")}
        >
          <UserPlus aria-hidden strokeWidth={2} />
          {SOCIAL_COPY.addFriend}
        </Button>
        {send(false)}
      </>
    );
  }

  return (
    <div className="grid w-full max-w-[420px] gap-2 justify-self-center">
      <div data-testid="relationship-control" className="flex gap-2.5">
        {controls}
      </div>
      <ErrorLine error={error} />
      {dialog}
    </div>
  );
}

/**
 * The profile header's "···" (design §6.8 item 1, §6.9): Block in every
 * state but blocked (confirmed with the shipped words), Unblock when you
 * blocked them. A 44 px capsule, named "More actions".
 */
export function PersonMenu({
  username,
  relationship,
  className,
}: {
  username: string;
  relationship: ProfileRelationship;
  className?: string;
}) {
  const { pending, error, run, ask, dialog } = useRelationship(username);
  const menuRef = useRef<HTMLButtonElement>(null);
  const [reporting, setReporting] = useState(false);
  return (
    <span className={cn("relative inline-flex", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            ref={menuRef}
            type="button"
            aria-label={PROFILE_COPY.moreActions}
            disabled={pending}
            className="grid size-11 place-items-center rounded-full border border-edge-strong bg-card text-foreground hover:bg-surface-raised"
          >
            <Ellipsis aria-hidden strokeWidth={1.75} className="size-5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52 rounded-panel">
          {relationship === "blocked" ? (
            <DropdownMenuItem
              className={MENU_ITEM}
              onSelect={() => run("unblock")}
            >
              {SOCIAL_COPY.unblock}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className={cn(MENU_ITEM, "text-destructive-text")}
              onSelect={() => ask("block", menuRef.current)}
            >
              <Ban aria-hidden strokeWidth={2} />
              {SOCIAL_COPY.block(username)}
            </DropdownMenuItem>
          )}
          {/* Launch readiness (GAIN-377): after Block. */}
          <DropdownMenuItem
            className={MENU_ITEM}
            onSelect={() => setReporting(true)}
          >
            <Flag aria-hidden strokeWidth={2} />
            Report
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog
        open={reporting}
        onOpenChange={setReporting}
        target="profile"
        refValue={username}
        username={username}
        onBlock={
          relationship === "blocked"
            ? undefined
            : () => ask("block", menuRef.current)
        }
      />
      {error ? (
        <span
          role="alert"
          className="absolute top-12 right-0 w-56 text-right text-sm text-destructive-text"
        >
          {error}
        </span>
      ) : null}
      {dialog}
    </span>
  );
}

/**
 * A list row's pill (design §6.6, §6.7): Cancel on a sent request, Add on a
 * search result. The shipped action for that username; a refusal shows
 * inline under it. `onDone` lets a search result show its new state.
 */
export function RelationshipPill({
  username,
  op,
  label,
  tone = "secondary",
  icon,
  ariaLabel,
  onDone,
}: {
  username: string;
  op: "end" | "request";
  label: string;
  tone?: "secondary" | "soft";
  icon?: "addFriend";
  ariaLabel?: string;
  onDone?: (relationship: RelationshipValue) => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        variant={tone === "soft" ? "quiet" : "secondary"}
        disabled={pending}
        aria-label={ariaLabel}
        onClick={() => {
          setError(null);
          start(async () => {
            const r = await relationshipAction({ op, username });
            if (r.ok) onDone?.(r.data.person.relationship);
            else setError(r.error.message);
          });
        }}
        className={
          tone === "soft"
            ? "bg-accent-soft font-semibold text-accent-text hover:ring-1 hover:ring-accent-edge hover:ring-inset"
            : "font-semibold"
        }
      >
        {icon === "addFriend" ? <UserPlus aria-hidden strokeWidth={2} /> : null}
        {label}
      </Button>
      {error ? (
        <span
          role="alert"
          className="max-w-48 text-right text-[13px] text-destructive-text"
        >
          {error}
        </span>
      ) : null}
    </span>
  );
}
