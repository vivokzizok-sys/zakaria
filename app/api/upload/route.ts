import type { NextRequest } from "next/server";
import { requireOwner } from "@/lib/server/auth";
import { ApiError, assertOrigin, bytes, handle, reply, throttle } from "@/lib/server/http";
import { maxImage, saveImage } from "@/lib/server/media";

export const POST = (req: NextRequest) => handle(async () => {
  assertOrigin(req);
  await requireOwner(req);
  await throttle(req, "upload", 20);
  const type = req.headers.get("content-type") || "";
  const badForm = new ApiError(400, "اختر صورة واحدة.");
  if (!/^multipart\/form-data;/i.test(type)) throw badForm;
  const body = await bytes(req, maxImage + 16384);
  const form = await new Response(new Uint8Array(body), { headers: { "content-type": type } }).formData()
    .catch(() => { throw badForm; });
  const file = form.get("file");
  const alt = form.get("alt") ?? "";
  if (!(file instanceof File) || typeof alt !== "string" || form.getAll("file").length !== 1) throw badForm;
  return reply(await saveImage(Buffer.from(await file.arrayBuffer()), file.type, alt), 201);
});
