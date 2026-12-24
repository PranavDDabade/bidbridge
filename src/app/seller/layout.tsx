import { RoleGuard } from "@/components/RoleGuard";
import { AppShell } from "@/components/AppShell";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="seller">
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}
