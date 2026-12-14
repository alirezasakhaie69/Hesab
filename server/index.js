const path = require("path");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const QRCode = require("qrcode");
const { TOTP, Secret } = require("otpauth");
const { db, getSetting, setSetting } = require("./db");
const { statement, pairKey, roundMoney } = require("./ledger");
const { sendText, sendPdf } = require("./bots");
const { buildStatementPdf } = require("./pdf");
const { formatIso } = require("./jalali");

const PORT = Number(process.env.PORT || 3434);
const app = express();
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);

class SqliteSessionStore extends session.Store {
  get(sid, cb) {
    try {
      const row = db.prepare("SELECT sess, expire FROM sessions WHERE sid = ?").get(sid);
      if (!row || row.expire < Date.now()) return cb(null, null);
      cb(null, JSON.parse(row.sess));
    } catch (err) {
      cb(err);
    }
  }
  set(sid, sess, cb) {
    try {
      const expire = Date.now() + (sess.cookie?.originalMaxAge || 1000 * 60 * 60 * 3);
      db.prepare(
        "INSERT INTO sessions (sid, sess, expire) VALUES (?, ?, ?) ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expire = excluded.expire"
      ).run(sid, JSON.stringify(sess), expire);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }
  destroy(sid, cb) {
    try {
      db.prepare("DELETE FROM sessions WHERE sid = ?").run(sid);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }
}

app.use(express.json({ limit: "1mb" }));
app.use(
  session({
    store: new SqliteSessionStore(),
    secret: process.env.SESSION_SECRET || "dev-only-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.TRUST_PROXY === "1" ? "auto" : false,
      maxAge: 1000 * 60 * 60 * 3,
    },
  })
);
app.use(express.static(path.join(__dirname, "..", "public")));

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    baleId: row.bale_id,
    telegramId: row.telegram_id,
    enabled: !!row.enabled,
    totpEnabled: !!row.totp_enabled,
  };
}

function requireUser(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: "Login required" });
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.session.userId);
  if (!user || !user.enabled) {
    req.session.destroy(() => {});
    return res.status(401).json({ error: "Login required" });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admin only" });
  next();
}

function totpFor(user) {
  return new TOTP({
    issuer: "Hesab",
    label: user.username,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: Secret.fromBase32(user.totp_secret),
  });
}

function verifyTotp(user, token) {
  if (!user.totp_enabled || !user.totp_secret) return false;
  const delta = totpFor(user).validate({ token: String(token || "").replace(/\s/g, ""), window: 1 });
  return delta !== null;
}

function cleanId(value) {
  return String(value || "").trim().slice(0, 64);
}

function cleanText(value, max) {
  return String(value || "").trim().slice(0, max);
}

app.post("/api/login", (req, res) => {
  const username = cleanText(req.body.username, 64);
  const password = String(req.body.password || "");
  const code = String(req.body.code || "");
  const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
  if (!user || !user.enabled || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Invalid username or password" });
  }
  if (user.totp_enabled) {
    if (!verifyTotp(user, code)) return res.status(401).json({ error: "Invalid authenticator code" });
  }
  req.session.userId = user.id;
  res.json({ user: publicUser(user), mustSetupTotp: false });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/me", requireUser, (req, res) => {
  res.json({ user: publicUser(req.user), mustSetupTotp: false });
});

app.post("/api/totp/start", requireUser, async (req, res) => {
  const secret = new Secret({ size: 20 });
  req.session.pendingTotp = secret.base32;
  const totp = new TOTP({
    issuer: "Hesab",
    label: req.user.username,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });
  const otpauth = totp.toString();
  const qr = await QRCode.toDataURL(otpauth);
  res.json({ qr, secret: secret.base32, otpauth });
});

app.post("/api/totp/confirm", requireUser, (req, res) => {
  const pending = req.session.pendingTotp;
  if (!pending) return res.status(400).json({ error: "Start setup first" });
  const fake = { username: req.user.username, totp_secret: pending, totp_enabled: 1 };
  if (!verifyTotp(fake, req.body.code)) return res.status(400).json({ error: "Invalid authenticator code" });
  db.prepare("UPDATE users SET totp_secret = ?, totp_enabled = 1 WHERE id = ?").run(pending, req.user.id);
  delete req.session.pendingTotp;
  res.json({ ok: true });
});

app.post("/api/totp/disable", requireUser, (req, res) => {
  if (!req.user.totp_enabled) return res.json({ ok: true });
  if (!verifyTotp(req.user, req.body.code)) return res.status(400).json({ error: "Invalid authenticator code" });
  db.prepare("UPDATE users SET totp_secret = '', totp_enabled = 0 WHERE id = ?").run(req.user.id);
  res.json({ ok: true });
});

app.get("/api/people", requireUser, (req, res) => {
  const rows = db.prepare("SELECT * FROM people WHERE active = 1 ORDER BY name COLLATE NOCASE").all();
  res.json({
    people: rows.map((p) => ({
      id: p.id,
      name: p.name,
      baleId: p.bale_id,
      telegramId: p.telegram_id,
    })),
  });
});

app.post("/api/people", requireUser, requireAdmin, (req, res) => {
  const name = cleanText(req.body.name, 120);
  if (!name) return res.status(400).json({ error: "Name is required" });
  try {
    const info = db
      .prepare("INSERT INTO people (name, bale_id, telegram_id) VALUES (?, ?, ?)")
      .run(name, cleanId(req.body.baleId), cleanId(req.body.telegramId));
    res.json({ id: info.lastInsertRowid });
  } catch (err) {
    res.status(400).json({ error: "That person already exists" });
  }
});

app.delete("/api/people/:id", requireUser, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const used = db
    .prepare("SELECT COUNT(*) AS c FROM entries WHERE debtor_id = ? OR creditor_id = ?")
    .get(id, id).c;
  if (used) {
    db.prepare("UPDATE people SET active = 0 WHERE id = ?").run(id);
    return res.json({ ok: true, archived: true });
  }
  db.prepare("DELETE FROM people WHERE id = ?").run(id);
  res.json({ ok: true, archived: false });
});

app.patch("/api/people/:id", requireUser, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const name = cleanText(req.body.name, 120);
  if (!name) return res.status(400).json({ error: "Name is required" });
  const row = db.prepare("SELECT id FROM people WHERE id = ? AND active = 1").get(id);
  if (!row) return res.status(404).json({ error: "Person not found" });
  try {
    db.prepare("UPDATE people SET name = ?, bale_id = ?, telegram_id = ? WHERE id = ?")
      .run(name, cleanId(req.body.baleId), cleanId(req.body.telegramId), id);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: "That person already exists" });
  }
});

app.get("/api/entries", requireUser, (req, res) => {
  const rows = db
    .prepare(
      `SELECT e.*, d.name AS debtor_name, c.name AS creditor_name
       FROM entries e
       JOIN people d ON d.id = e.debtor_id
       JOIN people c ON c.id = e.creditor_id
       ORDER BY e.id ASC`
    )
    .all();
  res.json({ entries: rows });
});

app.post("/api/entries", requireUser, (req, res) => {
  const itemName = cleanText(req.body.itemName, 200);
  const amount = roundMoney(req.body.amount);
  const debtorId = Number(req.body.debtorId);
  const creditorId = Number(req.body.creditorId);
  const description = cleanText(req.body.description, 500);
  const createdOn = String(req.body.createdOn || "");
  if (createdOn && !/^\d{4}-\d{2}-\d{2}$/.test(createdOn)) {
    return res.status(400).json({ error: "Invalid date" });
  }
  if (!itemName || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: "Item name and a positive amount are required" });
  }
  if (!debtorId || !creditorId || debtorId === creditorId) {
    return res.status(400).json({ error: "Choose two different people" });
  }
  const debtor = db.prepare("SELECT id FROM people WHERE id = ? AND active = 1").get(debtorId);
  const creditor = db.prepare("SELECT id FROM people WHERE id = ? AND active = 1").get(creditorId);
  if (!debtor || !creditor) return res.status(400).json({ error: "Person not found" });
  const info = db
    .prepare(
      `INSERT INTO entries (item_name, amount, debtor_id, creditor_id, description, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))`
    )
    .run(itemName, amount, debtorId, creditorId, description, req.user.id, createdOn ? createdOn + " 12:00:00" : null);
  res.json({ id: info.lastInsertRowid });
});

function entryPayload(body) {
  const itemName = cleanText(body.itemName, 200);
  const amount = roundMoney(body.amount);
  const debtorId = Number(body.debtorId);
  const creditorId = Number(body.creditorId);
  const description = cleanText(body.description, 500);
  const createdOn = String(body.createdOn || "");
  if (createdOn && !/^\d{4}-\d{2}-\d{2}$/.test(createdOn)) return { error: "Invalid date" };
  if (!itemName || !Number.isFinite(amount) || amount <= 0) return { error: "Item name and a positive amount are required" };
  if (!debtorId || !creditorId || debtorId === creditorId) return { error: "Choose two different people" };
  const debtor = db.prepare("SELECT id FROM people WHERE id = ? AND active = 1").get(debtorId);
  const creditor = db.prepare("SELECT id FROM people WHERE id = ? AND active = 1").get(creditorId);
  if (!debtor || !creditor) return { error: "Person not found" };
  return { itemName, amount, debtorId, creditorId, description, createdOn };
}

app.patch("/api/entries/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare("SELECT id FROM entries WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Entry not found" });
  const data = entryPayload(req.body);
  if (data.error) return res.status(400).json({ error: data.error });
  db.prepare(
    `UPDATE entries SET item_name = ?, amount = ?, debtor_id = ?, creditor_id = ?, description = ?,
      created_at = COALESCE(?, created_at) WHERE id = ?`
  ).run(
    data.itemName,
    data.amount,
    data.debtorId,
    data.creditorId,
    data.description,
    data.createdOn ? data.createdOn + " 12:00:00" : null,
    id
  );
  res.json({ ok: true });
});

app.delete("/api/entries/:id", requireUser, (req, res) => {
  const info = db.prepare("DELETE FROM entries WHERE id = ?").run(Number(req.params.id));
  if (!info.changes) return res.status(404).json({ error: "Entry not found" });
  res.json({ ok: true });
});

app.get("/api/statement", requireUser, (req, res) => {
  const p1 = Number(req.query.person1);
  const p2 = Number(req.query.person2);
  if (!p1 || !p2 || p1 === p2) return res.status(400).json({ error: "Choose two different people" });
  const data = statement(p1, p2);
  if (!data) return res.status(404).json({ error: "Person not found" });
  res.json(data);
});

app.get("/api/settlements", requireUser, (req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, a.name AS p1_name, b.name AS p2_name, o.name AS owes_name
       FROM settlements s
       JOIN people a ON a.id = s.p1_id
       JOIN people b ON b.id = s.p2_id
       LEFT JOIN people o ON o.id = s.owes_id
       ORDER BY s.id DESC`
    )
    .all();
  res.json({ settlements: rows });
});

app.post("/api/settlements", requireUser, (req, res) => {
  const p1 = Number(req.body.person1);
  const p2 = Number(req.body.person2);
  const settledOn = String(req.body.settledOn || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(settledOn)) return res.status(400).json({ error: "Pick a settlement date" });
  if (!p1 || !p2 || p1 === p2) return res.status(400).json({ error: "Choose two different people" });
  const cutoff = `${settledOn} 23:59:59`;
  const data = statement(p1, p2, cutoff);
  if (!data) return res.status(404).json({ error: "Person not found" });
  if (data.tooEarly) return res.status(400).json({ error: "Settlement date must be after the previous settlement" });
  const { low, high } = pairKey(p1, p2);
  const t = data.totals;
  db.prepare(
    `INSERT INTO settlements (
      person_low, person_high, settled_on, cutoff_at, note,
      p1_id, p2_id, p1_debt, p1_credit, net_for_p1, owes_id, owes_amount, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    low,
    high,
    settledOn,
    cutoff,
    cleanText(req.body.note, 300),
    p1,
    p2,
    t.p1Debt,
    t.p1Credit,
    t.netForP1,
    t.owesId,
    t.owesAmount,
    req.user.id
  );
  res.json({ ok: true });
});

function moneyText(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n ?? "");
  return num.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function messageText(data, lang) {
  const p1 = data.person1.name;
  const p2 = data.person2.name;
  const from = data.from ? formatIso(`${data.from}T12:00:00`, lang) : lang === "fa" ? "ابتدا" : "the beginning";
  const to = formatIso(new Date().toISOString(), lang);
  const debt = moneyText(data.totals.p1Debt);
  const credit = moneyText(data.totals.p1Credit);
  const net = data.totals.netForP1;
  const abs = moneyText(Math.abs(net));
  if (lang === "fa") {
    const balance =
      net < 0
        ? `"${p1}" مبلغ ${abs} تومان به "${p2}" بدهکار است`
        : net > 0
          ? `"${p2}" مبلغ ${abs} تومان به "${p1}" بدهکار است`
          : `حساب ${p1} و ${p2} صفر است`;
    return [
      `از ${from} تا ${to}`,
      `جمع بدهکاری ${p1}: ${debt} تومان`,
      `جمع بستانکاری ${p1}: ${credit} تومان`,
      balance,
    ].join("\n");
  }
  const balance =
    net < 0
      ? `"${p1}" owes ${abs} tomans to "${p2}"`
      : net > 0
        ? `"${p2}" owes ${abs} tomans to "${p1}"`
        : `${p1} and ${p2} are settled`;
  return [
    `From ${from} to ${to}`,
    `${p1} total debt: ${debt} tomans`,
    `${p1} total credit: ${credit} tomans`,
    balance,
  ].join("\n");
}

function summaryMessage(data, lang) {
  const p1 = data.person1.name;
  const p2 = data.person2.name;
  const rtl = lang === "fa" ? "\u200F" : "";
  const title = lang === "fa"
    ? `${rtl}خلاصه حساب "${p1}" و "${p2}"`
    : `Account summary "${p1}" and "${p2}"`;
  const rule = `${rtl}----------------------------`;
  const body = messageText(data, lang).split("\n").map((line) => rtl + line).join("\n");
  return `${title}\n${rule}\n${body}`;
}

function recipientIds(data, user, field) {
  const ids = [data.person1[field], data.person2[field], user[field]]
    .map((v) => String(v || "").trim())
    .filter(Boolean);
  return [...new Set(ids)];
}

app.post("/api/send-summary", requireUser, async (req, res) => {
  const channel = req.body.channel === "bale" ? "bale" : req.body.channel === "telegram" ? "telegram" : "";
  if (!channel) return res.status(400).json({ error: "Choose Bale or Telegram" });
  const tokenKey = channel === "bale" ? "bale_bot_token" : "telegram_bot_token";
  const token = getSetting(tokenKey);
  if (!token) return res.status(400).json({ error: "Set the bot token in Settings first" });
  const data = statement(Number(req.body.person1), Number(req.body.person2));
  if (!data) return res.status(404).json({ error: "Person not found" });
  const field = channel === "bale" ? "bale_id" : "telegram_id";
  const ids = recipientIds(data, req.user, field);
  if (!ids.length) return res.status(400).json({ error: "No chat id is saved for this channel" });
  const text = summaryMessage(data, req.body.lang === "en" ? "en" : "fa");
  const errors = [];
  for (const id of ids) {
    try {
      await sendText(channel, token, id, text);
    } catch (err) {
      errors.push(`${id}: ${err.message}`);
    }
  }
  if (errors.length === ids.length) return res.status(502).json({ error: errors.join(" | ") });
  res.json({ ok: true, sent: ids.length - errors.length, errors });
});

app.post("/api/send-pdf", requireUser, async (req, res) => {
  const channel = req.body.channel === "bale" ? "bale" : req.body.channel === "telegram" ? "telegram" : "";
  if (!channel) return res.status(400).json({ error: "Choose Bale or Telegram" });
  const token = getSetting(channel === "bale" ? "bale_bot_token" : "telegram_bot_token");
  if (!token) return res.status(400).json({ error: "Set the bot token in Settings first" });
  const lang = req.body.lang === "en" ? "en" : "fa";
  const data = statement(Number(req.body.person1), Number(req.body.person2));
  if (!data) return res.status(404).json({ error: "Person not found" });
  const field = channel === "bale" ? "bale_id" : "telegram_id";
  const ids = recipientIds(data, req.user, field);
  if (!ids.length) return res.status(400).json({ error: "No chat id is saved for this channel" });
  const text = summaryMessage(data, lang);
  const headers = lang === "fa"
    ? ["ردیف", "نام مورد", "مبلغ", "بدهکار", "بستانکار", "توضیح", "تاریخ"]
    : ["Row", "Item", "Amount", "Debtor", "Creditor", "Description", "Date"];
  const pdf = await buildStatementPdf({
    title: lang === "fa" ? "صورتحساب تفصیلی" : "Detailed account statement",
    lines: text.split("\n"),
    headers,
    rtl: lang === "fa",
    rows: data.rows.map((r, i) => ({
      n: i + 1,
      item: r.item_name,
      amount: Number(r.amount).toLocaleString("en-US", { maximumFractionDigits: 2 }),
      debtor: r.debtor_name,
      creditor: r.creditor_name,
      description: r.description || "-",
      date: formatIso(r.created_at.replace(" ", "T") + "Z", lang),
    })),
  });
  const errors = [];
  for (const id of ids) {
    try {
      await sendPdf(channel, token, id, "statement.pdf", pdf, text.slice(0, 1000));
    } catch (err) {
      errors.push(`${id}: ${err.message}`);
    }
  }
  if (errors.length === ids.length) return res.status(502).json({ error: errors.join(" | ") });
  res.json({ ok: true, sent: ids.length - errors.length, errors });
});

app.get("/api/users", requireUser, requireAdmin, (req, res) => {
  const rows = db.prepare("SELECT * FROM users ORDER BY id").all();
  res.json({ users: rows.map(publicUser) });
});

app.post("/api/users", requireUser, requireAdmin, (req, res) => {
  const username = cleanText(req.body.username, 64);
  const password = String(req.body.password || "");
  const role = req.body.role === "admin" ? "admin" : "user";
  if (!/^[A-Za-z0-9._-]{3,64}$/.test(username)) {
    return res.status(400).json({ error: "Username: 3-64 letters, numbers, dot, dash or underscore" });
  }
  if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
  try {
    const info = db
      .prepare(
        `INSERT INTO users (username, password_hash, role, bale_id, telegram_id, enabled)
         VALUES (?, ?, ?, ?, ?, 1)`
      )
      .run(username, bcrypt.hashSync(password, 10), role, cleanId(req.body.baleId), cleanId(req.body.telegramId));
    res.json({ id: info.lastInsertRowid });
  } catch (err) {
    res.status(400).json({ error: "That username already exists" });
  }
});

app.patch("/api/users/:id", requireUser, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!user) return res.status(404).json({ error: "User not found" });
  if (req.body.password) {
    const password = String(req.body.password);
    if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
    db.prepare(
      "UPDATE users SET password_hash = ?, totp_secret = '', totp_enabled = 0 WHERE id = ?"
    ).run(bcrypt.hashSync(password, 10), id);
  }
  if (req.body.enabled !== undefined) {
    if (id === req.user.id && !req.body.enabled) return res.status(400).json({ error: "You cannot disable yourself" });
    db.prepare("UPDATE users SET enabled = ? WHERE id = ?").run(req.body.enabled ? 1 : 0, id);
  }
  if (req.body.baleId !== undefined || req.body.telegramId !== undefined) {
    db.prepare("UPDATE users SET bale_id = ?, telegram_id = ? WHERE id = ?").run(
      req.body.baleId !== undefined ? cleanId(req.body.baleId) : user.bale_id,
      req.body.telegramId !== undefined ? cleanId(req.body.telegramId) : user.telegram_id,
      id
    );
  }
  res.json({ ok: true });
});

app.delete("/api/users/:id", requireUser, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: "You cannot delete yourself" });
  db.prepare("DELETE FROM users WHERE id = ?").run(id);
  res.json({ ok: true });
});

app.get("/api/settings", requireUser, requireAdmin, (req, res) => {
  res.json({
    telegramBotToken: getSetting("telegram_bot_token"),
    baleBotToken: getSetting("bale_bot_token"),
  });
});

app.put("/api/settings", requireUser, requireAdmin, (req, res) => {
  setSetting("telegram_bot_token", String(req.body.telegramBotToken || "").trim());
  setSetting("bale_bot_token", String(req.body.baleBotToken || "").trim());
  res.json({ ok: true });
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Hesab listening on ${PORT}`);
});

