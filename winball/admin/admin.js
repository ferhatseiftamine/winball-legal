// The admin page. It only shows and asks; `db` talks to Google (live.js) or pretends to (tests).
import * as R from "./rules.js";

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  for (const [k, v] of Object.entries(props.attr ?? {})) n.setAttribute(k, v);
  n.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return n;
};
/** Like replaceChildren, without what is not there. */
const fill = (box, ...kids) => box.replaceChildren(...kids.filter((k) => k !== null && k !== undefined && k !== false));
const button = (words, tap, look = "", more = {}) => el("button", { type: "button", className: "btn " + look, onclick: tap, ...more }, el("span", {}, words));
const date = (ms) => new Date(ms).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);

export function start(root, db) {
  // Inside a frame another site could lay its own buttons over ours.
  if (window.top !== window.self) throw new Error("Not inside another page.");
  let user = null, tab = "news", data = { news: {}, grants: {}, until: {}, board: [], week: null }, stops = [];
  const names = () => new Map(data.board.map((p) => [p.id, p]));
  const draft = { title: {}, text: {}, lang: "en", days: 30, gift: 0, to: null };
  const vip = { who: null, days: 7, tell: true, typed: "" };

  // Messages at the bottom, and questions before anything reaches players.
  const say = (words, bad = false) => {
    const t = el("div", { className: "toast" + (bad ? " bad" : ""), attr: { role: "status" } }, words);
    document.body.append(t);
    setTimeout(() => t.remove(), bad ? 9000 : 4500);
  };
  const ask = (title, lines, yes) => new Promise((done) => {
    const d = el("dialog", { className: "ask" }, el("h2", {}, title), lines.map((l) => el("p", {}, l)),
      el("div", { className: "pair" }, button("Cancel", () => d.close("no")), button(yes, () => d.close("yes"), "main")));
    d.addEventListener("close", () => { d.remove(); done(d.returnValue === "yes"); });
    document.body.append(d);
    d.showModal();
  });
  const send = async (make, done) => {
    try {
      await db.change(make());
      say(done);
      return true;
    } catch (e) {
      say(/permission/i.test(e?.message ?? "") ? "The database refused this. Is this account still an admin?" : "Not sent: " + (e?.message ?? e), true);
      return false;
    }
  };

  const listen = () => {
    const on = (path, put) => stops.push(db.watch(path, (v) => { put(v); lists(); }, () => say("Could not read " + path + ".", true)));
    on("config/news", (v) => { data.news = v ?? {}; });
    on("vip-grants", (v) => { data.grants = v ?? {}; });
    on("vip-until", (v) => { data.until = v ?? {}; });
    on("week-league", (v) => { data.week = v; });
    db.get("leaderboard").then((v) => { data.board = R.players(v); lists(); }, () => say("Could not read the players.", true));
  };

  db.onUser(async (u) => {
    stops.forEach((s) => s());
    stops = [];
    user = u;
    if (!u) return door();
    root.replaceChildren(el("p", { className: "wait" }, "One moment…"));
    let ok = false;
    try { ok = (await db.get("admins/" + u.id)) === true; } catch { /* refused */ }
    if (user !== u) return;
    if (!ok) return door(u);
    page();
    listen();
  });

  function door(u = null) {
    root.replaceChildren(el("main", { className: "door" },
      el("h1", {}, "WinBall ", el("b", {}, "admin")),
      u ? [el("p", {}, `${u.email} has no access.`), el("p", { className: "soft" }, "Its ID, in case it should get access:"), el("code", {}, u.id), button("Copy the ID", () => navigator.clipboard.writeText(u.id).then(() => say("Copied."), () => say("Hold the ID to copy it.", true))),
        button("Use another account", async () => { await db.signOut(); }, "")]
        : [el("p", {}, "Sign in with the Google account of the studio."), button("Sign in with Google", async () => {
          try { await db.signIn(); } catch (e) { if (!/popup-closed|cancelled/.test(e?.code ?? "")) say("Sign-in failed: " + (e?.code ?? e?.message ?? e), true); }
        }, "main")]));
  }

  let listBox, formBox;
  function page() {
    const tabs = { news: "Messages", vip: "VIP" };
    formBox = el("section", { className: "form" });
    listBox = el("section", { className: "list" });
    root.replaceChildren(
      el("header", {}, el("h1", {}, "WinBall ", el("b", {}, "admin")),
        el("nav", {}, Object.entries(tabs).map(([k, w]) => el("button", { type: "button", onclick: () => { tab = k; page(); }, attr: tab === k ? { "aria-current": "page" } : {} }, w))),
        el("div", { className: "me" }, el("span", {}, user.email), button("Sign out", () => db.signOut(), "small"))),
      el("main", { className: "two" }, formBox, listBox));
    if (tab === "news") newsForm(); else vipForm();
    lists();
  }

  const lists = () => {
    if (!listBox?.isConnected) return;
    if (tab === "news") newsList(); else vipList();
    formBox.querySelector(".found")?.refresh?.();
  };

  // A player, found by name. Several can have the same one, so country, points and the end of the ID stand beside it.
  const line = (p) => [el("b", {}, p.name), el("small", {}, [p.country, `${p.points} points`, `${p.matches} matches`, "…" + p.id.slice(-5)].filter(Boolean).join(" · "))];
  // Everybody can write any name into the leaderboard, so somebody can pose as a friend of yours.
  const twins = (p) => data.board.filter((o) => R.looks(o.name) === R.looks(p.name)).length;
  const picker = (chosen, pick) => {
    const box = el("div", { className: "picker" });
    if (chosen) {
      box.append(el("div", { className: "chosen" }, el("div", {}, line(chosen)), button("Change", () => pick(null), "small")));
      if (twins(chosen) > 1) box.append(el("p", { className: "gold" }, `${twins(chosen)} players have this name. Compare the ID with your player.`));
      return box;
    }
    const found = el("ul", { className: "found" });
    const input = el("input", { type: "search", placeholder: "Name of the player", autocomplete: "off", value: vip.typed, attr: { "aria-label": "Name of the player" }, oninput: () => { vip.typed = input.value; found.refresh(); } });
    found.refresh = () => {
      const hits = R.search(data.board, input.value), most = input.value.trim() ? 8 : 4;
      found.replaceChildren(...hits.slice(0, most).map((p) => el("li", {}, el("button", { type: "button", onclick: () => pick(p) }, line(p)))),
        ...(hits.length > most ? [el("li", { className: "soft" }, `and ${hits.length - most} more, type the name`)] : hits.length ? [] : [el("li", { className: "soft" }, "Nobody with this name has played yet.")]));
    };
    found.refresh();
    box.append(input, found);
    return box;
  };
  const choice = (name, all, now, pick) => el("div", { className: "choice", attr: { role: "group", "aria-label": name } },
    all.map(([v, w]) => el("button", { type: "button", onclick: () => pick(v), attr: { "aria-pressed": String(v === now) } }, w)));
  const part = (name, ...kids) => el("div", { className: "part" }, el("h3", {}, name), kids);

  function newsForm() {
    const count = (n, most) => el("small", { className: "count" }, `${n} / ${most}`);
    const preview = el("div", { className: "preview" });
    const show = () => {
      const t = draft.title[draft.lang]?.trim() || draft.title.en?.trim(), b = draft.text[draft.lang]?.trim() || draft.text.en?.trim();
      fill(preview, el("div", { className: draft.gift ? "gift card" : "card" }, draft.gift ? el("div", { className: "crown", attr: { "aria-hidden": "true" } }, "♛") : null, el("h4", {}, t || "Title"), el("p", {}, b || (t ? "" : "Text")),
        draft.gift ? el("p", { className: "gold" }, `VIP, ${draft.gift} days`) : null, el("div", { className: "pair" }, el("span", { className: "fake" }, "Close"), draft.gift ? el("span", { className: "fake main" }, "Claim") : null)));
    };
    const field = (tag, key, most, words) => {
      const c = count((draft[key][draft.lang] ?? "").length, most);
      const f = el(tag, { value: draft[key][draft.lang] ?? "", maxLength: most, placeholder: words, attr: { "aria-label": words, dir: "auto" }, oninput: () => { draft[key][draft.lang] = f.value; c.textContent = `${f.value.length} / ${most}`; marks(); show(); } });
      return el("label", { className: "field" }, f, c);
    };
    const langs = el("div", { className: "langs" });
    const marks = () => langs.replaceChildren(...Object.entries(R.LANGS).map(([k, w]) => el("button", { type: "button", onclick: () => { draft.lang = k; newsForm(); }, attr: { "aria-pressed": String(draft.lang === k) } }, w, draft.title[k]?.trim() ? el("i", {}, " ✓") : null)));
    marks();
    show();
    const again = (f) => (v) => { f(v); newsForm(); };
    fill(formBox, el("h2", {}, "New message"), langs, field("input", "title", R.TITLE, "Title"), field("textarea", "text", R.TEXT, "Text"),
      draft.lang === "en" ? null : el("p", { className: "soft" }, "Left empty, players see the English words."),
      part("Who gets it", el("div", { className: "choice" }, button("Everybody", () => { draft.to = null; newsForm(); }, draft.to ? "" : "on"), button("One player", () => { draft.to ||= "pick"; newsForm(); }, draft.to ? "on" : "")),
        draft.to ? picker(draft.to === "pick" ? null : draft.to, again((p) => { draft.to = p ?? "pick"; })) : null),
      part("Gift", choice("Gift", [[0, "None"], [1, "VIP 1 day"], [3, "3 days"], [7, "7 days"], [30, "30 days"]], draft.gift, again((v) => { draft.gift = v; }))),
      part("Shown for", choice("Shown for", [[3, "3 days"], [7, "7 days"], [30, "30 days"], [90, "90 days"]], draft.days, again((v) => { draft.days = v; }))),
      part("In the game", preview),
      button("Send", async () => {
        if (draft.to === "pick") return say("Choose the player first.", true);
        const one = draft.to;
        let row;
        try { row = Object.values(R.message({ ...draft, to: one?.id }, db.now()))[0]; } catch (e) { return say(e.message, true); }
        const missing = Object.keys(R.LANGS).filter((k) => !row.title[k]).map((k) => R.LANGS[k]);
        if (!await ask("Send this message?", [row.title.en, `To: ${one ? one.name : "everybody"}`, one ? "ID: " + one.id : "", row.vip_days ? `Gift: VIP for ${row.vip_days} days` : "", missing.length ? `Without a translation: ${missing.join(", ")}` : ""].filter(Boolean), "Send")) return;
        if (await send(() => R.message({ ...draft, to: one?.id }, db.now()), "Sent. Players see it when they open the game.")) {
          Object.assign(draft, { title: {}, text: {}, lang: "en", gift: 0, to: null });
          if (tab === "news") newsForm();
        }
      }, "main wide"), el("p", { className: "soft" }, "Needs the version after 2.2.0. Everybody could read messages in the database, so write nothing private, also not to one player."));
  }

  function newsList() {
    const now = db.now(), who = names();
    const rows = Object.entries(data.news).filter(([, m]) => m && typeof m === "object").sort((a, b) => b[1].at - a[1].at);
    listBox.replaceChildren(el("h2", {}, "Sent"), ...(rows.length ? rows.map(([id, m]) => el("article", { className: m.until < now ? "over" : "" },
      el("div", {}, el("b", {}, m.title?.en ?? String(m.title ?? "")), el("p", {}, m.text?.en ?? ""), el("small", {}, [date(m.at), m.to ? "to " + (who.get(m.to)?.name ?? "one player") : "to everybody", m.vip_days ? `VIP ${m.vip_days} days` : "", m.until < now ? "over" : R.left(m.until, now)].filter(Boolean).join(" · "))),
      button("Remove", async () => {
        if (await ask("Remove this message?", [m.title?.en ?? "", m.vip_days ? "Who has claimed the gift keeps it." : "Nobody sees it any more."], "Remove")) await send(() => R.removeMessage(id), "Removed.");
      }, "small"))) : [el("p", { className: "soft" }, "Nothing sent yet.")]));
  }

  function vipForm() {
    const again = (f) => (v) => { f(v); vipForm(); };
    const all = [[1, "1 day"], [3, "3 days"], [7, "1 week"], [30, "30 days"], [90, "90 days"], [0, "For good"]];
    const free = el("input", { type: "number", min: 1, max: 3650, value: vip.days || "", attr: { "aria-label": "Days" }, onchange: () => { vip.days = Math.min(Math.max(Math.round(Number(free.value)) || 1, 1), 3650); vipForm(); } });
    const has = vip.who && own(data.grants, vip.who.id), end = vip.who && own(data.until, vip.who.id);
    fill(formBox, el("h2", {}, "Give VIP"), part("Player", picker(vip.who, again((p) => { vip.who = p; if (p) vip.typed = ""; }))),
      has ? el("p", { className: "gold" }, end ? `Has VIP, ${R.left(end, db.now())}. The new time starts now and replaces it.` : "Has VIP without an end. The new time replaces it.") : null,
      part("How long", choice("How long", all, vip.days, again((v) => { vip.days = v; })), el("label", { className: "days" }, "or", free, "days")),
      el("label", { className: "tick" }, el("input", { type: "checkbox", checked: vip.tell, onchange: (e) => { vip.tell = e.target.checked; } }), "Tell the player behind the bell"),
      button("Give VIP", async () => {
        const p = vip.who, days = vip.days;
        if (!p) return say("Choose the player first.", true);
        const long = days ? `${days} ${days === 1 ? "day" : "days"}` : "for good";
        if (!await ask(`VIP for ${p.name}?`, [`How long: ${long}`, ...line(p).slice(1).map((n) => n.textContent), "ID: " + p.id, twins(p) > 1 ? `Careful: ${twins(p)} players have this name.` : ""].filter(Boolean), "Give VIP")) return;
        if (await send(() => ({ ...R.giveVip(p.id, days, db.now()), ...(vip.tell ? R.vipNews(p.id, days, db.now()) : {}) }), `${p.name} has VIP now (${long}).`)) {
          vip.who = null;
          if (tab === "vip") vipForm();
        }
      }, "main wide"), el("p", { className: "soft" }, "Works with the version in the store too. The effects start when the player opens the game the next time."));
  }

  function vipList() {
    const now = db.now(), who = names(), won = new Set((data.week?.last?.top ?? []).map((w) => w?.id));
    const rows = Object.keys(data.grants).filter((id) => data.grants[id] === true).sort((a, b) => (own(data.until, a) ?? 8e15) - (own(data.until, b) ?? 8e15));
    listBox.replaceChildren(el("h2", {}, "VIP as a gift"), ...(rows.length ? rows.map((id) => {
      const p = who.get(id), name = p?.name ?? "Player …" + id.slice(-5);
      return el("article", {}, el("div", {}, el("b", {}, name), el("small", {}, [p?.country, own(data.until, id) ? R.left(own(data.until, id), now) : won.has(id) ? "prize of the week, until Monday" : "without an end", "…" + id.slice(-5)].filter(Boolean).join(" · "))),
        button("Take away", async () => {
          if (await ask(`Take VIP away from ${name}?`, ["A paid subscription is not touched."], "Take away")) await send(() => R.takeVip(id), `${name} has no gift of VIP any more.`);
        }, "small"));
    }) : [el("p", { className: "soft" }, "Nobody.")]), el("p", { className: "soft" }, "Paying subscribers are not in this list."));
  }
}
