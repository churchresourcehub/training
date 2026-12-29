import { readJson } from "./store";
import { me, loadPeople } from "./people";
import { shareOf } from "./share";
import { RECIPES, type RecipeDoc, type WeekPlan, type GroceryDoc } from "./cook";
// Recipes are shared by whoever added them, unless they switch that off. Their own kitchen always sees them. A meal plan and grocery list belong to a kitchen: the people who shop and cook together.
export async function kitchen() { const p = await me(); return { p, week: (mon: string) => `kitchen/${p.kitchen}/week/${mon}.json`, list: `kitchen/${p.kitchen}/groceries.json` }; }
export const loadRecipes = async () => {
  const p = await me(), [doc, all] = await Promise.all([readJson<RecipeDoc>(RECIPES), loadPeople()]);
  const open = new Set(all.filter((x) => x.id === p.id || x.kitchen === p.kitchen || shareOf(x).recipes).map((x) => x.id)), known = new Set(all.map((x) => x.id));
  return (doc.data?.items || []).filter((r) => open.has(r.by) || !known.has(r.by)).sort((a, b) => a.title.localeCompare(b.title));
};
export const loadWeek = async (path: string) => (await readJson<WeekPlan>(path)).data?.days || {};
export const loadList = async (path: string) => (await readJson<GroceryDoc>(path)).data || { items: [] };
