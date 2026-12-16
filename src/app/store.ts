import {
  defaultMenu,
  foods,
  keys,
  slots,
  recipes,
  sum,
  steps,
  type Amounts,
  type Food,
} from "./menu";
export type Receipt = {
  key: Food;
  amount: number;
  price?: number;
  date: number;
};
export type Product = {
  barcode: string;
  brand?: string;
  name: string;
  label?: Record<string, number>;
  basis?: "g" | "ml";
};
export type Extra = {
  expiry?: string;
  useFirst?: boolean;
  name: string;
  amount: number;
  unit: string;
  product?: Product;
};
export function emptyWeek() {
  return {
    menu: defaultMenu,
    sides: {} as Record<number, Amounts>,
    eaten: [] as number[],
    thawed: {} as Record<number, number>,
    checked: [] as Food[],
    prices: {} as Amounts,
    packs: {} as Amounts,
    receipts: [] as Receipt[],
    step: 0,
    started: 0,
    clock: 0,
    paused: false,
    doneAt: [] as number[],
  };
}
export type Week = ReturnType<typeof emptyWeek>;
export type Data = {
  expiry?: Partial<Record<Food, string>>;
  autoPlan?: boolean;
  useFirst?: Food[];
  weeks: Record<number, Week>;
  stock: Amounts;
  favorites: number[];
  cups: number;
  chai: Amounts;
  extras?: Extra[];
  products?: Partial<Record<Food, Product>>;
  chaiConfirmed?: boolean;
};
export const initial: Data = {
  weeks: {},
  stock: {},
  favorites: [],
  cups: 7,
  chai: { milk: 100, sugar: 6, tea: 2, spice: 1 },
};
export const storageKey = "preppal-v1";
export const toggle = <T>(set: T[], value: T) =>
  set.includes(value) ? set.filter((x) => x !== value) : [...set, value];
export function demand(w: Week, d: Data) {
  const cooked = steps(w.menu)
    .slice(0, w.step)
    .filter((s) => s.action === "pack")
    .map((s) => s.id);
  const needed = w.menu.flatMap((id, i) =>
    cooked.includes(id) || w.eaten.includes(i) ? [] : [recipes[id].items],
  );
  const cups = Math.max(
    0,
    d.cups - w.eaten.filter((i) => slots[i].type === "Breakfast").length,
  );
  const tea: Amounts = {};
  for (const k of keys) if (d.chai[k]) tea[k] = d.chai[k]! * cups;
  const sides = w.menu.flatMap((_, i) =>
    w.eaten.includes(i) ? [] : [w.sides?.[i] ?? {}],
  );
  return sum(tea, ...needed, ...sides);
}
export function cart(w: Week, d: Data) {
  const need = demand(w, d);
  return keys.flatMap((k) => {
    const missing = (need[k] || 0) - (d.stock[k] || 0);
    if (missing <= 0) return [];
    const size = w.packs[k] || foods[k][3];
    const count = Math.ceil(missing / size);
    const price = w.prices[k];
    return [
      {
        k,
        missing,
        size,
        count,
        amount: count * size,
        price: price === undefined ? undefined : price * count,
      },
    ];
  });
}
export function checkout(w: Week, d: Data, now: number) {
  const stock = { ...d.stock };
  const receipts = [...w.receipts];
  for (const row of cart(w, d)) {
    if (!w.checked.includes(row.k)) continue;
    stock[row.k] = (stock[row.k] || 0) + row.amount;
    receipts.push({
      key: row.k,
      amount: row.amount,
      date: now,
      price: row.price,
    });
  }
  return { stock, week: { ...w, receipts, checked: [] } };
}
export function consume(stock: Amounts, need: Amounts) {
  const after = { ...stock };
  for (const k of keys)
    if (need[k]) after[k] = Math.max(0, (stock[k] || 0) - need[k]!);
  return after;
}
