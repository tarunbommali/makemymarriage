import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountShell } from "@/components/auth/account-shell";

export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
