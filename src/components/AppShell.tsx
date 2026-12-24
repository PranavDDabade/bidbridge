"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CirclePlus, ClipboardList, LogOut } from "lucide-react";
import { cn } from "cn";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/rfq-ui";

const NAV = {
  buyer: [
    { href: "/buyer/dashboard", label: "My requests", icon: ClipboardList },
    { href: "/buyer/rfq/new", label: "New request", icon: CirclePlus },
  ],
  seller: [{ href: "/seller/inbox", label: "Open requests", icon: ClipboardList }],
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { name, role, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const links = NAV[role === "seller" ? "seller" : "buyer"];
  // Request detail pages belong to the first (list) link.
  const current = links.find((l) => l.href === pathname)?.href ?? links[0].href;

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const nav = links.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={href === current ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        href === current
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <Icon className="size-4" />
      {label}
    </Link>
  ));

  return (
    <div className="min-h-screen lg:pl-60">
      {/* Desktop: side menu */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center border-b px-5">
          <Brand href={links[0].href} />
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 p-3">
          {nav}
        </nav>
        <div className="space-y-3 border-t p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary font-mono text-sm font-medium text-primary">
              {(name || "?").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="text-xs text-muted-foreground capitalize">{role} account</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full" onClick={handleLogout}>
            <LogOut /> Log out
          </Button>
        </div>
      </aside>

      {/* Phone and tablet: top bar */}
      <header className="sticky top-0 z-10 border-b bg-card lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Brand href={links[0].href} />
          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate text-sm text-muted-foreground">{name}</span>
            <Button variant="outline" size="icon" aria-label="Log out" onClick={handleLogout}>
              <LogOut />
            </Button>
          </div>
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-2">
          {nav}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
