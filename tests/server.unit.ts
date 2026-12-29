import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { contactSchema, idSchema, isPublicLink, settingsSchema, defaultSettings } from "../lib/schema";
import { readProject } from "../lib/server/data";
import { compress, maxImage } from "../lib/server/media";
import { checkedUrl, parseMetadata, publicAddress } from "../lib/server/preview";
import { assertOrigin, json } from "../lib/server/http";

test("only matching HTTPS links and safe identifiers are accepted", () => {
  for (const value of ["javascript:alert(1)", "data:,hi", "https://localhost", "https://user@host.com",
    "http://example.com", "https://a.com:8081/", "//invalid", "https://[::1]/"]) {
    assert.equal(isPublicLink(value), false);
  }
  assert(isPublicLink("https://example.com/مرحبا"));
  assert(!idSchema.safeParse("../settings").success);
  assert(!settingsSchema.safeParse({ ...defaultSettings, admin: true }).success);
});

test("preview blocks signed links and local or infrastructure address classes", () => {
  for (const u of ["https://example.com/?sig=token", "https://example.com/#key", "https://metadata.google.internal",
    "https://127.0.0.1", "https://[::ffff:127.0.0.1]", "https://example.local"]) {
    assert.throws(() => checkedUrl(u));
  }
  for (const address of ["0.0.0.0", "10.0.0.1", "172.16.0.1", "192.168.0.1", "127.0.0.1", "169.254.169.254",
    "168.63.129.16", "100.64.0.1", "224.0.0.1", "::1", "::", "fe80::5", "fd00::1", "::ffff:c0a8:1",
    "2001:db8::2", "ff02::2", "64:ff9b::7f00:1"]) assert.equal(publicAddress(address), false, address);
  assert(publicAddress("93.184.216.34"));
  assert(publicAddress("2606:4700:4700::1111"));
});

test("extracts text and resolves metadata without returning executable HTML", () => {
  const page = parseMetadata('<title>Studio &amp; Co</title><meta name="description" content="Example">'
    + '<meta property="og:image" content="cover.jpg"><meta name="twitter:image" content="/twitter.png">'
    + '<link rel="canonical" href="/work"><link rel="shortcut icon" href="/icon.png"><script>bad()</script>',
  new URL("https://example.com/project/"));
  assert.deepEqual(page, {
    title: "Studio & Co", description: "Example", domain: "example.com", image: "https://example.com/project/cover.jpg",
    twitterImage: "https://example.com/twitter.png", favicon: "https://example.com/icon.png", canonical: "https://example.com/work",
  });
  const malformed = parseMetadata('<meta property="og:image" content="javascript:void(0)">', new URL("https://example.com/"));
  assert.equal(malformed.image, "");
});

test("contact rejects bots, extraneous status and oversized submissions", () => {
  const data = { name: "Tester", type: "Web", contact: "test@example.com", features: [], details: "Demo project",
    budget: "", timeline: "", website: "" };
  assert(contactSchema.safeParse(data).success);
  for (const invalid of [{ website: "spam" }, { status: "archived" }, { details: "a".repeat(4001) }]) {
    assert(!contactSchema.safeParse({ ...data, ...invalid }).success);
  }
});

test("origin, custom header, body size and content type are enforced", async () => {
  const url = "https://example.com";
  const headers = { origin: url, "x-studio": "1", "content-type": "application/json" };
  const old = process.env.SITE_URL;
  process.env.SITE_URL = url;
  try {
    const req = (extra: Record<string, string>) => new Request(url, { headers: { ...headers, ...extra }, method: "POST", body: "{}" });
    assert.doesNotThrow(() => assertOrigin(req({})));
    for (const changes of [{ origin: "https://other.example.com" }, { "x-studio": "" }, { "sec-fetch-site": "cross-site" }]) {
      assert.throws(() => assertOrigin(req(changes)));
    }
    await assert.rejects(json(req({}), 1), { status: 413 });
    await assert.rejects(json(req({ "content-type": "text/plain" })), { status: 415 });
  } finally {
    if (old) process.env.SITE_URL = old;
    else delete process.env.SITE_URL;
  }
});

test("only exact legacy records inherit public visibility", () => {
  const legacy = { title: "Demo", description: "", image: "", url: "https://example.com/", updated: { toMillis: () => 1 } };
  const doc = (extra: object) => readProject({ id: "Legacy123", data: () => ({ ...legacy, ...extra }) });
  assert.equal(doc({})?.published, true);
  assert.equal(doc({ published: false }), null);
  assert.equal(doc({ private: true }), null);
  assert.equal(doc({ updated: null }), null);
});

test("uploads are decoded and re-encoded, with size and MIME checks", async () => {
  const png = await sharp({ create: { width: 200, height: 100, channels: 3, background: "blue" } }).png().toBuffer();
  const clean = await compress(png, "image/png", false);
  assert.equal((await sharp(clean).metadata()).format, "webp");
  await assert.rejects(compress(png, "image/jpeg", true), { status: 400 });
  await assert.rejects(compress(Buffer.from("<svg/>"), "image/png", false), { status: 400 });
  await assert.rejects(compress(Buffer.alloc(maxImage + 1), "image/png", false), { status: 413 });
});
