import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, emptyWeek, cart, demand } from "../src/app/store";
import { planWeek, suggestions } from "../src/app/planner";
import { recipes, slots, portions, steps, keys } from "../src/app/menu";

test("one serving requires every ingredient in sufficient quantity", () => {
  const stock = { ...recipes[4].items };
  const top = suggestions({ ...initial, stock })[0];
  assert.equal(top.id, 4);
  assert.equal(top.servings, 1);
  assert.deepEqual(
    suggestions({ ...initial, stock: { ...stock, oats: 59 } })[0].missing,
    { oats: 1 },
  );
  assert.equal(
    suggestions({ ...initial, stock: { ...stock, oats: 0, banana: 0 } })[0]
      .count,
    2,
  );
});
test("priority ingredients break ties but never displace a ready meal", () => {
  const stock = { ...recipes[4].items, ...recipes[5].items, peanut: 25 };
  assert.equal(
    suggestions({ ...initial, stock, useFirst: ["apple"] })[0].id,
    5,
  );
  assert.equal(
    suggestions({
      ...initial,
      stock: { ...stock, apple: 0 },
      useFirst: ["cinnamon"],
    })[0].id,
    4,
  );
});
test("weekly plan preserves stock, respects slots and prep constraints, and accounts for shared ingredients", () => {
  const w = emptyWeek();
  const data = {
    ...initial,
    stock: { ...demand(w, initial), cous: 500, orange: 1 },
  };
  const original = structuredClone(data);
  const result = planWeek(w, data)!;
  assert.deepEqual(original, data);
  assert.equal(result.week.menu.length, 14);
  assert.equal(result.shopping.length, 1);
  assert.equal(result.shopping[0].k, "cous");
  assert.equal(result.shopping[0].missing, 150);
  assert.deepEqual(result.shopping, cart(result.week, data));
  assert.equal(
    result.minutes,
    steps(result.week.menu).reduce((n, s) => n + s.duration, 0),
  );
  assert.ok(result.minutes <= 300);
  result.week.menu.forEach((id, i) => {
    assert.equal(!recipes[id].minutes, slots[i].type === "Breakfast");
    if (recipes[id].minutes) assert.ok(portions(result.week.menu, id) <= 3);
  });
  for (const k of keys)
    if (k !== "cous") assert.ok((result.need[k] ?? 0) <= (data.stock[k] ?? 0));
});
test("zero shopping remains zero and active plans stay locked", () => {
  const w = emptyWeek();
  const result = planWeek(w, { ...initial, stock: demand(w, initial) })!;
  assert.equal(result.shopping.length, 0);
  assert.equal(planWeek({ ...w, started: 1 }, initial), null);
  assert.equal(planWeek({ ...w, eaten: [0] }, initial), null);
});
import { quickMatches } from "../src/app/quick";
test("quick meals honor units and exact amounts for custom ingredients", () => {
  const items = [
    { name: "Reis", amount: 0.075, unit: "kg" },
    { name: "eggs", amount: 2, unit: "pc" },
    { name: "spinach", amount: 80, unit: "g" },
  ];
  const meal = () =>
    quickMatches({ ...initial, extras: items }).rows.find(
      (x) => x.name === "Egg & spinach rice",
    )!;
  assert.equal(meal().servings, 1);
  items[1].unit = "g";
  assert.deepEqual(meal().missing, ["2 pc eggs"]);
});
import { validateIdea, inventory } from "../src/app/api/account/idea";
test("AI results cannot allocate absent or duplicate stock", () => {
  const data = {
    ...initial,
    stock: { oats: 70 },
    extras: [
      {
        name: "pear",
        unit: "pc",
        amount: 1,
        useFirst: true,
        product: { name: "private", barcode: "0000" },
      },
    ],
  };
  assert.equal(inventory(data)[0].name, "pear");
  assert.equal(JSON.stringify(inventory(data)).includes("private"), false);
  const idea = (index: number, amount: number) =>
    validateIdea(data, {
      title: "Pear oats",
      ingredients: [
        { index: 0, amount: 1 },
        { index, amount },
      ],
    });
  assert.deepEqual(idea(1, 60).ingredients, ["1 pc pear", "60 g Rolled oats"]);
  assert.throws(() => idea(0, 1));
  assert.throws(() => idea(1, 71));
  assert.throws(() => idea(2, 1));
});

import { berlin } from "../src/app/menu";
import { expiring, firstStock } from "../src/app/expiry";
test("label dates use Berlin calendar days and only prioritize upcoming dates", () => {
  const now = Date.parse("2026-12-15T23:30:00Z");
  const data = {
    ...initial,
    stock: { spinach: 100, milk: 200, eggs: 0 },
    expiry: { spinach: "2026-12-19", milk: "2026-12-15", eggs: "2026-12-16" },
  };
  assert.deepEqual(
    expiring(data, now).map((row) => [row.name, row.days]),
    [
      ["Milk", -1],
      ["Spinach", 3],
    ],
  );
  const today = new Date(berlin(Date.now())).toISOString().slice(0, 10);
  assert.deepEqual(firstStock({ ...data, expiry: { spinach: today } }), [
    "spinach",
  ]);
});
