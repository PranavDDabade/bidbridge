"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import type { RfqItem } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ItemsEditor } from "@/components/ItemsEditor";
import { BackLink, PageHeader } from "@/components/rfq-ui";
import { Sparkles, TriangleAlert } from "lucide-react";
import VoiceButton from "@/components/VoiceButton";

type Draft = {
    items: RfqItem[];
    location: string;
    neededBy: string;
    missing: string[];
};

type AuditInfo = {
    model: string;
    confidence: number;
    groundingPassed: boolean;
    needsReview: boolean;
    reviewReason: string;
};

export default function NewRfqForm() {
    const { user, name } = useAuth();
    const router = useRouter();
    const [rawText, setRawText] = useState("");
    const [draft, setDraft] = useState<Draft | null>(null);
    const [audit, setAudit] = useState<AuditInfo | null>(null);
    const [parsing, setParsing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [aiFailed, setAiFailed] = useState(false);
    const [submittedText, setSubmittedText] = useState("");

    async function understand() {
        if (rawText.trim().length < 3) {
            toast.error("Describe what you need first.");
            return;
        }
        const text = rawText.trim();
        setParsing(true);
        setAiFailed(false);
        setAudit(null);
        try {
            const res = await fetch("/api/parse-rfq", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text }),
            });
            const json = await res.json();
            if (json.ok) {
                setDraft({
                    items: json.data.items.map((it: RfqItem) => ({
                        ...it,
                        unit: it.unit?.trim() || (it.quantity ? "pcs" : ""),
                    })),
                    location: json.data.location ?? "",
                    neededBy: json.data.neededBy ?? "",
                    missing: json.data.missing,
                });
                setAudit(json.audit || null);
                setSubmittedText(text);
                setRawText("");

                if (json.audit?.needsReview) {
                    toast.warning(json.audit.reviewReason);
                }
            } else {
                throw new Error(json.error);
            }
        } catch (err) {
            setAiFailed(true);
            setSubmittedText(text);
            setDraft({
                items: [{ name: "", quantity: null, unit: "" }],
                location: "",
                neededBy: "",
                missing: [],
            });
            toast.error("The AI couldn't read that. Please fill in the details below.");
        } finally {
            setParsing(false);
        }
    }

    function updateItem(i: number, patch: Partial<RfqItem>) {
        if (!draft) return;
        const items = draft.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it));
        setDraft({ ...draft, items });
    }

    function validate(d: Draft) {
        if (d.items.length === 0) return "Add at least one item.";
        for (const it of d.items) {
            if (!it.name.trim()) return "Every item needs a name.";
            if (!it.quantity || it.quantity <= 0)
                return `Enter a quantity for "${it.name || "item"}".`;
        }
        if (!d.location.trim()) return "Enter a delivery location.";
        if (!d.neededBy.trim()) return "Enter when you need it.";
        return null;
    }

    async function post() {
        if (saving) return;
        if (!user) {
            toast.error("Please sign in before posting a request.");
            return;
        }
        if (!draft) {
            toast.error("Please describe your request and review the details first.");
            return;
        }
        const problem = validate(draft);
        if (problem) {
            toast.error(problem);
            return;
        }
        setSaving(true);
        try {
            const rfqData = {
                buyerId: user.uid,
                buyerName: (name || "Buyer").trim(),
                rawText: submittedText,
                items: draft.items.map((item) => ({
                    name: item.name.trim(),
                    quantity: Number(item.quantity),
                    unit: item.unit?.trim() || "",
                })),
                location: draft.location.trim(),
                neededBy: draft.neededBy.trim(),
                status: "open",
                selectedBidId: null,
                aiAudit: audit
                    ? {
                          model: audit.model,
                          confidence: audit.confidence,
                          groundingPassed: audit.groundingPassed,
                          timestamp: Date.now(),
                      }
                    : null,
                createdAt: serverTimestamp(),
            };
            await addDoc(collection(db, "rfqs"), rfqData);
            toast.success("Request posted. Sellers can now bid.");
            router.replace("/buyer/dashboard");
        } catch (error) {
            console.error("RFQ submission failed:", error);
            const firebaseError = error as { code?: string; message?: string };
            toast.error(
                firebaseError.code === "permission-denied"
                    ? "Permission denied by Firestore rules. Check the published rules and buyer profile role."
                    : `Couldn't post request: ${firebaseError.message || "Unknown error"}`
            );
        } finally {
            setSaving(false);
        }
    }
    const flagged = (field: string) => draft?.missing.includes(field);
    const flagClass = "border-red-500 focus-visible:ring-red-500";
    const confidenceColor = audit?.confidence ? (
        audit.confidence >= 0.85 ? "bg-green-100 text-green-800" :
        audit.confidence >= 0.7 ? "bg-yellow-100 text-yellow-800" :
        "bg-red-100 text-red-800"
    ) : "";

    return (
        <div className="fade-in max-w-3xl space-y-6">
            <BackLink href="/buyer/dashboard">Back to my requests</BackLink>
            <PageHeader
                title="New request"
                description="Say it or type it. AI turns it into a quote request you can check."
            />

            <Card>
                <CardHeader>
                    <CardTitle>
                        <Label htmlFor="request-text" className="text-base font-semibold">
                            What do you need?
                        </Label>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Textarea
                        id="request-text"
                        rows={4}
                        className="min-h-28"
                        value={rawText}
                        onChange={(e) => setRawText(e.target.value)}
                        placeholder="e.g. I need 500 bricks and 10 bags of cement delivered downtown by Friday"
                    />
                    <p className="text-sm text-muted-foreground">
                        Voice can mishear. Check the text, fix any mistakes, then press Understand.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button onClick={understand} disabled={parsing}>
                            <Sparkles />
                            {parsing
                                ? "Reading your request..."
                                : draft
                                    ? "Re-read my request"
                                    : "Understand my request"}
                        </Button>
                        <VoiceButton
                            onLive={(t) => setRawText(t)}
                            onText={(t) => setRawText(t)}
                        />
                    </div>
                </CardContent>
            </Card>

            {audit && !aiFailed && (
                <div
                    className={`space-y-3 rounded-lg border px-5 py-4 ${
                        audit.needsReview ? "border-yellow-300 bg-yellow-50" : "bg-card"
                    }`}
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium">AI analysis</span>
                            <Badge className={confidenceColor}>
                                {(audit.confidence * 100).toFixed(0)}% confident
                            </Badge>
                            {audit.groundingPassed ? (
                                <Badge className="bg-green-100 text-green-800">✓ No hallucinations</Badge>
                            ) : (
                                <Badge className="bg-red-100 text-red-800">Review needed</Badge>
                            )}
                        </div>
                        <span className="font-mono text-xs text-muted-foreground">via {audit.model}</span>
                    </div>
                    {audit.needsReview && (
                        <p className="flex items-start gap-2 text-sm text-yellow-900">
                            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                            {audit.reviewReason}
                        </p>
                    )}
                </div>
            )}

            {draft && (
                <Card>
                    <CardHeader>
                        <CardTitle>
                            {aiFailed ? "Fill in the details" : "Check the details"}
                        </CardTitle>
                        {!aiFailed && draft.missing.length > 0 && (
                            <p className="text-sm text-destructive">
                                Some details were missing. The highlighted fields need your input.
                            </p>
                        )}
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <ItemsEditor
                            items={draft.items}
                            onChange={updateItem}
                            onRemove={(i) =>
                                setDraft({
                                    ...draft,
                                    items: draft.items.filter((_, idx) => idx !== i),
                                })
                            }
                            onAdd={() =>
                                setDraft({
                                    ...draft,
                                    items: [...draft.items, { name: "", quantity: null, unit: "" }],
                                })
                            }
                            flagQuantity={flagged("quantity")}
                        />
                        <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="location">Delivery location</Label>
                                <Input
                                    id="location"
                                    className={flagged("location") && !draft.location ? flagClass : ""}
                                    value={draft.location}
                                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="needed-by">Needed by</Label>
                                <Input
                                    id="needed-by"
                                    className={flagged("neededBy") && !draft.neededBy ? flagClass : ""}
                                    value={draft.neededBy}
                                    placeholder="e.g. 20 Oct, or ASAP"
                                    onChange={(e) => setDraft({ ...draft, neededBy: e.target.value })}
                                />
                            </div>
                        </div>
                        <Button onClick={post} disabled={saving} className="w-full sm:w-auto">
                            {saving ? "Posting..." : "Post request"}
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
