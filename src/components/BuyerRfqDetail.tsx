"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { BidDoc, RfqDoc, toBid, toRfq } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BackLink, EmptyState, RequestFacts, StatusBadge, rfqTitle } from "@/components/rfq-ui";
import { Inbox, Pencil } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SortKey = "price" | "lead";

export default function BuyerRfqDetail({ rfqId }: { rfqId: string }) {
  const { user } = useAuth();
  const [rfq, setRfq] = useState<RfqDoc | null | undefined>(undefined);
  const [bids, setBids] = useState<BidDoc[] | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("price");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    return onSnapshot(
      doc(db, "rfqs", rfqId),
      (snap) => setRfq(snap.exists() ? toRfq(snap.id, snap.data()) : null),
      (err) => {
        console.error("Failed to load RFQ:", err);
        setRfq(null);
      }
    );
  }, [rfqId]);

  useEffect(() => {
    // Rules must permit the RFQ's owning buyer to read bids for this RFQ.
    const q = query(collection(db, "bids"), where("rfqId", "==", rfqId));
    return onSnapshot(
      q,
      (snap) => setBids(snap.docs.map((d) => toBid(d.id, d.data()))),
      (err) => {
        console.error("Failed to load bids:", err);
        setBids(null);
        toast.error("Couldn't load bids. Check your Firestore read rules.");
      }
    );
  }, [rfqId]);

  const sorted = useMemo(() => {
    if (!bids) return [];
    return [...bids].sort((a, b) =>
      sortKey === "price"
        ? a.price - b.price || a.leadTimeDays - b.leadTimeDays
        : a.leadTimeDays - b.leadTimeDays || a.price - b.price
    );
  }, [bids, sortKey]);

  const lowestPrice =
    bids?.length ? Math.min(...bids.map((b) => b.price)) : null;
  const fastest =
    bids?.length ? Math.min(...bids.map((b) => b.leadTimeDays)) : null;

  async function select(bidId: string) {
    if (!user) {
      toast.error("Please sign in to select a bid.");
      return;
    }

    if (!rfq || rfq.buyerId !== user.uid) {
      toast.error("You can only select a bid for your own request.");
      return;
    }

    if (rfq.status !== "open") {
      toast.error("This request is no longer open.");
      return;
    }

    const selectedBid = bids?.find((bid) => bid.id === bidId);
    if (!selectedBid || selectedBid.rfqId !== rfqId) {
      toast.error("That bid doesn't belong to this request.");
      return;
    }

    setSelecting(true);
    try {
      // Keep "closed" consistent with this component and the seller UI.
      // Security rules independently verify ownership and bid/RFQ linkage.
      await updateDoc(doc(db, "rfqs", rfqId), {
        status: "closed",
        selectedBidId: bidId,
        updatedAt: serverTimestamp(),
      });
      toast.success("Bid selected. The seller will see the result.");
      setConfirmId(null);
    } catch (err) {
      console.error("Failed to select bid:", err);
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String(err.code)
          : "";

      if (code === "permission-denied") {
        toast.error(
          "Permission denied. Check buyer role, RFQ ownership, status, and bid rules."
        );
      } else {
        toast.error("Couldn't select that bid. Please try again.");
      }
    } finally {
      setSelecting(false);
    }
  }

  if (rfq === undefined) return <Skeleton className="h-60 w-full" />;

  if (rfq === null || !user || rfq.buyerId !== user.uid) {
    return (
      <div className="space-y-3">
        <p>This request doesn't exist or isn't yours.</p>
        <Button asChild variant="outline">
          <Link href="/buyer/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  const closed = rfq.status !== "open";
  const canEdit = !closed && bids !== null && bids.length === 0;
  const editLocked = !closed && bids !== null && bids.length > 0;

  // Shared by the desktop table and the phone cards.
  function bidAction(bidId: string) {
    if (rfq?.selectedBidId === bidId) {
      return <Badge className="bg-green-700 text-white">Selected</Badge>;
    }
    if (closed) return null;
    if (confirmId !== bidId) {
      return (
        <Button size="sm" onClick={() => setConfirmId(bidId)}>
          Select bid
        </Button>
      );
    }
    return (
      <div className="flex justify-end gap-2">
        <Button size="sm" disabled={selecting} onClick={() => select(bidId)}>
          {selecting ? "Selecting..." : "Confirm"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={selecting}
          onClick={() => setConfirmId(null)}
        >
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="fade-in space-y-6">
      <BackLink href="/buyer/dashboard">Back to my requests</BackLink>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <StatusBadge status={rfq.status} />
          <h1 className="text-2xl font-bold break-words">{rfqTitle(rfq.items)}</h1>
        </div>
        {canEdit && (
          <Button asChild variant="outline">
            <Link href={`/buyer/rfq/${rfqId}/edit`}>
              <Pencil /> Edit request
            </Link>
          </Button>
        )}
      </div>

      <RequestFacts items={rfq.items} location={rfq.location} neededBy={rfq.neededBy} />

      {editLocked && (
        <p className="text-sm text-muted-foreground">
          Editing is locked once sellers have bid. Post a new request if you need
          changes.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          Bids {bids ? `(${bids.length})` : ""}
        </h2>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={sortKey === "price" ? "default" : "outline"}
            onClick={() => setSortKey("price")}
          >
            Sort by price
          </Button>
          <Button
            size="sm"
            variant={sortKey === "lead" ? "default" : "outline"}
            onClick={() => setSortKey("lead")}
          >
            Sort by lead time
          </Button>
        </div>
      </div>

      {bids === null && <Skeleton className="h-32 w-full" />}

      {bids?.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="No bids yet"
          text="Sellers can see your request. Bids will appear here live."
        />
      )}

      {sorted.length > 0 && (
        <ul className="divide-y rounded-lg border bg-card md:hidden">
          {sorted.map((bid) => (
            <li
              key={bid.id}
              className={
                rfq.selectedBidId === bid.id ? "space-y-3 bg-green-50 p-4" : "space-y-3 p-4"
              }
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-medium break-words">{bid.sellerName}</p>
                <p className="shrink-0 font-semibold tabular-nums">
                  ₹{bid.price.toLocaleString("en-IN")}
                </p>
              </div>
              {bid.notes && (
                <p className="text-sm break-words text-muted-foreground">{bid.notes}</p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-sm">
                  {bid.leadTimeDays} {bid.leadTimeDays === 1 ? "day" : "days"}
                  {bid.price === lowestPrice && sorted.length > 1 && (
                    <Badge className="bg-green-100 text-green-800">Lowest</Badge>
                  )}
                  {bid.leadTimeDays === fastest && sorted.length > 1 && (
                    <Badge className="bg-accent text-accent-foreground">Fastest</Badge>
                  )}
                </div>
                {bidAction(bid.id)}
              </div>
            </li>
          ))}
        </ul>
      )}

      {sorted.length > 0 && (
        <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Seller</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Lead time</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>
                  <span className="sr-only">Action</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((bid) => {
                const isWinner = rfq.selectedBidId === bid.id;
                return (
                  <TableRow
                    key={bid.id}
                    className={
                      isWinner ? "bg-green-50 hover:bg-green-50/80" : ""
                    }
                  >
                    <TableCell className="font-medium">
                      {bid.sellerName}
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      ₹{bid.price.toLocaleString("en-IN")}{" "}
                      {bid.price === lowestPrice && sorted.length > 1 && (
                        <Badge className="ml-1 bg-green-100 text-green-800">Lowest</Badge>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {bid.leadTimeDays}{" "}
                      {bid.leadTimeDays === 1 ? "day" : "days"}{" "}
                      {bid.leadTimeDays === fastest && sorted.length > 1 && (
                        <Badge className="ml-1 bg-accent text-accent-foreground">Fastest</Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[240px] whitespace-normal text-sm text-muted-foreground">
                      {bid.notes || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      {bidAction(bid.id)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
