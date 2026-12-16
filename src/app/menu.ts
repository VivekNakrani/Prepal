// Pack sizes are editable shopping assumptions. Canned pulses use drained weights.
export const foods = {
  broccoli: ["Broccoli", "Brokkoli", "g", 500, "Produce"],
  orange: ["Oranges", "Orangen", "pc", 1, "Produce"],
  potato: ["Sweet potatoes", "Süßkartoffeln", "g", 500, "Produce"],
  tomato: ["Cherry tomatoes", "Cherrytomaten", "g", 250, "Produce"],
  pepper: ["Bell peppers", "Paprika", "g", 450, "Produce"],
  carrot: ["Carrots", "Möhren", "g", 500, "Produce"],
  apple: ["Apples", "Äpfel", "pc", 1, "Produce"],
  banana: ["Bananas", "Bananen", "pc", 1, "Produce"],
  chick: ["Chickpeas", "Kichererbsen", "g", 240, "Canned • drained"],
  bean: ["Kidney beans", "Kidneybohnen", "g", 240, "Canned • drained"],
  corn: ["Sweetcorn", "Mais", "g", 285, "Canned • drained"],
  lentil: ["Lentils", "Linsen", "g", 240, "Canned • drained"],
  chicken: ["Chicken breast", "Hähnchenbrustfilet", "g", 500, "Chilled"],
  salmon: ["Salmon fillet", "Lachsfilet", "g", 300, "Chilled"],
  feta: ["Feta", "Fetakäse", "g", 200, "Chilled"],
  tofu: ["Firm tofu", "Naturtofu", "g", 200, "Chilled"],
  yogurt: ["Plain yogurt", "Naturjoghurt", "g", 500, "Chilled"],
  milk: ["Milk", "Milch", "ml", 1000, "Chilled"],
  seeds: ["Sunflower seeds", "Sonnenblumenkerne", "g", 200, "Dry goods"],
  pumpkin: ["Pumpkin seeds", "Kürbiskerne", "g", 200, "Dry goods"],
  almonds: ["Almonds", "Mandeln", "g", 200, "Dry goods"],
  oats: ["Rolled oats", "Haferflocken", "g", 500, "Dry goods"],
  cous: ["Instant couscous", "Couscous", "g", 500, "Dry goods"],
  peanut: ["Peanut butter", "Erdnussmus", "g", 250, "Dry goods"],
  tea: ["Black tea", "Schwarztee", "g", 100, "Tea & spices"],
  sugar: ["Sugar", "Zucker", "g", 500, "Tea & spices"],
  spice: ["Chai masala", "Chai-Gewürz", "g", 50, "Tea & spices"],
  oil: ["Olive oil", "Olivenöl", "ml", 500, "Seasoning"],
  harissa: ["Harissa paste", "Harissa", "g", 100, "Seasoning"],
  soy: ["Soy sauce", "Sojasoße", "ml", 150, "Seasoning"],
  paprika: ["Smoked paprika", "Paprika geräuchert", "g", 40, "Seasoning"],
  cinnamon: ["Cinnamon", "Zimt", "g", 40, "Seasoning"],
  eggs: ["Eggs", "Eier", "pc", 6, "Chilled"],
  spinach: ["Spinach", "Spinat", "g", 200, "Produce"],
  onion: ["Onions", "Zwiebeln", "g", 500, "Produce"],
  rice: ["Dry white rice", "Weißer Reis", "g", 500, "Dry goods"],
  pasta: ["Dry pasta", "Nudeln", "g", 500, "Dry goods"],
  cheese: ["Cheddar", "Cheddar", "g", 200, "Chilled"],
  bread: ["Sliced wheat bread", "Weizenbrot", "pc", 12, "Dry goods"],
  avocado: ["Avocados", "Avocados", "pc", 1, "Produce"],
  cucumber: ["Cucumber", "Gurke", "g", 350, "Produce"],
} as const;
export type Food = keyof typeof foods;
export type Amounts = Partial<Record<Food, number>>;
export const keys = Object.keys(foods) as Food[];
export type Recipe = {
  name: string;
  items: Amounts;
  minutes: number;
  method: string;
  color: string;
};
export const recipes: Recipe[] = [
  {
    name: "Harissa chickpea bowl",
    items: {
      chick: 120,
      potato: 150,
      tomato: 80,
      oil: 10,
      harissa: 12,
      cous: 65,
    },
    minutes: 30,
    color: "#ffcb84",
    method:
      "Dice sweet potato into 1 cm cubes. Halve the tomatoes. Drain and rinse the chickpeas. Toss everything except the couscous with harissa and oil.",
  },
  {
    name: "Smoky tofu bowl",
    items: {
      tofu: 150,
      pepper: 120,
      carrot: 80,
      soy: 15,
      paprika: 2,
      oil: 10,
      cous: 65,
    },
    minutes: 25,
    color: "#d1bbff",
    method:
      "Pat tofu dry and cut into small cubes. Thinly slice peppers and carrots. Coat the tofu and vegetables with soy sauce, smoked paprika and oil.",
  },
  {
    name: "Tomato & feta lentils",
    items: { lentil: 120, feta: 65, tomato: 125, oil: 10, cous: 65 },
    minutes: 20,
    color: "#ffad96",
    method:
      "Drain and rinse lentils. Halve tomatoes and toss with lentils and oil. Crumble feta on top.",
  },
  {
    name: "Smoky bean & corn bowl",
    items: { bean: 120, corn: 90, pepper: 100, paprika: 3, oil: 10, cous: 65 },
    minutes: 25,
    color: "#a6dbc3",
    method:
      "Drain and rinse beans and corn. Slice peppers thinly. Toss vegetables and beans with oil and smoked paprika.",
  },
  {
    name: "Banana peanut oats",
    items: { oats: 60, banana: 1, yogurt: 180, peanut: 20 },
    minutes: 0,
    color: "#ffdb8d",
    method:
      "Stir oats into yogurt with a splash of water. Slice the banana over the top and swirl in peanut butter.",
  },
  {
    name: "Apple cinnamon oats",
    items: { oats: 60, apple: 1, yogurt: 180, peanut: 15, cinnamon: 1 },
    minutes: 0,
    color: "#ffc0bc",
    method:
      "Grate the apple. Combine oats and yogurt with a splash of water. Fold in the apple, cinnamon and peanut butter.",
  },
  {
    name: "Paprika chicken bowl",
    items: {
      chicken: 160,
      broccoli: 120,
      pepper: 80,
      paprika: 3,
      oil: 10,
      cous: 65,
    },
    minutes: 25,
    color: "#ffab87",
    method:
      "Cut broccoli into small florets and slice peppers. On a separate board, dice chicken into 2 cm pieces. Toss chicken and vegetables with oil and paprika. Wash hands, board and tools before touching ready-to-eat food.",
  },
  {
    name: "Soy salmon & greens",
    items: {
      salmon: 150,
      broccoli: 125,
      carrot: 75,
      soy: 12,
      oil: 8,
      cous: 65,
    },
    minutes: 20,
    color: "#a9e3ce",
    method:
      "Thinly slice carrots and cut broccoli into small florets. Toss vegetables with oil. Brush boneless salmon with soy sauce and place beside the vegetables. Wash hands and tools after handling raw fish.",
  },
];
export const slots = [
  { day: 0, type: "Lunch", time: "After prep", id: 0 },
  { day: 0, type: "Dinner", time: "Flexible", id: 6 },
  ...[
    [4, 7, 0],
    [5, 6, 2],
    [4, 0, 7],
    [5, 2, 6],
  ].flatMap(([breakfast, lunch, late], i) => [
    { day: i + 1, type: "Breakfast", time: "09:00", id: breakfast },
    { day: i + 1, type: "Lunch", time: "14:00", id: lunch },
    { day: i + 1, type: "After work", time: "00:30", id: late },
  ]),
];
export const days = [
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const defaultMenu = slots.map((s) => s.id);
export const heat =
  "Heat throughout to at least 70°C for 2 minutes. Check the centre with a food thermometer.";
export const reheat =
  "Remove wrapping. Reheat covered in an oven-safe dish with a splash of water at 180°C until steaming throughout. " +
  heat +
  " Reheat once.";
export const cool =
  "Divide into shallow single portions immediately. Cool rapidly to 7°C or below within a few hours. Keep the fridge at 5°C or colder if possible. Follow shorter label limits.";
export function quantity(k: Food, n: number) {
  return Number(n.toFixed(2)) + " " + foods[k][2];
}
export function portions(menu: number[], id: number) {
  return menu.filter((x) => x === id).length;
}
export function batch(id: number, n: number) {
  const result: Amounts = {};
  for (const k of keys)
    if (recipes[id].items[k]) result[k] = recipes[id].items[k]! * n;
  return result;
}
export function sum(...parts: Amounts[]) {
  const result: Amounts = {};
  for (const part of parts)
    for (const k of keys) if (part[k]) result[k] = (result[k] || 0) + part[k]!;
  return result;
}
export function items(part: Amounts) {
  return keys
    .filter((k) => part[k])
    .map((k) => quantity(k, part[k]!) + " " + foods[k][0].toLowerCase())
    .join(", ");
}
export function berlin(now: number) {
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(now));
  return Date.parse(date.replace(" ", "T") + ":00Z");
}
export const DAY = 86400000;
export function tuesday(now: number) {
  const local = berlin(now),
    dow = new Date(local).getUTCDay();
  return Math.floor(local / DAY) * DAY + (dow === 1 ? 1 : -(dow + 5) % 7) * DAY;
}
export function fmt(
  ms: number,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) {
  return new Date(ms).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  });
}
export function scheduled(start: number, i: number) {
  const s = slots[i];
  return (
    start +
    s.day * DAY +
    ({ Breakfast: 9, Lunch: s.day ? 14 : 12, Dinner: 19, "After work": 24.5 }[
      s.type
    ] || 0) *
      3600000
  );
}
export function currentSlot(start: number, now: number, eaten: number[]) {
  const local = berlin(now);
  const open = slots.map((_, i) => i).filter((i) => !eaten.includes(i));
  return (
    open.find((i) => scheduled(start, i) + 90 * 60000 >= local) ??
    open.at(-1) ??
    -1
  );
}
export function label(i: number) {
  const s = slots[i];
  return (
    days[s.day] +
    " · " +
    s.type +
    (s.type === "After work"
      ? " (" + days[s.day + 1].slice(0, 3) + " 00:30)"
      : "")
  );
}
export function location(i: number) {
  if (slots[i].type === "Breakfast") return "Assemble fresh";
  return i === 0 ? "Serve fresh" : i <= 4 ? "Fridge" : "Freezer";
}
export type Step = {
  title: string;
  detail: string;
  duration: number;
  id?: number;
  action?: "bake" | "pack" | "store";
};
export function steps(menu: number[]): Step[] {
  const list: Step[] = [
    {
      title: "Set up the kitchen",
      detail:
        "Preheat to 200°C conventional. Clear a large tray and a heatproof bowl. Wash produce and prepare nine shallow containers, including six freezer-safe ones. Check the fridge and freezer have room.",
      duration: 15,
    },
  ];
  for (const id of new Set(menu)) {
    const r = recipes[id];
    if (!r.minutes) continue;
    const n = portions(menu, id);
    const names = menu.flatMap((v, i) =>
      v === id ? [label(i) + " → " + location(i)] : [],
    );
    list.push(
      {
        title: "Prepare " + r.name,
        detail:
          items(batch(id, n)) +
          ". " +
          r.method +
          " Spread in one layer on the tray.",
        duration: 15,
        id,
      },
      {
        title: "Bake for " + r.minutes + " minutes",
        detail:
          "Place tray in the hot oven at 200°C. While it bakes, label portions and wash up. Near the end, put " +
          n * r.items.cous! +
          " g couscous in a bowl and add boiling water following the pack ratio. Cover, let stand as directed and fluff.",
        duration: r.minutes,
        action: "bake",
        id,
      },
      {
        title: "Check and portion",
        detail:
          heat +
          " Check vegetables are tender. Allow extra time if needed. Divide with the couscous. " +
          names.join(" • ") +
          ". " +
          cool,
        duration: 5,
        id,
        action: "pack",
      },
      {
        title: "Put portions away",
        detail:
          "Chill promptly in shallow containers. Freeze the labelled portions as soon as cool. " +
          names.join(" • ") +
          ".",
        duration: 5,
        id,
        action: "store",
      },
    );
    if (menu[0] === id)
      list.push({
        title: "Lunch break",
        detail:
          "Enjoy the fresh portion of " + r.name + ". Keep the rest chilling.",
        duration: 20,
      });
  }
  list.push(
    {
      title: "Set up breakfast",
      duration: 5,
      detail:
        "Divide 240 g dry oats into four 60 g portions. Keep fruit whole, and yogurt chilled. Mix on the day and serve with masala chai.",
    },
    {
      title: "Clean up and check labels",
      duration: 10,
      detail:
        "Turn the oven off. Wash the tray, bowl and counters. Check that the six freezer portions are put away. Move each frozen serving to the fridge the night before use.",
    },
  );
  return list;
}
