import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getSession } from "@/server/auth/session";

export const metadata = { title: "Sign up · Make My Marriage" };

export default async function SignupPage() {
  if (await getSession()) redirect("/welcome");
  return <AuthForm mode="signup" />;
}
