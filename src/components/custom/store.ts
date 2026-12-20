"use client";
// Small client store for the builder: useReducer + sessionStorage persistence of the draft.
import { useEffect, useReducer } from "react";
import type { Diet, Slot } from "@/lib/types";
import { defaultDraft, pickKey, planCells, tomorrowIST, type Draft, type PickedDish, type PlanType, type Step } from "./model";

export interface State { draft: Draft; step: Step; ready: boolean }
export type CopyScope = "slot" | "same-slot" | "all-slots";

export type Action =
  | { type: "hydrate"; saved: { draft: Draft; step: Step } | null; fallbackDiet: Diet; planType?: PlanType }
  | { type: "setPlanType"; planType: PlanType }
  | { type: "setDiet"; diet: Diet }
  | { type: "setStart"; date: string }
  | { type: "toggleOffset"; offset: number }
  | { type: "toggleSlot"; slot: Slot }
  | { type: "setStep"; step: Step }
  | { type: "pick"; date: string; slot: Slot; dish: PickedDish; scope: CopyScope }
  | { type: "setQty"; key: string; qty: number }
  | { type: "remove"; key: string }
  | { type: "repeatFirstDay" }
  | { type: "reset"; diet: Diet };

const KEY = "flatmeals.custom-draft.v1";

function dropNonVeg(picks: Draft["picks"]): Draft["picks"] {
  return Object.fromEntries(Object.entries(picks).filter(([, p]) => p.isVeg));
}

function reducer(state: State, a: Action): State {
  const { draft } = state;
  const set = (patch: Partial<Draft>): State => ({ ...state, draft: { ...draft, ...patch } });
  switch (a.type) {
    case "hydrate": {
      if (!a.saved) return { ...state, draft: { ...state.draft, diet: a.fallbackDiet, planType: a.planType ?? state.draft.planType }, ready: true };
      const d = a.saved.draft;
      if (a.planType && Object.keys(d.picks).length === 0) d.planType = a.planType;
      const startDate = d.startDate < tomorrowIST() ? tomorrowIST() : d.startDate; // never in the past
      const safe = { ...d, startDate, picks: d.diet === "veg" ? dropNonVeg(d.picks) : d.picks };
      return { draft: safe, step: a.saved.step === "done" ? "setup" : a.saved.step, ready: true };
    }
    case "setPlanType": return set({ planType: a.planType });
    case "setDiet": return set({ diet: a.diet, picks: a.diet === "veg" ? dropNonVeg(draft.picks) : draft.picks });
    case "setStart": return set({ startDate: a.date });
    case "toggleOffset": {
      const has = draft.offsets.includes(a.offset);
      return set({ offsets: has ? draft.offsets.filter((o) => o !== a.offset) : [...draft.offsets, a.offset] });
    }
    case "toggleSlot": {
      const has = draft.slots.includes(a.slot);
      return set({ slots: has ? draft.slots.filter((s) => s !== a.slot) : [...draft.slots, a.slot] });
    }
    case "setStep": return { ...state, step: a.step };
    case "pick": {
      if (draft.diet === "veg" && !a.dish.isVeg) return state; // veg mode never accepts non-veg
      const picks = { ...draft.picks, [pickKey(a.date, a.slot)]: a.dish };
      if (draft.planType === "week" && a.scope !== "slot") {
        for (const c of planCells(draft)) {
          if (a.scope === "all-slots" || c.slot === a.slot) picks[c.key] = a.dish;
        }
      }
      return set({ picks });
    }
    case "setQty": {
      const p = draft.picks[a.key];
      if (!p) return state;
      return set({ picks: { ...draft.picks, [a.key]: { ...p, qty: Math.min(3, Math.max(1, a.qty)) } } });
    }
    case "remove": {
      const picks = { ...draft.picks };
      delete picks[a.key];
      return set({ picks });
    }
    case "repeatFirstDay": {
      const cells = planCells(draft);
      const firstDate = cells[0]?.date;
      if (!firstDate) return state;
      const picks = { ...draft.picks };
      for (const c of cells) {
        const src = draft.picks[pickKey(firstDate, c.slot)];
        if (src && c.date !== firstDate) picks[c.key] = src;
      }
      return set({ picks });
    }
    case "reset": return { draft: defaultDraft(a.diet), step: "setup", ready: true };
  }
}

export function useBuilderStore(profileDiet: Diet, initialType?: PlanType) {
  const [state, dispatch] = useReducer(reducer, undefined, (): State => ({ draft: defaultDraft(profileDiet), step: "setup", ready: false }));

  // Load a saved draft after mount (sessionStorage doesn't exist during SSR).
  useEffect(() => {
    let saved: { draft: Draft; step: Step } | null = null;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) saved = JSON.parse(raw);
    } catch { /* ignore a corrupt draft */ }
    if (saved && (!saved.draft || !Array.isArray(saved.draft.offsets) || !Array.isArray(saved.draft.slots))) saved = null;
    dispatch({ type: "hydrate", saved, fallbackDiet: profileDiet, planType: initialType });
  }, [profileDiet, initialType]);

  useEffect(() => {
    if (!state.ready) return;
    try {
      if (state.step === "done") sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, JSON.stringify({ draft: state.draft, step: state.step }));
    } catch { /* storage full or blocked: draft just won't persist */ }
  }, [state]);

  return [state, dispatch] as const;
}
