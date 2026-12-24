"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { toast } from "sonner";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BackLink, Brand } from "@/components/rfq-ui";

import { Zap, TrendingUp, Lock } from "lucide-react";


function friendlyError(code: string) {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "That email already has an account. Try signing in.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email.";
    default:
      return "Something went wrong. Please try again.";
  }
}

const FEATURES = [
  { icon: Zap, title: "Fast & Easy", text: "Create RFQs with voice or text. AI handles the rest." },
  { icon: TrendingUp, title: "Real-Time Bids", text: "Watch offers arrive. Compare & award instantly." },
  { icon: Lock, title: "Secure & Trusted", text: "Security rules keep each account's data private." },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, role, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // If user is already logged in, redirect them to their active workspace
  useEffect(() => {
    if (authLoading || !user) return;
    if (!role) {
      router.replace("/onboarding");
    } else {
      router.replace(role === "buyer" ? "/buyer/dashboard" : "/seller/inbox");
    }
  }, [user, role, authLoading, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const cred =
        mode === "signin"
          ? await signInWithEmailAndPassword(auth, email, password)
          : await createUserWithEmailAndPassword(auth, email, password);

      const snap = await getDoc(doc(db, "users", cred.user.uid));
      const userRole = snap.exists() ? snap.data()?.role : null;

      if (!userRole) {
        router.replace("/onboarding");
      } else {
        router.replace(userRole === "buyer" ? "/buyer/dashboard" : "/seller/inbox");
      }
    } catch (err: any) {
      toast.error(friendlyError(err.code));
    } finally {
      setBusy(false);
    }
  }

  const signin = mode === "signin";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: what BidBridge does */}
      <aside className="blueprint-grid hidden flex-col justify-between border-r bg-secondary p-12 lg:flex">
        <Brand href="/" />
        <div className="max-w-md space-y-10">
          <div className="space-y-3">
            <h2 className="text-4xl font-bold">Smart B2B Procurement</h2>
            <p className="text-lg text-muted-foreground">
              Connect with buyers and sellers. Post RFQs with AI. Get competitive bids
              instantly.
            </p>
          </div>
          <ul className="space-y-6">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-muted-foreground">AI-powered B2B marketplace for procurement</p>
      </aside>

      {/* Right: sign in / sign up */}
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm space-y-8">
          <Brand href="/" className="lg:hidden" />
          <div className="space-y-4">
            <BackLink href="/">Back to BidBridge Home</BackLink>
            <div className="space-y-1">
              <h1 className="text-3xl font-bold">{signin ? "Welcome Back" : "Create Account"}</h1>
              <p className="text-sm text-muted-foreground">
                {signin ? "Sign in to access your dashboard" : "Join BidBridge to start trading"}
              </p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={signin ? "current-password" : "new-password"}
                placeholder="••••••••"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {!signin && <p className="text-xs text-muted-foreground">Minimum 6 characters</p>}
            </div>
            <Button type="submit" size="lg" disabled={busy} className="w-full">
              {busy ? "Please wait..." : signin ? "Sign In" : "Create Account"}
            </Button>
          </form>

          <div className="space-y-3 border-t pt-6">
            <p className="text-center text-sm text-muted-foreground">
              {signin ? "Don't have an account?" : "Already have an account?"}
            </p>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => setMode(signin ? "signup" : "signin")}
            >
              {signin ? "Create Account" : "Sign In"}
            </Button>
          </div>
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5" /> Secure login powered by Firebase
          </p>
        </div>
      </main>
    </div>
  );
}
