import { AuthForm } from "@/components/auth/auth-form";
import { resetLinkSchema } from "@/modules/auth/auth.schemas";

export const metadata = { title: "Reset password · Make My Marriage" };

export default async function ResetPasswordPage({
  searchParams,
}: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const link = resetLinkSchema.safeParse({ token });
  return <AuthForm mode="reset-password" token={link.data?.token} />;
}
