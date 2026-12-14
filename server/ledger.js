const { db } = require("./db");

function pairKey(a, b) {
  const x = Number(a);
  const y = Number(b);
  return { low: Math.min(x, y), high: Math.max(x, y) };
}

function getPerson(id) {
  return db.prepare("SELECT * FROM people WHERE id = ?").get(id);
}

function lastSettlement(a, b) {
  const { low, high } = pairKey(a, b);
  return db
    .prepare(
      `SELECT * FROM settlements
       WHERE person_low = ? AND person_high = ?
       ORDER BY cutoff_at DESC, id DESC LIMIT 1`
    )
    .get(low, high);
}

function entriesBetween(p1, p2, afterIso, untilIso) {
  const params = [p1, p2, p2, p1];
  let sql = `
    SELECT e.*, d.name AS debtor_name, c.name AS creditor_name
    FROM entries e
    JOIN people d ON d.id = e.debtor_id
    JOIN people c ON c.id = e.creditor_id
    WHERE ((e.debtor_id = ? AND e.creditor_id = ?) OR (e.debtor_id = ? AND e.creditor_id = ?))
  `;
  if (afterIso) {
    sql += " AND e.created_at > ?";
    params.push(afterIso);
  }
  if (untilIso) {
    sql += " AND e.created_at <= ?";
    params.push(untilIso);
  }
  sql += " ORDER BY e.created_at ASC, e.id ASC";
  return db.prepare(sql).all(...params);
}

function summarize(p1, p2, rows) {
  let p1Debt = 0;
  let p1Credit = 0;
  for (const row of rows) {
    if (row.debtor_id === p1 && row.creditor_id === p2) p1Debt += row.amount;
    if (row.debtor_id === p2 && row.creditor_id === p1) p1Credit += row.amount;
  }
  p1Debt = roundMoney(p1Debt);
  p1Credit = roundMoney(p1Credit);
  const netForP1 = roundMoney(p1Credit - p1Debt);
  let owesId = null;
  let owesAmount = 0;
  if (netForP1 < 0) {
    owesId = p1;
    owesAmount = roundMoney(Math.abs(netForP1));
  } else if (netForP1 > 0) {
    owesId = p2;
    owesAmount = roundMoney(netForP1);
  }
  return { p1Debt, p1Credit, netForP1, owesId, owesAmount };
}

function roundMoney(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function statement(p1, p2, untilIso) {
  const person1 = getPerson(p1);
  const person2 = getPerson(p2);
  if (!person1 || !person2) return null;
  const last = lastSettlement(p1, p2);
  const after = last ? last.cutoff_at : null;
  if (untilIso && after && untilIso <= after) return { person1, person2, from: last.settled_on, fromCutoff: after, rows: [], totals: summarize(p1, p2, []), tooEarly: true };
  const rows = entriesBetween(p1, p2, after, untilIso);
  const totals = summarize(p1, p2, rows);
  return {
    person1,
    person2,
    from: last ? last.settled_on : null,
    fromCutoff: after,
    rows,
    totals,
  };
}

module.exports = {
  pairKey,
  getPerson,
  lastSettlement,
  entriesBetween,
  summarize,
  statement,
  roundMoney,
};
