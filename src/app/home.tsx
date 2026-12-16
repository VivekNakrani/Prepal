import { useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowLeftRight,
  ChevronRight,
  Clock3,
  Utensils,
  Sun,
  Moon,
  ChartPie,
  Heart,
} from "lucide-react";
import { days, slots, recipes, fmt, DAY } from "./menu";
import { Bowl } from "./bowl";
import { SideNote, NutritionButton } from "./nutrition-view";
import { totals } from "./nutrition";
import type { Data, Week } from "./store";

type Props = {
  data: Data;
  w: Week;
  start: number;
  day: number;
  next: number;
  setDay: (v: number) => void;
  open: (i: number, swap?: boolean) => void;
  favorite: (v: number) => void;
  status: (i: number) => string;
  nutrition: (i?: number) => void;
  nextWeek: () => void;
  children: ReactNode;
};
export function Home({
  data,
  w,
  start,
  day,
  setDay,
  next,
  open,
  favorite,
  status,
  nutrition,
  nextWeek,
  children,
}: Props) {
  const { menu, eaten } = w;
  const [direction, dir] = useState(1);
  const touch = useRef<{ x: number; y: number } | null>(null);
  function move(i: number) {
    if (i < 0 || i > 4 || day === i) return;
    dir(i > day ? 1 : -1);
    setDay(i);
  }
  const target = menu[next] ?? menu[0],
    liked = data.favorites.includes(target);
  const daily = totals(
    w,
    data,
    slots.flatMap((s, i) => (s.day === day ? [i] : [])),
  ).values;
  return (
    <>
      <section className="hero">
        <div className="heroText">
          {next >= 0 ? (
            <>
              <div className="eyebrow">
                <span className="dot" /> Up next · {slots[next].type}
              </div>
              <h2>{recipes[target].name}</h2>
              <div className="meta">
                <Clock3 />
                {slots[next].type === "After work"
                  ? days[slots[next].day + 1] + " 00:30"
                  : days[slots[next].day] + " · " + slots[next].time}
              </div>
              <div className="actions">
                <button className="dark" onClick={() => open(next)}>
                  View recipe <ArrowRight />
                </button>
                <button
                  className="icon"
                  aria-label={liked ? "Remove favorite" : "Save favorite"}
                  onClick={() => favorite(target)}
                >
                  <Heart fill={liked ? "currentColor" : "none"} />
                </button>
              </div>
            </>
          ) : (
            <>
              <h2>Week complete!</h2>
              <button className="dark" onClick={nextWeek}>
                Next week <ArrowRight />
              </button>
            </>
          )}
        </div>
        <div className="art">
          <span className="spark">✦</span>
          <span className="spark two">✦</span>
          <span className="spark three">✧</span>
          <Bowl id={target} />
        </div>
      </section>
      {children}
      <div className="between sectionTitle homeSub">
        <h2>Meal plan</h2>
        <NutritionButton onClick={() => nutrition()} />
      </div>
      <section
        className="planner"
        aria-label="Meal plan"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          const from = touch.current;
          touch.current = null;
          if (!from) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - from.x;
          if (
            Math.abs(dx) > 45 &&
            Math.abs(dx) > 1.4 * Math.abs(t.clientY - from.y)
          ) {
            move(day + (dx < 0 ? 1 : -1));
          }
        }}
      >
        <div className="days">
          {days.slice(0, 5).map((d, i) => (
            <button key={d} aria-pressed={i === day} onClick={() => move(i)}>
              <span>{d.slice(0, 3)}</span>{" "}
              {fmt(start + i * DAY, { day: "numeric" })}
            </button>
          ))}
        </div>
        <div
          key={day}
          className={"stack dayList " + (direction === 1 ? "forward" : "back")}
          aria-live="polite"
        >
          {slots.map((s, i) => {
            if (s.day !== day) return null;
            const recipe = recipes[menu[i]],
              Icon =
                s.type === "Breakfast"
                  ? Sun
                  : s.type === "Lunch"
                    ? Utensils
                    : Moon;
            const { values } = totals(w, data, [i]);
            return (
              <div
                key={i}
                className={
                  "panel dishRow" + (eaten.includes(i) ? " eaten" : "")
                }
              >
                <button className="dishMain" onClick={() => open(i)}>
                  <span className="thumb" style={{ background: recipe.color }}>
                    <Bowl id={menu[i]} />
                  </span>
                  <span className="mealText">
                    <small>
                      <Icon />
                      {s.type} ·{" "}
                      {s.type === "After work"
                        ? days[day + 1].slice(0, 3) + " "
                        : ""}
                      {s.time}
                    </small>
                    <strong>{recipe.name}</strong>
                    {!recipe.minutes && <small>+ Masala chai</small>}
                    <SideNote week={w} slot={i} />
                  </span>
                </button>
                <button
                  className="numbers"
                  aria-label={"Nutrition for " + recipe.name}
                  onClick={() => nutrition(i)}
                >
                  <ChartPie />
                  {Math.round(values.ENERCC)} kcal ·{" "}
                  {Math.round(values.PROT625)}g protein
                </button>
                <div className="dishActions">
                  <span className={"tag " + status(i)}>{status(i)}</span>
                  {!w.started && !eaten.includes(i) && (
                    <button
                      aria-label={"Swap " + recipe.name}
                      className="icon"
                      onClick={() => open(i, true)}
                    >
                      <ArrowLeftRight />
                    </button>
                  )}
                  <button
                    aria-label={"Open " + recipe.name}
                    className="icon"
                    onClick={() => open(i)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </div>
            );
          })}
          <button className="dayTotals" onClick={() => nutrition()}>
            <b>{days[day]}</b> {Math.round(daily.ENERCC)} kcal ·{" "}
            {Math.round(daily.PROT625)}g protein <ChevronRight />
          </button>
        </div>
      </section>
    </>
  );
}
