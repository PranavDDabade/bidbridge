import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";

type Item = { name: string; quantity: number | null; unit?: string | null };

const amount = (i: Item) => `${i.quantity ?? ""} ${i.unit ?? ""}`.trim();

/** Requests have no title of their own, so the first item stands in for one. */
export function rfqTitle(items: Item[]) {
  if (!items.length) return "Request";
  const extra = items.length - 1;
  return extra > 0
    ? `${items[0].name} + ${extra} more ${extra === 1 ? "item" : "items"}`
    : items[0].name;
}

export function Brand({ href, className }: { href: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2.5 rounded-md text-foreground", className)}
    >
      <span className="grid size-8 place-items-center rounded-md bg-primary font-heading text-base font-bold text-primary-foreground">
        B
      </span>
      <span className="font-heading text-lg font-bold tracking-tight">BidBridge</span>
    </Link>
  );
}

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:underline"
    >
      <ArrowLeft className="size-4" />
      {children}
    </Link>
  );
}

export function StatusBadge({
  status,
  closedLabel = "Awarded",
}: {
  status: "open" | "closed";
  closedLabel?: string;
}) {
  return status === "open" ? (
    <Badge className="bg-amber-100 text-amber-900">Open</Badge>
  ) : (
    <Badge className="bg-green-100 text-green-800">{closedLabel}</Badge>
  );
}

export function ItemChips({ items, max = 3 }: { items: Item[]; max?: number }) {
  const extra = items.length - max;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.slice(0, max).map((i, idx) => (
        <span
          key={idx}
          className="rounded-sm border bg-secondary px-2 py-0.5 font-mono text-xs break-words text-secondary-foreground"
        >
          {items.length === 1 ? amount(i) : `${i.name} · ${amount(i)}`}
        </span>
      ))}
      {extra > 0 && (
        <span className="px-1 py-0.5 text-xs text-muted-foreground">+{extra} more</span>
      )}
    </div>
  );
}

export function RequestFacts({
  items,
  location,
  neededBy,
}: {
  items: Item[];
  location: string;
  neededBy: string;
}) {
  return (
    <section aria-label="Request details" className="overflow-hidden rounded-lg border bg-card">
      <div className="flex justify-between gap-4 border-b bg-secondary px-5 py-2.5 font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <span>Items needed</span>
        <span>Quantity</span>
      </div>
      <ul className="divide-y">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
            <span className="min-w-0 font-medium break-words">{item.name}</span>
            <span className="shrink-0 font-mono">{amount(item)}</span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-4 border-t px-5 py-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Deliver to</dt>
          <dd className="font-medium break-words">{location}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Needed by</dt>
          <dd className="font-medium break-words">{neededBy}</dd>
        </div>
      </dl>
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border bg-card px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-md bg-accent text-accent-foreground">
        <Icon className="size-6" />
      </span>
      <div className="space-y-1">
        <p className="font-heading text-lg font-semibold">{title}</p>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">{text}</p>
      </div>
      {children}
    </div>
  );
}
