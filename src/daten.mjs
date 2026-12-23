// Laden und Prüfen der Rohdaten. Schlägt ein Abruf fehl, bleibt die alte Datei mit altem Datum stehen und der Fehler wird gemeldet.
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const lauf = promisify(execFile);

export const zahl = (s) => {
  if (s == null) return null;
  let t = String(s).trim();
  if (!t || t === '.' || /[a-z#]/i.test(t)) return null;
  if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
  const n = Number(t); return Number.isFinite(n) ? n : null;
};
export function csv(text) {
  const z = []; let f = '', r = [], q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { r.push(f); f = ''; }
    else if (c === '\n') { r.push(f.replace(/\r$/, '')); z.push(r); r = []; f = ''; }
    else f += c;
  }
  if (f || r.length) { r.push(f); z.push(r); }
  return z;
}
async function hole(url) {
  const { stdout } = await lauf('curl', ['-sSL', '--fail', '--retry', '2', '-m', '30', url], { maxBuffer: 2e7 });
  return stdout;
}
export async function fredAktualisieren(id, ab, datei, fehler) {
  try {
    const t = await hole(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${ab}`);
    const n = csv(t).slice(1).filter((r) => zahl(r[1]) != null).length;
    if (n < 200) throw new Error('nur ' + n + ' Werte');
    fs.writeFileSync(datei, t);
  } catch (e) { fehler.push(`FRED ${id}: Abruf fehlgeschlagen, alter Stand bleibt (${String(e.message).split('\n')[0].slice(0, 120)})`); }
}
export const fredLesen = (datei) => (fs.existsSync(datei) ? csv(fs.readFileSync(datei, 'utf8')).slice(1).map((r) => ({ d: r[0], v: zahl(r[1]) })).filter((r) => r.v != null) : []);

export async function putcallAktualisieren(tage, datei, fehler) {
  const alt = new Map(putcallLesen(datei).map((r) => [r.d, r.v]));
  const offen = tage.filter((d) => !alt.has(d)); let fehl = 0;
  for (let i = 0; i < offen.length; i += 6) await Promise.all(offen.slice(i, i + 6).map(async (d) => {
    try {
      const j = JSON.parse(await hole(`https://cdn.cboe.com/data/us/options/market_statistics/daily/${d}_daily_options`));
      const w = zahl((j.ratios.find((x) => x.name === 'EQUITY PUT/CALL RATIO') || {}).value);
      if (w == null) throw new Error('kein Wert');
      alt.set(d, w);
    } catch { fehl++; }
  }));
  if (fehl) fehler.push(`Cboe Put/Call-Ratio: ${fehl} von ${offen.length} fehlenden Tagen nicht abrufbar`);
  const z = [...alt].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  fs.writeFileSync(datei, 'datum,equity_putcall\n' + z.map((x) => x.join(',')).join('\n') + '\n');
}
export const putcallLesen = (datei) => (fs.existsSync(datei) ? csv(fs.readFileSync(datei, 'utf8')).slice(1).filter((r) => r[0]).map((r) => ({ d: r[0], v: zahl(r[1]) })) : []);

/** Export des Sheets „Kostolany-Technik“: Spalten nach Datum aufsteigend */
export function technikLesen(datei, fehler) {
  const z = csv(fs.readFileSync(datei, 'utf8')), kopf = z[0];
  const rows = z.slice(1).filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r[0])).reverse();
  const sp = {};
  kopf.forEach((k, i) => { if (i && k) sp[k] = rows.map((r) => ({ d: r[0], v: zahl(r[i]) })).filter((x) => x.v != null); });
  const n = rows.length;
  if (n < 260) fehler.push(`Sheet „Kostolany-Technik“: nur ${n} Handelstage`);
  for (const k of kopf.slice(1, 19)) if (sp[k] && sp[k].length !== n) { fehler.push(`Sheet: ${k} hat ${sp[k].length} statt ${n} Tage und wird nicht gewertet`); sp[k] = []; }
  const ok = letzter(sp.aktien_ok), f = letzter(sp.aktien_fehler);
  if (f) fehler.push(`Sheet: ${f} S&P-500-Aktien ohne Kurse`);
  const breiteOk = ok != null && ok >= 475;
  if (!breiteOk) { fehler.push('Marktbreite: weniger als 475 Aktien geladen, wird nicht gewertet'); for (const k of ['gewinner', 'verlierer', 'neue_hochs', 'neue_tiefs', 'anteil200']) sp[k] = []; }
  return { sp, aktien: ok };
}
const letzter = (a) => (a && a.length ? a[a.length - 1].v : null);
/** Wochenschlusskurse (TT.MM.JJJJ …); die laufende Woche zählt erst nach ihrem Ende */
export function wochenLesen(datei, heute) {
  const wt = new Date(heute + 'T12:00:00Z').getUTCDay();
  const montag = new Date(Date.parse(heute + 'T12:00:00Z') - ((wt + 6) % 7) * 864e5).toISOString().slice(0, 10);
  return csv(fs.readFileSync(datei, 'utf8')).slice(1).map((r) => { const m = /^(\d\d)\.(\d\d)\.(\d{4})/.exec(r[0] || ''); return m && zahl(r[1]) != null ? { d: `${m[3]}-${m[2]}-${m[1]}`, v: zahl(r[1]) } : null; })
    .filter(Boolean).filter((r) => r.d < montag || wt === 6 || wt === 0);
}
