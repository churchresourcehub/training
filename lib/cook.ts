// Recipes, quantities and groceries. No server imports, so the browser can use it too.
export type Ingredient = { qty: number | null; unit: string; item: string };
export type Per = { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
export type Recipe = { id: string; title: string; serves: number; minutes?: number; ingredients: Ingredient[]; steps: string[]; per?: Per; by: string; at: string; source?: { url: string; site: string }; note?: string };
export type RecipeDoc = { items: Recipe[] };
export const RECIPES = "shared/recipes.json";
export const SLOTS = ["Breakfast", "Lunch", "Dinner"] as const;
export type Slot = (typeof SLOTS)[number];
export type Planned = { id: string; slot: Slot; recipe?: string; text: string; serves: number };
export type WeekPlan = { days: Record<string, Planned[]> };
export type Grocery = { id: string; text: string; aisle: string; done: boolean; plan?: boolean };
export type GroceryDoc = { items: Grocery[]; week?: string };

const FR: [number, string][] = [[0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]];
export function fmtQty(q: number | null) {
  if (q == null) return ""; if (q >= 20) return String(Math.round(q));
  const w = Math.floor(q + 0.04), r = q - w; if (Math.abs(r) <= 0.04) return String(w || Math.round(q * 100) / 100);
  const f = FR.find(([v]) => Math.abs(v - r) < 0.05); return f ? `${w || ""}${f[1]}` : String(Math.round(q * 10) / 10 || Math.round(q * 100) / 100);
}
const UNITS: Record<string, string> = { cup: "cup", cups: "cup", c: "cup", tablespoon: "tbsp", tablespoons: "tbsp", tbsp: "tbsp", tbsps: "tbsp", teaspoon: "tsp", teaspoons: "tsp", tsp: "tsp", tsps: "tsp", pound: "lb", pounds: "lb", lb: "lb", lbs: "lb", ounce: "oz", ounces: "oz", oz: "oz", gram: "g", grams: "g", g: "g", kg: "kg", ml: "ml", l: "l", clove: "clove", cloves: "clove", can: "can", cans: "can", package: "package", packages: "package", pkg: "package", bunch: "bunch", bunches: "bunch", slice: "slice", slices: "slice", pinch: "pinch", head: "head", heads: "head", jar: "jar", jars: "jar", bag: "bag", bags: "bag", stick: "stick", sticks: "stick" };
const PLURAL = new Set(["cup", "clove", "can", "package", "slice", "head", "jar", "bag", "stick"]);
export const normUnit = (u: string) => { const k = u.trim().toLowerCase().replace(/\.$/, ""); return UNITS[k] ?? k; };
export function parseLine(line: string): Ingredient | null {
  let s = line.replace(/^[\s\-*•]+/, "").trim(); if (!s) return null;
  s = s.replace(/[¼⅓½⅔¾]/g, (c) => " " + ({ "¼": "1/4", "⅓": "1/3", "½": "1/2", "⅔": "2/3", "¾": "3/4" } as any)[c]).trim();
  const m = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)(?:\s*(?:-|to)\s*\d*\.?\d+)?\s*(.*)$/.exec(s); if (!m || !m[2]) return { qty: null, unit: "", item: s.slice(0, 120) };
  const qty = m[1].split(/\s+/).reduce((a, p) => { const [n, d] = p.split("/").map(Number); return a + (d ? n / d : n); }, 0);
  const [w, ...rest] = m[2].split(/\s+/), u = UNITS[w.toLowerCase().replace(/\.$/, "")];
  return Number.isFinite(qty) && qty > 0 ? { qty, unit: u && rest.length ? u : "", item: (u && rest.length ? rest.join(" ").replace(/^of\s+/i, "") : m[2]).slice(0, 120) } : { qty: null, unit: "", item: s.slice(0, 120) };
}
export function fmtIng(i: Ingredient, scale = 1) { const q = i.qty == null ? null : i.qty * scale; return [fmtQty(q), i.unit && q != null && q > 1 && PLURAL.has(i.unit) ? i.unit + "s" : i.unit, i.item].filter(Boolean).join(" "); }

export const AISLES = ["Produce", "Meat and fish", "Dairy and eggs", "Bakery", "Pantry", "Frozen", "Other"];
const RULES: [string, RegExp][] = [
  ["Frozen", /\bfrozen\b|ice cream/],
  ["Pantry", /\b(broth|stock|canned|dried|powder|sauce|paste|vinegar|oil|flour|sugar|salsa|peanut butter|almond butter|coconut milk|black pepper|red pepper flakes|tomato sauce|crushed|diced tomatoes)\b/],
  ["Meat and fish", /\b(chicken|beef|turkey|pork|bacon|sausage|ham|steak|salmon|shrimp|fish|tuna|cod|tilapia|lamb)\b/],
  ["Dairy and eggs", /\b(milk|cheese|yogurt|butter|cream|eggs?|feta|parmesan|mozzarella|cheddar|cottage)\b/],
  ["Bakery", /\b(bread|tortillas?|buns?|bagels?|pita|naan|rolls?)\b/],
  ["Produce", /\b(onions?|garlic|tomato(es)?|lettuce|spinach|kale|peppers?|potato(es)?|carrots?|celery|broccoli|cucumbers?|zucchini|squash|avocados?|lemons?|limes?|apples?|bananas?|berries|blueberries|strawberries|cilantro|parsley|basil|ginger|mushrooms?|cabbage|corn|green beans|asparagus|scallions?|dill|oranges?|cauliflower|slaw)\b/],
  ["Pantry", /\b(rice|pasta|noodles|beans|lentils|chickpeas|oats|quinoa|salt|pepper|cumin|paprika|cinnamon|oregano|chili|honey|syrup|nuts|almonds|walnuts|peanuts|mustard|mayo|ketchup|seasoning|olives|chia|raisins|spaghetti|soy|cornstarch|vanilla|cereal|crackers|granola)\b/],
];
export const aisleOf = (s: string) => RULES.find(([, r]) => r.test(s.toLowerCase()))?.[0] || "Other";

// Adds up a week of planned meals. The same ingredient in the same unit becomes one line; different units stay apart instead of guessing a conversion.
export function buildGroceries(meals: Planned[], recipes: Recipe[]): Omit<Grocery, "done">[] {
  const sum = new Map<string, Ingredient>();
  for (const p of meals) { const r = recipes.find((x) => x.id === p.recipe); if (!r) continue;
    for (const i of r.ingredients) { const k = `${i.item.toLowerCase().split(",")[0].replace(/\s+/g, " ").trim()}|${i.unit}|${i.qty == null ? "x" : "n"}`, was = sum.get(k), q = i.qty == null ? null : (i.qty * p.serves) / (r.serves || 1);
      sum.set(k, was ? { ...was, qty: was.qty == null || q == null ? null : was.qty + q } : { ...i, item: i.item.split(",")[0].trim(), qty: q }); } }
  return [...sum].map(([k, i]) => ({ id: `p:${k}`, text: fmtIng(i), aisle: aisleOf(i.item), plan: true }));
}

// A few plain weeknight recipes to start from. Nutrition is an estimate per serving.
type Seed = [string, number, number, string, string, [number, number, number, number, number]];
const SEEDS: Seed[] = [
  ["Sheet pan chicken and broccoli", 4, 35, "1 1/2 lb chicken thighs, boneless\n1 lb broccoli, in florets\n1 1/2 lb potatoes, cut small\n3 tbsp olive oil\n1 tsp paprika\n1 lemon", "Heat the oven to 425.\nToss the potatoes with half the oil and some salt, and roast 10 minutes.\nCoat the chicken and broccoli with the rest of the oil and the paprika, and add them to the pan.\nRoast 20 minutes, until the chicken reads 165 inside. Squeeze the lemon over it.", [450, 38, 34, 19, 6]],
  ["Turkey and bean chili", 6, 45, "1 1/2 lb ground turkey\n1 onion, chopped\n1 bell pepper, chopped\n3 cloves garlic\n2 cans kidney beans\n1 can crushed tomatoes\n2 cups chicken broth\n2 tbsp chili powder\n1 tsp cumin", "Brown the turkey with the onion and pepper.\nStir in the garlic and spices for a minute.\nAdd the beans, tomatoes and broth, and simmer 25 minutes.\nSalt to taste. It freezes well.", [380, 34, 36, 11, 11]],
  ["Salmon, rice and cucumber bowls", 4, 25, "1 1/2 lb salmon\n1 1/2 cups rice\n2 cucumbers, sliced\n1 avocado\n3 tbsp soy sauce\n1 tbsp honey\n1 tbsp rice vinegar", "Cook the rice.\nMix the soy sauce, honey and vinegar, and brush some on the salmon.\nBake the salmon at 400 for 12 minutes.\nServe over rice with cucumber, avocado and the rest of the sauce.", [610, 40, 66, 20, 5]],
  ["Overnight oats", 2, 5, "1 cup rolled oats\n1 cup milk\n1 cup Greek yogurt\n2 tbsp chia seeds\n1 cup blueberries\n1 tbsp honey", "Stir everything but the berries together in two jars.\nChill overnight.\nTop with the berries.", [400, 23, 58, 10, 10]],
  ["Black bean tacos with slaw", 4, 20, "2 cans black beans\n8 corn tortillas\n3 cups cabbage, shredded\n1 lime\n1/2 cup Greek yogurt\n1 tsp cumin\n1/2 cup salsa\n1/2 cup feta", "Warm the beans with the cumin and a splash of water, and mash about half.\nToss the cabbage with the lime juice and some salt.\nHeat the tortillas in a dry pan.\nFill with beans, slaw, yogurt, salsa and feta.", [430, 22, 68, 8, 18]],
  ["Greek chicken salad", 4, 25, "1 1/4 lb chicken breast\n2 heads romaine lettuce\n2 tomatoes\n1 cucumber\n1/2 cup feta\n1 can chickpeas\n1/4 cup olive oil\n2 tbsp red wine vinegar\n1 tsp oregano", "Season the chicken with oregano and salt, and cook in a hot pan 6 minutes a side, until it reads 165.\nChop the vegetables and rinse the chickpeas.\nShake the oil and vinegar together.\nSlice the chicken and toss everything.", [470, 42, 24, 23, 8]],
];
export const starters = (by: string): Recipe[] => SEEDS.map(([title, serves, minutes, ing, steps, [kcal, protein, carbs, fat, fiber]], i) => ({ id: `start-${i + 1}`, title, serves, minutes, ingredients: ing.split("\n").map(parseLine).filter((x): x is Ingredient => !!x), steps: steps.split("\n"), per: { kcal, protein, carbs, fat, fiber }, by, at: "" }));
