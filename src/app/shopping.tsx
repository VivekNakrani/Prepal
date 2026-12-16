import { useState } from "react";
import { Pencil, Check, ShoppingBasket } from "lucide-react";
import { foods, keys, quantity, type Food, type Amounts } from "./menu";
import { cart, toggle, type Data, type Week } from "./store";

type Props = {
  data: Data;
  week: Week;
  save: (week: Partial<Week>, changes?: Partial<Data>) => void;
};
const euro = (amount: number) => "€" + amount.toFixed(2);
export function Shopping({
  data,
  week: w,
  save,
  checkoutNow,
}: Props & { checkoutNow: () => void }) {
  const rows = cart(w, data);
  const [edit, setEdit] = useState<Food | null>(null);
  const picked = rows.filter((row) => w.checked.includes(row.k));
  const all = [...rows, ...w.receipts];
  const missing = all.filter((row) => row.price === undefined).length;
  const known = all.reduce((total, row) => total + (row.price || 0), 0);
  return (
    <>
      <section className="panel padded stack">
        <div className="between">
          <h2>
            {picked.length} of {rows.length} checked
          </h2>
          <b>{euro(known)} known</b>
        </div>
        <progress value={picked.length} max={rows.length || 1} />
        <p>
          €30 target · {missing} prices missing, including purchases. Edit pack
          sizes and prices with the pencil.
        </p>
        {picked.length > 0 && (
          <button className="primary" onClick={checkoutNow}>
            <ShoppingBasket />
            Check out {picked.length} · add to pantry
          </button>
        )}
        {!rows.length && <p>All ingredients covered. You’re ready for prep.</p>}
      </section>
      {Array.from(new Set(rows.map(({ k }) => foods[k][4]))).map((group) => (
        <section key={group}>
          <h2 className="sectionTitle">{group}</h2>
          <div className="stack">
            {rows
              .filter((row) => foods[row.k][4] === group)
              .map(({ k, count, missing, size, price }) => (
                <div className="panel" key={k}>
                  <div className="meal">
                    <button
                      className="summary"
                      aria-pressed={w.checked.includes(k)}
                      onClick={() => save({ checked: toggle(w.checked, k) })}
                    >
                      <span className="box">
                        {w.checked.includes(k) && <Check />}
                      </span>
                      <span className="mealText">
                        {foods[k][0]}
                        <small>
                          {foods[k][1]} · {count} × {quantity(k, size)}
                        </small>
                      </span>
                      <small>{price === undefined ? "€ —" : euro(price)}</small>
                    </button>
                    <button
                      className="icon"
                      aria-label={"Edit " + foods[k][0]}
                      onClick={() => setEdit(edit === k ? null : k)}
                    >
                      <Pencil />
                    </button>
                  </div>
                  {edit === k && (
                    <form
                      className="padded stack"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fields = new FormData(e.currentTarget);
                        save({
                          packs: {
                            ...w.packs,
                            [k]: Number(fields.get("size")),
                          },
                          prices: {
                            ...w.prices,
                            [k]: fields.get("price")
                              ? Number(fields.get("price"))
                              : undefined,
                          },
                        });
                        setEdit(null);
                      }}
                    >
                      <small>
                        Need {quantity(k, missing)} after pantry stock
                      </small>
                      <label>
                        Per pack ({foods[k][2]})
                        <input
                          name="size"
                          type="number"
                          min="1"
                          defaultValue={size}
                          required
                        />
                      </label>
                      <label>
                        Price per pack (€)
                        <input
                          name="price"
                          type="number"
                          min="0"
                          step=".01"
                          defaultValue={w.prices[k]}
                        />
                      </label>
                      <button className="primary">Save pack</button>
                    </form>
                  )}
                </div>
              ))}
          </div>
        </section>
      ))}
      {w.receipts.length > 0 && (
        <>
          <h2 className="sectionTitle">Purchased</h2>
          <div className="panel padded stack">
            {w.receipts.map((r, i) => (
              <div className="between" key={i}>
                {foods[r.key][0]} · {quantity(r.key, r.amount)}
                <small>{r.price === undefined ? "€ —" : euro(r.price)}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function Settings({
  data,
  save,
}: {
  data: Data;
  save: (changes: Partial<Data>) => void;
}) {
  return (
    <form
      className="stack bottom"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const chai: Amounts = {};
        for (const k of keys) if (form.has(k)) chai[k] = Number(form.get(k));
        save({
          autoPlan: form.has("autoPlan"),
          chai,
          chaiConfirmed: true,
          cups: Number(form.get("cups")),
        });
      }}
    >
      <label>
        Plan new weeks from my pantry
        <input type="checkbox" name="autoPlan" defaultChecked={data.autoPlan} />
      </label>
      <small>
        Drafts appear when you open a new week. The first edit saves the menu.
        Use Plan from pantry to refresh it.
      </small>
      <h3>Masala chai</h3>
      <label>
        Shop for
        <select name="cups" defaultValue={data.cups}>
          <option value={7}>7 mornings</option>
          <option value={4}>4 breakfasts</option>
          <option value={0}>Skip tea shopping</option>
        </select>
      </label>
      <p>
        Confirm amounts per breakfast cup to include chai in nutrition. The
        shopping setting only controls what to buy.
      </p>
      {keys
        .filter((k) => data.chai[k] !== undefined)
        .map((k) => (
          <label key={k}>
            {foods[k][0]} ({foods[k][2]})
            <input
              name={k}
              type="number"
              step="any"
              min="0"
              required
              defaultValue={data.chai[k]}
            />
          </label>
        ))}
      <button className="primary">Save preferences</button>
      <small>One person · Europe/Berlin</small>
    </form>
  );
}
