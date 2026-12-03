import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { guard, localOrigin } from "../lib/security";
import { NextRequest } from "next/server";
const require = createRequire(import.meta.url);
const { supportedVersion } = require("../scripts/launch.cjs");
test("launcher rejects old Node and accepts supported versions with a clear version floor", () => {
  assert.equal(supportedVersion("v12.22.9"), false);
  assert.equal(supportedVersion("v22.15.9"), false);
  assert.equal(supportedVersion("v22.16.0"), true);
  assert.equal(supportedVersion("v24.1.0"), true);
});
test("desktop access accepts loopback and rejects network hosts and cross-origin writes", () => {
  for (const host of ["localhost", "127.0.0.1"])
    assert.equal(
      localOrigin(
        new NextRequest(`http://${host}:3000/`, {
          headers: { host: `${host}:3000` },
        }),
      ),
      `http://${host}:3000`,
    );
  for (const host of ["example.com", "192.168.1.22", "0.0.0.0"])
    assert.throws(() =>
      localOrigin(
        new NextRequest(`http://${host}:3000/`, {
          headers: { host: `${host}:3000` },
        }),
      ),
    );
  assert.doesNotThrow(() =>
    guard(
      new NextRequest("http://localhost:3000/api/import", {
        headers: { host: "localhost:3000", origin: "http://localhost:3000" },
      }),
    ),
  );
  assert.throws(() =>
    guard(
      new NextRequest("http://localhost:3000/api/import", {
        headers: { host: "localhost:3000", origin: "https://example.com" },
      }),
    ),
  );
});
