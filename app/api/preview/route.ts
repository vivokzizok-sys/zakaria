import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/server/auth";
import { assertOrigin, handle, json, reply, throttle } from "@/lib/server/http";
import { preview } from "@/lib/server/preview";

export const POST = (req: NextRequest) => handle(async () => {
  assertOrigin(req);
  await requireOwner(req);
  const data = z.strictObject({
    url: z.string().max(2048), mode: z.enum(["metadata", "desktop", "mobile", "image"]).default("metadata"),
  }).parse(await json(req));
  await throttle(req, "preview", 18);
  return reply(await preview(data.url, data.mode));
});
