/**
 * Captures the raw native screens for the App Store screenshots (GAIN-384).
 *
 *   npx tsx scripts/appstore-shots/capture.ts --raw <dir> [--shot <id>]
 *
 * It drives the booted iOS simulator with `xcrun simctl` only. For each shot
 * it sets the clean status bar and the shot's appearance, opens the screen by
 * deep link, then waits for the operator to do the shot's one manual step
 * (an expand, a scroll, a set entered), and saves the simulator's own
 * screenshot as <raw>/<id>.png. Nothing is drawn or edited: the file is the
 * simulator's pixels, checked to be exactly OUTPUT.
 *
 * Preconditions (docs/marketing/appstore-screenshots.md has the full steps):
 * - the booted simulator is CAPTURE_DEVICE, with a Release build of the
 *   development app (bundle app.overloadtraining.dev, staging API) installed;
 * - the app is signed in as the dedicated gainpeak-dev screenshot account
 *   (`npm run dev:test-account`), never a real person's account and never
 *   Production;
 * - --raw is outside the repository.
 *
 * Operator tooling: never imported by `src/`, writes only to --raw.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { CAPTURE_DEVICE, OUTPUT, SHOTS, pngSize } from "./shots";

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const DEV_BUNDLE = "app.overloadtraining.dev";
const SCHEME = "overload-dev";

/** How each shot is reached, and the one thing the operator does there. */
const STEPS: Record<string, { route: string; manual: string }> = {
  today: {
    route: "today",
    manual: "Leave Today scrolled to the top.",
  },
  call: {
    route: "history/exercise-history/<bench exercise id>",
    manual: "Tap the Next time card to show the call's reason.",
  },
  workout: {
    route: "today",
    manual:
      "Start workout, choose the gym, log set 1 (185 × 8, RIR 2), enter set 2 " +
      "(8 reps, RIR 2) without logging it, and scroll to the top. Do this shot last: it starts a workout.",
  },
  plan: { route: "plan", manual: "Leave Plan scrolled to the top." },
  trend: {
    route: "history/exercise-history/<bench exercise id>",
    manual: "Scroll until the Trend card sits under the header.",
  },
  goals: { route: "goals", manual: "Leave Goals scrolled to the top." },
};

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function simctl(...args: string[]): string {
  return execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8" });
}

function bootedDevice(): { udid: string; name: string } {
  const list = JSON.parse(simctl("list", "devices", "booted", "--json")) as {
    devices: Record<string, { udid: string; name: string; state: string }[]>;
  };
  const booted = Object.values(list.devices)
    .flat()
    .filter((d) => d.state === "Booted");
  if (booted.length !== 1)
    throw new Error(`boot exactly one simulator (found ${booted.length})`);
  return booted[0];
}

async function main() {
  const rawArg = arg("--raw");
  if (!rawArg) throw new Error("missing --raw <dir>");
  const raw = path.resolve(rawArg);
  if (raw === REPO_ROOT || raw.startsWith(REPO_ROOT + path.sep))
    throw new Error("--raw must be outside the repository");

  const only = arg("--shot");
  const shots = only ? SHOTS.filter((s) => s.id === only) : SHOTS;
  if (shots.length === 0) throw new Error(`unknown shot ${only}`);

  const device = bootedDevice();
  if (device.name !== CAPTURE_DEVICE)
    throw new Error(
      `booted simulator is ${device.name}, need ${CAPTURE_DEVICE}`,
    );
  // Throws if the development app is not installed.
  simctl("get_app_container", device.udid, DEV_BUNDLE);

  fs.mkdirSync(raw, { recursive: true });
  simctl(
    "status_bar",
    device.udid,
    "override",
    "--time",
    "9:41",
    "--dataNetwork",
    "wifi",
    "--wifiMode",
    "active",
    "--wifiBars",
    "3",
    "--cellularMode",
    "notSupported",
    "--batteryState",
    "discharging",
    "--batteryLevel",
    "100",
  );

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    // The workout shot changes Today, so it always runs last.
    const ordered = [...shots].sort(
      (a, b) => Number(a.id === "workout") - Number(b.id === "workout"),
    );
    for (const shot of ordered) {
      const step = STEPS[shot.id];
      if (!step) throw new Error(`no capture step for ${shot.id}`);
      simctl("ui", device.udid, "appearance", shot.appearance);
      let route = step.route;
      if (route.includes("<")) {
        const id = (
          await rl.question(`${shot.id}: exercise id for ${route}: `)
        ).trim();
        route = route.replace(/<[^>]+>/, id);
      }
      simctl("openurl", device.udid, `${SCHEME}://${route}`);
      await rl.question(
        `${shot.id} (${shot.appearance}): ${step.manual} Press Enter to capture. `,
      );
      const file = path.join(raw, `${shot.id}.png`);
      simctl("io", device.udid, "screenshot", "--type=png", file);
      const size = pngSize(fs.readFileSync(file));
      if (size.width !== OUTPUT.width || size.height !== OUTPUT.height)
        throw new Error(
          `${file} is ${size.width}×${size.height}, need ${OUTPUT.width}×${OUTPUT.height}`,
        );
      console.log(`captured ${file}`);
    }
  } finally {
    rl.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
