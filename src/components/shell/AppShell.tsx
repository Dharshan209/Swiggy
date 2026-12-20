"use client";
// App frame: bottom tab bar on phones, left sidebar on desktop. Mobile-first.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, UtensilsCrossed, CalendarDays, Compass, User, LayoutDashboard, ChefHat, Users } from "lucide-react";
import { cn } from "@/lib/format";

const STUDENT_TABS = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/plans", label: "Plans", icon: UtensilsCrossed },
  { href: "/meals", label: "My meals", icon: CalendarDays },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/profile", label: "Profile", icon: User },
];
const KITCHEN_TABS = [
  { href: "/kitchen", label: "Dashboard", icon: LayoutDashboard },
  { href: "/kitchen/menu", label: "Menu", icon: ChefHat },
  { href: "/kitchen/subscribers", label: "Subscribers", icon: Users },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({ role, children }: { role: "student" | "kitchen"; children: React.ReactNode }) {
  const path = usePathname();
  const tabs = role === "kitchen" ? KITCHEN_TABS : STUDENT_TABS;
  const isActive = (href: string) => (href === "/kitchen" ? path === href : path === href || path.startsWith(href + "/"));

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-white px-4 py-6 md:flex">
        <Link href={role === "kitchen" ? "/kitchen" : "/home"} className="mb-8 flex items-center gap-2 px-2">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand text-lg font-extrabold text-white">F</span>
          <span className="leading-tight"><span className="block font-extrabold">FlatMeals</span><span className="block text-xs text-muted">by Swiggy · prototype</span></span>
        </Link>
        <nav className="flex flex-col gap-1">
          {tabs.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold", isActive(href) ? "bg-brand-soft text-brand" : "text-ink-2 hover:bg-canvas")}>
              <Icon className="size-5" aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        {role === "kitchen" && <p className="mt-auto px-2 text-xs text-muted">Kitchen view</p>}
      </aside>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">{children}</main>

      {/* Mobile tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur md:hidden" aria-label="Main">
        <ul className="mx-auto flex max-w-md">
          {tabs.map(({ href, label, icon: Icon }) => (
            <li key={href} className="flex-1">
              <Link href={href} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", isActive(href) ? "text-brand" : "text-muted")}>
                <Icon className="size-[22px]" aria-hidden /> {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
