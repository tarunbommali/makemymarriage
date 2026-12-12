"use client";

import { CalendarDays, CheckSquare, Ellipsis, Globe, Heart, Images, LayoutDashboard, ReceiptIndianRupee, Settings, Store, UserRound, UserRoundCog, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { accountLink } from "@/components/auth/account-shell";

const navigation = [
  { label: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard },
  { label: "Events", href: "/app/events", icon: CalendarDays },
  { label: "Tasks", href: "/app/tasks", icon: CheckSquare },
  { label: "Guests", href: "/app/guests", icon: Users },
  { label: "Expenses", href: "/app/expenses", icon: ReceiptIndianRupee, more: true, comingSoon: true },
  { label: "Vendors", href: "/app/vendors", icon: Store, more: true, comingSoon: true },
  { label: "Wedding Website", href: "/app/website", icon: Globe, more: true, comingSoon: true },
  { label: "Photo Gallery", href: "/app/photos", icon: Images, more: true, comingSoon: true },
  { label: "Settings", href: "/app/settings", icon: Settings, more: true },
  { label: "Members", href: "/app/settings/members", icon: UserRoundCog, adminOnly: true, more: true },
  { label: "Account", href: "/account", icon: UserRound, more: true },
];

export function WorkspaceShell({ isAdmin, children }: { isAdmin: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const moreMenu = useRef<HTMLDetailsElement>(null);
  const links = navigation.filter(({ adminOnly }) => isAdmin || !adminOnly);
  const moreLinks = links.filter(({ more }) => more)
    .sort((a, b) => Number(Boolean(a.comingSoon)) - Number(Boolean(b.comingSoon)));
  const active = (href: string) => href === pathname ||
    ((href === "/app/events" || href === "/app/guests") && pathname.startsWith(`${href}/`));
  const current = navigation.find(({ href }) => active(href));
  const title = current?.label ?? "Wedding workspace";

  return (
    <div className="grid min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg-surface px-2 pt-1 pb-(--workspace-nav-bottom-padding) [--workspace-nav-bottom-padding:max(0.25rem,env(safe-area-inset-bottom,0px))] lg:static lg:border-t-0 lg:border-r lg:bg-bg-muted lg:px-4 lg:pt-7 lg:pb-0">
        <div className="lg:sticky lg:top-7">
          <Link href="/" className={`hidden min-h-11 items-center gap-2 px-2 font-serif text-lg lg:flex ${accountLink}`}>
            <Heart size={18} aria-hidden="true" /> Make My Marriage
          </Link>
          <nav aria-label="Wedding workspace" className="flex lg:mt-7 lg:grid lg:gap-1.5">
            {links.map(({ label, href, icon: Icon, more, comingSoon }) => {
              const currentLink = active(href);
              return (
                <Link key={href} href={href} aria-current={currentLink ? "page" : undefined}
                  onClick={() => { if (moreMenu.current) moreMenu.current.open = false; }}
                  className={`min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center text-xs hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-primary lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-left lg:text-sm ${more ? "hidden lg:flex" : "flex"} ${currentLink ? "bg-bg-selected font-semibold text-primary" : "text-text-secondary"}`}>
                  <Icon size={18} className="shrink-0" aria-hidden="true" />
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span>{label}</span>
                    {comingSoon && <span className="text-xs font-normal text-text-secondary">Soon</span>}
                  </span>
                </Link>
              );
            })}
            <details ref={moreMenu} className="relative min-w-0 flex-1 lg:hidden" onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}>
              <summary className={`flex min-h-12 cursor-pointer list-none flex-col items-center justify-center gap-1 rounded-lg text-xs focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden ${current?.more ? "bg-bg-selected font-semibold text-primary" : "text-text-secondary"}`}>
                <Ellipsis size={18} aria-hidden="true" /> More
              </summary>
              <div className="absolute right-0 bottom-full mb-2 grid max-h-[calc(100dvh-5rem-var(--workspace-nav-bottom-padding))] w-56 overflow-y-auto rounded-xl border border-border bg-bg-surface p-1.5 shadow-lg">
                {moreLinks.map(({ label, href, icon: Icon, comingSoon }) => (
                  <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
                    onClick={() => { if (moreMenu.current) moreMenu.current.open = false; }}
                    className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-primary">
                    <Icon size={16} className="shrink-0" aria-hidden="true" />
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span>{label}</span>
                      {comingSoon && <span className="text-xs font-normal text-text-secondary">Soon</span>}
                    </span>
                  </Link>
                ))}
              </div>
            </details>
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
