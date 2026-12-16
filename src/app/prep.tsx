import { useState } from "react";
import {
  AlarmClock,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Flame,
  Heart,
  Pause,
  Play,
  ShoppingBasket,
  Snowflake,
  Star,
  Trophy,
  Utensils,
} from "lucide-react";
import { Bowl } from "./bowl";
import { Coach } from "./coach";
import {
  foods,
  recipes,
  steps,
  portions,
  quantity,
  keys,
  batch,
  label,
  location,
  heat,
  cool,
} from "./menu";
import type { Data, Week } from "./store";

function clock(time: number) {
  return new Date(time).toLocaleTimeString("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export const duration = (m: number) =>
  m < 60 ? m + " min" : Math.floor(m / 60) + "h " + (m % 60) + "m";
type Props = {
  data: Data;
  w: Week;
  queue: ReturnType<typeof steps>;
  save: (patch: Partial<Week>) => void;
  done: () => void;
  now: number;
  shop: number;
  open: (i: number) => void;
  favorite: (id: number) => void;
  go: (tab: "Shop" | "Pantry") => void;
  blocked: boolean;
};
export function Prep({
  data,
  w,
  queue,
  save,
  done,
  now,
  shop,
  open,
  favorite,
  go,
  blocked,
}: Props) {
  const [expanded, expand] = useState(false);
  const { menu, step, paused } = w;
  const active = !!w.started && step < queue.length;
  const task = queue[step],
    next = queue[step + 1];
  const id =
    task?.id ?? (task?.title === "Set up breakfast" ? menu[2] : menu[0]);
  const recipe = recipes[id];
  const count = portions(menu, id);
  const bake = task?.action === "bake";
  const placing = task?.action === "pack" || task?.action === "store";
  const ingredients =
    task?.id != null && !task.action ? batch(id, count) : null;
  const end = bake ? w.clock + task.duration * 60000 : 0;
  const remaining = Math.ceil((end - now) / 1000);
  const due = bake && remaining <= 0;
  const cooledAt =
    w.doneAt[queue.findIndex((s) => s.id === id && s.action === "bake")];
  const minutes = queue.slice(step).reduce((sum, s) => sum + s.duration, 0);
  const title = !task
    ? "All packed"
    : !active
      ? "Let’s get cooking"
      : paused
        ? "On a break"
        : task.title;
  const brief = !task
    ? "Your meals are ready."
    : !active
      ? "One oven, four breakfasts and ten mains."
      : ingredients
        ? recipe.method
        : bake
          ? "200°C oven. Label your boxes. Near the end, fluff " +
            count * recipe.items.cous! +
            " g couscous with boiling water as directed on the pack."
          : task.action === "pack"
            ? "Check the centre · 70°C for 2 minutes. Portion with couscous and chill promptly."
            : task.action === "store"
              ? "Chill in shallow boxes. Freeze the labelled portions as soon as cool."
              : step === 0
                ? "Preheat to 200°C. Wash produce and clear a tray and bowl."
                : task.detail;
  const command =
    task?.action === "pack"
      ? "Portioned"
      : task?.action === "bake"
        ? "Out of oven"
        : task?.action === "store"
          ? "Stored"
          : next?.action === "bake"
            ? "Tray in · start timer"
            : "Done";
  const cue = active ? task.title + ". " + task.detail : brief;
  const packed = queue
    .slice(0, step)
    .filter((s) => s.action === "store").length;
  function advance() {
    expand(false);
    done();
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  }
  return (
    <>
      <div className="game panel">
        <div className="level">
          <div className="rank">
            <Star fill="currentColor" />
            {step * 10} XP
          </div>
          <div className="route">
            {queue.map((s, i) => (
              <i
                key={i}
                className={i < step ? "past" : i === step ? "current" : ""}
                title={s.title}
              />
            ))}
          </div>
          <small>
            {step} / {queue.length}
          </small>
        </div>
        <div className="gameStage">
          <div className="challenge">
            <div className="eyebrow">
              {!task ? (
                <>
                  <Trophy />
                  Session complete
                </>
              ) : !active ? (
                <>
                  <Clock3 />
                  {duration(minutes)} estimated
                </>
              ) : (
                <>
                  <Flame />
                  Step {step + 1} · {task.duration} min
                </>
              )}
            </div>
            <h2>{title}</h2>
            {bake && (
              <div className="timer" role="timer">
                <AlarmClock />
                {remaining > 0
                  ? Math.floor(remaining / 60) +
                    ":" +
                    String(remaining % 60).padStart(2, "0")
                  : "Check oven now"}{" "}
                <small>Ends {clock(end)}</small>
              </div>
            )}
            {placing && (
              <div className="cooling">
                <Snowflake />
                Cooling from {clock(cooledAt)} · aim for ≤7°C by{" "}
                {clock(cooledAt + 7200000)}
              </div>
            )}
            {paused && <b>Oven and cooling deadlines keep running.</b>}
            {!paused && (
              <>
                <p>{brief}</p>
                {((!active && task) || (active && step === 0)) && (
                  <div className="badges">
                    <span>
                      <Utensils />3 chilled
                    </span>
                    <span>
                      <Snowflake />6 frozen
                    </span>
                    <span>
                      <Flame />
                      200°C
                    </span>
                  </div>
                )}
                {ingredients && (
                  <div className="badges">
                    {keys
                      .filter((k) => ingredients[k])
                      .map((k) => (
                        <span key={k}>
                          {quantity(k, ingredients[k]!)} {foods[k][0]}
                        </span>
                      ))}
                  </div>
                )}
                {placing && (
                  <div className="badges">
                    {menu.map(
                      (v, i) =>
                        v === id && (
                          <span key={i}>
                            {label(i)} · {location(i)}
                          </span>
                        ),
                    )}
                  </div>
                )}
                {active && (
                  <button
                    className="more"
                    aria-expanded={expanded}
                    onClick={() => expand(!expanded)}
                  >
                    {expanded ? "Hide details" : "Full instructions"}
                    <ChevronRight />
                  </button>
                )}
                {active && expanded && (
                  <p className="expanded">
                    {task.detail} {ingredients && heat}{" "}
                    {task.action === "store" && cool}
                  </p>
                )}
              </>
            )}
            <div className="actions">
              {!task ? (
                <button className="primary" onClick={() => go("Pantry")}>
                  View portions <ArrowRight />
                </button>
              ) : !active ? (
                <button
                  className="primary"
                  onClick={() => {
                    const when = Date.now();
                    save({ started: when, clock: when });
                    if (document.activeElement instanceof HTMLElement)
                      document.activeElement.blur();
                  }}
                >
                  <Play fill="currentColor" />
                  Start session
                </button>
              ) : paused ? (
                <button
                  className="primary"
                  onClick={() => {
                    save({ paused: false });
                    if (document.activeElement instanceof HTMLElement)
                      document.activeElement.blur();
                  }}
                >
                  <Play />
                  Resume
                </button>
              ) : (
                <>
                  <button className="primary" onClick={advance}>
                    <Check />
                    {command}
                  </button>
                  <button
                    className="sub"
                    onClick={() => save({ paused: true })}
                  >
                    <Pause />
                    Pause
                  </button>
                </>
              )}
              {!active && task && shop > 0 && (
                <button className="more" onClick={() => go("Shop")}>
                  <ShoppingBasket />
                  {shop} items to check
                </button>
              )}
            </div>
            {!active && task && (
              <small>
                Finish around {clock(now + minutes * 60000)} · Starting locks
                your menu.
              </small>
            )}
            {task?.action === "pack" && !paused && (
              <small>Confirm to deduct this batch’s ingredients.</small>
            )}
          </div>
          <div className="character" key={step}>
            <span>✦</span>
            <span>✦</span>
            <span>✧</span>
            <Bowl id={id} />
            <div className="bubble">
              {!task
                ? "You did it!"
                : !active
                  ? "Ready, chef?"
                  : paused
                    ? "Break time"
                    : task.id !== undefined
                      ? recipe.name
                      : packed + " batches packed"}
            </div>
            {step > 0 && <b className="earned">+10 XP</b>}
          </div>
        </div>
        <div className="gameBottom">
          <Coach
            active={active}
            text={cue}
            paused={paused}
            due={due}
            blocked={blocked}
            onDone={advance}
            pause={(paused) => save({ paused })}
          />
          {task && (
            <small>
              Up next · {!active ? task.title : (next?.title ?? "All packed")}
            </small>
          )}
        </div>
      </div>
      <div className="between sectionTitle">
        <h2>This week’s recipes</h2>
        <small>{new Set(menu).size} dishes</small>
      </div>
      <div className="gallery">
        {Array.from(new Set(menu)).map((v, i) => {
          const r = recipes[v],
            liked = data.favorites.includes(v);
          return (
            <article className="card" key={v} style={{ background: r.color }}>
              <button
                className="viewDish"
                onClick={() => open(menu.indexOf(v))}
              >
                <span
                  className="dishArt"
                  style={{ animationDelay: -i * 0.42 + "s" }}
                >
                  <Bowl id={v} />
                </span>
                <strong>{r.name}</strong>
                <span>
                  {portions(menu, v)} servings ·{" "}
                  {r.minutes ? r.minutes + 15 : 5} min
                </span>
              </button>
              <button
                className="like"
                aria-label={(liked ? "Unsave " : "Save ") + r.name}
                aria-pressed={liked}
                onClick={() => favorite(v)}
              >
                <Heart fill={liked ? "currentColor" : "none"} />
              </button>
            </article>
          );
        })}
      </div>
      <details className="panel queue">
        <summary>
          Full prep queue <ChevronRight />
        </summary>
        {queue.map((s, i) => (
          <details key={i}>
            <summary>
              <span>
                {i < step ? "✓ " : i + 1 + ". "}
                {s.title}
              </span>
              <small>
                {i < step ? clock(w.doneAt[i]) : s.duration + " min"}
              </small>
            </summary>
            <p>{s.detail}</p>
          </details>
        ))}
      </details>
    </>
  );
}
