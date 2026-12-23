// Aufruf: node scripts/aktualisieren.mjs [--offline] [--protokoll] [--heute JJJJ-MM-TT]
//  --offline    keine Abrufe bei FRED und Cboe, nur vorhandene Dateien
//  --protokoll  Wochenzeile anhängen (nur samstags/sonntags, je Woche eine; alte Zeilen bleiben unverändert)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from '../src/daten.mjs';
import * as R from '../src/regeln.mjs';
import { berechnen } from '../src/berechnen.mjs';
import { mbRechnen } from '../src/mb.mjs';

const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), p = (...x) => path.join(W, ...x), arg = process.argv;
const heute = arg.includes('--heute') ? arg[arg.indexOf('--heute') + 1] : new Date().toISOString().slice(0, 10);
const fehler = [], ab = new Date(Date.parse(heute) - 700 * 864e5).toISOString().slice(0, 10);
const IDS = ['SP500', 'NASDAQCOM', 'DJIA', 'DJTA', 'VIXCLS', 'DGS10'];
fs.mkdirSync(p('daten/fred'), { recursive: true });
if (!arg.includes('--offline')) await Promise.all(IDS.map((id) => D.fredAktualisieren(id, ab, p('daten/fred', id + '.csv'), fehler)));
const fred = Object.fromEntries(IDS.map((id) => [id, D.fredLesen(p('daten/fred', id + '.csv'))]));
if (fred.SP500.length < 220) { console.error('Abbruch: keine S&P-500-Kurse. index.html bleibt unverändert.\n- ' + fehler.join('\n- ')); process.exit(1); }
if (!arg.includes('--offline')) await D.putcallAktualisieren(fred.SP500.slice(-262).map((x) => x.d), p('daten/putcall.csv'), fehler);

const { sp: technik, aktien } = D.technikLesen(p('daten/technik.csv'), fehler);
const mb = mbRechnen(p('daten/mb'), heute);
const e = berechnen({ fred, technik, aktien, putcall: D.putcallLesen(p('daten/putcall.csv')), wochen: D.wochenLesen(p('daten/mb/kurse.csv'), heute), mb, heute });
for (const b of e.bereiche) for (const i of b.indikatoren) if (i.status === 'veraltet' || i.status.startsWith('zu alt')) fehler.push(`${b.name}, ${i.name}: ${i.status} (Stand ${i.stand})`);

/* ---- Protokoll ---- */
const pd = p('daten/protokoll.json'), prot = fs.existsSync(pd) ? JSON.parse(fs.readFileSync(pd, 'utf8')) : { startwert: null, zeilen: [] };
const mbZeile = mb.protokoll[mb.protokoll.length - 1] || null;
if (!prot.startwert && mbZeile) prot.startwert = { phase: mbZeile.ei, datum: mbZeile.datum, quelle: 'Marktbeobachter' };
const start = prot.startwert ? prot.startwert.phase : null;
const vorher = R.bestaetigung(prot.zeilen, start), rang = R.rangfolge(e.ei.phasen, vorher.phase);
const montag = (d) => new Date(Date.parse(d + 'T12:00:00Z') - ((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
const rund = (x) => (x == null ? null : Math.round(x * 100) / 100);
if (arg.includes('--protokoll')) {
  const wt = new Date(heute + 'T12:00:00Z').getUTCDay();
  if (wt !== 6 && wt !== 0) fehler.push('Protokoll nicht geschrieben: Die Woche ist noch nicht abgeschlossen');
  else if (montag(e.stand) !== montag(heute)) fehler.push(`Protokoll nicht geschrieben: Kurse stammen nicht aus dieser Woche (Stand ${e.stand})`);
  else if (prot.zeilen.some((z) => montag(z.datum) === montag(e.stand))) console.log('Protokoll: Zeile dieser Woche besteht schon, unverändert.');
  else {
    const z = { datum: e.stand, berechnet: new Date().toISOString().slice(0, 16), bereiche: Object.fromEntries(e.bereiche.map((b) => [b.id, rund(b.mittel)])), G: mb.G, P: mb.P, H: mb.H, H_ei: mb.Hei,
      phasen: Object.fromEntries(R.PHASEN.map((k) => [k, e.ei.phasen[k].prozent])), fuehrend: rang.fuehrend, abstand: rang.abstand, panik: e.ei.panik, bestaetigt: null,
      mb_phase: mbZeile ? mbZeile.ei : null, mb_datum: mbZeile ? mbZeile.datum : null, sp500: e.sp500 };
    z.bestaetigt = R.bestaetigung([...prot.zeilen, z], start).phase;
    prot.zeilen.push(z);
  }
}
fs.writeFileSync(pd, JSON.stringify(prot, null, 1) + '\n');
const best = R.bestaetigung(prot.zeilen, start);

/* ---- Abgleich mit dem MB ---- */
const phase = best.phase, abw = {};
if (mbZeile) for (const [k, f] of [['G', 'geld'], ['P', 'psychologie'], ['H', 'haende']]) abw[k] = mb[k] == null || mbZeile[f] == null ? null : rund(mb[k] - mbZeile[f]);
const gleicherStand = mbZeile && montag(mbZeile.datum) === montag(e.stand), gross = Object.entries(abw).filter(([, x]) => x != null && Math.abs(x) > 0.05).map(([k]) => k);
if (gleicherStand && gross.length) fehler.push(`Abgleich: ${gross.join(', ')} weicht um mehr als 0,05 vom Protokoll des Marktbeobachters ab, bitte klären`);
const ursache = !rang.fuehrend ? 'Mindestdaten: Zu wenige Phasen sind beurteilbar.' : rang.fuehrend === mb.ei.phase ? (phase === mb.ei.phase ? null : 'Noch unbestätigter Wechsel: Der Tageswert stimmt überein, die bestätigte Phase noch nicht.')
  : 'Andere Regel: Geld, Psychologie und Hände sind gleich berechnet, die Punkteregeln des Eis unterscheiden sich.';
const abgleich = { mbPhase: mb.ei.phase, mbProzent: mb.ei.prozent, mbDatum: mb.live.markt_datum, protokoll: mbZeile, abweichung: abw, gleicherStand, ursache };

/* ---- Fazit ---- */
const de = (n, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d }).replace('-', '−');
const fz = [];
if (!rang.fuehrend) fz.push('Aktuell ist keine Phase bestimmbar, weil zu wenige Daten vorliegen.');
else {
  const f = e.ei.phasen[rang.fuehrend], info = R.PHASEN_INFO[rang.fuehrend];
  if (e.ei.panik && rang.fuehrend === 'B3' && phase !== 'B3') fz.push('Panik-Signal: Phase B3 (kaufen) gilt vorläufig.');
  else if (rang.fuehrend === phase) fz.push(`Phase ${phase} (${info[0]}, Kostolany: ${info[1]})${best.uebernommen ? ', aus dem Marktbeobachter übernommen und vom Tageswert gestützt' : ' ist bestätigt'}${rang.unklar ? `, aber nur knapp vor ${rang.zweite}` : ''}.`);
  else fz.push(`Bisher ${phase}, möglicher Wechsel zu ${rang.fuehrend} (${info[0]}, Kostolany: ${info[1]})${rang.unklar ? ', aber nur knapp vor ' + rang.zweite : ''}.`);
  const gr = f.bedingungen.flatMap((b) => (b.teile ? b.teile.filter((t) => t.ok).map((t) => [t.max, t.text]) : b.punkte ? [[b.punkte, b.text]] : [])).sort((a, b) => b[0] - a[0])[0];
  if (gr) fz.push(`Wichtigster Grund: ${gr[1]} (S&P 500 bei ${de(e.sp500)}, ${de(e.eingang.abstand, 1)} % unter dem Hoch).`);
}
fz.push(e.widersprueche.length ? 'Größter Widerspruch: ' + e.widersprueche[0] : 'Zwischen den Bereichen gibt es keinen nennenswerten Widerspruch.');

const aus = { ...e, heute, erstellt: new Date().toISOString(), rang, bestaetigt: { ...best, start: prot.startwert }, abgleich, fazit: fz, fehler, protokoll: prot.zeilen, phasenInfo: R.PHASEN_INFO };
for (const b of aus.bereiche) for (const i of b.indikatoren) { delete i.regeln; delete i.skala; delete i.was; }
fs.writeFileSync(p('daten/ergebnis.json'), JSON.stringify(aus, null, 1) + '\n');
if (fs.existsSync(p('src/vorlage.html'))) fs.writeFileSync(p('index.html'), fs.readFileSync(p('src/vorlage.html'), 'utf8').replace('/*DATEN*/null', () => JSON.stringify(aus).replace(/</g, '\\u003c')));

console.log(fz.join('\n'));
for (const b of e.bereiche) console.log(`${b.name}: ${b.mittel == null ? '—' : de(b.mittel, 2)} ${b.ampel} (${b.verfuegbar}/${b.gesamt})  ` + b.indikatoren.map((i) => `${i.id} ${i.text} → ${i.score}`).join(' | '));
console.log('Ei: ' + R.PHASEN.map((k) => { const f = e.ei.phasen[k]; return `${k} ${f.punkte}/${f.pruefbar} (${f.max}) ${f.prozent}`; }).join('  '), '| führend', rang.fuehrend, 'vor', rang.zweite, rang.abstand, '| bestätigt', phase, '| MB', mb.ei.phase);
console.log('G/P/H', mb.G, mb.P, mb.H, 'Ei-H', mb.Hei, 'Abweichung zum MB-Protokoll', JSON.stringify(abw));
console.log(fehler.length ? 'MELDUNGEN:\n- ' + fehler.join('\n- ') : 'Keine Fehler.');
