// Adatréteg: valódi Supabase RPC hívások, vagy demó mód localStorage-ban (ugyanazzal a logikával).
(function () {
  const cfg = window.KALENDAR_CONFIG || {};
  const DEMO = !cfg.SUPABASE_URL || !cfg.SUPABASE_KEY || new URLSearchParams(location.search).has("demo");

  // ---------- Valódi backend ----------
  async function rpc(fn, args) {
    const headers = { "Content-Type": "application/json", apikey: cfg.SUPABASE_KEY };
    if (cfg.SUPABASE_KEY.startsWith("eyJ")) headers.Authorization = "Bearer " + cfg.SUPABASE_KEY;
    const res = await fetch(cfg.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers,
      body: JSON.stringify(args || {}),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error((data && data.message) || "HTTP " + res.status);
    return data;
  }

  // Több példány ugyanazon a domainen: mindegyik a saját kulcsaival tárol a böngészőben.
  const NS = cfg.STORAGE_PREFIX || "kalendar";

  // ---------- Demó backend ----------
  const KEY = NS + "-demo-db";
  const load = () => {
    const db = JSON.parse(localStorage.getItem(KEY) || '{"people":[],"gifts":{},"opens":{}}');
    db.music = db.music || {};
    db.reactions = db.reactions || {};
    return db;
  };
  const store = (db) => localStorage.setItem(KEY, JSON.stringify(db));
  const YEAR = 2026;
  function today() {
    const o = new URLSearchParams(location.search).get("date");
    if (o && /^\d{4}-\d{2}-\d{2}$/.test(o)) return o;
    return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Budapest" }).format(new Date());
  }
  const unlocked = (d) => today() >= `${YEAR}-12-${String(d).padStart(2, "0")}`;
  function auth(db, id, pin) {
    const p = db.people.find((x) => x.id === id);
    if (!p) throw new Error("NO_PERSON");
    if (p.pin == null) throw new Error("NO_PIN");
    if (p.pin !== pin) throw new Error("BAD_PIN");
    return p;
  }
  const gift = (db, giverId, d) => db.gifts[giverId + ":" + d];
  const giverOf = (db, p) => db.people.find((x) => x.recipient_id === p.id);

  const demo = {
    list_people() {
      return load().people.map((p) => ({ id: p.id, name: p.name, has_pin: p.pin != null }));
    },
    setup({ p_names }) {
      const db = load();
      if (db.people.length) throw new Error("ALREADY_SETUP");
      const names = p_names.map((n) => n.trim()).filter(Boolean);
      if (names.length < 2) throw new Error("NEED_2_NAMES");
      if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw new Error("DUPLICATE_NAME");
      db.people = names.map((name, i) => ({ id: i + 1, name, pin: null, recipient_id: null, drawn: false }));
      store(db);
    },
    login({ p_id, p_pin }) {
      const db = load();
      let p = db.people.find((x) => x.id === p_id);
      if (!p) throw new Error("NO_PERSON");
      if (p.pin == null) {
        if (!/^[0-9]{4,8}$/.test(p_pin)) throw new Error("PIN_FORMAT");
        p.pin = p_pin;
        store(db);
      } else auth(db, p_id, p_pin);
      const r = p.drawn ? db.people.find((x) => x.id === p.recipient_id).name : null;
      return { id: p.id, name: p.name, drawn: p.drawn, recipient: r, today: today(), year: YEAR };
    },
    draw({ p_id, p_pin }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (db.people.some((x) => x.recipient_id == null)) {
        const ids = db.people.map((x) => x.id).sort(() => Math.random() - 0.5);
        ids.forEach((id, i) => (db.people.find((x) => x.id === id).recipient_id = ids[(i + 1) % ids.length]));
      }
      p.drawn = true;
      store(db);
      return { recipient: db.people.find((x) => x.id === p.recipient_id).name };
    },
    my_calendar({ p_id, p_pin }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      const g = giverOf(db, p);
      return {
        today: today(),
        days: Array.from({ length: 24 }, (_, i) => {
          const d = i + 1;
          const has = !!(g && (gift(db, g.id, d) || db.music[g.id + ":" + d]));
          const opened = !!db.opens[p.id + ":" + d];
          return { day: d, date_reached: unlocked(d), has_gift: has, unlocked: unlocked(d) && (has || opened), opened };
        }),
      };
    },
    open_day({ p_id, p_pin, p_day }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (!unlocked(p_day)) throw new Error("LOCKED");
      const g = giverOf(db, p);
      const x = (g && gift(db, g.id, p_day)) || {};
      if (!db.opens[p.id + ":" + p_day] && !x.body && !x.image && !(g && db.music[g.id + ":" + p_day])) throw new Error("EMPTY");
      db.opens[p.id + ":" + p_day] = true;
      store(db);
      return { day: p_day, body: x.body || null, image: x.image || null };
    },
    given_list({ p_id, p_pin }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (!p.drawn) throw new Error("NOT_DRAWN");
      return Array.from({ length: 24 }, (_, i) => {
        const x = gift(db, p.id, i + 1) || {};
        return { day: i + 1, locked: !!db.opens[p.recipient_id + ":" + (i + 1)], has_text: !!x.body, has_image: !!x.image };
      });
    },
    given_day({ p_id, p_pin, p_day }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      const x = gift(db, p.id, p_day) || {};
      return { day: p_day, body: x.body || null, image: x.image || null, locked: !!db.opens[p.recipient_id + ":" + p_day] };
    },
    save_gift({ p_id, p_pin, p_day, p_body, p_image }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (!p.drawn) throw new Error("NOT_DRAWN");
      if (db.opens[p.recipient_id + ":" + p_day]) throw new Error("ALREADY_OPEN");
      const k = p.id + ":" + p_day;
      if (!(p_body || "").trim() && !p_image) delete db.gifts[k];
      else db.gifts[k] = { body: p_body, image: p_image };
      try {
        store(db);
      } catch (e) {
        throw new Error("Demó módban betelt a böngésző tárhelye – próbálj kisebb képet.");
      }
    },
    // ---- kétszemélyes extrák (ketten/extra.sql megfelelője) ----
    react({ p_id, p_pin, p_day, p_emoji, p_reply }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (!db.opens[p.id + ":" + p_day]) throw new Error("NOT_OPENED");
      const k = p.id + ":" + p_day;
      if (!p_emoji && !(p_reply || "").trim()) delete db.reactions[k];
      else db.reactions[k] = { emoji: p_emoji || null, reply: (p_reply || "").trim() || null };
      store(db);
    },
    save_music({ p_id, p_pin, p_day, p_url }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (!p.drawn) throw new Error("NOT_DRAWN");
      if (db.opens[p.recipient_id + ":" + p_day]) throw new Error("ALREADY_OPEN");
      const k = p.id + ":" + p_day;
      const u = (p_url || "").trim();
      if (!u) delete db.music[k];
      else if (!/^https:\/\/(open\.spotify\.com|(www\.|m\.|music\.)?youtube\.com|youtu\.be)\/[^\s<>"]{1,280}$/.test(u)) throw new Error("BAD_MUSIC");
      else db.music[k] = u;
      store(db);
    },
    extras_given({ p_id, p_pin }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (!p.drawn) throw new Error("NOT_DRAWN");
      return Array.from({ length: 24 }, (_, i) => {
        const r = db.reactions[p.recipient_id + ":" + (i + 1)] || {};
        return { day: i + 1, music: db.music[p.id + ":" + (i + 1)] || null, emoji: r.emoji || null, reply: r.reply || null };
      });
    },
    extras_day({ p_id, p_pin, p_day }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      if (!db.opens[p.id + ":" + p_day]) throw new Error("NOT_OPENED");
      const g = giverOf(db, p);
      const r = db.reactions[p.id + ":" + p_day] || {};
      return { day: p_day, music: (g && db.music[g.id + ":" + p_day]) || null, emoji: r.emoji || null, reply: r.reply || null };
    },
    memories({ p_id, p_pin }) {
      const db = load();
      const p = auth(db, p_id, p_pin);
      const g = giverOf(db, p);
      const side = (giverId, recipientId, d) => {
        const x = gift(db, giverId, d) || {};
        const r = db.reactions[recipientId + ":" + d] || {};
        return { body: x.body || null, image: x.image || null, music: db.music[giverId + ":" + d] || null, emoji: r.emoji || null, reply: r.reply || null };
      };
      const out = [];
      for (let d = 1; d <= 24; d++) {
        const rec = db.opens[p.id + ":" + d] && g ? side(g.id, p.id, d) : null;
        const giv = p.recipient_id && db.opens[p.recipient_id + ":" + d] ? side(p.id, p.recipient_id, d) : null;
        if (rec || giv) out.push({ day: d, received: rec, given: giv });
      }
      return out;
    },
  };

  // ---------- Családi (egyirányú) naptár: 1 = aki tölti, 2 = akik nézik (family.sql) ----------
  const FAM = cfg.FAMILY || null;
  const famDemo = {
    list_people() {
      const db = load();
      db.pins = db.pins || {};
      return [1, 2].map((id) => ({ id, has_pin: db.pins[id] != null }));
    },
    login({ p_id, p_pin }) {
      const db = load();
      db.pins = db.pins || {};
      if (![1, 2].includes(p_id)) throw new Error("NO_PERSON");
      // demóban az első link "beállítja" a kulcsot (élesben ezt az SQL teszi)
      if (db.pins[p_id] == null) {
        db.pins[p_id] = p_pin;
        store(db);
      } else if (db.pins[p_id] !== p_pin) throw new Error("BAD_PIN");
      return { id: p_id, today: today(), year: YEAR };
    },
  };
  function famAuth(db, id, pin, role) {
    const pins = db.pins || {};
    if (![1, 2].includes(id)) throw new Error("NO_PERSON");
    if (pins[id] == null) throw new Error("NO_PIN");
    if (pins[id] !== pin) throw new Error("BAD_PIN");
    if (id !== role) throw new Error("FORBIDDEN");
  }
  Object.assign(famDemo, {
    my_calendar({ p_id, p_pin }) {
      const db = load();
      famAuth(db, p_id, p_pin, 2);
      return {
        today: today(),
        days: Array.from({ length: 24 }, (_, i) => {
          const d = i + 1, has = !!db.gifts[d], opened = !!db.opens[d];
          return { day: d, date_reached: unlocked(d), has_gift: has, unlocked: unlocked(d) && (has || opened), opened };
        }),
      };
    },
    open_day({ p_id, p_pin, p_day }) {
      const db = load();
      famAuth(db, p_id, p_pin, 2);
      if (!unlocked(p_day)) throw new Error("LOCKED");
      const x = db.gifts[p_day] || {};
      if (!db.opens[p_day] && !x.body && !x.image) throw new Error("EMPTY");
      db.opens[p_day] = true;
      store(db);
      return { day: p_day, body: x.body || null, image: x.image || null };
    },
    given_list({ p_id, p_pin }) {
      const db = load();
      famAuth(db, p_id, p_pin, 1);
      return Array.from({ length: 24 }, (_, i) => {
        const x = db.gifts[i + 1] || {};
        return { day: i + 1, locked: !!db.opens[i + 1], has_text: !!x.body, has_image: !!x.image };
      });
    },
    given_day({ p_id, p_pin, p_day }) {
      const db = load();
      famAuth(db, p_id, p_pin, 1);
      const x = db.gifts[p_day] || {};
      return { day: p_day, body: x.body || null, image: x.image || null, locked: !!db.opens[p_day] };
    },
    save_gift({ p_id, p_pin, p_day, p_body, p_image }) {
      const db = load();
      famAuth(db, p_id, p_pin, 1);
      if (db.opens[p_day]) throw new Error("ALREADY_OPEN");
      if (!(p_body || "").trim() && !p_image) delete db.gifts[p_day];
      else db.gifts[p_day] = { body: p_body, image: p_image };
      try {
        store(db);
      } catch (e) {
        throw new Error("Demó módban betelt a böngésző tárhelye – próbálj kisebb képet.");
      }
    },
  });

  async function famCall(fn, args) {
    const names = { 1: FAM.editor, 2: FAM.viewer };
    let res;
    if (DEMO) {
      await new Promise((r) => setTimeout(r, 120));
      res = famDemo[fn](args || {});
    } else {
      res = await rpc("fam_" + fn, { p_cal: FAM.cal, ...(args || {}) });
    }
    if (fn === "list_people") return res.map((p) => ({ ...p, name: names[p.id] }));
    if (fn === "login") return { ...res, name: names[res.id], drawn: true, recipient: res.id === 1 ? FAM.viewer : null, role: res.id === 1 ? "editor" : "viewer" };
    return res;
  }

  async function call(fn, args) {
    if (FAM) return famCall(fn, args);
    if (DEMO) {
      await new Promise((r) => setTimeout(r, 120));
      return demo[fn](args || {});
    }
    return rpc(fn, args);
  }

  window.KalendarAPI = { DEMO, NS, call, resetDemo: () => localStorage.removeItem(KEY) };
})();
