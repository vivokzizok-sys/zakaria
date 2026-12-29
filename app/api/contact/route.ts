import { contactSchema, type ContactRequest } from "@/lib/schema";
import { db, emulated } from "@/lib/server/firebase";
import { assertOrigin, handle, json, reply, requireConfig, throttle } from "@/lib/server/http";

async function notifyOwner(request: Omit<ContactRequest, "id">) {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass, SMTP_FROM: from, SMTP_TO: to } = process.env;
  if (emulated || !host || !user || !pass || !from || !to) return false;
  const { createTransport } = await import("nodemailer");
  const port = Number(process.env.SMTP_PORT || 465);
  const mail = createTransport({
    host, port, secure: port === 465, requireTLS: true, auth: { user, pass },
    connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 7000,
    disableFileAccess: true, disableUrlAccess: true,
  });
  const result = await mail.sendMail({
    from, to, subject: "طلب مشروع جديد — ZAKARIA STUDIO",
    text: [
      request.name, request.contact, request.type, request.features.join("، "),
      request.budget, request.timeline, request.details,
    ].join("\n"),
  });
  return result.accepted.length > 0;
}

export const POST = (req: Request) => handle(async () => {
  assertOrigin(req);
  const data = contactSchema.parse(await json(req, 32768));
  requireConfig();
  await throttle(req, "contact", 4, 900_000);
  const { name, contact, type, features, budget, timeline, details } = data;
  const request = { name, contact, type, features, budget, timeline, details, status: "new" as const, createdAt: Date.now() };
  await db().collection("contactRequests").add(request);
  // Mail is secondary. Avoid a duplicate submission if SMTP is unavailable.
  const emailed = await notifyOwner(request).catch(() => false);
  return reply({ ok: true, emailed }, 201);
});
