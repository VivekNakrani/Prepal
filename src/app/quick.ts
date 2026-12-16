import { foods, keys } from "./menu";
import { nutrients } from "./nutrition";
import { expiring, firstStock } from "./expiry";
import type { Data } from "./store";

// These one-off meals do not use the batch oven workflow.
export const quickAliases = {
  rice: ["g", "rice", "reis", "basmati rice", "basmatireis", "dry rice"],
  pasta: ["g", "pasta", "nudeln", "spaghetti", "penne", "dry pasta"],
  eggs: ["pc", "egg", "eggs", "eier", "ei"],
  bread: ["pc", "bread", "toast", "brot", "bread slices", "toastbrot"],
  onion: ["g", "onion", "onions", "zwiebel", "zwiebeln"],
  spinach: ["g", "spinach", "spinat"],
  wraps: ["pc", "wrap", "wraps", "tortilla", "tortillas"],
  cheese: ["g", "cheese", "käse", "cheddar"],
} as const;
export function isPiece(name: string) {
  return [quickAliases.eggs, quickAliases.wraps, quickAliases.bread].some(
    (row) => row.slice(1).some((alias) => alias === name.trim().toLowerCase()),
  );
}
type ExtraKey = keyof typeof quickAliases;
type Ingredient = ExtraKey | keyof typeof foods;
const quick: [string, string, Partial<Record<Ingredient, number>>, string][] = [
  [
    "Tomato feta pasta",
    "🍝",
    { pasta: 90, tomato: 120, feta: 50 },
    "Cook pasta following the pack. Save a little cooking water. Soften halved tomatoes in it, then toss with the pasta and crumbled feta.",
  ],
  [
    "Spinach & cheese pasta",
    "🍝",
    { pasta: 90, spinach: 100, cheese: 40 },
    "Cook pasta as directed. Cook the spinach separately as directed and stir through with grated cheese and a splash of hot pasta water.",
  ],
  [
    "Egg & spinach rice",
    "🍚",
    { rice: 75, eggs: 2, spinach: 80 },
    "Cook rice and spinach following their packs. Hard-boil the eggs, peel and quarter. Serve together.",
  ],
  [
    "Bean & corn rice",
    "🍚",
    { rice: 75, bean: 120, corn: 80 },
    "Cook rice following the pack. Drain, rinse and heat the canned beans and corn, then fold them into the rice.",
  ],
  [
    "Tomato egg toast",
    "🍳",
    { bread: 2, eggs: 2, tomato: 80 },
    "Hard-boil and peel eggs. Toast two slices of bread and top with sliced eggs and tomatoes.",
  ],
  [
    "Peanut banana toast",
    "🍌",
    { bread: 2, peanut: 25, banana: 1 },
    "Toast two slices, spread with peanut butter and top with sliced banana.",
  ],
  [
    "Bean & cheese wrap",
    "🌯",
    { wraps: 1, bean: 120, cheese: 35 },
    "Heat drained canned beans, mash and spread on the wrap. Sprinkle with grated cheese, fold and toast.",
  ],
  [
    "Onion & cheese omelette",
    "🍳",
    { eggs: 2, onion: 50, cheese: 30, oil: 5 },
    "Soften sliced onion in oil. Add beaten eggs and grated cheese. Cook until fully set throughout.",
  ],
  [
    "Avocado cucumber toast",
    "🥑",
    { bread: 2, avocado: 0.5, cucumber: 80 },
    "Toast the bread. Mash avocado on top and add thinly sliced cucumber.",
  ],
  [
    "Chickpea cucumber salad",
    "🥗",
    { chick: 120, cucumber: 100, tomato: 100, oil: 5 },
    "Rinse and drain canned chickpeas. Dice cucumber and tomatoes and toss with the olive oil.",
  ],
  [
    "Banana porridge",
    "🥣",
    { banana: 1, oats: 60, milk: 200 },
    "Simmer oats in milk according to the pack, stirring often. Mash in the banana.",
  ],
  [
    "Carrot & chickpea couscous",
    "🥕",
    { carrot: 80, chick: 120, cous: 65 },
    "Prepare couscous according to the pack. Fold in grated carrot and rinsed canned chickpeas.",
  ],
];
export function quickMatches(data: Data) {
  const stock: Partial<Record<Ingredient, number>> = { ...data.stock };
  const unknown: string[] = [];
  const first = new Set<Ingredient>(firstStock(data));
  const due = new Set(
    expiring(data)
      .filter((x) => x.days >= 0)
      .map((x) => x.name),
  );
  for (const extra of data.extras ?? []) {
    const name = extra.name.trim().toLowerCase();
    const key = (Object.keys(quickAliases) as ExtraKey[]).find((k) =>
      quickAliases[k].slice(1).some((alias) => alias === name),
    );
    if (
      !key ||
      !(
        extra.unit === quickAliases[key][0] ||
        (extra.unit === "kg" && quickAliases[key][0] === "g")
      )
    ) {
      unknown.push(extra.name);
      continue;
    }
    if (extra.useFirst || due.has(extra.name)) first.add(key);
    stock[key] =
      (stock[key] ?? 0) + extra.amount * (extra.unit === "kg" ? 1000 : 1);
  }
  const rows = quick.flatMap(([name, icon, ingredients, method]) => {
    const missing: string[] = [],
      parts: string[] = [];
    let servings = Infinity,
      priority = 0;
    const ids = Object.keys(ingredients) as Ingredient[];
    for (const k of ids) {
      const amount = ingredients[k]!,
        have = stock[k] ?? 0;
      const food = keys.find((f) => k === f);
      const unit = food ? foods[food][2] : quickAliases[k as ExtraKey][0];
      const label = food ? foods[food][0].toLowerCase() : k;
      const describe = (n: number) =>
        Number(n.toFixed(3)) + " " + unit + " " + label;
      parts.push(describe(amount));
      servings = Math.min(servings, Math.floor(have / amount));
      if (have && first.has(k)) priority++;
      if (have < amount) missing.push(describe(amount - have));
    }
    if (!ids.some((k) => stock[k] && k !== "oil")) return [];
    const nutrition = ids.every((k) => keys.some((food) => food === k))
      ? nutrients(ingredients).values
      : undefined;
    return [
      { name, icon, method, missing, parts, servings, priority, nutrition },
    ];
  });
  return { unknown, rows };
}
