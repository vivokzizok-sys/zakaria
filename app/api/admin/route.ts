import type { NextRequest } from "next/server";
import { requireOwner } from "@/lib/server/auth";
import { dashboard } from "@/lib/server/data";
import { assertOrigin, handle, json, reply, throttle } from "@/lib/server/http";
import { manage } from "@/lib/server/manage";

export const GET = (req: NextRequest) => handle(async () => {
  const { expiresAt } = await requireOwner(req);
  return reply(await dashboard(expiresAt));
});

export const POST = (req: NextRequest) => handle(async () => {
  assertOrigin(req);
  await requireOwner(req);
  await throttle(req, "admin", 90);
  return reply(await manage(await json(req, 131072)));
});
