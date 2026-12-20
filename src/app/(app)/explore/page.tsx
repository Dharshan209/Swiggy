import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Instamart } from "@/components/explore/Instamart";
import { Dineout } from "@/components/explore/Dineout";
import { Scenes, Coupons } from "@/components/explore/ScenesAndCoupons";

export const metadata: Metadata = { title: "Explore — FlatMeals" };

export default function ExplorePage() {
  return (
    <div className="space-y-10">
      <PageHeader title="Everything else your flat needs" subtitle="Groceries, dining out, weekend plans and offers — from Swiggy." />
      <Instamart />
      <Dineout />
      <Scenes />
      <Coupons />
    </div>
  );
}
