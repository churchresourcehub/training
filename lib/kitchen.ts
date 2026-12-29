import { readJson } from "./store";
import { me } from "./people";
import { RECIPES, type RecipeDoc, type WeekPlan, type GroceryDoc } from "./cook";
// Recipes belong to everyone. A meal plan and grocery list belong to a kitchen: the people who shop and cook together.
export async function kitchen() { const p = await me(); return { p, week: (mon: string) => `kitchen/${p.kitchen}/week/${mon}.json`, list: `kitchen/${p.kitchen}/groceries.json` }; }
export const loadRecipes = async () => ((await readJson<RecipeDoc>(RECIPES)).data?.items || []).sort((a, b) => a.title.localeCompare(b.title));
export const loadWeek = async (path: string) => (await readJson<WeekPlan>(path)).data?.days || {};
export const loadList = async (path: string) => (await readJson<GroceryDoc>(path)).data || { items: [] };
