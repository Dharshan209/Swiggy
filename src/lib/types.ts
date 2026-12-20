// Row types for the fm_* tables (see supabase/migrations/001_flatmeals.sql). Money is always in paise.
export type Diet = "veg" | "nonveg";
export type Slot = "lunch" | "dinner";
export type MealStatus = "scheduled" | "cancelled" | "delivered";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: "student" | "kitchen";
  diet_pref: Diet | null;
  flat_address: string | null;
  swiggy_address_id: string | null;
  created_at: string;
}

export interface PlanPrice { diet: Diet; monthly_paise: number; meals_per_month: number }

export interface Payment {
  id: string; user_id: string; purpose: "subscription" | "custom"; amount_paise: number;
  method: "upi" | "card" | "credit_only"; status: "success" | "failed"; reference: string; created_at: string;
}

export interface Subscription {
  id: string; user_id: string; diet: Diet; price_paise: number; per_meal_paise: number;
  credit_applied_paise: number; amount_paid_paise: number; start_date: string; end_date: string;
  status: "active" | "completed"; payment_id: string | null; settled_at: string | null; created_at: string;
}

export interface MealSlot {
  id: string; subscription_id: string; user_id: string; slot_date: string; slot: Slot;
  delivery_at: string; cancel_deadline: string; status: MealStatus; cancelled_at: string | null;
}

export interface Credit {
  id: string; user_id: string; source_subscription_id: string; meals_cancelled: number; amount_paise: number;
  expires_at: string; status: "available" | "applied" | "expired"; applied_to_subscription_id: string | null; created_at: string;
}

export interface DailyMenu {
  id: string; menu_date: string; slot: Slot; diet: Diet; dish_name: string; description: string | null;
  image_url: string | null; restaurant_name: string | null; swiggy_restaurant_id: string | null;
  swiggy_item_id: string | null; updated_at: string;
}

export interface CustomOrder {
  id: string; user_id: string; plan_type: "day" | "week"; diet: Diet; start_date: string; end_date: string;
  total_paise: number; status: "paid" | "cancelled"; payment_id: string | null; created_at: string;
}

export interface CustomOrderItem {
  id: string; order_id: string; user_id: string; item_date: string; slot: Slot; delivery_at: string;
  cancel_deadline: string; status: MealStatus; swiggy_restaurant_id: string | null; restaurant_name: string | null;
  swiggy_item_id: string | null; item_name: string; is_veg: boolean; price_paise: number; qty: number; image_url: string | null;
}

/** Item sent to the fm_create_custom_order RPC. */
export interface CustomOrderItemInput {
  item_date: string; slot: Slot; swiggy_restaurant_id: string; restaurant_name: string; swiggy_item_id: string;
  item_name: string; is_veg: boolean; price_paise: number; qty: number; image_url?: string | null;
}

export interface KitchenDayRow { slot: Slot; diet: Diet; scheduled: number; cancelled: number; custom_items: number }
