import table from "./nutrients.json";
import { recipes, keys, sum, type Food, type Amounts } from "./menu";
import type { Data, Week } from "./store";

// Totals use EU adult label references. Fibre and choline use EFSA adult values.
// The reference is intentionally absent for entries without a suitable daily value.
type Nutrient = [string, string, string, number?];
export const groups: Record<string, Nutrient[]> = {
  "Energy & macros": [
    ["ENERCC", "Energy", "kcal", 2000],
    ["PROT625", "Protein", "g", 50],
    ["CHO", "Carbs", "g", 260],
    ["FAT", "Fat", "g", 70],
    ["FIBT", "Fibre", "g", 25],
    ["FASAT", "Saturates", "g", 20],
    ["SUGAR", "Total sugars", "g", 90],
    ["NACL", "Salt", "g", 6],
    ["NA", "Sodium", "mg"],
    ["FAPUN3", "Omega-3", "g"],
    ["FAPUN6", "Omega-6", "g"],
    ["CHOLINE", "Choline", "mg", 400],
  ],
  Vitamins: [
    ["VITA", "Vitamin A", "µg RE", 800],
    ["THIA", "B1 · Thiamin", "mg", 1.1],
    ["RIBF", "B2 · Riboflavin", "mg", 1.4],
    ["NIAEQ", "B3 · Niacin", "mg", 16],
    ["PANTAC", "B5 · Pantothenic acid", "mg", 6],
    ["VITB6", "Vitamin B6", "mg", 1.4],
    ["BIOT", "B7 · Biotin", "µg", 50],
    ["FOL", "B9 · Folate", "µg", 200],
    ["VITB12", "Vitamin B12", "µg", 2.5],
    ["VITC", "Vitamin C", "mg", 80],
    ["VITD", "Vitamin D", "µg", 5],
    ["VITE", "Vitamin E", "mg", 12],
    ["VITK", "Vitamin K", "µg", 75],
  ],
  Minerals: [
    ["FE", "Iron", "mg", 14],
    ["MG", "Magnesium", "mg", 375],
    ["CA", "Calcium", "mg", 800],
    ["K", "Potassium", "mg", 2000],
    ["ZN", "Zinc", "mg", 10],
    ["P", "Phosphorus", "mg", 700],
    ["ID", "Iodine", "µg", 150],
    ["SE", "Selenium", "µg", 55],
    ["CLD", "Chloride", "mg", 800],
    ["CU", "Copper", "mg", 1],
    ["MN", "Manganese", "mg", 2],
    ["FD", "Fluoride", "mg", 3.5],
    ["CR", "Chromium", "µg", 40],
    ["MO", "Molybdenum", "µg", 50],
  ],
};
const fields = Object.values(groups).flat();
const grams: Amounts = {
  eggs: 50,
  bread: 32,
  avocado: 150,
  apple: 180,
  banana: 118,
  orange: 130,
  milk: 1.03,
  soy: 1.16,
  oil: 0.91,
};
// Tea is represented by 120 g of brewed black tea for a cup, not dry leaves.
export function nutrients(amounts: Amounts) {
  const values: Record<string, number> = {};
  const partial = new Set<string>();
  for (const key of keys) {
    const amount = amounts[key];
    if (!amount) continue;
    const scale = (key === "tea" ? 120 : amount * (grams[key] ?? 1)) / 100;
    const row: Record<string, number> = table[key].values;
    for (const [code] of fields) {
      if (row[code] === undefined) partial.add(code);
      else values[code] = (values[code] ?? 0) + row[code] * scale;
    }
  }
  return { values, partial };
}
export function totals(w: Week, d: Data, indices: number[]) {
  const values: Record<string, number> = {};
  const partial = new Set<string>();
  for (const i of indices) {
    const r = recipes[w.menu[i]];
    const cup = !r.minutes && d.chaiConfirmed ? d.chai : {};
    const result = nutrients(sum(r.items, cup, w.sides?.[i] ?? {}));
    for (const [code, n] of Object.entries(result.values))
      values[code] = (values[code] ?? 0) + n;
    for (const code of result.partial) partial.add(code);
  }
  return { values, partial };
}
const portions: Amounts = {
  cucumber: 100,
  avocado: 0.5,
  seeds: 20,
  pumpkin: 25,
  almonds: 25,
  orange: 1,
  apple: 1,
  banana: 1,
  yogurt: 180,
  milk: 200,
  carrot: 100,
  pepper: 100,
};
const sides = keys
  .filter((k) => portions[k])
  .map((food) => ({
    food,
    portion: portions[food]!,
    values: nutrients({ [food]: portions[food] }).values,
  }));
export function sideOptions(result: ReturnType<typeof totals>, used: Amounts) {
  // Rank by the fraction of unfilled reference amounts covered by a single side.
  const eligible = [
    ...groups.Vitamins,
    ...groups.Minerals,
    ...groups["Energy & macros"].filter(([id]) =>
      ["PROT625", "FIBT", "CHOLINE"].includes(id),
    ),
  ];
  return sides
    .filter((s) => !used[s.food])
    .map((side) => {
      const benefits = eligible
        .flatMap(([code, name, , ref]) => {
          if (
            !ref ||
            result.partial.has(code) ||
            result.values[code] == null ||
            !side.values[code]
          )
            return [];
          const gain = Math.min(
            1 - result.values[code] / ref,
            side.values[code] / ref,
          );
          return gain > 0.02 ? [{ name, gain }] : [];
        })
        .sort((a, b) => b.gain - a.gain);
      return {
        ...side,
        benefits,
        score: benefits.reduce((acc, b) => acc + b.gain, 0),
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}
