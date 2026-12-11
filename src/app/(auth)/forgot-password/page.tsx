import { AuthForm } from "@/components/auth/auth-form";

export const metadata = { title: "Forgot password · Make My Marriage" };

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot-password" />;
}
