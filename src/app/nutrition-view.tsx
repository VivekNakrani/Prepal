import { useState } from "react";
import { ChartPie, ChevronRight, Plus, X } from "lucide-react";
import {
  days,
  slots,
  foods,
  keys,
  quantity,
  recipes,
  items,
  type Food,
} from "./menu";
import { totals, groups, sideOptions } from "./nutrition";
import type { Data, Week } from "./store";

type Props = {
  week: Week;
  data: Data;
  day: number;
  slot?: number;
  save: (patch: Partial<Week>) => void;
};
const format = (value: number) =>
  value > 0 && value < 0.01
    ? "<0.01"
    : value.toLocaleString("en-GB", {
        maximumFractionDigits: value < 5 ? 2 : 1,
      });
const formatFood = (food: Food, n: number) =>
  quantity(food, n) + " " + foods[food][0].toLowerCase();
export function SideNote({ week, slot }: { week: Week; slot: number }) {
  const side = items(week.sides?.[slot] ?? {});
  return side ? <small className="sideNote">With {side}</small> : null;
}
export function Nutrition({ week: w, data, day, slot, save }: Props) {
  const [scope, setScope] = useState(slot === undefined ? "Day" : "Meal");
  const [eaten, setEaten] = useState(false);
  const [selected, setSelected] = useState(day);
  const isWeek = scope === "Week",
    isMeal = scope === "Meal";
  const indices = slots.flatMap((s, i) =>
    (isWeek || (isMeal ? i === slot : s.day === selected)) &&
    (!eaten || w.eaten.includes(i))
      ? [i]
      : [],
  );
  const result = totals(w, data, indices);
  const { values, partial } = result;
  const daysCount = isWeek ? 5 : 1;
  const factorLabel = isWeek ? "5 days" : "1 day";
  const hasBreakfast = indices.some((i) => !recipes[w.menu[i]].minutes);
  const sidesSlot =
    indices.find((i) => !w.eaten.includes(i) && slots[i].type === "Lunch") ??
    indices.find((i) => !w.eaten.includes(i) && slots[i].type === "Breakfast");
  const added = w.sides?.[sidesSlot ?? -1] ?? {};
  const suggestions = sideOptions(result, added).slice(0, 2);
  function changeSide(k: Food, n: number) {
    if (sidesSlot === undefined) return;
    save({ sides: { ...w.sides, [sidesSlot]: { ...added, [k]: n } } });
  }
  const repeats = new Map<Food, number>();
  for (const amounts of Object.values(w.sides ?? {})) {
    for (const food of keys)
      if (amounts[food]) repeats.set(food, (repeats.get(food) ?? 0) + 1);
  }
  const plan = slots.flatMap((s, i) => {
    if (
      !isWeek ||
      s.type !== "Lunch" ||
      w.eaten.includes(i) ||
      items(w.sides?.[i] ?? {})
    )
      return [];
    const indexList = slots.flatMap((other, j) =>
      other.day === s.day ? [j] : [],
    );
    const option = sideOptions(totals(w, data, indexList), {})
      .filter(({ food }) => (repeats.get(food) ?? 0) < 2)
      .map((side) => ({
        ...side,
        score: side.score / (1 + 2 * (repeats.get(side.food) ?? 0)),
      }))
      .sort((a, b) => b.score - a.score)[0];
    if (option) repeats.set(option.food, (repeats.get(option.food) ?? 0) + 1);
    return option ? [{ i, day: s.day, ...option }] : [];
  });
  function applySides() {
    const sides = { ...w.sides };
    for (const item of plan) sides[item.i] = { [item.food]: item.portion };
    save({ sides });
  }
  const review = [...groups.Vitamins, ...groups.Minerals]
    .filter(
      ([code, , , ref]) =>
        ref &&
        !partial.has(code) &&
        values[code] !== undefined &&
        values[code] < ref * daysCount,
    )
    .map((row) => row[1]);
  return (
    <div className="nutrition">
      <div className="seg">
        {[...(slot !== undefined ? ["Meal"] : []), "Day", "Week"].map(
          (name) => (
            <button
              key={name}
              aria-pressed={name === scope}
              onClick={() => {
                setScope(name);
                if (name === "Meal") setSelected(day);
              }}
            >
              {name}
            </button>
          ),
        )}
      </div>
      {scope === "Day" && (
        <div className="seg compact">
          {days.slice(0, 5).map((name, i) => (
            <button
              key={name}
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
            >
              {name.slice(0, 3)}
            </button>
          ))}
        </div>
      )}
      <div className="between nutHeading">
        <b>
          {isMeal
            ? recipes[w.menu[slot!]].name
            : isWeek
              ? "Tue – Sat"
              : days[selected]}
        </b>
        <button className="filter" onClick={() => setEaten(!eaten)}>
          {eaten ? "Eaten only" : "All planned"} <ChevronRight />
        </button>
      </div>
      {!indices.length ? (
        <p>No meals marked eaten here yet.</p>
      ) : (
        <>
          <small>
            {indices.length} {indices.length === 1 ? "serving" : "servings"} ·{" "}
            {isMeal
              ? "per portion"
              : isWeek
                ? "5 plan days · Tuesday is partial"
                : selected === 0
                  ? "partial day · starts at lunch"
                  : "includes the 00:30 meal after this shift"}
          </small>
          <div className="macros">
            {groups["Energy & macros"].slice(0, 4).map(([code, name]) => (
              <div key={code}>
                <b>
                  {Math.round(values[code])}
                  {code === "ENERCC" ? "" : "g"}
                </b>
                <small>{code === "ENERCC" ? "kcal" : name}</small>
              </div>
            ))}
          </div>
          {hasBreakfast && !data.chaiConfirmed && (
            <small>
              Confirm your chai amounts in Preferences to include breakfast tea.
            </small>
          )}
          {hasBreakfast && data.chaiConfirmed && (
            <small>Includes one chai per breakfast.</small>
          )}
          {!isMeal && (
            <details className="checkDiet">
              <summary>
                Food & supplement check <ChevronRight />
              </summary>
              {review.length > 0 && (
                <p>Below the reference in these meals · {review.join(", ")}.</p>
              )}
              {review.includes("Vitamin D") && (
                <p>
                  Salmon adds vitamin D. If low intake persists and sun exposure
                  is limited, ask a clinician whether a vitamin D supplement is
                  appropriate.
                </p>
              )}
              {review.includes("Iron") && (
                <p>
                  Pair lentils with bell pepper for iron and vitamin C. Ask
                  about testing before taking iron.
                </p>
              )}
              <p>
                These meals cover part of your diet. A low estimate cannot
                diagnose a deficiency. Review persistent gaps, medication
                interactions and any supplements with a clinician or pharmacist.
              </p>
              <a
                href="https://ods.od.nih.gov/factsheets/WYNTK-Consumer/"
                target="_blank"
                rel="noreferrer"
              >
                NIH supplement guide ↗
              </a>
            </details>
          )}

          {!isMeal && !eaten && (isWeek || sidesSlot !== undefined) && (
            <section className="advice">
              {isWeek ? (
                <>
                  <b>Balance the week</b>
                  {plan.length ? (
                    <>
                      <small>
                        One side per available lunch, chosen for that day’s
                        nutrient gaps.
                      </small>
                      {plan.map((item) => (
                        <div key={item.i} className="weeklySide">
                          <b>{days[item.day].slice(0, 3)}</b>
                          <span>{formatFood(item.food, item.portion)}</span>
                          <small>{item.benefits[0].name}</small>
                        </div>
                      ))}
                      <button className="primary" onClick={applySides}>
                        <Plus />
                        Add sides to meals & Shop
                      </button>
                    </>
                  ) : (
                    <p>Open Day to review each meal’s sides.</p>
                  )}
                </>
              ) : (
                <>
                  {sidesSlot !== undefined && (
                    <>
                      <b>
                        Easy sides for {slots[sidesSlot].type.toLowerCase()}
                      </b>
                      {keys
                        .filter((k) => added[k])
                        .map((k) => (
                          <button
                            className="foodOption chosen"
                            key={k}
                            onClick={() => changeSide(k, 0)}
                          >
                            <span>
                              {formatFood(k, added[k]!)}
                              <small>Added to meal</small>
                            </span>
                            <X />
                          </button>
                        ))}
                      {suggestions.map(
                        ({ food, portion, values, benefits }) => (
                          <button
                            key={food}
                            className="foodOption"
                            onClick={() => changeSide(food, portion)}
                          >
                            <span>
                              {formatFood(food, portion)}
                              <small>
                                +{Math.round(values.ENERCC)} kcal ·{" "}
                                {benefits
                                  .slice(0, 2)
                                  .map((b) => b.name)
                                  .join(" & ")}
                              </small>
                            </span>
                            <Plus />
                          </button>
                        ),
                      )}
                      <small>
                        Changes update Shop and your meal. Serve sides
                        separately.
                      </small>
                    </>
                  )}
                </>
              )}
            </section>
          )}
          <p className="fine">
            Estimated from ingredients. Percentages use adult label references
            for {factorLabel}. Individual needs vary with age, health and
            activity. * Partial data. Salt, sugars and saturates are shown for
            comparison only.
          </p>
          {Object.entries(groups).map(([title, rows]) => (
            <section className="nutGroup" key={title}>
              <div className="between">
                <h3>{title}</h3>
                <small>Amount / reference</small>
              </div>
              {rows.map(([code, name, unit, ref]) => {
                const amt = values[code],
                  target = ref && ref * daysCount;
                const percent =
                  amt != null && target
                    ? Math.round((amt / target) * 100)
                    : null;
                return (
                  <div key={code} className="nutRow">
                    <span>
                      {name}
                      {partial.has(code) ? "*" : ""}
                    </span>
                    <span>
                      {amt == null ? "—" : format(amt)}
                      {target ? " / " + format(target) : ""} {unit}
                    </span>
                    <b>{percent != null ? percent + "%" : "—"}</b>
                    {percent !== null && (
                      <div className="meter">
                        <i style={{ width: Math.min(100, percent) + "%" }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          ))}
        </>
      )}
      <details>
        <summary>Sources & assumptions</summary>
        <p>
          Recipe weights before cooking, including drained pulses and dry
          couscous. Heat, brands and actual portions change values. Pantry scans
          store product labels separately. Late meals count toward their shift
          day. Untracked foods and drinks are excluded. Fruit assumptions per
          piece (edible weight) · apple 180 g, banana 118 g, orange 130 g, egg
          50 g, wheat bread slice 32 g and avocado 150 g. Estimates per ml · oil
          0.91 g, milk 1.03 g, soy sauce 1.16 g. Chai uses 120 g brewed tea,
          cardamom for spices. Harissa uses sambal oelek.
        </p>
        <p>
          Scaled and combined from{" "}
          <a href="https://blsdb.de/download" target="_blank" rel="noreferrer">
            Max Rubner-Institut (2025), Bundeslebensmittelschlüssel 4.0
          </a>{" "}
          · DOI 10.25826/Data20251217-134202-0 ·{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.{" "}
          <a href="https://fdc.nal.usda.gov/">
            USDA FoodData Central SR Legacy
          </a>{" "}
          supplies the added staples and fills gaps including selenium, choline
          and spices. Dry pasta and rice use reference varieties. Nutrients
          affected by enrichment are omitted when applicable. * means one or
          more ingredients lack a value. Salt is sodium × 2.5.
        </p>
        <p>
          <a href="https://eur-lex.europa.eu/eli/reg/2011/1169/oj/eng">
            EU 1169/2011, Annex XIII
          </a>{" "}
          · adult reference intakes. EFSA adult references for fibre and{" "}
          <a href="https://www.efsa.europa.eu/en/press/news/160817">choline</a>.
        </p>
      </details>
    </div>
  );
}
export function NutritionButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="nutLink" onClick={onClick}>
      <ChartPie />
      Nutrition
    </button>
  );
}
