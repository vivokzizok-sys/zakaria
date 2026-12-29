import { redirect } from "next/navigation";
import { getOwner } from "@/lib/server/auth";
import Dashboard from "./dashboard";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!(await getOwner())) redirect("/admin/login");
  return <Dashboard />;
}
