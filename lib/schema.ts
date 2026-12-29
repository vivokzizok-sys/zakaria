import { z } from "zod";

export const categories = ["web", "shop", "video", "ai", "automation", "business", "3d"] as const;
export type Category = (typeof categories)[number];
export const themes = ["midnight", "arctic", "aurora"] as const;
export type Theme = (typeof themes)[number];
export const statuses = ["new", "review", "contacted", "completed", "archived"] as const;
export type RequestStatus = (typeof statuses)[number];

export const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
export const mediaPath = /^\/api\/media\/[a-zA-Z0-9_-]{1,128}$/;

export function isPublicLink(value: string): boolean {
  if (!/^https:\/\//i.test(value) || /[\s\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return !url.username && !url.password && !url.port
      && /^[\w.-]+\.[a-z]{2,63}$/i.test(url.hostname)
      && !/(^|\.)(localhost|internal|local|invalid|test|home|lan|arpa|onion)$/i.test(url.hostname);
  } catch {
    return false;
  }
}

const text = (max: number) => z.string().trim().max(max).refine(v => !v.includes("\0"));
const title = text(120).refine(Boolean);
const link = text(2048).refine(v => !v || isPublicLink(v));
const asset = text(2048).refine(v => !v || mediaPath.test(v) || isPublicLink(v));
const seo = { seoTitle: text(180), seoDescription: text(500), socialImage: asset };
const record = {
  id: z.union([idSchema, z.literal("")]),
  title, description: text(600),
  order: z.number().int().min(0).max(999999),
};

export const projectSchema = z.strictObject({
  ...record,
  slug: z.string().max(128).regex(/^[a-z0-9\p{Script=Arabic}]+(?:-[a-z0-9\p{Script=Arabic}]+)*$/u),
  fullDescription: text(6000), category: z.enum(categories),
  image: asset, alt: text(200), gallery: z.array(asset.refine(Boolean)).max(20),
  video: link, url: link, github: link, technologies: z.array(text(64).refine(Boolean)).max(20),
  date: text(32), featured: z.boolean(), published: z.boolean(),
  ...seo,
  challenge: text(3000), solution: text(3000), implementation: text(3000), result: text(3000),
});
export type Project = z.infer<typeof projectSchema>;

export const serviceSchema = z.strictObject({ ...record, hidden: z.boolean() });
export type Service = z.infer<typeof serviceSchema>;

export const settingsSchema = z.strictObject({
  name: title, headline: text(200), description: text(3000), contact: link,
  whatsapp: z.union([z.literal(""), z.string().regex(/^\+?[1-9]\d{6,14}$/)]),
  email: z.union([z.literal(""), z.email().max(254)]),
  instagram: link, facebook: link, linkedin: link, github: link,
  available: z.boolean(), theme: z.enum(themes), ...seo,
});
export type Settings = z.infer<typeof settingsSchema>;

export const contactSchema = z.strictObject({
  name: text(100).refine(v => v.length >= 2), contact: text(200).refine(v => v.length >= 3),
  type: text(100).refine(Boolean), features: z.array(text(100).refine(Boolean)).max(30),
  budget: text(100), timeline: text(100), details: text(4000).refine(v => v.length >= 5),
  website: z.literal(""),
});
export type ContactRequest = Omit<z.infer<typeof contactSchema>, "website"> & {
  id: string; status: RequestStatus; createdAt: number;
};

export const mediaSchema = z.strictObject({
  id: z.union([idSchema, z.literal("")]).optional(), url: asset.refine(Boolean),
  alt: text(200), type: z.enum(["image", "video"]),
});
export type Media = z.infer<typeof mediaSchema> & { id: string; createdAt: number };
export type AuditLog = { id: string; action: string; target: string; createdAt: number };
export type Preview = {
  title: string; description: string; domain: string; canonical: string;
  image: string; twitterImage: string; favicon: string; media?: Media;
};
export type DashboardData = {
  projects: Project[]; services: Service[]; settings: Settings;
  requests: ContactRequest[]; media: Media[]; logs: AuditLog[];
  storage: boolean; screenshots: boolean; expiresAt: number;
};

export const defaultSettings: Settings = {
  name: "ZAKARIA STUDIO", headline: "", description: "", contact: "", whatsapp: "", email: "",
  instagram: "", facebook: "", linkedin: "", github: "", available: true, theme: "midnight",
  seoTitle: "", seoDescription: "", socialImage: "",
};

export const defaultServices: Service[] = [
  ["web", "تطوير المواقع والتطبيقات"], ["shop", "المتاجر الإلكترونية"],
  ["video", "المونتاج والموشن جرافيك"], ["ai", "الذكاء الاصطناعي"],
  ["automation", "أتمتة الأعمال"], ["business", "أنظمة الإدارة"],
].map(([id, title], order) => ({ id, title, order, description: "", hidden: false }));
