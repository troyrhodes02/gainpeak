/**
 * Tests for the guarded Production submit (GAIN-381). Run with
 * `npm run verify:workspaces` (node --test).
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildProblems,
  configProblems,
  easJsonProblems,
  lastJson,
  PRODUCTION_IDENTITY,
} from "./mobile-submit-production.mjs";

const goodBuild = () => ({
  platform: "IOS",
  status: "FINISHED",
  buildProfile: "production",
  distribution: "STORE",
  updateChannel: { name: "production" },
  appIdentifier: "app.overloadtraining",
  app: { id: PRODUCTION_IDENTITY.expoProjectId },
});
const goodConfig = () => ({
  owner: "wtrhodes",
  slug: "overload",
  ios: { bundleIdentifier: "app.overloadtraining" },
  extra: { eas: { projectId: PRODUCTION_IDENTITY.expoProjectId } },
});

describe("mobile:submit:production guards", () => {
  it("accepts a finished Production store build", () => {
    assert.deepEqual(buildProblems(goodBuild()), []);
  });
  it("refuses a development, unfinished, or other-project build", () => {
    for (const patch of [
      { buildProfile: "development" },
      { status: "IN_PROGRESS" },
      { appIdentifier: "app.overloadtraining.dev" },
      { appIdentifier: "com.wtrhodes.overloadtraining" },
      { updateChannel: { name: "staging" } },
      { distribution: "INTERNAL" },
      { app: { id: "c63944a8-0000-0000-0000-000000000000" } },
    ]) {
      assert.ok(
        buildProblems({ ...goodBuild(), ...patch }).length > 0,
        JSON.stringify(patch),
      );
    }
  });
  it("refuses an app config that resolved the development or a stray identity", () => {
    assert.deepEqual(configProblems(goodConfig()), []);
    const dev = goodConfig();
    dev.ios.bundleIdentifier = "app.overloadtraining.dev";
    assert.ok(configProblems(dev).length > 0);
    const stray = goodConfig();
    stray.extra.eas.projectId = "c63944a8-8c3a-4825-bc37-b9fb3868e871";
    assert.ok(configProblems(stray).length > 0);
  });
  it("requires the App Store Connect app id in eas.json", () => {
    assert.deepEqual(
      easJsonProblems({
        submit: { production: { ios: { ascAppId: "6839827459" } } },
      }),
      [],
    );
    assert.ok(easJsonProblems({ submit: { production: {} } }).length > 0);
  });
  it("reads the JSON object after env:exec log lines", () => {
    assert.deepEqual(lastJson('Environment loaded\n{"a":{"b":1}}\n'), {
      a: { b: 1 },
    });
    assert.deepEqual(lastJson('{"a":1}'), { a: 1 });
  });
});
