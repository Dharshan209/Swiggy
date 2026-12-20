import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { requireProfile } from "@/lib/supabase/server";
import { Button, Card, PageHeader } from "@/components/ui";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { SwiggyAccount } from "@/components/profile/SwiggyAccount";

export const metadata: Metadata = { title: "Profile — FlatMeals" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ swiggy?: string }> }) {
  const [{ profile }, sp] = await Promise.all([requireProfile(), searchParams]);
  return (
    <div>
      <PageHeader title="Profile" subtitle="Your details, delivery address and connected accounts." />
      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <ProfileForm profile={profile} />
        <div className="space-y-5">
          <SwiggyAccount flag={sp.swiggy} />
          <Card className="p-5">
            <h2 className="mb-3 text-lg font-bold">Account</h2>
            <dl className="mb-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Email</dt><dd className="break-all font-semibold">{profile.email}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Role</dt><dd className="font-semibold capitalize">{profile.role}</dd></div>
            </dl>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="secondary" full><LogOut className="size-4" aria-hidden /> Sign out</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
