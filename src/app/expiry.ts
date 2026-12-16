import { berlin, DAY, foods, keys } from "./menu";
import type { Data } from "./store";

export function expiring(data: Data, now = Date.now()) {
  const today = Date.parse(new Date(berlin(now)).toISOString().slice(0, 10));
  const entries = [
    ...keys.flatMap((key) =>
      data.stock[key] && data.expiry?.[key]
        ? [{ name: foods[key][0], date: data.expiry[key]!, key }]
        : [],
    ),
    ...(data.extras ?? []).flatMap((item) =>
      item.amount > 0 && item.expiry
        ? [{ name: item.name, date: item.expiry, key: undefined }]
        : [],
    ),
  ];
  return entries
    .map((item) => ({ ...item, days: (Date.parse(item.date) - today) / DAY }))
    .filter((item) => item.days <= 3)
    .sort((a, b) => a.days - b.days);
}

export function firstStock(data: Data) {
  return [
    ...new Set([
      ...(data.useFirst ?? []),
      ...expiring(data).flatMap((item) =>
        item.key && item.days >= 0 ? [item.key] : [],
      ),
    ]),
  ];
}

export function earlierDate(existing?: string, added?: string) {
  return existing && added
    ? existing < added
      ? existing
      : added
    : existing || added;
}
