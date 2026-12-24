"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brand } from "@/components/rfq-ui";
import { ClipboardList, Truck } from "lucide-react";

export default function OnboardingPage() {
  const { user, role, loading, refreshProfile } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (role) router.replace(role === "buyer" ? "/buyer/dashboard" : "/seller/inbox");
  }, [user, role, loading, router]);

  async function choose(selected: "buyer" | "seller") {
    if (!user) return;
    if (name.trim().length < 2) {
      toast.error("Please enter your name or company name first.");
      return;
    }
    setBusy(true);
    try {
      await setDoc(doc(db, "users", user.uid), {
        role: selected,
        name: name.trim(),
        createdAt: serverTimestamp(),
      });
      await refreshProfile();
      router.replace(selected === "buyer" ? "/buyer/dashboard" : "/seller/inbox");
    } catch {
      toast.error("Couldn't save your choice. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const roles = [
    { key: "buyer", icon: ClipboardList, title: "I'm a Buyer", text: "I need materials and want quotes." },
    { key: "seller", icon: Truck, title: "I'm a Seller", text: "I supply materials and want to bid." },
  ] as const;

  return (
    <main className="blueprint-grid flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-6">
        <Brand href="/" />
        <div className="space-y-6 rounded-lg border bg-card p-6 sm:p-8">
          <h1 className="text-2xl font-bold">How will you use BidBridge?</h1>
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name or company</Label>
            <Input
              id="name"
              autoComplete="organization"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {roles.map(({ key, icon: Icon, title, text }) => (
              <button
                key={key}
                type="button"
                disabled={busy}
                onClick={() => choose(key)}
                className="space-y-3 rounded-lg border border-input p-5 text-left transition-colors outline-none hover:border-primary hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
              >
                <span className="grid size-10 place-items-center rounded-md bg-accent text-accent-foreground">
                  <Icon className="size-5" />
                </span>
                <span className="block">
                  <span className="block font-heading font-semibold">{title}</span>
                  <span className="block text-sm text-muted-foreground">{text}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
