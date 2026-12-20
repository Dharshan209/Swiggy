import { requireProfile } from "@/lib/supabase/server";
import { AppShell } from "@/components/shell/AppShell";

// Every signed-in screen (student and kitchen) renders inside the app shell.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  return <AppShell role={profile.role}>{children}</AppShell>;
}
