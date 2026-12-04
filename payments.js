'use strict';
// Журнал платежей Звёздами: только дописывается, ничего не стирается. Один платёж = одна строка.
const fs = require('fs'), path = require('path');
module.exports = function (dir) {
  const F = path.join(dir, 'payments.jsonl'); let rows = [];
  try { rows = fs.readFileSync(F, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) {}
  const seen = new Set(rows.map(r => r.charge));
  return {
    has: c => seen.has(c),
    add(rec) { if (seen.has(rec.charge)) return false; seen.add(rec.charge); rows.push(rec); try { fs.appendFileSync(F, JSON.stringify(rec) + '\n'); } catch (e) { console.log('payments write:', e.message); } return true; },
    byUser: uid => rows.filter(r => String(r.uid) === String(uid)).slice(-20),
    byCharge: c => rows.find(r => r.charge === c) || null,
    all: () => rows.slice(), file: F
  };
};
