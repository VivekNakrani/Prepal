import { z } from "zod";
import { keys, recipes, slots } from "../../menu";
const date = z.iso.date();
const food = z.enum(keys);
const number = z.number().nonnegative();
const amounts = z.partialRecord(food, number);
const recipe = z.int().min(0).lt(recipes.length);
const index = z.int().min(0).lt(slots.length);
const product = z.strictObject({
  barcode: z.string(),
  brand: z.string().optional(),
  name: z.string(),
  label: z.record(z.string(), z.number()).optional(),
  basis: z.enum(["g", "ml"]).optional(),
});
const week = z.strictObject({
  menu: z.array(recipe).length(slots.length),
  sides: z.record(z.string(), amounts).default({}),
  eaten: z.array(index),
  thawed: z.record(z.string(), number).default({}),
  checked: z.array(food),
  prices: amounts,
  packs: amounts,
  receipts: z.array(
    z.strictObject({
      key: food,
      amount: number,
      price: number.optional(),
      date: number,
    }),
  ),
  step: z.int().nonnegative(),
  started: number,
  clock: number,
  paused: z.boolean(),
  doneAt: z.array(number),
});
const snapshot = z.strictObject({
  expiry: z.partialRecord(food, date).optional(),
  autoPlan: z.boolean().optional(),
  useFirst: z.array(food).optional(),
  weeks: z.record(z.string().regex(/^\d+$/), week),
  stock: amounts,
  favorites: z.array(recipe),
  cups: number,
  chai: amounts,
  chaiConfirmed: z.boolean().optional(),
  extras: z
    .array(
      z.strictObject({
        name: z.string(),
        amount: number,
        unit: z.string(),
        expiry: date.optional(),
        useFirst: z.boolean().optional(),
        product: product.optional(),
      }),
    )
    .optional(),
  products: z.partialRecord(food, product).optional(),
});
const credentials = {
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,32}$/),
  password: z.string().min(12).max(128),
};
export const requestSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("register"),
    ...credentials,
    invite: z.string(),
    data: snapshot,
  }),
  z.strictObject({ action: z.literal("login"), ...credentials }),
  z.strictObject({ action: z.literal("logout") }),
  z.strictObject({
    action: z.literal("push"),
    subscription: z.strictObject({
      endpoint: z.url().max(2048),
      keys: z.strictObject({
        p256dh: z.base64url().length(87),
        auth: z.base64url().length(22),
      }),
    }),
    enabled: z.boolean(),
  }),
  z.strictObject({
    action: z.literal("idea"),
    id: z.uuid(),
    revision: z.int().nonnegative(),
  }),
  z.strictObject({
    action: z.literal("save"),
    id: z.uuid(),
    revision: z.int().nonnegative(),
    data: snapshot,
  }),
]);
