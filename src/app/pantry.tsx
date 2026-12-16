import { earlierDate, expiring } from "./expiry";
import { ExpiryPush } from "./expiry-push";
import { isPiece, quickAliases } from "./quick";
import type { useSync } from "./account";
import { Picks } from "./picks";
import { toggle } from "./store";
import { useState } from "react";
import { Pencil, Plus, ChevronRight, ScanLine, Trash2, X } from "lucide-react";
import { foods, slots, label, recipes, keys, type Food } from "./menu";
import type { Data, Week, Extra } from "./store";
import { Scanner, ProductDetails, type Scan } from "./scanner";

const fold = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
function match(name: string) {
  const query = fold(name);
  const aliases: Record<string, Food> = {
    cucumber: "cucumber",
    avocado: "avocado",
    oats: "oats",
    chicken: "chicken",
    salmon: "salmon",
    tofu: "tofu",
    tomatoes: "tomato",
    tomato: "tomato",
    "bell pepper": "pepper",
    lentils: "lentil",
    yoghurt: "yogurt",
    corn: "corn",
    "sweet potato": "potato",
    "kidney bean": "bean",
    hafer: "oats",
    joghurt: "yogurt",
  };
  for (const [key, names] of Object.entries(quickAliases)) {
    if (
      key !== "wraps" &&
      names.slice(1).some((alias) => fold(alias) === query)
    )
      return key as Food;
  }
  if (Object.hasOwn(aliases, query)) return aliases[query];
  return keys.find((k) =>
    foods[k]
      .slice(0, 2)
      .some(
        (v) => fold(String(v)) === query || fold(String(v)) === query + "s",
      ),
  );
}
type Edit = { target?: Food | number; entry: Extra; adding: boolean };
type Props = {
  pushKey?: string;
  idea?: ReturnType<typeof useSync>["idea"];
  review: () => void;
  data: Data;
  week: Week;
  save: (week: Partial<Week>, changes: Partial<Data>) => void;
  open: (i: number) => void;
  status: (i: number) => string;
};
export function Pantry({
  pushKey,
  idea,
  review,
  data,
  week: w,
  save,
  open,
  status,
}: Props) {
  const [edit, select] = useState<Edit | null>(null);
  const [scan, setScan] = useState(false);
  const [name, setName] = useState("");
  const [amount, quantity] = useState("");
  const [unit, setUnit] = useState("g");
  const [expiry, setExpiry] = useState("");
  const [notice, setNotice] = useState("");
  const extras = data.extras ?? [];
  const products = data.products ?? {};
  const stored = slots
    .map((_, i) => i)
    .filter((i) => ["Fridge", "Freezer", "Thawing"].includes(status(i)));
  const stock: Edit[] = keys
    .filter((k) => data.stock[k])
    .map((k) => ({
      target: k,
      adding: false,
      entry: {
        name: foods[k][0],
        amount: data.stock[k]!,
        unit: foods[k][2],
        product: products[k],
        expiry: data.expiry?.[k],
      },
    }));
  extras.forEach((entry, index) =>
    stock.push({ target: index, entry, adding: false }),
  );
  function begin(item?: Edit) {
    setNotice("");
    setExpiry(item?.entry.expiry ?? "");
    setScan(false);
    select(item ?? null);
    setName(item?.entry.name ?? "");
    quantity(item?.entry.amount ? String(item.entry.amount) : "");
    setUnit(item?.entry.unit ?? "g");
  }
  function accept({ product, amount, unit }: Scan) {
    const known = stock.find(
      (x) => x.entry.product?.barcode === product.barcode,
    );
    const name = known?.entry.name ?? product.name;
    const food = match(name);
    const confirmWeight =
      food && (foods[food][2] !== unit || foods[food][4].includes("drained"));
    begin({
      entry: {
        name,
        amount: confirmWeight ? 0 : amount || 0,
        unit: unit || "g",
        product,
      },
      adding: true,
    });
  }
  const k =
    typeof edit?.target === "string"
      ? edit.target
      : edit?.target === undefined
        ? match(name)
        : undefined;
  const allowed = k
    ? { g: ["g", "kg"], ml: ["ml", "L"], pc: ["pc"] }[foods[k][2]]
    : ["g", "ml", "pc", "kg", "L", "pack", "jar", "can", "bunch"];
  const quickPieces = isPiece(name);
  const effectiveUnit = allowed.includes(unit) ? unit : allowed[0];
  const suggested =
    edit?.target === undefined && !k && fold(name).length > 0
      ? keys
          .filter((food) =>
            foods[food]
              .slice(0, 2)
              .some((text) => fold(String(text)).includes(fold(name))),
          )
          .slice(0, 4)
      : [];
  function commit(remove = false) {
    const next = { ...data.stock },
      labels = { ...products },
      dates = { ...data.expiry },
      others = [...extras];
    const product = edit?.entry.product;
    const n = remove
      ? 0
      : Number(amount) *
        (k && (effectiveUnit === "kg" || effectiveUnit === "L") ? 1000 : 1);
    if (k) {
      next[k] = (edit?.target === undefined ? (next[k] ?? 0) : 0) + n;
      const date =
        edit?.target === undefined ? earlierDate(dates[k], expiry) : expiry;
      if (next[k] && date) dates[k] = date;
      else delete dates[k];
      if (!next[k]) delete labels[k];
      else if (product) labels[k] = product;
    } else {
      const idx =
        typeof edit?.target === "number"
          ? edit.target
          : others.findIndex(
              (x) =>
                fold(x.name) === fold(name) &&
                x.unit === effectiveUnit &&
                x.product?.barcode === product?.barcode,
            );
      const entry = {
        name: name.trim(),
        amount: n,
        unit: effectiveUnit,
        product,
        expiry: expiry || undefined,
      };
      if (idx < 0) others.push(entry);
      else if (remove) others.splice(idx, 1);
      else
        others[idx] = {
          ...entry,
          useFirst: others[idx].useFirst,
          expiry:
            edit?.target === undefined
              ? earlierDate(others[idx].expiry, entry.expiry)
              : entry.expiry,
          amount: edit?.target === undefined ? others[idx].amount + n : n,
        };
    }
    save(
      {},
      {
        stock: next,
        expiry: dates,
        extras: others,
        products: labels,
        useFirst: data.useFirst?.filter((x) => next[x]),
      },
    );
    begin();
    setNotice(
      (remove ? "Removed " : edit?.adding === false ? "Updated " : "Added ") +
        name.trim(),
    );
  }
  const due = expiring(data);
  return (
    <>
      <div className="between pantryTitle">
        <h2>Ingredients</h2>
        <button
          className="sub"
          onClick={() => {
            begin();
            setScan(true);
          }}
        >
          <ScanLine />
          Scan
        </button>
      </div>
      {due.length > 0 && (
        <div className="panel padded stack" aria-label="Pantry dates">
          <strong>Check these ingredients</strong>
          {due.map((item, i) => (
            <small key={i}>
              {item.name} ·{" "}
              {item.days < 0
                ? "past label date"
                : item.days === 0
                  ? "dated today"
                  : "dated in " + item.days + " days"}{" "}
              ({item.date})
            </small>
          ))}
        </div>
      )}
      {pushKey && <ExpiryPush publicKey={pushKey} />}
      {scan ? (
        <Scanner accept={accept} close={() => setScan(false)} />
      ) : (
        <form
          className="panel padded stack entry"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim() && Number(amount) > 0) commit();
          }}
        >
          {edit && (
            <div className="between">
              <b>{edit.adding ? "Check product" : "Edit stock"}</b>
              <button
                type="button"
                className="icon"
                aria-label="Cancel"
                onClick={() => begin()}
              >
                <X />
              </button>
            </div>
          )}
          {edit?.entry.product && (
            <ProductDetails product={edit.entry.product} />
          )}
          <div className="inputRow">
            <input
              aria-label="Ingredient"
              placeholder="Type any ingredient"
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!edit && unit === "g" && isPiece(e.target.value))
                  setUnit("pc");
                setNotice("");
              }}
              required
              readOnly={typeof edit?.target === "string"}
            />
            <input
              type="number"
              step="any"
              min="0.001"
              inputMode="decimal"
              aria-label="Amount"
              required
              value={amount}
              onChange={(e) => quantity(e.target.value)}
              placeholder="Amount"
            />
            <select
              aria-label="Unit"
              value={effectiveUnit}
              disabled={allowed.length === 1}
              onChange={(e) => setUnit(e.target.value)}
            >
              {allowed.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
            <button
              className="primary"
              disabled={!name.trim() || Number(amount) <= 0}
            >
              <Plus />
              {edit?.adding === false ? "Save stock" : "Add stock"}
            </button>
          </div>
          {suggested.length > 0 && (
            <div className="matches">
              {suggested.map((x) => (
                <button
                  type="button"
                  key={x}
                  className="filter"
                  onClick={() => setName(foods[x][0])}
                >
                  {foods[x][0]}
                </button>
              ))}
            </div>
          )}
          <label>
            Package date (optional){" "}
            <input
              aria-label="Package date"
              type="date"
              value={expiry}
              onChange={(event) => setExpiry(event.target.value)}
            />
          </label>
          {quickPieces && (
            <small>Use pc for individual eggs, bread slices or wraps.</small>
          )}
          {k && (
            <small>
              Matches {foods[k][0]} · {foods[k][1]}.{" "}
              {foods[k][4].includes("drained")
                ? "Use the drained weight. "
                : ""}
              Shop adjusts automatically.
            </small>
          )}
          {edit?.target !== undefined && (
            <button
              type="button"
              className="remove"
              onClick={() => commit(true)}
            >
              <Trash2 />
              Remove from pantry
            </button>
          )}
          {notice && <small role="status">{notice}</small>}
        </form>
      )}
      {!!stock.length && <Picks idea={idea} data={data} review={review} />}
      <div className="stack bottom">
        {stock.length ? (
          stock.map((item) => (
            <div className="panel" key={String(item.target)}>
              <button
                className="row stockRow"
                onClick={() => {
                  begin(item);
                  window.scrollTo(0, 0);
                }}
              >
                {item.entry.name}
                <b>
                  {Number(item.entry.amount.toFixed(3))} {item.entry.unit}
                </b>
                <Pencil />
              </button>
              {item.entry.expiry && (
                <small className="padded">
                  Label date · {item.entry.expiry}
                </small>
              )}
              {typeof item.target === "string" && (
                <button
                  className="priority"
                  aria-pressed={data.useFirst?.includes(item.target) ?? false}
                  onClick={() =>
                    save(
                      {},
                      {
                        useFirst: toggle(
                          data.useFirst ?? [],
                          item.target as Food,
                        ),
                      },
                    )
                  }
                >
                  {data.useFirst?.includes(item.target)
                    ? "✓ Use first"
                    : "Use first"}
                </button>
              )}
              {typeof item.target === "number" && (
                <button
                  className="priority"
                  aria-pressed={!!item.entry.useFirst}
                  onClick={() =>
                    save(
                      {},
                      {
                        extras: extras.map((e, i) =>
                          item.target === i
                            ? { ...e, useFirst: !e.useFirst }
                            : e,
                        ),
                      },
                    )
                  }
                >
                  {item.entry.useFirst ? "✓ Use first" : "Use first"}
                </button>
              )}
              {item.entry.product && (
                <ProductDetails product={item.entry.product} />
              )}
            </div>
          ))
        ) : (
          <p>Add what you have at home, or check out in Shop.</p>
        )}
      </div>
      <h2 className="sectionTitle">Ready portions</h2>
      <div className="stack">
        {stored.length ? (
          stored.map((i) => (
            <button className="panel row" key={i} onClick={() => open(i)}>
              <span className="mealText">
                {recipes[w.menu[i]].name}
                <small>{label(i)}</small>
              </span>
              <span className={"tag " + status(i)}>{status(i)}</span>
              <ChevronRight />
            </button>
          ))
        ) : (
          <p>Portions appear here as you pack them in Prep.</p>
        )}
      </div>
    </>
  );
}
