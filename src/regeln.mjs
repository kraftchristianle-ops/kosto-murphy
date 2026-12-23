// Wertungsregeln, Bereichswerte, Ei des Kostolany und Phasen-Bestätigung. Reine Funktionen ohne Datenzugriff.
export const PHASEN = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3'];
export const PHASEN_INFO = {
  A1: ['Korrektur aufwärts', 'kaufen'], A2: ['Begleitung aufwärts', 'halten'], A3: ['Übertreibung aufwärts', 'verkaufen'],
  B1: ['Korrektur abwärts', 'verkaufen'], B2: ['Begleitung abwärts', 'abwarten mit Bargeld'], B3: ['Übertreibung abwärts', 'kaufen']
};

/* ---------- Reihen ---------- */
export const letzte = (a, n = 0) => (a && a.length > n ? a[a.length - 1 - n] : null);
export const schnitt = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
export const sma = (a, n, vor = 0) => (a.length >= n + vor ? schnitt(a.slice(a.length - n - vor, a.length - vor)) : null);
export const veraenderung = (a, n) => (a.length > n ? (letzte(a) / letzte(a, n) - 1) * 100 : null);
export const verhaeltnis = (a, b, n) => { const x = veraenderung(a, n), y = veraenderung(b, n); return x == null || y == null ? null : ((1 + x / 100) / (1 + y / 100) - 1) * 100; };
/** Gab es in den letzten `tage` Tagen ein 52-Wochen-Hoch (richtung 1) oder -Tief (−1) auf Schlusskursbasis? null = zu kurze Historie */
export function extrem52(a, tage, richtung = 1) {
  if (a.length < 200 + tage - 1) return null;
  for (let i = a.length - tage; i < a.length; i++) {
    const f = a.slice(Math.max(0, i - 251), i + 1);
    if (richtung > 0 ? a[i] >= Math.max(...f) : a[i] <= Math.min(...f)) return true;
  }
  return false;
}
export function emaReihe(a, n) { const k = 2 / (n + 1); let e = null; return a.map((x) => (e = e == null ? x : e + k * (x - e))); }
export function macd(a) {
  if (a.length < 60) return null;
  const s = emaReihe(a, 12), l = emaReihe(a, 26), m = s.map((x, i) => x - l[i]), sig = emaReihe(m, 9);
  return { macd: letzte(m), signal: letzte(sig) };
}
/** RSI nach Wilder */
export function rsi(a, n = 14) {
  if (a.length < n * 4) return null;
  let g = 0, v = 0;
  for (let i = 1; i < a.length; i++) {
    const d = a[i] - a[i - 1], p = Math.max(d, 0), q = Math.max(-d, 0);
    if (i <= n) { g += p / n; v += q / n; } else { g = (g * (n - 1) + p) / n; v = (v * (n - 1) + q) / n; }
  }
  return v === 0 ? 100 : 100 - 100 / (1 + g / v);
}
/** McClellan-Oszillator, auf die Zahl der Aktien normiert: 1000 × (Gewinner − Verlierer) ÷ (Gewinner + Verlierer), EMA19 − EMA39 */
export function mcclellan(gew, verl) {
  if (gew.length < 100) return null;
  const n = gew.map((g, i) => (g + verl[i] ? 1000 * (g - verl[i]) / (g + verl[i]) : 0));
  return letzte(emaReihe(n, 19)) - letzte(emaReihe(n, 39));
}
export function perzentil(reihe, x) { return reihe.length >= 200 ? Math.round(100 * reihe.filter((y) => y <= x).length / reihe.length) : null; }
export function korrelation(a, b) {
  const ma = schnitt(a), mb = schnitt(b); let ab = 0, aa = 0, bb = 0;
  a.forEach((x, i) => { ab += (x - ma) * (b[i] - mb); aa += (x - ma) ** 2; bb += (b[i] - mb) ** 2; });
  return ab / Math.sqrt(aa * bb);
}
export const renditen = (a) => a.slice(1).map((x, i) => x / a[i] - 1);

/* ---------- Wertung ---------- */
/** Regeln [Vergleich, Schwelle, Wertung]; die erste erfüllte gilt, deshalb steht die strengste vorn. */
export function stufe(x, regeln) {
  if (x == null || Number.isNaN(x)) return null;
  for (const [op, t, s] of regeln) if ((op === '>=' && x >= t) || (op === '<=' && x <= t) || (op === '>' && x > t) || (op === '<' && x < t)) return s;
  return 0;
}
const r = (...a) => a;
export const REGELN = {
  hochtief: r(['>=', 5, 2], ['>=', 1, 1], ['<=', -5, -2], ['<=', -1, -1]),
  anteil: r(['>=', 75, 2], ['>=', 60, 1], ['<=', 25, -2], ['<=', 40, -1]),
  sektoren: r(['>=', 10, 2], ['>=', 8, 1], ['<=', 2, -2], ['<=', 4, -1]),
  mcclellan: r(['>', 100, 0], ['<', -100, 0], ['>', 0, 1], ['<', 0, -1]),
  rspspy: r(['>=', 3, 1], ['<=', -6, -2], ['<=', -3, -1]),
  indizes200: r(['>=', 5, 2], ['>=', 4, 1], ['<=', 1, -2], ['<=', 2, -1]),
  indizes3m: r(['>=', 5, 1], ['<=', 0, -2], ['<=', 2, -1]),
  nasdaq: r(['>=', 3, 1], ['<=', -3, -1]),
  russell: r(['>=', 3, 1], ['<=', -6, -2], ['<=', -3, -1]),
  aaii: r(['<=', -20, 2], ['<=', -10, 1], ['>=', 20, -2], ['>=', 10, -1]),
  feargreed: r(['<=', 24, 2], ['<=', 44, 1], ['>=', 75, -2], ['>=', 56, -1]),
  vix: r(['>=', 30, 2], ['>=', 22, 1], ['<=', 13, -2], ['<=', 16, -1]),
  kasse: r(['>=', 6, 2], ['>=', 5, 1], ['<=', 3.5, -2], ['<=', 4, -1]),
  putcall: r(['>=', 90, 2], ['>=', 75, 1], ['<=', 10, -2], ['<=', 25, -1]),
  zins: r(['<=', -1, 2], ['<=', -0.5, 1], ['>=', 1, -2], ['>=', 0.5, -1]),
  hygief: r(['>=', 3, 2], ['>=', 1, 1], ['<=', -3, -2], ['<=', -1, -1]),
  rohstoffe: r(['<=', -10, 1], ['>=', 20, -2], ['>=', 10, -1]),
  yen: r(['<=', -7, -2], ['<=', -3, -1]),
  sma50200: r(['>', 0, 1], ['<', 0, -1]),
  abstand: r(['<', 5, 1], ['>=', 20, -2], ['>=', 10, -1]),
  rendite3m: r(['>=', 5, 1], ['<=', -10, -2], ['<=', -5, -1]),
  rsi: r(['<=', 30, 1], ['>=', 70, -1])
};
/** Nächstgelegene Schwelle, ab der die Wertung steigt (richtung 1) oder fällt (−1) */
export function naechsteSchwelle(x, regeln, richtung, eps = 1e-6) {
  const s = stufe(x, regeln); if (s == null) return null;
  let best = null;
  for (const [, t] of regeln) for (const y of [t - eps, t, t + eps]) {
    const n = stufe(y, regeln);
    if ((n - s) * richtung > 0 && Math.sign(y - x) !== 0 && (best == null || Math.abs(t - x) < Math.abs(best.grenze - x))) best = { grenze: t, neu: n };
  }
  return best;
}
export function bereichswert(indikatoren) {
  const da = indikatoren.filter((i) => i.score != null), n = indikatoren.length;
  const m = da.length ? schnitt(da.map((i) => i.score)) : null;
  return { mittel: m, verfuegbar: da.length, gesamt: n, unsicher: da.length < n / 2, ampel: m == null ? 'keine Daten' : m >= 0.4 - 1e-9 ? 'günstig' : m <= -0.4 + 1e-9 ? 'ungünstig' : 'neutral' };
}

/* ---------- Ei des Kostolany ---------- */
// Dreiwertige Logik: true, false oder null (nicht prüfbar)
export const und = (...b) => (b.some((x) => x === false) ? false : b.some((x) => x == null) ? null : true);
export const oder = (...b) => (b.some((x) => x === true) ? true : b.some((x) => x == null) ? null : false);
const v = (x, f) => (x == null ? null : f(x));

/**
 * z: { abstand (% unter Hoch, positiv), ueber200, steigt200, r3, G, P, H, vix, anteil, anteilVor20, anteilKreuz30, indexHoch, adHoch,
 *      nasdaqUeber, russellUeber, russellAbstand, rspspy3, hochMinusTief, indizesUnter200, putcallPerzentil } – null = keine Daten
 */
export function eiPunkte(z) {
  const p = { A1: [], A2: [], A3: [], B1: [], B2: [], B3: [] };
  const bed = (ph, max, text, ok) => p[ph].push({ text, max, punkte: ok == null ? null : ok ? max : 0 });
  const block = (ph, max, text, teile, noetig) => {
    if (noetig.some((x) => x == null)) return p[ph].push({ text, max, punkte: null, teile: teile.map(([t, n, ok]) => ({ text: t, max: n, ok })) });
    p[ph].push({ text, max, punkte: Math.min(max, teile.reduce((s, [, n, ok]) => s + (ok ? n : 0), 0)), teile: teile.map(([t, n, ok]) => ({ text: t, max: n, ok: !!ok })) });
  };
  const { abstand: d, ueber200: ue, steigt200: st, r3, G, P, H } = z;
  const unter = ue == null ? null : !ue;
  const panik = und(v(z.vix, (x) => x >= 30), v(d, (x) => x >= 15));

  bed('A1', 2, '3-Monats-Rendite positiv und (Kurs unter der 200-Tage-Linie oder mindestens 5 % unter dem Hoch)', und(v(r3, (x) => x > 0), oder(unter, v(d, (x) => x >= 5))));
  bed('A1', 1, 'Geld günstig (≥ +0,4)', v(G, (x) => x >= 0.4));
  bed('A1', 1, 'Psychologie schlecht (≤ −0,4)', v(P, (x) => x <= -0.4));
  bed('A1', 1, 'Feste Hände (≥ +0,4)', v(H, (x) => x >= 0.4));
  bed('A1', 1, 'Anteil über der 200-Tage-Linie in 20 Tagen von unter auf über 30 % gestiegen', z.anteilKreuz30);

  bed('A2', 2, 'Kurs über steigender 200-Tage-Linie', und(ue, st));
  bed('A2', 1, 'Weniger als 5 % unter dem 52-Wochen-Hoch', v(d, (x) => x < 5));
  bed('A2', 1, 'Geld positiv (> 0)', v(G, (x) => x > 0));
  bed('A2', 1, 'Psychologie gemäßigt (über −0,4 und unter +0,7)', v(P, (x) => x > -0.4 && x < 0.7));
  bed('A2', 1, 'Index und AD-Linie mit 52-Wochen-Hoch in den letzten 20 Tagen', und(z.indexHoch, z.adHoch));
  bed('A2', 1, 'Nasdaq und Russell über ihrer 200-Tage-Linie', und(z.nasdaqUeber, z.russellUeber));

  bed('A3', 2, 'Kurs über der 200-Tage-Linie und weniger als 3 % unter dem Hoch', und(ue, v(d, (x) => x < 3)));
  bed('A3', 1, 'Geld ungünstig (≤ −0,4)', v(G, (x) => x <= -0.4));
  bed('A3', 1, 'Zittrige Hände (≤ −0,4)', v(H, (x) => x <= -0.4));
  bed('A3', 1, 'Psychologie euphorisch (≥ +0,7)', v(P, (x) => x >= 0.7));
  bed('A3', 1, 'Schmale Hausse: Index mit Hoch ohne AD-Linie, Russell mehr als 5 % unter Hoch oder RSP/SPY ≤ −3 % in 3 Monaten',
    oder(und(z.indexHoch, z.adHoch == null ? null : !z.adHoch), v(z.russellAbstand, (x) => x > 5), v(z.rspspy3, (x) => x <= -3)));

  block('B1', 3, 'Kursblock', [['3 bis unter 10 % unter dem Hoch', 2, v(d, (x) => x >= 3 && x < 10)],
    ['Kurs über nicht steigender oder unter noch steigender 200-Tage-Linie', 1, ue == null || st == null ? null : ue !== st], ['3-Monats-Rendite negativ', 1, v(r3, (x) => x < 0)]], [d, ue, st, r3]);
  bed('B1', 1, 'Geld ungünstig (≤ −0,4)', v(G, (x) => x <= -0.4));
  bed('B1', 1, 'Zittrige Hände (≤ −0,4)', v(H, (x) => x <= -0.4));
  bed('B1', 1, 'Neue Tiefs über neuen Hochs (10-Tage-Schnitt) und weniger als 10 % unter dem Hoch', und(v(z.hochMinusTief, (x) => x < 0), v(d, (x) => x < 10)));

  if (panik === true) p.B2.push({ text: 'Kursblock (entfällt beim Panik-Signal)', max: 3, punkte: 0 });
  else block('B2', 3, 'Kursblock', [['Kurs unter der 200-Tage-Linie oder mindestens 10 % unter dem Hoch', 2, oder(unter, v(d, (x) => x >= 10))],
    ['Kurs unter fallender 200-Tage-Linie', 1, und(unter, st == null ? null : !st)], ['3-Monats-Rendite negativ', 1, v(r3, (x) => x < 0)]], [d, ue, st, r3, panik]);
  bed('B2', 1, 'Geld ungünstig (≤ −0,4)', v(G, (x) => x <= -0.4));
  bed('B2', 1, 'Psychologie schlecht, aber nicht extrem (über −1 bis −0,4)', v(P, (x) => x > -1 && x <= -0.4));
  bed('B2', 1, 'Anteil über der 200-Tage-Linie unter 40 % und niedriger als vor 20 Tagen', und(v(z.anteil, (x) => x < 40), z.anteil == null || z.anteilVor20 == null ? null : z.anteil < z.anteilVor20));
  bed('B2', 1, 'Mindestens 3 der 5 Indizes unter ihrer 200-Tage-Linie', v(z.indizesUnter200, (x) => x >= 3));

  if (panik === true) p.B3.push({ text: 'Panikblock: Panik-Signal (VIX ≥ 30 und mindestens 15 % unter dem Hoch)', max: 3, punkte: 3 });
  else block('B3', 3, 'Panikblock (kein Panik-Signal)', [['Mindestens 15 % unter dem Hoch', 1, v(d, (x) => x >= 15)], ['Psychologie extrem schlecht (≤ −1)', 1, v(P, (x) => x <= -1)]], [d, P, panik]);
  bed('B3', 1, 'Feste Hände (≥ +0,4)', v(H, (x) => x >= 0.4));
  bed('B3', 1, 'Anteil über der 200-Tage-Linie unter 20 %', v(z.anteil, (x) => x < 20));
  bed('B3', 1, 'Put/Call-Ratio im obersten Zehntel der letzten 12 Monate', v(z.putcallPerzentil, (x) => x >= 90));

  const phasen = {};
  for (const ph of PHASEN) {
    const max = p[ph].reduce((s, b) => s + b.max, 0), pr = p[ph].filter((b) => b.punkte != null);
    const pruefbar = pr.reduce((s, b) => s + b.max, 0), punkte = pr.reduce((s, b) => s + b.punkte, 0);
    const ok = pruefbar >= 0.6 * max;
    phasen[ph] = { max, pruefbar, punkte, beurteilbar: ok, prozent: ok ? Math.round(1000 * punkte / pruefbar) / 10 : null, bedingungen: p[ph] };
  }
  return { phasen, panik: panik === true };
}
/** Rangfolge. Bei Gleichstand gilt die bisherige Phase, sonst die im Zyklus nächste. */
export function rangfolge(phasen, bisher) {
  const b = PHASEN.filter((k) => phasen[k].beurteilbar);
  if (b.length < 4) return { fuehrend: null, zweite: null, abstand: null, unklar: true, beurteilbar: b.length };
  const start = Math.max(0, PHASEN.indexOf(bisher)), ferne = (k) => (PHASEN.indexOf(k) - start + 6) % 6;
  const s = b.slice().sort((x, y) => phasen[y].prozent - phasen[x].prozent || ferne(x) - ferne(y));
  const abstand = Math.round(10 * (phasen[s[0]].prozent - phasen[s[1]].prozent)) / 10;
  return { fuehrend: s[0], zweite: s[1], abstand, unklar: abstand < 15, beurteilbar: b.length };
}
/** Bestätigte Phase aus dem Wochenprotokoll: 2 Wochen in Folge mit ≥ 15 Punkten Vorsprung oder 4 Wochen in Folge führend. */
export function bestaetigung(zeilen, startwert) {
  let phase = startwert, uebernommen = true, seit = null, sprung = false, kand = null, folge = 0, klar = 0;
  const verlauf = [];
  for (const z of zeilen) {
    const f = z.fuehrend;
    if (f) {
      if (f === phase) { kand = null; folge = klar = 0; }
      else {
        if (f !== kand) { kand = f; folge = klar = 0; }
        folge++; klar = z.abstand >= 15 ? klar + 1 : 0;
        if (klar >= 2 || folge >= 4) {
          sprung = phase != null && PHASEN[(PHASEN.indexOf(phase) + 1) % 6] !== f;
          phase = f; uebernommen = false; seit = z.datum; kand = null; folge = klar = 0;
        }
      }
    }
    verlauf.push(phase);
  }
  return { phase, uebernommen, seit, sprung, kandidat: kand, folge, verlauf };
}
