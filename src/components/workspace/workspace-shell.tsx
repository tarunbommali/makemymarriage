"use client";

import { CalendarDays, Heart, LayoutDashboard, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { accountLink } from "@/components/auth/account-shell";

const navigation = [
  { label: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard },
  { label: "Wedding details", href: "/app/dashboard#wedding-details", icon: CalendarDays },
  { label: "Members", href: "/app/settings/members", icon: Users, adminOnly: true },
  { label: "Account", href: "/account", icon: UserRound },
];

export function WorkspaceShell({ isAdmin, children }: { isAdmin: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const title = navigation.find(({ href }) => href === pathname)?.label ?? "Wedding workspace";

  return (
    <div className="grid min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg-surface px-2 pt-1 pb-[max(.25rem,env(safe-area-inset-bottom))] lg:static lg:border-t-0 lg:border-r lg:bg-bg-muted lg:px-4 lg:pt-7 lg:pb-0">
        <div className="lg:sticky lg:top-7">
          <Link href="/" className={`hidden min-h-11 items-center gap-2 px-2 font-serif text-lg lg:flex ${accountLink}`}>
            <Heart size={18} aria-hidden="true" /> Make My Marriage
          </Link>
          <nav aria-label="Wedding workspace" className="flex lg:mt-7 lg:grid lg:gap-1.5">
            {navigation.filter(({ adminOnly }) => isAdmin || !adminOnly).map(({ label, href, icon: Icon }) => {
              const active = href === pathname;
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center text-xs hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-primary lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-left lg:text-sm ${active ? "bg-bg-selected font-semibold text-primary" : "text-text-secondary"}`}>
                  <Icon size={18} className="shrink-0" aria-hidden="true" /> {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-10 border-b border-border bg-bg-muted">
          <div className="page-shell flex min-h-16 max-w-7xl items-center justify-between gap-3">
            <Link href="/" className={`flex min-h-11 items-center gap-2 font-serif text-base lg:hidden ${accountLink}`}>
              <Heart size={16} aria-hidden="true" /> Make My Marriage
            </Link>
            <span className="hidden text-sm font-semibold lg:inline">{title}</span>
            <span className="rounded-full bg-bg-selected px-3 py-1 text-xs font-semibold text-primary">{isAdmin ? "Admin" : "Manager"}</span>
          </div>
        </header>

        <main className="page-shell max-w-7xl pt-6 pb-28 sm:pt-8 lg:pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
