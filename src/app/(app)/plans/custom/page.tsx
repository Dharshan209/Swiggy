import { requireProfile } from "@/lib/supabase/server";
import { CustomBuilder } from "@/components/custom/CustomBuilder";

export const metadata = { title: "Build your meal plan · Swiggy FlatMeals" };

export default async function CustomPlanPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const [{ profile }, sp] = await Promise.all([requireProfile(), searchParams]);
  const initialType = sp.type === "week" ? "week" : sp.type === "day" ? "day" : undefined;
  return <CustomBuilder profileDiet={profile.diet_pref ?? "veg"} initialType={initialType} />;
}
