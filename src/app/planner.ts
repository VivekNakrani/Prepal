import { firstStock } from "./expiry";
import {
  foods,
  keys,
  recipes,
  slots,
  steps,
  sum,
  type Food,
  type Amounts,
} from "./menu";
import { cart, demand, type Data, type Week } from "./store";
import { groups, nutrients, sideOptions, totals } from "./nutrition";

function utilization(stock: Amounts, need: Amounts, first: Food[]) {
  let priority = 0,
    used = 0;
  for (const k of keys) {
    const have = stock[k] || 0;
    if (!have) continue;
    const fraction = Math.min(1, (need[k] || 0) / have);
    if (first.includes(k)) priority += fraction;
    used += fraction * (["Produce", "Chilled"].includes(foods[k][4]) ? 3 : 1);
  }
  return { priority, used };
}
export function suggestions(data: Data) {
  const first = firstStock(data);
  return recipes
    .map((recipe, id) => {
      const missing: Amounts = {};
      let servings = Infinity;
      for (const k of keys) {
        const amount = recipe.items[k];
        if (!amount) continue;
        const have = data.stock[k] || 0;
        servings = Math.min(servings, Math.floor(have / amount));
        if (have < amount) missing[k] = amount - have;
      }
      return {
        id,
        missing,
        servings,
        count: Object.keys(missing).length,
        ...utilization(data.stock, recipe.items, first),
      };
    })
    .sort(
      (a, b) =>
        a.count - b.count ||
        b.priority - a.priority ||
        b.used - a.used ||
        Number(data.favorites.includes(b.id)) -
          Number(data.favorites.includes(a.id)),
    );
}

// Enumerate batch counts instead of permuting all 14 slots.
function mixes(ids: number[], portions: number, limit: number): number[][] {
  if (!portions) return [[]];
  if (ids.length * limit < portions) return [];
  const [id, ...rest] = ids;
  const results: number[][] = [];
  for (let n = 0; n <= Math.min(limit, portions); n++)
    for (const tail of mixes(rest, portions - n, limit))
      results.push([...Array(n).fill(id), ...tail]);
  return results;
}
const mains = mixes(
  recipes.flatMap((r, id) => (r.minutes ? [id] : [])),
  10,
  3,
);
const breakfasts = mixes(
  recipes.flatMap((r, id) => (r.minutes ? [] : [id])),
  4,
  4,
);
const refs = [
  ...groups.Minerals,
  ...groups.Vitamins,
  ...groups["Energy & macros"].filter(([id]) =>
    ["PROT625", "FIBT", "CHOLINE"].includes(id),
  ),
];
const values = recipes.map((r) => nutrients(r.items).values);
function balance(week: Week, data: Data) {
  const scores = daySlots.map(([, indices]) => {
    const amounts = indices.map((i) => values[week.menu[i]]);
    const sideAmounts = nutrients(
      sum(...indices.map((i) => week.sides[i] ?? {})),
    ).values;
    const chai =
      data.chaiConfirmed && indices.some((i) => slots[i].type === "Breakfast")
        ? nutrients(data.chai).values
        : {};
    return (
      refs.reduce(
        (score, [code, , , ref]) =>
          ref
            ? score +
              Math.min(
                1,
                (amounts.reduce((n, value) => n + (value[code] ?? 0), 0) +
                  (sideAmounts[code] ?? 0) +
                  (chai[code] ?? 0)) /
                  ref,
              )
            : score,
        0,
      ) / indices.length
    );
  });
  return scores.reduce((sum, value) => sum + value, 0) + Math.min(...scores);
}
const daySlots = Array.from(
  new Set(slots.map((s) => s.day)),
  (day) => [day, slots.flatMap((s, i) => (s.day === day ? [i] : []))] as const,
);

// Fit a small content-based preference model from past meals and explicit favorites.
function preference(data: Data) {
  const learned: Amounts = {};
  const examples = Object.values(data.weeks).flatMap((w) =>
    w.eaten.map((i) => w.menu[i]),
  );
  for (const id of examples) {
    for (const k of keys)
      if (recipes[id].items[k]) learned[k] = (learned[k] ?? 0) + 1;
  }
  return recipes.map((r, id) => {
    const ingredients = keys.filter((k) => r.items[k]);
    const affinity =
      ingredients.reduce((n, k) => n + (learned[k] ?? 0), 0) /
      (Math.max(1, examples.length) * ingredients.length);
    return affinity + (data.favorites.includes(id) ? 1 : 0);
  });
}
export function planWeek(w: Week, data: Data) {
  if (w.started || w.step || w.eaten.length || Object.keys(w.thawed).length)
    return null;
  const first = firstStock(data);
  const taste = preference(data);
  const order = suggestions(data).map((s) => s.id);
  const options = [];
  for (const mainsMix of mains) {
    const remaining = [...mainsMix];
    const sequence: number[] = [];
    while (remaining.length) {
      const choices = order.filter((id) => remaining.includes(id));
      const recent = sequence.slice(-2);
      const chosen =
        choices.find((id) => !recent.includes(id)) ??
        choices.find((id) => id !== sequence.at(-1)) ??
        choices[0];
      sequence.push(chosen);
      remaining.splice(remaining.indexOf(chosen), 1);
    }
    const minutes = steps(sequence).reduce((n, s) => n + s.duration, 0);
    if (minutes > 300) continue;
    for (const breakfast of breakfasts) {
      const morning = [...breakfast].sort(
        (a, b) => order.indexOf(a) - order.indexOf(b),
      );
      const main = [...sequence];
      const menu = slots.map((s) =>
        s.type === "Breakfast" ? morning.shift()! : main.shift()!,
      );
      const week = { ...w, menu };
      const shopping = cart(week, data);
      const usage = utilization(data.stock, demand(week, data), first);
      const excess = shopping.reduce(
        (n, row) => n + (row.amount - row.missing) / row.size,
        0,
      );
      const score =
        usage.used -
        excess +
        menu.reduce((n, id) => n + taste[id] * 0.55, 0) +
        balance(week, data) * 0.45;
      options.push({
        menu,
        minutes,
        shopping,
        score,
        priority: usage.priority,
      });
    }
  }
  const best = options.sort(
    (a, b) =>
      a.shopping.length - b.shopping.length ||
      b.priority - a.priority ||
      b.score - a.score,
  )[0];
  if (!best) return null;
  const week = { ...w, menu: best.menu, sides: { ...w.sides } };
  // Only suggest sides from surplus after reserving the entire menu and chai.
  const need = demand(week, data);
  for (const [, indices] of daySlots) {
    if (indices.some((i) => Object.keys(week.sides[i] ?? {}).length)) continue;
    const choice = sideOptions(
      totals(week, data, indices),
      sum(...indices.map((i) => week.sides[i] ?? {})),
    )
      .filter(
        (x) => (data.stock[x.food] ?? 0) - (need[x.food] ?? 0) >= x.portion,
      )
      .sort(
        (a, b) =>
          Number(first.includes(b.food)) - Number(first.includes(a.food)),
      )[0];
    if (choice) {
      const i = indices[0];
      week.sides[i] = sum(week.sides[i] ?? {}, {
        [choice.food]: choice.portion,
      });
      need[choice.food] = (need[choice.food] ?? 0) + choice.portion;
    }
  }
  const before = cart(w, data);
  week.checked = w.checked.filter((k) =>
    best.shopping.some(
      (row) =>
        row.k === k && row.amount === before.find((old) => old.k === k)?.amount,
    ),
  );
  return { week, minutes: best.minutes, shopping: best.shopping, need, before };
}
