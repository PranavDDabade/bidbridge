import { RoleGuard } from "@/components/RoleGuard";
import { AppShell } from "@/components/AppShell";

export default function BuyerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="buyer">
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}
