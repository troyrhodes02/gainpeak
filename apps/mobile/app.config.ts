import type { ConfigContext, ExpoConfig } from "expo/config";
import {
  checkEasTarget,
  checkMobileEnvironment,
  mentionsProduction,
} from "../../packages/shared/src/mobile/environment.ts";
import { splashBackground } from "../../packages/shared/src/design/splash.ts";

// Expo evaluates this file with Node, which strips the shared package's
// TypeScript natively (Node >= 22.18; eas.json pins the build's Node). The
// explicit .ts paths are deliberate: the config loader does not resolve the
// workspace package's source exports.

/**
 * The Overload iPhone app's Expo config (Pitch 21d spec §7, §13; Pitch 21l
 * spec §3–§4).
 *
 * Two targets, never mixed. A Production target (any of
 * EXPO_PUBLIC_OVERLOAD_ENV=production, EAS_BUILD_PROFILE=production, or
 * EAS_UPDATE_CHANNEL=production) is checked by `productionConfig` below
 * against packages/shared/src/mobile/production-environment.ts, which is
 * loaded ONLY then: every file this config loads is an input to the runtime
 * fingerprint, and the staging build's runtime must not move (21l RD-19).
 *
 * Every other target is staging, unchanged since 21d. This file refuses,
 * before anything is bundled or built:
 *   - an environment other than staging;
 *   - a Production Supabase key or reference in any public value;
 *   - an EAS build profile other than development / development-simulator;
 *   - an update channel other than staging, when EAS_UPDATE_CHANNEL is set
 *     (`npm run update:staging` sets it; eas-cli itself may not). The fence
 *     that always holds is in eas.json: every build listens to `staging`
 *     only, so an update published to any other channel reaches no build.
 * Problems name the variable, never its value.
 */

const VERSION = "0.1.0";

/** The EAS project (public identifier, not a secret). */
const EAS_PROJECT_ID: string | null = "3b322e4a-1bf6-422e-9feb-3aa859dffb46";

/**
 * Pitch 21l: the TestFlight app's identity (RD-16–RD-18). 1.1.0 from the
 * GainPeak 2.0 build (GAIN-375; O2-D OQ-D-9's default): every earlier build
 * reports 1.0.0 in `X-Overload-App-Version`, so a new marketing version is
 * what lets the minimum-version gate later retire them (and the legacy API
 * origin they embed). The build number stays remote and auto-incremented.
 */
const PRODUCTION_VERSION = "1.1.0";

type ProductionModule =
  typeof import("../../packages/shared/src/mobile/production-environment.ts");

/** Any Production signal (21l spec §3); spelled out here so staging loads nothing. */
function isProductionTarget(): boolean {
  return (
    process.env.EXPO_PUBLIC_OVERLOAD_ENV?.trim() === "production" ||
    process.env.EAS_BUILD_PROFILE === "production" ||
    process.env.EAS_UPDATE_CHANNEL === "production"
  );
}

/**
 * Photos, camera, and video (Pitch 21j feedback screenshots; Pitch 28 R1
 * progress cards, RD-31 to RD-33). The same strings on both targets. A
 * photo or video is used on the device and never uploaded. Card videos are
 * made without sound: iOS asks for the microphone only because its camera
 * records video with audio.
 */
export const CARD_MEDIA_STRINGS = {
  photos:
    "GainPeak opens your photos only when you choose a screenshot for feedback or a photo or video for a progress card.",
  camera:
    "GainPeak uses the camera only when you take a photo or video for a progress card.",
  microphone:
    "The camera asks for the microphone when you record a video. GainPeak makes card videos without sound.",
  photosAdd:
    "GainPeak saves a progress card to your photos only when you choose Save Image or Save Video.",
} as const;

/**
 * The GainPeak icon and splash (Overload 2.0 phase E1; RD-E-21, RD-E-22),
 * derived from the master by `npm run brand:derive`. The same on both
 * targets. The display names say GainPeak; every identifier (bundle ids,
 * slug, owner, project id, schemes, channels) keeps the Overload name
 * (RD-E-60, pinned by tests/native-identity.test.ts).
 */
const ICON = "./assets/brand/gainpeak-icon.png";
const IOS_ICON = {
  light: ICON,
  dark: "./assets/brand/gainpeak-icon-dark.png",
  tinted: "./assets/brand/gainpeak-icon-tinted.png",
};
const SPLASH_IMAGE = "./assets/brand/gainpeak-splash.png";

/**
 * The app-level privacy manifest (R-8, GAIN-378): every required-reason API
 * the app and its native modules use, declared explicitly instead of relying
 * on each static pod's own bundle reaching the aggregate. React Native and
 * expo-constants, -eas-client, -localization, -system-ui and -updates read
 * UserDefaults (CA92.1); expo-application, expo-file-system and React Native
 * read file timestamps (C617.1, 0A2A.1, 3B52.1); React Native reads the boot
 * time (35F9.1); expo-file-system reads free disk space (E174.1, 85F4.1). No
 * tracking and no tracking domains.
 *
 * Collected data types (GAIN-378, 2026-12-31): what this app sends off the
 * device and GainPeak or a processor keeps, matching the App Store Connect
 * answers in app-privacy-answers.md, which holds the evidence for each. Only
 * data the app (or a dependency bundled in it) actually transmits is listed;
 * the web's Stripe checkout data is not, because the app never sends it.
 * Device ID and Crash Data are expo-updates' (EAS-Client-ID; Expo-Fatal-Error
 * and failed update ids): expo-updates 58 ships no privacy manifest of its
 * own (59 adds one), so the app declares them for it, as Expo's
 * store-privacy-declarations guidance answers them.
 */
const APP_FUNCTIONALITY = "NSPrivacyCollectedDataTypePurposeAppFunctionality";
const ANALYTICS = "NSPrivacyCollectedDataTypePurposeAnalytics";
const collected = (
  type: string,
  linked: boolean,
  purposes: readonly string[],
) => ({
  NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`,
  NSPrivacyCollectedDataTypeLinked: linked,
  NSPrivacyCollectedDataTypeTracking: false,
  NSPrivacyCollectedDataTypePurposes: [...purposes],
});
const COLLECTED_DATA_TYPES = [
  // Sign-up and Profile (first and last name; optional display name).
  collected("Name", true, [APP_FUNCTIONALITY]),
  // Sign-in, sign-up and the password-reset request.
  collected("EmailAddress", true, [APP_FUNCTIONALITY]),
  // Plans, workouts, sets, cardio, goals; the admin adoption counts read
  // whether an account has a plan or a logged set (Analytics).
  collected("Fitness", true, [APP_FUNCTIONALITY, ANALYTICS]),
  // A feedback screenshot the user attaches (progress cards never upload).
  collected("PhotosorVideos", true, [APP_FUNCTIONALITY]),
  // Feedback category and message.
  collected("CustomerSupport", true, [APP_FUNCTIONALITY]),
  // Custom exercises, gyms, bio, shares and invitations, reports.
  collected("OtherUserContent", true, [APP_FUNCTIONALITY]),
  // The in-app social graph (friends and blocks), never the address book.
  collected("Contacts", true, [APP_FUNCTIONALITY]),
  // People and exercise search queries, kept in the host's request logs
  // without an account identifier.
  collected("SearchHistory", false, [APP_FUNCTIONALITY]),
  // Account id and username; distinct accounts are counted (Analytics).
  collected("UserID", true, [APP_FUNCTIONALITY, ANALYTICS]),
  // expo-updates: the random per-install EAS client id.
  collected("DeviceID", false, [APP_FUNCTIONALITY, ANALYTICS]),
  // Last-active date, tour progress, release notes seen.
  collected("ProductInteraction", true, [APP_FUNCTIONALITY, ANALYTICS]),
  // expo-updates: the launch error text and failed update ids.
  collected("CrashData", false, [APP_FUNCTIONALITY]),
  // IP address and user agent on the account's auth sessions; the bot check.
  collected("OtherDiagnosticData", true, [APP_FUNCTIONALITY]),
  // Time zone (sign-ups per day: Analytics), appearance, unit, age-check
  // outcome, acceptance records.
  collected("OtherDataTypes", true, [APP_FUNCTIONALITY, ANALYTICS]),
];

const PRIVACY_MANIFESTS = {
  NSPrivacyTracking: false,
  NSPrivacyTrackingDomains: [],
  NSPrivacyCollectedDataTypes: COLLECTED_DATA_TYPES,
  NSPrivacyAccessedAPITypes: [
    {
      NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
      NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
    },
    {
      NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp",
      NSPrivacyAccessedAPITypeReasons: ["C617.1", "0A2A.1", "3B52.1"],
    },
    {
      NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime",
      NSPrivacyAccessedAPITypeReasons: ["35F9.1"],
    },
    {
      NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace",
      NSPrivacyAccessedAPITypeReasons: ["E174.1", "85F4.1"],
    },
  ],
};

const CARD_MEDIA_PLUGINS: ExpoConfig["plugins"] & object = [
  [
    "expo-image-picker",
    {
      photosPermission: CARD_MEDIA_STRINGS.photos,
      cameraPermission: CARD_MEDIA_STRINGS.camera,
      microphonePermission: CARD_MEDIA_STRINGS.microphone,
    },
  ],
  [
    "expo-video",
    { supportsBackgroundPlayback: false, supportsPictureInPicture: false },
  ],
];

const CARD_MEDIA_INFO_PLIST = {
  NSPhotoLibraryAddUsageDescription: CARD_MEDIA_STRINGS.photosAdd,
};

/**
 * The Production config: the Production API and Supabase project only, no
 * dev launcher, no local-network exception, its own bundle id and channel.
 * Refuses any staging value, a staging profile or channel, and a local API.
 */
function productionConfig(config: ConfigContext["config"]): ExpoConfig {
  // Loaded only here, so the staging fingerprint never includes it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const prod: ProductionModule = require("../../packages/shared/src/mobile/production-environment.ts");
  const env = prod.checkProductionEnvironment({
    environment: process.env.EXPO_PUBLIC_OVERLOAD_ENV,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    localApiOrigin: process.env.EXPO_PUBLIC_LOCAL_API_ORIGIN,
  });
  // As for staging: eas-cli evaluates this file once before it injects the EAS
  // environment, so a value that is simply absent is left to the bundle step
  // and the launch check. A value that is present and wrong is refused. On the
  // EAS builder (EAS_BUILD=true) the environment is injected, so an absent
  // value is refused there: a Production build never ships without its key
  // (21l review #2).
  const onBuilder = process.env.EAS_BUILD === "true";
  const absent = (name: string) => !onBuilder && !process.env[name]?.trim();
  const problems = [
    ...(env.ok ? [] : env.problems).filter(
      (p) =>
        !(
          p.startsWith("EXPO_PUBLIC_OVERLOAD_ENV") &&
          absent("EXPO_PUBLIC_OVERLOAD_ENV")
        ) &&
        !(
          p === "EXPO_PUBLIC_SUPABASE_ANON_KEY is missing" &&
          absent("EXPO_PUBLIC_SUPABASE_ANON_KEY")
        ),
    ),
    ...prod.checkProductionEasTarget({
      environment: process.env.EXPO_PUBLIC_OVERLOAD_ENV,
      profile: process.env.EAS_BUILD_PROFILE,
      channel: process.env.EAS_UPDATE_CHANNEL,
    }),
    ...Object.entries(process.env)
      .filter(([name]) => name.startsWith("EXPO_PUBLIC_"))
      .filter(([, value]) => prod.mentionsStaging(value))
      .map(([name]) => `${name} names staging`),
  ];
  if (problems.length > 0) {
    throw new Error(
      `Overload mobile config refused (Production):\n- ${[...new Set(problems)].join("\n- ")}`,
    );
  }
  if (!EAS_PROJECT_ID)
    throw new Error(
      "Overload mobile config refused (Production):\n- the EAS project id is missing",
    );

  return {
    ...config,
    name: "GainPeak",
    slug: "overload",
    owner: "wtrhodes",
    scheme: "overload",
    version: PRODUCTION_VERSION,
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    icon: ICON,
    platforms: ["ios"],
    ios: {
      bundleIdentifier: "app.overloadtraining",
      icon: IOS_ICON,
      supportsTablet: false,
      config: { usesNonExemptEncryption: false },
      infoPlist: { ...CARD_MEDIA_INFO_PLIST },
      privacyManifests: PRIVACY_MANIFESTS,
    },
    runtimeVersion: { policy: "fingerprint" },
    updates: {
      url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
      checkAutomatically: "ON_LOAD" as const,
    },
    extra: { eas: { projectId: EAS_PROJECT_ID } },
    plugins: [
      "expo-router",
      // R-8 (GAIN-378): the app never uses Face ID, so no Face ID purpose.
      ["expo-secure-store", { faceIDPermission: false }],
      ...CARD_MEDIA_PLUGINS,
      [
        "expo-splash-screen",
        {
          image: SPLASH_IMAGE,
          imageWidth: 96,
          backgroundColor: splashBackground.light,
          dark: {
            image: SPLASH_IMAGE,
            backgroundColor: splashBackground.dark,
          },
        },
      ],
      "expo-font",
    ],
  };
}

export default ({ config }: ConfigContext): ExpoConfig => {
  if (isProductionTarget()) return productionConfig(config);

  const env = checkMobileEnvironment({
    environment: process.env.EXPO_PUBLIC_OVERLOAD_ENV,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    // Validated here so a typo fails early; used only by a Metro dev bundle.
    localApiOrigin: process.env.EXPO_PUBLIC_LOCAL_API_ORIGIN,
    allowLocalApi: true,
  });
  // eas-cli evaluates this file once before it injects the EAS environment
  // (and without .env files), so a value that is simply absent is not refused
  // here: the bundle step runs with the values, and the app's launch check
  // refuses a build without them. A value that is present and wrong (another
  // environment, another Supabase project, anything naming Production) is
  // always refused.
  const absent = (name: string) => !process.env[name]?.trim();
  const problems = [
    ...(env.ok ? [] : env.problems).filter(
      (p) =>
        !(
          p.startsWith("EXPO_PUBLIC_OVERLOAD_ENV") &&
          absent("EXPO_PUBLIC_OVERLOAD_ENV")
        ) &&
        !(
          p === "EXPO_PUBLIC_SUPABASE_ANON_KEY is missing" &&
          absent("EXPO_PUBLIC_SUPABASE_ANON_KEY")
        ),
    ),
    ...checkEasTarget({
      profile: process.env.EAS_BUILD_PROFILE,
      channel: process.env.EAS_UPDATE_CHANNEL,
    }),
    ...Object.entries(process.env)
      .filter(([name]) => name.startsWith("EXPO_PUBLIC_"))
      .filter(([, value]) => mentionsProduction(value))
      .map(([name]) => `${name} names Production`),
  ];
  if (problems.length > 0) {
    throw new Error(
      `Overload mobile config refused (staging only):\n- ${problems.join("\n- ")}`,
    );
  }

  return {
    ...config,
    name: "GainPeak Dev",
    slug: "overload",
    owner: "wtrhodes",
    scheme: "overload-dev",
    version: VERSION,
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    icon: ICON,
    platforms: ["ios"],
    ios: {
      bundleIdentifier: "app.overloadtraining.dev",
      icon: IOS_ICON,
      supportsTablet: false,
      config: { usesNonExemptEncryption: false },
      infoPlist: {
        ...CARD_MEDIA_INFO_PLIST,
        // A local `next start` against overload-dev during development only.
        NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
      },
    },
    runtimeVersion: { policy: "fingerprint" },
    ...(EAS_PROJECT_ID
      ? {
          updates: {
            url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
            checkAutomatically: "ON_LOAD" as const,
          },
          extra: { eas: { projectId: EAS_PROJECT_ID } },
        }
      : {}),
    plugins: [
      "expo-router",
      // R-8 lands on the dev build with its next native build; changing it
      // here would change the installed dev build's runtime (staging OTAs).
      "expo-secure-store",
      ...CARD_MEDIA_PLUGINS,
      [
        "expo-splash-screen",
        {
          image: SPLASH_IMAGE,
          imageWidth: 96,
          backgroundColor: splashBackground.light,
          dark: {
            image: SPLASH_IMAGE,
            backgroundColor: splashBackground.dark,
          },
        },
      ],
      "expo-font",
      [
        "expo-dev-client",
        // The dev launcher opens the last project automatically.
        { launchMode: "most-recent" },
      ],
    ],
  };
};
