import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getSession } from "@/server/auth/session";

export const metadata = { title: "Log in · Make My Marriage" };

export default async function LoginPage() {
  if (await getSession()) redirect("/welcome");
  return <AuthForm mode="login" />;
}
