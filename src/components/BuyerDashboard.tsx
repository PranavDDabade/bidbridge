"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, ItemChips, PageHeader, StatusBadge, rfqTitle } from "@/components/rfq-ui";
import { cn } from "cn";
import { CalendarDays, ChevronRight, ClipboardList, MapPin, Plus } from "lucide-react";

type Rfq = {
  id: string;
  items: { name: string; quantity: number; unit: string }[];
  location: string;
  neededBy: string;
  status: "open" | "closed";
  createdAtMs: number;
};

type Filter = "all" | "open" | "closed";

const COLS = "md:grid-cols-[minmax(0,1fr)_9rem_8rem_9rem]";

export default function BuyerDashboard() {
  const { user } = useAuth();
  const [rfqs, setRfqs] = useState<Rfq[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "rfqs"), where("buyerId", "==", user.uid));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            items: data.items ?? [],
            location: data.location ?? "",
            neededBy: data.neededBy ?? "",
            status: data.status ?? "open",
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
          } as Rfq;
        });
        // newest first, sorted in code so no Firestore index is needed
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setRfqs(list);
        setError(null);
      },
      (err) => {
        console.error("dashboard query failed", err);
        setError(err.code ?? "unknown");
        setRfqs([]);
      }
    );
  }, [user]);

  const openCount = rfqs?.filter((r) => r.status === "open").length ?? 0;
  const total = rfqs?.length ?? 0;
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: total },
    { key: "open", label: "Open", count: openCount },
    { key: "closed", label: "Awarded", count: total - openCount },
  ];
  const visible = rfqs?.filter((r) => filter === "all" || r.status === filter) ?? [];

  return (
    <div className="fade-in space-y-6">
      <PageHeader title="My requests" description="Requests you've posted, newest first.">
        <Button asChild>
          <Link href="/buyer/rfq/new">
            <Plus /> New request
          </Link>
        </Button>
      </PageHeader>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="text-sm text-red-800">
            Couldn&apos;t load your requests ({error}). Check your connection and
            refresh. If it says permission-denied, check the Firestore rules.
          </CardContent>
        </Card>
      )}

      {rfqs === null && (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {rfqs?.length === 0 && !error && (
        <EmptyState
          icon={ClipboardList}
          title="No requests yet"
          text="Describe what you need in plain words and we'll turn it into a quote request."
        >
          <Button asChild>
            <Link href="/buyer/rfq/new">Create your first request</Link>
          </Button>
        </EmptyState>
      )}

      {total > 0 && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter requests">
            {filters.map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={filter === f.key ? "default" : "outline"}
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
              >
                {f.label} ({f.count})
              </Button>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border bg-card">
            <div
              className={cn(
                "hidden gap-4 border-b bg-secondary px-5 py-2.5 font-mono text-xs font-medium tracking-wide text-muted-foreground uppercase md:grid",
                COLS
              )}
            >
              <span>Request</span>
              <span>Deliver to</span>
              <span>Needed by</span>
              <span className="text-right">Status</span>
            </div>
            {visible.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                No {filter === "open" ? "open" : "awarded"} requests.
              </p>
            )}
            {visible.map((r) => (
              <Link
                key={r.id}
                href={`/buyer/rfq/${r.id}`}
                className={cn(
                  "group grid gap-3 border-b px-5 py-4 transition-colors outline-none last:border-b-0 hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:items-center md:gap-4",
                  COLS
                )}
              >
                <div className="min-w-0 space-y-2">
                  <p className="font-heading font-semibold break-words">{rfqTitle(r.items)}</p>
                  <ItemChips items={r.items} />
                </div>
                <p className="flex min-w-0 items-center gap-1.5 text-sm break-words">
                  <MapPin className="size-4 shrink-0 text-muted-foreground md:hidden" />
                  <span className="sr-only">Deliver to </span>
                  {r.location}
                </p>
                <p className="flex min-w-0 items-center gap-1.5 text-sm break-words">
                  <CalendarDays className="size-4 shrink-0 text-muted-foreground md:hidden" />
                  <span className="sr-only">Needed by </span>
                  {r.neededBy}
                </p>
                <div className="flex items-center justify-between gap-3 md:justify-end">
                  <StatusBadge status={r.status} />
                  <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary group-hover:underline">
                    Bids <ChevronRight className="size-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
