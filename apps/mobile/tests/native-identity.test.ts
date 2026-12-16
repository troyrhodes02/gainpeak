/**
 * GainPeak 2.0 E1 (spec RD-E-22, RD-E-60): the iPhone app's display name,
 * icon, splash and permission strings say GainPeak, and every identifier
 * keeps the Overload name. Renaming one would orphan installs (bundle ids),
 * stop over-the-air updates (slug, owner, project id, channels), break deep
 * links (schemes), sign everyone out (storage keys), break installed builds'
 * API calls (the version header) or need a native rebuild for nothing (the
 * native module and the card font family). A rename of any of them is a
 * deliberate edit here, never a side effect of the rebrand.
 */
import fs from "node:fs";
import path from "node:path";
import { GAINPEAK_MARK_ASPECT, markSize } from "../src/ui/brand";

const MOBILE = path.resolve(__dirname, "..");
const REPO = path.resolve(MOBILE, "..", "..");
const read = (rel: string) => fs.readFileSync(path.join(REPO, rel), "utf8");

type Config = {
  name: string;
  slug: string;
  owner: string;
  scheme: string;
  icon: string;
  ios: {
    bundleIdentifier: string;
    icon: { light: string; dark: string; tinted: string };
  };
  updates?: { url: string };
  extra?: { eas?: { projectId?: string } };
  plugins: (string | [string, Record<string, unknown>])[];
};

function load(env: Record<string, string>): Config {
  const saved = { ...process.env };
  for (const k of Object.keys(process.env))
    if (k.startsWith("EXPO_PUBLIC_") || k.startsWith("EAS_"))
      delete process.env[k];
  Object.assign(process.env, env);
  try {
    let config: unknown;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require("../app.config");
      config = (mod.default ?? mod)({ config: {} });
    });
    return config as Config;
  } finally {
    process.env = saved;
  }
}

const PROJECT_ID = "3b322e4a-1bf6-422e-9feb-3aa859dffb46";

const targets = [
  {
    target: "staging",
    env: {
      EXPO_PUBLIC_OVERLOAD_ENV: "staging",
      EAS_BUILD_PROFILE: "development",
    },
    name: "GainPeak Dev",
    bundleIdentifier: "app.overloadtraining.dev",
    scheme: "overload-dev",
  },
  {
    // eas-cli's first local evaluation (no key yet), as the Production
    // tests in production-environment.test.ts load it.
    target: "Production",
    env: {
      EXPO_PUBLIC_OVERLOAD_ENV: "production",
      EAS_BUILD_PROFILE: "production",
    },
    name: "GainPeak",
    bundleIdentifier: "app.overloadtraining",
    scheme: "overload",
  },
] as const;

describe.each(targets)("the $target config", (t) => {
  const c = load(t.env);

  it("shows GainPeak: display name, icon with dark and tinted variants, splash", () => {
    expect(c.name).toBe(t.name);
    expect(c.icon).toBe("./assets/brand/gainpeak-icon.png");
    expect(c.ios.icon).toEqual({
      light: "./assets/brand/gainpeak-icon.png",
      dark: "./assets/brand/gainpeak-icon-dark.png",
      tinted: "./assets/brand/gainpeak-icon-tinted.png",
    });
    const splash = c.plugins.find(
      (p) => Array.isArray(p) && p[0] === "expo-splash-screen",
    ) as [
      string,
      { image: string; imageWidth: number; dark: { image: string } },
    ];
    expect(splash[1].image).toBe("./assets/brand/gainpeak-splash.png");
    expect(splash[1].dark.image).toBe("./assets/brand/gainpeak-splash.png");
    expect(splash[1].imageWidth).toBe(96);
    for (const file of [
      c.icon,
      c.ios.icon.light,
      c.ios.icon.dark,
      c.ios.icon.tinted,
      splash[1].image,
    ])
      expect(fs.existsSync(path.join(MOBILE, file))).toBe(true);
  });

  it("asks for photos, the camera and the microphone as GainPeak", () => {
    const picker = c.plugins.find(
      (p) => Array.isArray(p) && p[0] === "expo-image-picker",
    ) as [string, Record<string, string>];
    for (const key of [
      "photosPermission",
      "cameraPermission",
      "microphonePermission",
    ]) {
      expect(picker[1][key]).toMatch(/GainPeak/);
      expect(picker[1][key]).not.toMatch(/Overload/);
    }
  });

  it("keeps every identifier (RD-E-60)", () => {
    expect(c.slug).toBe("overload");
    expect(c.owner).toBe("wtrhodes");
    expect(c.scheme).toBe(t.scheme);
    expect(c.ios.bundleIdentifier).toBe(t.bundleIdentifier);
    expect(c.extra?.eas?.projectId).toBe(PROJECT_ID);
    expect(c.updates?.url).toBe(`https://u.expo.dev/${PROJECT_ID}`);
  });
});

describe("the four permission strings (RD-E-22)", () => {
  it("each says GainPeak and none says Overload", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { CARD_MEDIA_STRINGS } = require("../app.config") as {
      CARD_MEDIA_STRINGS: Record<string, string>;
    };
    expect(Object.keys(CARD_MEDIA_STRINGS).sort()).toEqual([
      "camera",
      "microphone",
      "photos",
      "photosAdd",
    ]);
    for (const text of Object.values(CARD_MEDIA_STRINGS)) {
      expect(text).toMatch(/GainPeak/);
      expect(text).not.toMatch(/Overload/);
    }
  });
});

describe("identifiers outside the config (RD-E-60)", () => {
  it("the EAS channels and the App Store app are unchanged", () => {
    const eas = JSON.parse(read("apps/mobile/eas.json")) as {
      build: Record<string, { channel?: string; extends?: string }>;
      submit: { production: { ios: { ascAppId: string } } };
    };
    expect(eas.build.development.channel).toBe("staging");
    expect(eas.build["development-simulator"].extends).toBe("development");
    expect(eas.build.production.channel).toBe("production");
    expect(eas.submit.production.ios.ascAppId).toBe("6839827459");
  });

  it("storage keys, the version header, the native module and the card font keep their names", () => {
    expect(read("apps/mobile/src/auth/supabase.ts")).toContain(
      'AUTH_STORAGE_KEY = "overload.auth"',
    );
    expect(read("apps/mobile/src/staging-access/key.ts")).toContain(
      'KEY = "overload.staging-access"',
    );
    expect(read("packages/shared/src/appearance/appearance.ts")).toContain(
      'APPEARANCE_STORAGE_KEY = "overload.appearance"',
    );
    expect(read("apps/mobile/src/api/client.ts")).toContain(
      '"X-Overload-App-Version": deps.appVersion',
    );
    expect(read("apps/mobile/src/cards/bridge.ts")).toContain(
      'CARD_FONT_FAMILY = "OverloadGeist"',
    );
    expect(
      JSON.parse(
        read("apps/mobile/modules/overload-card-video/expo-module.config.json"),
      ).apple.modules,
    ).toEqual(["OverloadCardVideoModule"]);
    expect(read("apps/mobile/modules/overload-card-video/index.ts")).toContain(
      '"OverloadCardVideo"',
    );
  });

  it("the workspace packages keep the @overload scope", () => {
    for (const [dir, name] of [
      ["apps/mobile", "@overload/mobile"],
      ["apps/web", "@overload/web"],
      ["packages/shared", "@overload/shared"],
    ])
      expect(JSON.parse(read(`${dir}/package.json`)).name).toBe(name);
  });
});

describe("the in-app mark's aspect is the derived PNG's (RD-E-25)", () => {
  it("GAINPEAK_MARK_ASPECT is the PNG's own 424 × 240, wide on purpose", () => {
    const b = fs.readFileSync(
      path.join(MOBILE, "assets", "brand", "gainpeak-mark.png"),
    );
    expect(b.subarray(12, 16).toString("latin1")).toBe("IHDR");
    const width = b.readUInt32BE(16);
    const height = b.readUInt32BE(20);
    expect({ width, height }).toEqual({ width: 424, height: 240 });
    expect(GAINPEAK_MARK_ASPECT).toBeCloseTo(width / height, 6);
    expect(markSize(14)).toEqual({ width: 25, height: 14 });
  });
});
