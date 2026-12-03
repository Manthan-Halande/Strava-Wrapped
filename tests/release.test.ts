import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { sameToken } from "../lib/device-access";
import { guard, localOrigin } from "../lib/security";
import { NextRequest } from "next/server";
const require = createRequire(import.meta.url);
const { supportedVersion, phoneAddresses } = require("../scripts/launch.cjs");
test("launcher rejects old Node and accepts supported versions with a clear version floor", () => {
  assert.equal(supportedVersion("v12.22.9"), false);
  assert.equal(supportedVersion("v22.15.9"), false);
  assert.equal(supportedVersion("v22.16.0"), true);
  assert.equal(supportedVersion("v24.1.0"), true);
});
test("phone links use private interfaces and omit virtual, public and loopback addresses", () => {
  const addresses = phoneAddresses({
    lo: [{ address: "127.0.0.1", family: "IPv4", internal: true }],
    docker0: [{ address: "172.17.0.1", family: "IPv4", internal: false }],
    wifi: [
      { address: "192.168.1.22", family: "IPv4", internal: false },
      { address: "192.168.1.22", family: "IPv4", internal: false },
    ],
    vpn: [{ address: "8.8.8.8", family: "IPv4", internal: false }],
  });
  assert.deepEqual(addresses, ["192.168.1.22"]);
});
test("pairing comparison rejects absent, wrong, and different byte-length tokens", () => {
  assert.equal(sameToken(undefined, "secret"), false);
  assert.equal(sameToken("secret", "secret"), true);
  assert.equal(sameToken("secret", "secreX"), false);
  assert.equal(sameToken("ééé", "aaa"), false);
});
test("local access keeps raw hosts and blocks unrelated hosts and cross-origin writes", () => {
  const previous = process.env.GRIND_ALLOWED_HOSTS;
  try {
    delete process.env.GRIND_ALLOWED_HOSTS;
    assert.equal(
      localOrigin(
        new NextRequest("http://127.0.0.1:3000/", {
          headers: { host: "127.0.0.1:3000" },
        }),
      ),
      "http://127.0.0.1:3000",
    );
    assert.throws(() =>
      localOrigin(
        new NextRequest("http://example.com/", {
          headers: { host: "example.com" },
        }),
      ),
    );
    process.env.GRIND_ALLOWED_HOSTS = "192.168.1.22";
    const allowed = new NextRequest("http://192.168.1.22:3000/api/import", {
      headers: {
        host: "192.168.1.22:3000",
        origin: "http://192.168.1.22:3000",
      },
    });
    assert.doesNotThrow(() => guard(allowed));
    assert.throws(() =>
      guard(
        new NextRequest("http://192.168.1.22:3000/api/import", {
          headers: { host: "192.168.1.22:3000", origin: "https://example.com" },
        }),
      ),
    );
  } finally {
    if (previous === undefined) delete process.env.GRIND_ALLOWED_HOSTS;
    else process.env.GRIND_ALLOWED_HOSTS = previous;
  }
});
