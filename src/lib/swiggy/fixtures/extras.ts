// Mock Instamart, Dineout, Scenes and coupon fixtures. Prices in rupees (converted to paise by the mock).
export type Prod = [name: string, qty: string, mrp: number, offer: number, veg: boolean];
export const PRODUCTS: Prod[] = [
  ["Toned Milk", "500 ml", 30, 29, true], ["Full Cream Milk", "1 L", 72, 70, true], ["Fresh Curd", "400 g", 45, 42, true],
  ["Sandwich Bread", "400 g", 50, 45, true], ["Brown Bread", "400 g", 55, 50, true], ["Farm Eggs", "6 pcs", 66, 60, false],
  ["Farm Eggs", "12 pcs", 125, 114, false], ["Instant Noodles Masala", "4 x 70 g", 56, 52, true], ["Sona Masoori Rice", "5 kg", 420, 355, true],
  ["Toor Dal", "1 kg", 190, 165, true], ["Moong Dal", "500 g", 98, 89, true], ["Whole Wheat Atta", "5 kg", 285, 249, true],
  ["Sunflower Oil", "1 L", 165, 148, true], ["Onion", "1 kg", 45, 38, true], ["Tomato", "500 g", 30, 26, true], ["Potato", "1 kg", 50, 44, true],
  ["Banana Robusta", "6 pcs", 60, 49, true], ["Instant Coffee Powder", "50 g", 165, 149, true], ["Tea Powder", "250 g", 140, 125, true],
  ["Glucose Biscuits", "250 g", 25, 24, true], ["Cream Biscuits", "120 g", 30, 28, true], ["Detergent Powder", "1 kg", 135, 119, true],
  ["Dish Wash Gel", "500 ml", 110, 95, true], ["Peanut Butter", "340 g", 199, 175, true], ["Mixed Fruit Jam", "200 g", 99, 85, true],
  ["Bathroom Cleaner", "500 ml", 105, 92, true], ["Chicken Curry Cut", "500 g", 165, 149, false],
];

export interface MockDineout { id: string; name: string; cuisines: string[]; rating: number; area: string; costForTwo: number; offer: string }
export const DINEOUT: MockDineout[] = [
  { id: "d-1", name: "Hillside Terrace Cafe", cuisines: ["Cafe", "Continental"], rating: 4.4, area: "Koramangala", costForTwo: 700, offer: "Flat 15% off on food bill" },
  { id: "d-2", name: "Biryani Brothers", cuisines: ["Biryani", "Mughlai"], rating: 4.3, area: "HSR Layout", costForTwo: 600, offer: "Free dessert with 2 mains" },
  { id: "d-3", name: "Thali & Co.", cuisines: ["North Indian", "Thali"], rating: 4.2, area: "Electronic City", costForTwo: 500, offer: "Flat 20% off for groups of 4+" },
  { id: "d-4", name: "Pizza Pavilion", cuisines: ["Italian", "Pizza"], rating: 4.1, area: "Koramangala", costForTwo: 800, offer: "Buy 1 get 1 on selected pizzas" },
  { id: "d-5", name: "Dosa Dhaba Bar & Kitchen", cuisines: ["South Indian", "North Indian"], rating: 4.0, area: "HSR Layout", costForTwo: 550, offer: "10% off on weekdays" },
  { id: "d-6", name: "Noodle Bar 21", cuisines: ["Chinese", "Asian"], rating: 4.3, area: "Electronic City", costForTwo: 650, offer: "Free starter on 2 mains" },
  { id: "d-7", name: "The Student Cafe", cuisines: ["Cafe", "Snacks"], rating: 4.5, area: "Koramangala", costForTwo: 450, offer: "Flat 25% off with student ID" },
  { id: "d-8", name: "Grill Station", cuisines: ["BBQ", "Kebabs"], rating: 4.2, area: "HSR Layout", costForTwo: 900, offer: "Unlimited starters at fixed price" },
];

export const SLOT_TIMES = ["12:30 PM", "1:00 PM", "1:30 PM", "2:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM"];

export interface MockEventDef { id: string; title: string; venue: string; dayOffset: number; time: string; price: number; category: string }
export const EVENTS: MockEventDef[] = [
  { id: "e-1", title: "Open Mic Night: Poetry & Music", venue: "Dialogues Cafe, Koramangala", dayOffset: 0, time: "7:30 PM", price: 199, category: "Open Mic" },
  { id: "e-2", title: "Weekend Standup Comedy Special", venue: "Laugh Factory, HSR Layout", dayOffset: 1, time: "8:00 PM", price: 399, category: "Comedy" },
  { id: "e-3", title: "Indie Gig: Local Bands Live", venue: "Opus Room, Koramangala", dayOffset: 1, time: "7:00 PM", price: 299, category: "Music" },
  { id: "e-4", title: "Pottery Workshop for Beginners", venue: "Clay Studio, HSR Layout", dayOffset: 2, time: "11:00 AM", price: 599, category: "Workshop" },
  { id: "e-5", title: "Board Games & Chai Evening", venue: "Playground Cafe, Electronic City", dayOffset: 0, time: "6:00 PM", price: 99, category: "Social" },
  { id: "e-6", title: "Photography Walk: Old Bengaluru", venue: "Meet at Cubbon Park Gate", dayOffset: 2, time: "6:30 AM", price: 249, category: "Workshop" },
];

export const COUPONS = [
  { code: "STUDENT50", title: "Flat Rs 50 off", description: "Flat Rs 50 off on orders above Rs 249. Valid with student ID verification." },
  { code: "FLATMATE20", title: "20% off up to Rs 80", description: "Order together with a flatmate: 20% off, max discount Rs 80." },
  { code: "WELCOME100", title: "Rs 100 off on your first order", description: "Applicable on orders above Rs 399 from selected restaurants." },
  { code: "FREEDEL", title: "Free delivery", description: "Free delivery on orders above Rs 199 within 5 km." },
];
