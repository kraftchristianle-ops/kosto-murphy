// Prüft Trend- und VIX-Regeln an den Tiefs 2009, 2020 und 2022. 2009 nur mit Wochenkursen (FRED liefert den S&P 500 täglich nur für 10 Jahre).
import { execFileSync } from 'node:child_process';
import * as R from '../src/regeln.mjs';
import * as D from '../src/daten.mjs';
const fred = (id, ab) => D.csv(execFileSync('curl', ['-sSL', '--fail', '-m', '40', `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${ab}`], { encoding: 'utf8', maxBuffer: 2e7 })).slice(1).map((r) => ({ d: r[0], v: D.zahl(r[1]) })).filter((r) => r.v != null);
const vix = new Map(fred('VIXCLS', '2008-01-01').map((r) => [r.d, r.v])), tag = fred('SP500', '2016-01-01'), wo = D.wochenLesen('daten/mb/kurse.csv', '2026-12-23');
const zeile = (reihe, von, bis, J, S200, S50, Q, V20) => {
  let i = -1; reihe.forEach((r, k) => { if (r.d >= von && r.d <= bis && (i < 0 || r.v < reihe[i].v)) i = k; });
  const a = reihe.slice(0, i + 1).map((r) => r.v), k = R.letzte(a), s = R.sma(a, S200), sv = R.sma(a, S200, V20), s50 = R.sma(a, S50), ab = (1 - k / Math.max(...a.slice(-J))) * 100, r3 = R.veraenderung(a, Q);
  let vd = reihe[i].d; while (!vix.has(vd)) vd = new Date(Date.parse(vd) - 864e5).toISOString().slice(0, 10);
  const vx = vix.get(vd), sc = { sma: k > s ? (s > sv ? 2 : 1) : s > sv ? -1 : -2, s50: R.stufe((s50 / s - 1) * 100, R.REGELN.sma50200), abstand: R.stufe(ab, R.REGELN.abstand), r3: R.stufe(r3, R.REGELN.rendite3m) };
  // Trendbereich ohne MACD und RSI
  const m = R.schnitt(Object.values(sc)), nach = (n) => (reihe[i + n] ? ((reihe[i + n].v / k - 1) * 100).toFixed(1) : '—');
  // Erster Tag, an dem der Kurs danach wieder über der 200-Tage-Linie schließt
  let j = i + 1; while (j < reihe.length && !(reihe[j].v > R.schnitt(reihe.slice(j - S200 + 1, j + 1).map((r) => r.v)))) j++;
  return { tief: reihe[i].d, kurs: k, abstand: ab.toFixed(1), r3: r3.toFixed(1), trend: m.toFixed(2), punkte: JSON.stringify(sc), vix: vx, vixPunkte: R.stufe(vx, R.REGELN.vix), panik: vx >= 30 && ab >= 15, nach3M: nach(Q), nach6M: nach(2 * Q), wiederUeber200: reihe[j]?.d, bisDahin: ((reihe[j]?.v / k - 1) * 100).toFixed(1) };
};
console.log(JSON.stringify([zeile(wo, '2009-01-01', '2009-06-30', 52, 40, 10, 13, 4), zeile(tag, '2020-02-01', '2020-06-30', 252, 200, 50, 63, 20), zeile(tag, '2022-06-01', '2022-12-31', 252, 200, 50, 63, 20)], null, 1));
