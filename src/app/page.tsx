"use client";
import { useMemo, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ChefHat,
  CookingPot,
  Heart,
  House,
  Refrigerator,
  ShoppingBasket,
  Snowflake,
  X,
  ExternalLink,
} from "lucide-react";
import { Home } from "./home";
import { Prep, duration } from "./prep";
import { planWeek } from "./planner";
import { WeekReview } from "./picks";
import { Pantry } from "./pantry";
import { Nutrition, NutritionButton, SideNote } from "./nutrition-view";
import { Bowl } from "./bowl";
import {
  defaultMenu,
  slots,
  recipes,
  steps,
  items,
  quantity,
  keys,
  foods,
  DAY,
  fmt,
  tuesday,
  berlin,
  currentSlot,
  location,
  label,
  batch,
  portions,
  heat,
  cool,
  reheat,
  sum,
  scheduled,
} from "./menu";
import {
  cart,
  checkout,
  consume,
  emptyWeek,
  initial,
  storageKey,
  toggle,
  type Data,
  type Week,
} from "./store";
import { AccountPanel, accountRequest, useSync, type Session } from "./account";
import { Shopping, Settings } from "./shopping";

const tabs = ["Today", "Prep", "Shop", "Pantry"] as const;
const icons = [House, ChefHat, ShoppingBasket, Refrigerator];
type Tab = (typeof tabs)[number];
function clock(time: number) {
  return new Date(time).toLocaleTimeString("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
  });
}
function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    let active = true;
    if (window.location.protocol === "file:") setSession({ offline: true });
    else
      accountRequest()
        .then((value) => {
          if (active) setSession(value);
        })
        .catch(() => {
          if (active) setSession({ offline: true });
        });
    return () => {
      active = false;
    };
  }, []);
  if (!session) return <main aria-busy="true">Loading your week…</main>;
  return <Planner session={session} />;
}
function Planner({ session }: { session: Session }) {
  const account = session.id ? session : undefined;
  const [data, setData] = useState(initial);
  const [now, setNow] = useState(0);
  const [weekStart, setStart] = useState(0);
  const [day, setDay] = useState(0);
  const [tab, setTab] = useState<Tab>("Today");
  const [selected, setSelected] = useState<number | null>(null);
  const [swap, setSwap] = useState(false);
  const [whole, setWhole] = useState(false);
  const [candidate, choose] = useState<number | null>(null);
  const [info, inspect] = useState<number | "plan" | null>(null);
  const [review, setReview] = useState(false);
  const [settings, setSettings] = useState(false);
  const [error, setError] = useState("");
  const cloud = useSync(account, (next) => {
    setData(next);
    setSelected(null);
    inspect(null);
    setReview(false);
    setSettings(false);
    setError("Updated from another device.");
  });
  const version = useRef<string | null>(null);
  const draft = useMemo(
    () =>
      weekStart && data.autoPlan && !data.weeks[weekStart]
        ? planWeek(emptyWeek(), data)
        : null,
    [data, weekStart],
  );
  const w = useMemo(
    () => data.weeks[weekStart] ?? draft?.week ?? emptyWeek(),
    [data, weekStart, draft],
  );
  const { menu, eaten } = w;
  const queue = steps(menu),
    task = queue[w.step];
  const shopping = cart(w, data);
  const ready = !!w.started;
  const next = currentSlot(weekStart, now, eaten);
  const original = [0, 1, 4, 2, 0, 5, 1, 3, 4, 0, 2, 5, 3, 1];
  const canSwitch =
    !ready && !eaten.length && w.menu.every((v, i) => v === original[i]);
  useEffect(() => {
    const n = Date.now(),
      start = tuesday(n);
    if (new URLSearchParams(window.location.search).get("tab") === "pantry")
      setTab("Pantry");
    let saved = account?.data ?? initial;
    try {
      if (!account) version.current = localStorage.getItem(storageKey);
      if (version.current) saved = JSON.parse(version.current);
    } catch {
      setError("Storage unavailable. Changes may be lost when you leave.");
    }
    setData(saved);
    setStart(start);
    setNow(n);
    setDay(
      slots[currentSlot(start, n, saved.weeks[start]?.eaten || [])]?.day ?? 4,
    );

    if (account) return;
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey) {
        version.current = e.newValue;
        setData(e.newValue ? JSON.parse(e.newValue) : initial);
        setSelected(null);
        inspect(null);
        setReview(false);
        setSettings(false);
      }
    };
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
    };
  }, [account]);
  const ticking = tab === "Prep" && ready && task?.action === "bake";
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), ticking ? 1000 : 30000);
    const refresh = () => setNow(Date.now());
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [ticking]);
  function save(patch: Partial<Week>, changes: Partial<Data> = {}) {
    const updated = {
      ...data,
      ...changes,
      weeks: { ...data.weeks, [weekStart]: { ...w, ...patch } },
    };
    if (changes.stock && !changes.expiry) {
      updated.expiry = Object.fromEntries(
        Object.entries(data.expiry ?? {}).filter(
          ([key]) => updated.stock[key as keyof typeof updated.stock],
        ),
      );
    }
    if ((patch.sides || changes.stock || changes.chai) && !patch.checked) {
      const current = updated.weeks[weekStart];
      const nextRows = cart(current, updated);
      current.checked = current.checked.filter((k) =>
        nextRows.some(
          (row) =>
            row.k === k &&
            row.amount === shopping.find((old) => old.k === k)?.amount,
        ),
      );
    }
    if (account) {
      setError("");
      setData(updated);
      cloud.update(updated);
      return;
    }
    try {
      if (localStorage.getItem(storageKey) !== version.current) {
        setError("This week changed in another tab. Reload before continuing.");
        return;
      }
      const json = JSON.stringify(updated);
      localStorage.setItem(storageKey, json);
      version.current = json;
      setError("");
    } catch {
      setError("Storage unavailable. Changes may be lost when you leave.");
    }
    setData(updated);
  }
  function go(t: Tab) {
    setTab(t);
    window.scrollTo(0, 0);
  }
  function open(i: number, changing = false) {
    setSelected(i);
    setSwap(changing);
    choose(null);
    setWhole(false);
  }
  function like(id: number) {
    save({}, { favorites: toggle(data.favorites, id) });
  }
  function favorite(id: number) {
    return (
      <button
        className="icon"
        aria-label={
          data.favorites.includes(id) ? "Remove favorite" : "Save favorite"
        }
        onClick={() => like(id)}
      >
        <Heart fill={data.favorites.includes(id) ? "currentColor" : "none"} />
      </button>
    );
  }
  function changeWeek(dir: number) {
    const start = weekStart + dir * 7 * DAY;
    setStart(start);
    setDay(
      start === tuesday(now)
        ? (slots[currentSlot(start, now, data.weeks[start]?.eaten || [])]
            ?.day ?? 4)
        : 0,
    );
  }
  function done() {
    const n = Date.now();
    let stock = data.stock;
    if (task.action === "pack" && task.id !== undefined) {
      const nLeft = menu.filter(
        (v, i) => v === task.id && !eaten.includes(i),
      ).length;
      stock = consume(stock, batch(task.id, nLeft));
    }
    save({ step: w.step + 1, doneAt: [...w.doneAt, n], clock: n }, { stock });
  }
  function status(i: number) {
    if (eaten.includes(i)) return "Eaten";
    if (w.thawed[i]) return "Thawing";
    if (slots[i].type === "Breakfast") return "Fresh";
    if (
      queue
        .slice(0, w.step)
        .some((s) => s.id === menu[i] && s.action === "store")
    )
      return location(i);
    return "Planned";
  }
  const meal = selected ?? 0,
    id = menu[meal],
    r = recipes[id],
    n = portions(menu, id);
  const packed = (v: number) =>
    queue.slice(0, w.step).some((s) => s.id === v && s.action === "pack");
  const cookedAt =
    w.doneAt[queue.findIndex((s) => s.id === id && s.action === "bake")];
  const deadline =
    cookedAt && location(meal) === "Fridge" ? cookedAt + 2 * DAY : 0;
  const proposed = menu.map((v, i) =>
    (i === meal || (whole && v === id)) && candidate !== null ? candidate : v,
  );
  const prepTotal = steps(proposed).reduce(
    (total, step) => total + step.duration,
    0,
  );
  const newCart = cart({ ...w, menu: proposed }, data);
  const due = menu.flatMap((_, i) =>
    location(i) === "Freezer" &&
    status(i) === "Freezer" &&
    scheduled(weekStart, i) - berlin(now) <= DAY
      ? [i]
      : [],
  );
  if (!now) return <main aria-busy="true">Loading your week…</main>;
  return (
    <>
      <header>
        <div className="wrap head">
          <button className="brand" onClick={() => go("Today")}>
            <CookingPot />
            PrepPal
          </button>
          <nav>
            {tabs.map((t, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={t}
                  aria-current={tab === t ? "page" : undefined}
                  onClick={() => go(t)}
                >
                  <Icon />
                  {t}
                </button>
              );
            })}
          </nav>
          <button
            className="avatar"
            aria-label="Preferences"
            onClick={() => setSettings(true)}
          >
            {account?.username[0].toUpperCase() ?? "V"}
          </button>
        </div>
      </header>
      <main className="wrap">
        {cloud.status && (
          <div role="status" className="between">
            <span>{cloud.status}</span>
            {cloud.status.startsWith("Unsaved") && (
              <>
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    const link = URL.createObjectURL(
                      new Blob([JSON.stringify(data)], {
                        type: "application/json",
                      }),
                    );
                    a.href = link;
                    a.download = "preppal-unsaved.json";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(link), 1000);
                  }}
                >
                  Export edits
                </button>
                <button onClick={cloud.flush}>Retry</button>
              </>
            )}
          </div>
        )}
        {session.offline && window.location.protocol !== "file:" && (
          <p role="alert">Account unavailable. Changes stay in this browser.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="between title">
          <h1>
            {tab === "Today"
              ? weekStart === tuesday(now)
                ? "This week"
                : "Meal week"
              : tab === "Prep"
                ? "Tuesday prep"
                : tab === "Shop"
                  ? "Shopping list"
                  : "Pantry"}
          </h1>
          <div className="week">
            <button
              className="icon"
              aria-label="Previous week"
              onClick={() => changeWeek(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="date"
              title="Return to current week"
              onClick={() => changeWeek((tuesday(now) - weekStart) / (DAY * 7))}
            >
              <CalendarDays />
              {fmt(weekStart)} – {fmt(weekStart + 4 * DAY)}
              {new Date(weekStart).getUTCFullYear() !==
              new Date(now).getUTCFullYear()
                ? " " + new Date(weekStart).getUTCFullYear()
                : ""}
            </button>
            <button
              className="icon"
              aria-label="Next week"
              onClick={() => changeWeek(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        {tab === "Today" && (
          <Home
            data={data}
            w={w}
            start={weekStart}
            day={day}
            setDay={setDay}
            next={next}
            open={open}
            status={status}
            favorite={like}
            nutrition={(i) => inspect(i ?? "plan")}
            nextWeek={() => changeWeek(1)}
          >
            <button
              className="row panel notice"
              onClick={() => setReview(true)}
            >
              <ChefHat />{" "}
              {draft ? "Automatic pantry draft · Review" : "Plan from pantry"}{" "}
              <ChevronRight />
            </button>
            {canSwitch && (
              <button
                className="row panel notice"
                onClick={() => save({ menu: defaultMenu, checked: [] })}
              >
                Try the chicken & salmon menu · refresh shopping list{" "}
                <ChevronRight />
              </button>
            )}
            {due.map((i) => (
              <button
                key={i}
                className="panel row notice"
                onClick={() => open(i)}
              >
                <Snowflake />
                Thaw {recipes[menu[i]].name} in the fridge · {label(i)}{" "}
                <ChevronRight />
              </button>
            ))}
          </Home>
        )}
        {tab === "Shop" && (
          <Shopping
            data={data}
            week={w}
            save={save}
            checkoutNow={() => {
              const result = checkout(w, data, Date.now());
              save(result.week, { stock: result.stock });
            }}
          />
        )}
        {tab === "Pantry" && (
          <Pantry
            pushKey={account?.pushKey}
            idea={cloud.dirty ? undefined : cloud.idea}
            review={() => setReview(true)}
            data={data}
            week={w}
            save={save}
            open={open}
            status={status}
          />
        )}
        {tab === "Prep" && (
          <Prep
            key={weekStart}
            data={data}
            w={w}
            queue={queue}
            now={now}
            shop={shopping.length}
            save={save}
            done={done}
            open={open}
            favorite={like}
            go={go}
            blocked={settings || selected !== null || info !== null}
          />
        )}
      </main>
      {review && (
        <Sheet title="Plan from pantry" close={() => setReview(false)}>
          <WeekReview
            data={data}
            start={weekStart}
            w={w}
            draft={draft}
            apply={(week) => {
              save(week);
              setReview(false);
              go("Today");
            }}
          />
        </Sheet>
      )}
      {info !== null && (
        <Sheet title="Nutrition" close={() => inspect(null)}>
          <Nutrition
            week={w}
            data={data}
            day={info === "plan" ? day : slots[info].day}
            slot={info === "plan" ? undefined : info}
            save={save}
          />
        </Sheet>
      )}
      {settings && (
        <Sheet title="Preferences" close={() => setSettings(false)}>
          <AccountPanel session={session} data={data} dirty={cloud.dirty} />
          <Settings
            data={data}
            save={(changes) => {
              save({}, changes);
              setReview(false);
              setSettings(false);
            }}
          />
        </Sheet>
      )}
      {selected !== null && info === null && (
        <Sheet
          title={swap ? "Swap meal" : label(meal)}
          close={() => setSelected(null)}
        >
          {swap ? (
            <div className="stack">
              <p>Replace {r.name} with</p>
              {n > 1 && !eaten.some((i) => menu[i] === id) && (
                <div className="seg">
                  <button aria-pressed={!whole} onClick={() => setWhole(false)}>
                    One meal
                  </button>
                  <button aria-pressed={whole} onClick={() => setWhole(true)}>
                    Batch of {n}
                  </button>
                </div>
              )}
              {recipes.map(
                (option, v) =>
                  v !== id &&
                  !!option.minutes === !!r.minutes && (
                    <button
                      className="row sub"
                      aria-pressed={v === candidate}
                      key={v}
                      onClick={() => choose(v)}
                    >
                      {option.name}
                      {data.favorites.includes(v) && <Heart />}
                      {v === candidate && <Check />}
                    </button>
                  ),
              )}
              {candidate !== null && (
                <>
                  <p>
                    {portions(proposed, candidate)} servings of{" "}
                    {recipes[candidate].name} · {duration(prepTotal)} total prep
                  </p>
                  {recipes[candidate].minutes > 0 &&
                    portions(proposed, candidate) > 3 && (
                      <p className="warning">
                        This exceeds the starter tray capacity of three
                        portions. Choose a smaller batch.
                      </p>
                    )}
                  {prepTotal > 300 && (
                    <p className="warning">
                      This would put Tuesday over five hours. Try replacing the
                      full batch.
                    </p>
                  )}
                  <h3>Shopping changes</h3>
                  <div>
                    {keys.map((k) => {
                      const delta =
                        (newCart.find((x) => x.k === k)?.count || 0) -
                        (shopping.find((x) => x.k === k)?.count || 0);
                      return delta ? (
                        <p key={k}>
                          {delta > 0 ? "+" : ""}
                          {delta} × {quantity(k, w.packs[k] || foods[k][3])}{" "}
                          {foods[k][0]}
                        </p>
                      ) : null;
                    })}
                    <p>
                      {shopping.length} → {newCart.length} items outstanding ·
                      purchases kept
                    </p>
                  </div>
                  <button
                    disabled={
                      (!!recipes[candidate].minutes &&
                        portions(proposed, candidate) > 3) ||
                      prepTotal > 300
                    }
                    className="primary"
                    onClick={() => {
                      save({
                        menu: proposed,
                        checked: w.checked.filter((k) =>
                          newCart.some(
                            (row) =>
                              row.k === k &&
                              row.amount ===
                                shopping.find((old) => old.k === k)?.amount,
                          ),
                        ),
                      });
                      setSelected(null);
                    }}
                  >
                    Confirm swap
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="recipeArt" style={{ background: r.color }}>
                <Bowl id={id} />
              </div>
              <div className="between">
                <h2>{r.name}</h2>
                {favorite(id)}
              </div>
              <div className="recipeLinks">
                <NutritionButton onClick={() => inspect(meal)} />
                <a
                  className="youtube"
                  target="_blank"
                  rel="noreferrer"
                  href={
                    "https://www.youtube.com/results?search_query=" +
                    encodeURIComponent(r.name + " recipe")
                  }
                >
                  <ExternalLink />
                  YouTube
                </a>
              </div>
              <SideNote week={w} slot={meal} />
              <p>
                PrepPal original ·{" "}
                {r.minutes
                  ? "Oven · 15 min prep + " + r.minutes + " min bake"
                  : "5 min · serve with masala chai"}
              </p>
              <h3>
                {r.minutes ? "Batch for " + n + " meals" : "For one morning"}
              </h3>
              <p>{items(batch(id, r.minutes ? n : 1))}</p>
              <h3>Method</h3>
              <p>
                {r.method}{" "}
                {r.minutes > 0 && (
                  <>
                    Spread in one layer and roast at 200°C conventional for
                    about {r.minutes} minutes until tender. {heat} Prepare the
                    couscous with boiling water according to the pack. Fluff and
                    divide into {n} portions.
                  </>
                )}
              </p>
              {r.minutes > 0 && (
                <>
                  <h3>
                    {w.thawed[meal]
                      ? "Thawing in fridge"
                      : status(meal) === location(meal)
                        ? status(meal)
                        : status(meal) + " · " + location(meal)}
                  </h3>
                  {deadline > 0 && (
                    <p className="warning">
                      {deadline <= now
                        ? "Past the 48-hour fridge limit. Skip this portion."
                        : "Fridge limit · " +
                          fmt(berlin(deadline)) +
                          " at " +
                          clock(deadline)}
                    </p>
                  )}
                  {w.thawed[meal] && (
                    <p>
                      Moved to fridge {fmt(berlin(w.thawed[meal]))} at{" "}
                      {clock(w.thawed[meal])}.
                    </p>
                  )}
                  <p>
                    {meal === 0
                      ? "Serve immediately."
                      : (location(meal) === "Freezer"
                          ? "Freeze promptly after cooling. Thaw in the fridge overnight. "
                          : "Use within 48 hours of cooking. ") + reheat}
                  </p>
                  <p>{cool}</p>
                  {status(meal) === "Freezer" && (
                    <button
                      className="sub"
                      onClick={() =>
                        save({ thawed: { ...w.thawed, [meal]: Date.now() } })
                      }
                    >
                      <Snowflake />
                      Moved to fridge
                    </button>
                  )}
                </>
              )}
              <div className="actions bottom">
                {!eaten.includes(meal) ? (
                  <button
                    className="primary"
                    onClick={() => {
                      const stock = consume(
                        data.stock,
                        sum(
                          packed(id) ? {} : r.items,
                          !r.minutes && data.cups ? data.chai : {},
                          w.sides?.[meal] ?? {},
                        ),
                      );
                      save({ eaten: [...eaten, meal] }, { stock });
                      setSelected(null);
                    }}
                  >
                    <Check />
                    Mark eaten
                  </button>
                ) : (
                  <span className="tag Eaten">Eaten</span>
                )}
                {!ready && !eaten.includes(meal) && (
                  <button className="sub" onClick={() => setSwap(true)}>
                    <ArrowLeftRight />
                    Swap
                  </button>
                )}
              </div>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
