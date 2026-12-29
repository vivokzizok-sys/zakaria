import type { NextRequest } from "next/server";
import { idSchema } from "@/lib/schema";
import { getOwner } from "@/lib/server/auth";
import { handle, reply } from "@/lib/server/http";
import { isConfigured } from "@/lib/server/firebase";
import { loadImage, publicImage } from "@/lib/server/media";

export const GET = (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => handle(async () => {
  const { id } = await ctx.params;
  const missing = () => reply({ error: "الصورة غير متاحة." }, 404);
  if (!idSchema.safeParse(id).success || !isConfigured()) return missing();
  if (!await publicImage("/api/media/" + id) && !await getOwner(req)) return missing();
  const image = await loadImage(id);
  if (!image) return missing();
  return new Response(new Uint8Array(image), { headers: {
    "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
});
