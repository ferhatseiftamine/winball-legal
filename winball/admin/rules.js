// What is sent to the database, apart from the page so that it can be tested. The game reads messages as described in inbox.gd.
export const DAY = 86400000;
export const LANGS = { en: "English", ja: "Japanese", es: "Spanish", tr: "Turkish" };
export const TITLE = 60;
export const TEXT = 500;

export const keyOk = (id) => typeof id === "string" && id.trim() !== "" && id.length <= 128 && !/[/.#$[\]?\u0000-\u001f\u007f]/.test(id);

const words = (all, most, name) => {
  const out = {};
  for (const k of Object.keys(LANGS)) {
    const t = (all[k] ?? "").trim();
    if (t.length > most) throw new Error(`The ${name} in ${LANGS[k]} is too long: ${t.length} of ${most} letters.`);
    if (t) out[k] = t;
  }
  return out;
};

const whole = (v, least, most, name) => {
  if (!Number.isInteger(v) || v < least || v > most) throw new Error(`${name}: a whole number from ${least} to ${most}.`);
  return v;
};

/** The change that sends a message. draft: {title: {en}, text: {en}, days, gift, to} */
export function message(draft, now) {
  const title = words(draft.title, TITLE, "title");
  const text = words(draft.text, TEXT, "text");
  if (!title.en) throw new Error("The English title is missing. Players in other languages see it when there is no translation.");
  if (!text.en && Object.keys(text).length) throw new Error("The English text is missing.");
  const row = { at: now, until: now + whole(draft.days, 1, 90, "Shown for") * DAY, title };
  if (Object.keys(text).length) row.text = text;
  if (draft.gift) row.vip_days = whole(draft.gift, 1, 31, "Days of VIP");
  if (draft.to) {
    if (!keyOk(draft.to)) throw new Error("This player cannot get a message.");
    row.to = draft.to;
  }
  return { ["config/news/m" + now]: row };
}

export function removeMessage(id) {
  if (!keyOk(id)) throw new Error("Unknown message.");
  return { ["config/news/" + id]: null };
}

/** VIP for days, or for good with 0. Replaces what the player had. */
export function giveVip(id, days, now) {
  if (!keyOk(id)) throw new Error("This player cannot get VIP.");
  return { ["vip-grants/" + id]: true, ["vip-until/" + id]: days ? now + whole(days, 1, 3650, "Days") * DAY : null };
}

export function takeVip(id) {
  if (!keyOk(id)) throw new Error("Unknown player.");
  return { ["vip-grants/" + id]: null, ["vip-until/" + id]: null };
}

export function vipNews(id, days, now) {
  const d = (a, b) => (days ? a : b);
  return message({ to: id, days: Math.min(Math.max(days || 30, 3), 90),
    title: { en: "You got VIP!", ja: "VIPをプレゼント！", es: "¡Tienes VIP!", tr: "VIP kazandın!" },
    text: { en: d(`All VIP effects are yours for ${days} ${days === 1 ? "day" : "days"}. Have fun!`, "All VIP effects are yours. Have fun!"),
      ja: d(`${days}日間、すべてのVIPエフェクトが使えます。`, "すべてのVIPエフェクトが使えます。"),
      es: d(`Todos los efectos VIP son tuyos durante ${days} ${days === 1 ? "día" : "días"}.`, "Todos los efectos VIP son tuyos."),
      tr: d(`Tüm VIP efektleri ${days} gün boyunca senin.`, "Tüm VIP efektleri senin.") } }, now);
}

/** Without signs that turn the direction of writing around or cannot be seen. */
export const clean = (name) => (typeof name === "string" ? name.slice(0, 200) : "").replace(/[\p{C}\u2028\u2029\u115f\u1160\u3164]/gu, "").trim();

/** Names that look alike become the same: case, width, spaces and the usual Greek and Cyrillic doubles. */
export const looks = (name) => clean(name).normalize("NFKC").toLowerCase().replace(/\s+/g, "").replace(/[аеорсухіјѕԁοανικρτυΙ0]/g, (c) => "aeopcyxijsdoavikptuio"["аеорсухіјѕԁοανικρτυΙ0".indexOf(c)]);

// One broken row must not take the whole list away: everybody can write there.
const count = (v) => (Number.isFinite(v) ? v : 0);

/** Names from the leaderboard, best first. Players write their own names, so they are only ever shown as text. */
export function players(board) {
  return Object.entries(board ?? {}).filter(([id, r]) => keyOk(id) && r && typeof r === "object").map(([id, r]) => ({
    id, name: [...clean(r.name)].slice(0, 24).join("") || "Player", country: typeof r.country === "string" && /^[A-Za-z]{2}$/.test(r.country) ? r.country.toUpperCase() : "",
    points: count(r.points), matches: count(r.matches) })).sort((a, b) => b.points - a.points);
}

export function search(all, typed) {
  const t = typed.trim().toLocaleLowerCase();
  return t ? all.filter((p) => p.name.toLocaleLowerCase().includes(t) || p.id.toLowerCase() === t) : all;
}

export function left(until, now) {
  const h = Math.ceil((until - now) / 3600000);
  return h <= 0 ? "ends within the hour" : h < 48 ? `${h} h left` : `${Math.floor(h / 24)} days left`;
}
