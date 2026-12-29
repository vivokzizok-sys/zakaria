import "server-only";
import sharp from "sharp";
import { mediaSchema, type Media } from "../schema";
import { bucket, db } from "./firebase";
import { ApiError } from "./http";

export const maxImage = 4_000_000;
const maxBlob = 512_000;

export async function compress(input: Buffer, mime: string, useStorage: boolean) {
  const invalid = new ApiError(400, "استخدم صورة JPEG أو PNG أو WebP ثابتة وصالحة.");
  if (input.length > maxImage) throw new ApiError(413, "الحد الأقصى للصورة 4 ميغابايت.");
  // Refuse XML/vector input before invoking any image decoder.
  const signatures: Record<string, boolean> = {
    "image/jpeg": input[0] === 255 && input[1] === 216 && input[2] === 255,
    "image/png": input.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
    "image/webp": input.toString("ascii", 0, 4) === "RIFF" && input.toString("ascii", 8, 12) === "WEBP",
  };
  if (signatures[mime] !== true) throw invalid;
  const img = sharp(input, { limitInputPixels: 20_000_000, failOn: "warning" });
  const info = await img.metadata().catch(() => null);
  if (!info || mime !== "image/" + info.format || (info.pages || 1) !== 1) throw invalid;
  const encode = (size: number, quality: number) => img.clone().rotate()
    .resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer()
    .catch(() => { throw invalid; });
  let output = await encode(2200, 84);
  if (!useStorage && output.length > maxBlob) output = await encode(1400, 72);
  if (output.length > (useStorage ? maxImage : maxBlob)) {
    throw new ApiError(413, "الصورة كبيرة بعد الضغط. اختر ملفاً أصغر أو أضف رابط الصورة.");
  }
  return output;
}

export async function saveImage(input: Buffer, mime: string, alt: string): Promise<Media> {
  const ref = db().collection("media").doc();
  const useStorage = Boolean(process.env.FIREBASE_STORAGE_BUCKET);
  const media = mediaSchema.parse({ id: ref.id, url: "/api/media/" + ref.id, alt, type: "image" });
  const item = { ...media, id: ref.id, createdAt: Date.now() };
  const bytes = await compress(input, mime, useStorage);
  const batch = db().batch();
  if (useStorage) {
    await bucket().file("studio/" + ref.id + ".webp").save(bytes, {
      resumable: false, contentType: "image/webp", metadata: { cacheControl: "private, no-store" },
    });
  } else {
    batch.create(db().collection("mediaBlobs").doc(ref.id), { bytes });
  }
  batch.create(ref, { ...item, source: useStorage ? "bucket" : "firestore" });
  batch.create(db().collection("auditLogs").doc(), { action: "upload", target: ref.id, createdAt: item.createdAt });
  await batch.commit();
  return item;
}

export async function publicImage(url: string) {
  const [projects, settings] = await Promise.all([
    db().collection("projects").where("mediaUrls", "array-contains", url).get(),
    db().doc("siteSettings/public").get(),
  ]);
  return settings.get("socialImage") === url || projects.docs.some(d => d.get("published") === true);
}

export async function loadImage(id: string) {
  const source = (await db().collection("media").doc(id).get()).get("source");
  if (source === "bucket") return (await bucket().file("studio/" + id + ".webp").download())[0];
  if (source === "firestore") return (await db().collection("mediaBlobs").doc(id).get()).get("bytes") as Buffer;
  return null;
}
