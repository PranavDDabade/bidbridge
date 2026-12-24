"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { RfqDoc, toRfq } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ItemChips, PageHeader, rfqTitle } from "@/components/rfq-ui";
import { cn } from "cn";
import { CalendarDays, ChevronRight, Inbox, MapPin } from "lucide-react";

const COLS = "md:grid-cols-[minmax(0,1fr)_9rem_8rem_8rem]";

function timeAgo(ms: number) {
  const mins = Math.floor((Date.now() - ms) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return `${Math.floor(hrs / 24)} d ago`;
}

export default function SellerInbox() {
  const { user } = useAuth();
  const [rfqs, setRfqs] = useState<RfqDoc[] | null>(null);
  const [myBids, setMyBids] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "rfqs"), where("status", "==", "open"));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => toRfq(d.id, d.data()));
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setRfqs(list);
      },
      () => setError(true)
    );
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "bids"), where("sellerId", "==", user.uid));
    return onSnapshot(q, (snap) => {
      setMyBids(new Set(snap.docs.map((d) => d.data().rfqId as string)));
    });
  }, [user]);

  return (
    <div className="fade-in space-y-6">
      <PageHeader title="Open requests" description="Buyers looking for quotes. Newest first." />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load requests. Refresh and try again.
        </p>
      )}

      {rfqs === null && !error && (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {rfqs?.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="No open requests right now"
          text="New requests from buyers will show up here."
        />
      )}

      {!!rfqs?.length && (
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
            <span className="text-right">Your bid</span>
          </div>
          {rfqs.map((r) => {
            const bid = myBids.has(r.id);
            return (
              <Link
                key={r.id}
                href={`/seller/rfq/${r.id}`}
                className={cn(
                  "group grid gap-3 border-b px-5 py-4 transition-colors outline-none last:border-b-0 hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:items-center md:gap-4",
                  COLS
                )}
              >
                <div className="min-w-0 space-y-2">
                  <div>
                    <p className="font-heading font-semibold break-words">{rfqTitle(r.items)}</p>
                    <p className="text-sm break-words text-muted-foreground">
                      {r.buyerName} · posted {timeAgo(r.createdAtMs).toLowerCase()}
                    </p>
                  </div>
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
                  {bid ? (
                    <Badge className="bg-green-100 text-green-800">You bid</Badge>
                  ) : (
                    <Badge className="bg-accent text-accent-foreground">New</Badge>
                  )}
                  <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary group-hover:underline">
                    {bid ? "Edit" : "Bid"} <ChevronRight className="size-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
