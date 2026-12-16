import { firstStock } from "./expiry";
import type { useSync } from "./account";
import { useMemo, useState } from "react";
import { ArrowRight, CalendarPlus, ChefHat } from "lucide-react";
import { quickMatches } from "./quick";
import { Bowl } from "./bowl";
import {
  foods,
  items,
  keys,
  recipes,
  quantity,
  days,
  slots,
  fmt,
  DAY,
  scheduled,
  location,
  heat,
} from "./menu";
import { planWeek, suggestions } from "./planner";
import type { Data, Week } from "./store";

type Idea = NonNullable<ReturnType<typeof useSync>["idea"]>;
function MoreIdeas({ idea }: { idea: Idea }) {
  const [result, set] = useState<{
    title: string;
    ingredients: string[];
    steps?: string[];
  }>();
  const [message, notify] = useState("");
  return (
    <details>
      <summary>AI pantry idea</summary>
      <p>
        Send up to 60 ingredient names, amounts, units and priorities to{" "}
        {idea.host} for a recipe suggestion.
      </p>
      <button
        className="sub"
        disabled={message === "Checking…"}
        onClick={async () => {
          set(undefined);
          notify("Checking…");
          try {
            set(await idea.request());
            notify("");
          } catch (e) {
            notify(e instanceof Error ? e.message : "Unavailable");
          }
        }}
      >
        Suggest from my stock
      </button>
      <p role="status">{message}</p>
      {result && (
        <>
          <b>{result.title}</b>
          <p>{result.ingredients.join(", ")}</p>
          {result.steps && (
            <ol>
              {result.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          )}
          <small>
            AI idea · quantities checked against stock. Review the recipe before
            cooking.
          </small>
          <a
            target="_blank"
            rel="noreferrer"
            href={
              "https://www.youtube.com/results?search_query=" +
              encodeURIComponent(result.title + " recipe")
            }
          >
            Search YouTube ↗
          </a>
        </>
      )}
    </details>
  );
}
export function Picks({
  idea,
  data,
  review,
}: {
  idea?: Idea;
  data: Data;
  review: () => void;
}) {
  const [max, setMax] = useState(2);
  const [all, showAll] = useState(false);
  const ranked = suggestions(data);
  const quick = quickMatches(data);
  const choices = [
    ...ranked.map((x) => ({ ...x, quick: false as const })),
    ...quick.rows.map((x) => ({
      ...x,
      count: x.missing.length,
      quick: true as const,
    })),
  ].sort((a, b) => a.count - b.count || b.priority - a.priority);
  const matches = choices.filter((x) => x.count <= max);
  const closest = choices[0];
  return (
    <section className="panel padded picks stack">
      <div className="between">
        <h2>Cook from home</h2>
        <ChefHat />
      </div>
      <div className="picksFilters">
        {["No shopping", "+1 item", "+2 items"].map((text, i) => (
          <button key={text} aria-pressed={max === i} onClick={() => setMax(i)}>
            {text}
          </button>
        ))}
      </div>
      <small>
        Up to {max} missing {max === 1 ? "ingredient" : "ingredients"} per
        serving. Each dish is checked separately against current stock.
      </small>
      {matches.length === 0 && (
        <p>
          No match yet. Closest is{" "}
          {closest.quick ? closest.name : recipes[closest.id].name} · short{" "}
          {closest.quick ? closest.missing.join(", ") : items(closest.missing)}.
        </p>
      )}
      {matches.slice(0, all ? undefined : 3).map((match) => {
        if (match.quick)
          return (
            <details key={match.name}>
              <summary>
                <span style={{ fontSize: 38, textAlign: "center" }}>
                  {match.icon}
                </span>
                <span>
                  <b>{match.name}</b>
                  <small className={match.count ? "short" : "enough"}>
                    {match.count
                      ? "Need " + match.missing.join(", ")
                      : "Ready · " +
                        match.servings +
                        " serving" +
                        (match.servings === 1 ? "" : "s")}
                  </small>
                </span>
                <span>⌄</span>
              </summary>
              <p>{match.parts.join(", ")}</p>
              {match.nutrition && (
                <small>
                  Estimated per serving · {Math.round(match.nutrition.ENERCC)}{" "}
                  kcal · {Math.round(match.nutrition.PROT625)} g protein ·{" "}
                  {Math.round(match.nutrition.FIBT * 10) / 10} g fibre
                </small>
              )}
              <p>{match.method}</p>
              <small>Quick meal · outside the weekly batch plan</small>
              <a
                href={
                  "https://www.youtube.com/results?search_query=" +
                  encodeURIComponent(match.name + " recipe")
                }
                target="_blank"
                rel="noreferrer"
              >
                Find on YouTube ↗
              </a>
            </details>
          );
        const { id, count, missing, servings } = match;
        const r = recipes[id];
        const first = firstStock(data).filter(
          (k) => data.stock[k] && r.items[k],
        );
        return (
          <details key={id}>
            <summary>
              <span className="pickArt">
                <Bowl id={id} />
              </span>
              <span>
                <b>{r.name}</b>
                <small className={count ? "short" : "enough"}>
                  {count
                    ? "Need " + items(missing)
                    : "Ready · " +
                      servings +
                      " serving" +
                      (servings === 1 ? "" : "s")}
                </small>
                {!!first?.length && (
                  <small>
                    Use first · {first.map((k) => foods[k][0]).join(", ")}
                  </small>
                )}
              </span>
              <span>⌄</span>
            </summary>
            <p>{items(r.items)}</p>
            <p>{r.method}</p>
            {!!r.minutes && (
              <p>
                Bake on a tray at 200°C for about {r.minutes} minutes. {heat}{" "}
                Prepare couscous separately following the pack.
              </p>
            )}
            <a
              href={
                "https://www.youtube.com/results?search_query=" +
                encodeURIComponent(r.name + " recipe")
              }
              target="_blank"
              rel="noreferrer"
            >
              Find on YouTube ↗
            </a>
          </details>
        );
      })}
      {matches.length > 3 && (
        <button onClick={() => showAll(!all)}>
          {all ? "Show less" : "See all " + matches.length + " ideas"}
        </button>
      )}
      {!!quick.unknown.length && (
        <small>
          Outside the recipe catalogue · {quick.unknown.join(", ")}. These are
          stored separately.
        </small>
      )}
      {idea && (
        <MoreIdeas
          idea={idea}
          key={JSON.stringify([data.stock, data.extras, data.useFirst])}
        />
      )}
      <button className="sub" onClick={review}>
        Plan my week <ArrowRight />
      </button>
    </section>
  );
}

function calendar(start: number, week: Week) {
  const stamp = (n: number) =>
    new Date(n).toISOString().replace(/[-:]/g, "").slice(0, 15);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PrepPal//Meals//EN",
  ];
  function event(key: string, time: number, title: string) {
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + start + "-" + key + "@preppal.local",
      "DTSTAMP:" + stamp(Date.now()) + "Z",
      "DTSTART;TZID=Europe/Berlin:" + stamp(time),
      "DTEND;TZID=Europe/Berlin:" + stamp(time + 900000),
      "SUMMARY:" + title,
      "BEGIN:VALARM",
      "TRIGGER:PT0S",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + title,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  event("review", start - DAY + 18 * 3600000, "Review pantry and shopping");
  if (!week.started) event("prep", start + 10 * 3600000, "Start weekly prep");
  week.menu.forEach((id, i) => {
    if (week.eaten.includes(i)) return;
    const time = scheduled(start, i);
    if (location(i) === "Freezer" && !week.thawed[i])
      event("thaw" + i, time - DAY, "Thaw in fridge - " + recipes[id].name);
    event("meal" + i, time, recipes[id].name);
  });
  lines.push("END:VCALENDAR", "");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar" }),
  );
  a.download = "PrepPal-" + stamp(start).slice(0, 8) + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function WeekReview({
  data,
  w,
  start,
  apply,
  draft,
}: {
  draft: ReturnType<typeof planWeek>;
  data: Data;
  w: Week;
  start: number;
  apply: (week: Week) => void;
}) {
  const result = useMemo(() => draft ?? planWeek(w, data), [w, data, draft]);
  return (
    <div className="stack weekReview">
      <p>
        {fmt(start)} – {fmt(start + 4 * DAY)} · 14 meals
      </p>
      {result ? (
        <>
          <div className="panel padded stack">
            <strong>
              {result.before.length} → {result.shopping.length} shopping items
            </strong>
            <p>
              {result.minutes} min prep · fewer purchases first, then priority
              ingredients, nutrition and favourites.
            </p>
            <small>
              Uses what you have now, including stock that may be needed for
              another week. No stock is deducted until cooking or eating.
            </small>
          </div>
          {keys.some((k) => data.stock[k] && result.need[k]) && (
            <details>
              <summary>From your pantry</summary>
              {keys
                .filter((k) => data.stock[k] && result.need[k])
                .map((k) => (
                  <p key={k}>
                    {foods[k][0]} ·{" "}
                    {quantity(k, Math.min(data.stock[k]!, result.need[k]!))}
                    {data.useFirst?.includes(k) ? " · use first" : ""}
                  </p>
                ))}
            </details>
          )}
          {!!result.shopping.length && (
            <details>
              <summary>
                Still needed · {result.shopping.length} ingredients
              </summary>
              {result.shopping.map((row) => (
                <p key={row.k}>
                  {foods[row.k][0]} · short {quantity(row.k, row.missing)}
                </p>
              ))}
            </details>
          )}
          {days.slice(0, 5).map((day, d) => (
            <div key={day}>
              <strong>{day}</strong>
              {slots.map(
                (s, i) =>
                  s.day === d && (
                    <p key={i}>
                      {s.type} · {recipes[result.week.menu[i]].name}
                      {result.week.sides[i] &&
                        " + " + items(result.week.sides[i])}
                    </p>
                  ),
              )}
            </div>
          ))}
          <small>
            Includes sides from spare stock where they help fill estimated
            nutrient gaps. Check daily coverage in Nutrition.
          </small>
          <button className="primary" onClick={() => apply(result.week)}>
            Use this plan
          </button>
        </>
      ) : (
        <p>
          Meals are already in progress. Choose a fresh week to plan from your
          pantry.
        </p>
      )}
      <hr />
      <button className="sub" onClick={() => calendar(start, w)}>
        <CalendarPlus /> Export current menu reminders
      </button>
      <small>
        Calendar snapshot · Europe/Berlin. Monday shopping review at 18:00,
        Tuesday prep at 10:00, meals and thaw reminders. Import again after
        changes.
      </small>
    </div>
  );
}
