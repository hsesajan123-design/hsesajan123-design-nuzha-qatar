import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Admin dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV = [
  ["", "Overview"], ["/hotels", "Hotels"], ["/offers", "Offers"], ["/providers", "Providers"], ["/sync", "Sync history"],
  ["/events", "Events"], ["/sources", "Event sources"], ["/destinations", "Destinations"], ["/logs", "Errors & logs"], ["/users", "Users"],
] as const;

export default async function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  const u = await requireAdmin("viewer");
  return (
    <div className="container-x grid gap-8 py-8 lg:grid-cols-[220px_1fr]" dir="ltr" lang="en">
      <aside className="space-y-4">
        <div className="card p-4 text-sm">
          <p className="font-semibold text-date-700">{u.name || u.email}</p>
          <p className="text-xs text-muted">{u.email} · {u.role}</p>
          <form action={logout}><button className="mt-2 text-xs font-semibold text-terracotta-600">Sign out</button></form>
        </div>
        <nav className="card p-2 text-sm">
          {NAV.map(([href, label]) => <Link key={href} href={`/en/admin${href}`} className="block rounded-lg px-3 py-2 text-date-700 hover:bg-sand-100">{label}</Link>)}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
