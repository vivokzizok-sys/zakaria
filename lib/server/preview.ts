import "server-only";
import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import ipaddr from "ipaddr.js";
import { Parser } from "htmlparser2";
import { isPublicLink, type Preview } from "../schema";
import { ApiError } from "./http";
import { maxImage, saveImage } from "./media";

const denied = () => new ApiError(400, "أدخل رابط HTTPS عاماً بلا مفاتيح أو معاملات خاصة.");
const unavailable = () => new ApiError(422, "تعذّرت المعاينة. يمكنك إكمال البيانات يدوياً.");
const imageFormats = ["image/jpeg", "image/png", "image/webp"];

export function checkedUrl(value: string) {
  if (value.length > 2048 || !isPublicLink(value)) throw denied();
  const url = new URL(value);
  if (url.hash || url.search || /%00|%0a|%0d/i.test(value)
    || /(^|\.)metadata\.google\.internal$/i.test(url.hostname)) throw denied();
  return url;
}

export function publicAddress(address: string) {
  const ip = ipaddr.process(address);
  // Include the Azure platform virtual IP, which isn't in a reserved range.
  if (ip.range() !== "unicast" || ip.toString() === "168.63.129.16") return false;
  // Restrict IPv6 to currently globally routed space, excluding transition mechanisms.
  return ip.kind() === "ipv4" || (ip.toByteArray()[0] & 0xe0) === 0x20;
}

async function destination(url: URL) {
  const resolver = new Resolver({ timeout: 1500, tries: 1 });
  const present = (e: NodeJS.ErrnoException) => {
    if (e.code === "ENODATA") return [];
    throw unavailable();
  };
  const groups = await Promise.all([
    resolver.resolve4(url.hostname).catch(present), resolver.resolve6(url.hostname).catch(present),
  ]);
  const addresses = groups.flat();
  if (!addresses.length || !addresses.every(publicAddress)) throw denied();
  return addresses[0];
}

type Download = { url: URL; bytes: Buffer; mime: string };
type Worker = { token: string; body: string };

async function download(url: URL, image: boolean, signal: AbortSignal, worker?: Worker, redirects = 0): Promise<Download> {
  const address = await destination(url);
  if (signal.aborted) throw unavailable();
  const limit = image ? maxImage : 768_000;
  return new Promise<Download>((resolve, reject) => {
    // Literal destination prevents a second DNS lookup. Keep the original
    // host for HTTP and TLS hostname validation, and never reuse sockets.
    const req = request({
      protocol: "https:", hostname: address, port: 443, servername: url.hostname,
      path: url.pathname, method: worker ? "POST" : "GET", signal, agent: false,
      maxHeaderSize: 16384, rejectUnauthorized: true,
      headers: {
        Host: url.hostname, "Accept-Encoding": "identity",
        Accept: image ? imageFormats.join(", ") : "text/html",
        ...(worker && { Authorization: "Bearer " + worker.token, "Content-Type": "application/json" }),
      },
    }, res => {
      const status = res.statusCode || 0;
      const mime = res.headers["content-type"]?.split(";")[0].trim().toLowerCase() || "";
      if (!worker && [301, 302, 303, 307, 308].includes(status) && redirects < 3 && res.headers.location) {
        res.destroy();
        try {
          const next = checkedUrl(new URL(res.headers.location, url).href);
          resolve(download(next, image, signal, undefined, redirects + 1));
        } catch { reject(denied()); }
        return;
      }
      if (status !== 200 || Number(res.headers["content-length"]) > limit
        || !["identity", undefined].includes(res.headers["content-encoding"])
        || !(image ? imageFormats.includes(mime) : mime === "text/html")) {
        reject(unavailable()); res.destroy(); return;
      }
      const chunks: Buffer[] = [];
      let length = 0;
      res.on("data", (chunk: Buffer) => {
        length += chunk.length;
        if (length > limit) { reject(unavailable()); res.destroy(); return; }
        chunks.push(chunk);
      });
      res.once("error", () => reject(unavailable()));
      res.once("end", () => resolve({ url, bytes: Buffer.concat(chunks), mime }));
    });
    req.once("error", () => reject(unavailable()));
    req.end(worker?.body);
  });
}

export function parseMetadata(html: string, url: URL): Preview {
  const tags = new Map<string, string>();
  let inTitle = false;
  let title = "";
  const parser = new Parser({
    onopentag(name, attrs) {
      if (name === "title") inTitle = true;
      if (name === "meta" && attrs.content) {
        const key = String(attrs.property || attrs.name || "").toLowerCase();
        if (!tags.has(key)) tags.set(key, attrs.content);
      }
      if (name === "link" && attrs.href) {
        const rel = (attrs.rel || "").toLowerCase().split(/\s+/);
        for (const key of ["icon", "canonical"]) {
          if (rel.includes(key) && !tags.has(key)) tags.set(key, attrs.href);
        }
      }
    },
    ontext(value) { if (inTitle && title.length < 256) title += value; },
    onclosetag(name) { if (name === "title") inTitle = false; },
  });
  parser.end(html);
  const clean = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);
  const link = (s?: string) => {
    if (!s) return "";
    try { return checkedUrl(new URL(s, url).href).href; }
    catch { return ""; }
  };
  return {
    domain: url.hostname, canonical: link(tags.get("canonical")) || url.href,
    title: clean(tags.get("og:title") || title || tags.get("twitter:title") || "", 120),
    description: clean(tags.get("description") || tags.get("og:description") || tags.get("twitter:description") || "", 600),
    image: link(tags.get("og:image:secure_url") || tags.get("og:image") || tags.get("og:image:url")),
    twitterImage: link(tags.get("twitter:image") || tags.get("twitter:image:src")),
    favicon: link(tags.get("icon") || "/favicon.ico"),
  };
}

export async function preview(value: string, mode: "metadata" | "desktop" | "mobile" | "image"): Promise<Preview> {
  const url = checkedUrl(value);
  if (mode === "metadata") {
    const page = await download(url, false, AbortSignal.timeout(6500));
    const info = parseMetadata(page.bytes.toString("utf8"), page.url);
    // Avoid automatically embedding icons or images on private DNS targets.
    await Promise.all((["image", "twitterImage", "favicon", "canonical"] as const).map(async key => {
      if (info[key]) {
        try { await destination(checkedUrl(info[key])); }
        catch { info[key] = key === "canonical" ? page.url.href : ""; }
      }
    }));
    return info;
  }

  let result: Download;
  if (mode === "image") {
    result = await download(url, true, AbortSignal.timeout(8500));
  } else {
    const { SCREENSHOT_WORKER_URL: endpoint, SCREENSHOT_WORKER_TOKEN: token, SCREENSHOT_PUBLIC_URLS } = process.env;
    const allowed = SCREENSHOT_PUBLIC_URLS?.split(",").some(v => v.trim() === url.href);
    if (!endpoint || !token || !allowed) throw new ApiError(403, "لم يُصرَّح بالتقاط هذا الرابط.");
    await destination(url);
    result = await download(checkedUrl(endpoint), true, AbortSignal.timeout(15000), {
      token, body: JSON.stringify({ url: url.href, viewport: mode }),
    });
  }
  const item = await saveImage(result.bytes, result.mime, "");
  return { ...parseMetadata("", url), image: item.url, media: item };
}
