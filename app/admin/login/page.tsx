import { redirect } from "next/navigation";
import { getOwner, isConfigured } from "@/lib/server/auth";
import Login from "./login";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getOwner()) redirect("/admin");
  return <Login enabled={isConfigured()} />;
}
