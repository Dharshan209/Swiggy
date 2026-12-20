"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Notice, VegMark } from "@/components/ui";
import { cn } from "@/lib/format";
import type { Diet, Profile } from "@/lib/types";

const input = "h-12 w-full rounded-xl border border-line bg-white px-4 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/30";

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [name, setName] = useState(profile.full_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [address, setAddress] = useState(profile.flat_address ?? "");
  const [diet, setDiet] = useState<Diet>(profile.diet_pref ?? "veg");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setSaved(false);
    const cleanPhone = phone.replace(/[\s-]/g, "");
    if (cleanPhone && !/^(\+91)?[6-9]\d{9}$/.test(cleanPhone)) { setError("Enter a valid 10-digit Indian mobile number."); return; }
    setSaving(true);
    const { error: err } = await createClient().from("fm_profiles")
      .update({ full_name: name.trim() || null, phone: cleanPhone || null, flat_address: address.trim() || null, diet_pref: diet })
      .eq("id", profile.id);
    setSaving(false);
    if (err) { setError(err.message); return; }
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 4000);
  }

  return (
    <Card className="p-5">
      <h2 className="mb-4 text-lg font-bold">Your details</h2>
      <form onSubmit={save} className="space-y-4">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-semibold">Full name</label>
          <input id="name" className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold">Phone</label>
          <input id="phone" className={input} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="98765 43210" />
        </div>
        <div>
          <label htmlFor="address" className="mb-1.5 block text-sm font-semibold">Flat address</label>
          <textarea id="address" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Flat no., building, street, area, landmark"
            className="w-full rounded-xl border border-line bg-white px-4 py-3 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/30" />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Default diet</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["veg", "nonveg"] as const).map((d) => (
              <label key={d} className={cn("flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-3 font-semibold",
                diet === d ? (d === "veg" ? "border-veg bg-veg-soft" : "border-nonveg bg-nonveg-soft") : "border-line bg-white")}>
                <input type="radio" name="diet" value={d} checked={diet === d} onChange={() => setDiet(d)} className="sr-only" />
                <VegMark veg={d === "veg"} /> {d === "veg" ? "Veg" : "Non-veg"}
                {diet === d && <Check className="size-4" aria-hidden />}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <Notice tone="error">{error}</Notice>}
        {saved && <Notice tone="ok">Saved! Your details are up to date.</Notice>}
        <Button type="submit" size="lg" full loading={saving}>Save changes</Button>
      </form>
    </Card>
  );
}
