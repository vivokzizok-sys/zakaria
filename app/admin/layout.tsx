import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./admin.css";

export const metadata: Metadata = {
  title: { absolute: "لوحة الإدارة | ZAKARIA STUDIO" },
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="zs-admin" lang="ar" dir="rtl">{children}</div>;
}
