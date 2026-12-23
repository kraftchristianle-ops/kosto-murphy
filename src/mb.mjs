// Führt die Rechenregeln des Kostolany-Marktbeobachters unverändert aus (ohne Browser), damit Geld, Psychologie und
// Hände immer nach denselben Regeln entstehen wie dort. Es wird nur gelesen, nie zurückgeschrieben.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as d3 from 'd3';

export function mbRechnen(dir, heute) {
  const lies = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const text = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const liq = lies('liquiditaet.json');
  const roh = { manuell: lies('manuell.json'), margin: lies('margin.json'), liquiditaet: Array.isArray(liq) ? liq : liq.rows, historie: [] };
  const antwort = { kennzahlen: text('kennzahlen.csv'), breite: text('breite.csv'), kurse: text('kurse.csv') };
  const calcs = {}, loaders = {}, memo = {};
  const daten = (id) => {
    if (memo[id]) return memo[id];
    let r;
    if (roh[id]) r = roh[id];
    else if (loaders[id]) { const o = loaders[id].fn({ answer: { content: [{ type: 'text', text: antwort[id] }] }, items: [] }); r = o.rows || o; }
    else if (calcs[id]) r = calcs[id].fn(...calcs[id].inputs.map(daten));
    else throw new Error('Marktbeobachter: Datensatz fehlt: ' + id);
    return (memo[id] = r);
  };
  const dash = { colors: ['#000', '#111', '#222'], data: (id) => ({ status: 'ok', data: daten(id) }), calc: (id, o) => { calcs[id] = o; },
    loader: (id, o) => { loaders[id] = o; }, draw() {}, onData() {}, params: () => ({}), setLink() {} };
  const ctx = vm.createContext({ d3, dash, console, atob, TextDecoder, Uint8Array });
  ctx.window = ctx;
  for (const m of text('marktbeobachter.html').matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(m[1], ctx, { timeout: 5000 });
  ctx.K.heute = () => heute;
  const K = ctx.K;
  const faktor = (id) => daten(id).map((r) => ({ id: r.id, name: r.komponente, gewicht: r.gewicht, score: r.score, wert: r.wert, regel: r.regel, quelle: r.quelle, stand: r.stand_txt, veraltet: r.veraltet === 'ja' }));
  const G = faktor('geldkomp'), P = faktor('psychkomp'), H = faktor('haendekomp');
  const Hei = H.filter((r) => r.id !== 'breite');
  // „Prüfbar“: mindestens die Hälfte des Gewichts hat Daten
  const wert = (rows) => { const g = d3.sum(rows, (r) => r.gewicht), da = d3.sum(rows.filter((r) => r.score != null), (r) => r.gewicht); return da >= g / 2 ? K.mittel(rows) : null; };
  const ei = daten('eiaktuell')[0] || {};
  const prot = lies('protokoll.json').rows || [];
  return { G: wert(G), P: wert(P), H: wert(H), Hei: wert(Hei), komponenten: { G, P, H }, live: { ...daten('live')[0] }, manuell: { ...K.aktuell(roh.manuell) },
    extreme: daten('extreme').map((r) => ({ signal: r.signal, aktuell: r.aktuell, zustand: r.zustand })),
    ei: { phase: ei.phase, prozent: ei.prozent }, protokoll: prot };
}
