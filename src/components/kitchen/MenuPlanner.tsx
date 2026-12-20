"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Plus } from "lucide-react";
import { Button, Card, Notice, VegMark } from "@/components/ui";
import { addDays, dayLabel, SLOT_INFO } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { DailyMenu, Diet, Slot } from "@/lib/types";
import { DishPicker, type Cell, type DishFields } from "./DishPicker";

const SLOTS: Slot[] = ["lunch", "dinner"];
const DIETS: Diet[] = ["veg", "nonveg"];
const key = (d: string, s: Slot, t: Diet) => `${d}|${s}|${t}`;

export function MenuPlanner({ days, menu, today }: { days: string[]; menu: DailyMenu[]; today: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Cell | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const byKey = new Map(menu.map((m) => [key(m.menu_date, m.slot, m.diet), m]));
  const missing = days.flatMap((d) => SLOTS.flatMap((s) => DIETS.filter((t) => !byKey.has(key(d, s, t)))));

  async function save(cell: Cell, dish: DishFields) {
    setSaving(true); setError(null);
    const { error: e } = await createClient().from("fm_daily_menu").upsert(
      { menu_date: cell.date, slot: cell.slot, diet: cell.diet, ...dish, updated_at: new Date().toISOString() },
      { onConflict: "menu_date,slot,diet" });
    setSaving(false);
    if (e) return setError(e.message);
    setEditing(null); setFlash("Menu saved."); router.refresh();
  }
  async function clear(cell: Cell) {
    setSaving(true); setError(null);
    const { error: e } = await createClient().from("fm_daily_menu").delete()
      .eq("menu_date", cell.date).eq("slot", cell.slot).eq("diet", cell.diet);
    setSaving(false);
    if (e) return setError(e.message);
    setEditing(null); setFlash("Dish removed."); router.refresh();
  }
  async function copyLastWeek() {
    setSaving(true); setError(null); setFlash(null);
    const rows = days.flatMap((d) => SLOTS.flatMap((s) => DIETS.flatMap((t) => {
      const src = byKey.get(key(addDays(d, -7), s, t));
      if (!src || byKey.has(key(d, s, t))) return [];
      return [{ menu_date: d, slot: s, diet: t, dish_name: src.dish_name, description: src.description, image_url: src.image_url,
        restaurant_name: src.restaurant_name, swiggy_restaurant_id: src.swiggy_restaurant_id, swiggy_item_id: src.swiggy_item_id }];
    })));
    if (!rows.length) { setSaving(false); return setFlash("Nothing to copy: no dishes last week, or this week's cells are already filled."); }
    const { error: e } = await createClient().from("fm_daily_menu").upsert(rows, { onConflict: "menu_date,slot,diet" });
    setSaving(false);
    if (e) return setError(e.message);
    setFlash(`Copied ${rows.length} dish${rows.length > 1 ? "es" : ""} from last week into empty cells.`); router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-ink-2">{missing.length ? `${missing.length} of ${days.length * 4} cells still need a dish.` : "All cells for the next 7 days are set."}</p>
        <Button variant="secondary" size="sm" className="ml-auto" loading={saving && !editing} onClick={copyLastWeek}><Copy className="size-4" /> Copy last week</Button>
      </div>
      {error && !editing && <Notice tone="error">{error}</Notice>}
      {flash && <Notice tone="ok">{flash}</Notice>}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-white">
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="p-3 font-semibold">Day</th>
              {SLOTS.flatMap((s) => DIETS.map((t) => (
                <th key={s + t} className="p-3 font-semibold"><span className="inline-flex items-center gap-1.5"><VegMark veg={t === "veg"} />{SLOT_INFO[s].label} · {t === "veg" ? "Veg" : "Non-veg"}</span></th>
              )))}
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d} className="border-b border-line/60 align-top last:border-0">
                <th scope="row" className="whitespace-nowrap p-3 text-left font-semibold">{dayLabel(d)}{d === today && <span className="ml-1.5 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] text-brand">Today</span>}</th>
                {SLOTS.flatMap((s) => DIETS.map((t) => {
                  const m = byKey.get(key(d, s, t));
                  return (
                    <td key={s + t} className="p-2">
                      <button type="button" onClick={() => { setError(null); setEditing({ date: d, slot: s, diet: t }); }}
                        className={"flex min-h-16 w-full items-center gap-2 rounded-xl border p-2 text-left transition hover:border-brand " + (m ? "border-line bg-white" : "border-dashed border-line bg-canvas")}>
                        {m ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {m.image_url ? <img src={m.image_url} alt="" className="size-11 shrink-0 rounded-lg object-cover" /> : <div className="size-11 shrink-0 rounded-lg bg-brand-soft" aria-hidden />}
                            <span className="min-w-0"><span className="block truncate font-semibold">{m.dish_name}</span>
                              <span className="block truncate text-xs text-muted">{m.restaurant_name ?? "House dish"}</span></span>
                          </>
                        ) : <span className="flex items-center gap-1.5 text-muted"><Plus className="size-4" /> Add dish</span>}
                      </button>
                    </td>
                  );
                }))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {editing && (
        <DishPicker key={key(editing.date, editing.slot, editing.diet)} cell={editing} current={byKey.get(key(editing.date, editing.slot, editing.diet)) ?? null}
          saving={saving} error={error} onClose={() => setEditing(null)} onSave={(d) => save(editing, d)} onClear={() => clear(editing)} />
      )}
    </div>
  );
}
