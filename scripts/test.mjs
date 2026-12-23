// Logiktests mit erfundenen Beispieldaten (keine Marktdaten)
import assert from 'node:assert/strict';
import * as R from '../src/regeln.mjs';
let n = 0; const t = (name, f) => { f(); n++; console.log('ok  ' + name); };
const basis = { anteilKreuz30: false, adHoch: false, indexHoch: false, nasdaqUeber: false, russellUeber: false, russellAbstand: 3, rspspy3: 0, hochMinusTief: 1, indizesUnter200: 0, putcallPerzentil: 50, anteilVor20: 60 };
const F = {
  A1: { abstand: 16, ueber200: false, steigt200: false, r3: 9, G: .6, P: -.6, H: .6, vix: 24, anteil: 38, anteilVor20: 25, anteilKreuz30: true, indizesUnter200: 3 },
  A2: { abstand: 1, ueber200: true, steigt200: true, r3: 5, G: .3, P: .4, H: 0, vix: 15, anteil: 70, indexHoch: true, adHoch: true, nasdaqUeber: true, russellUeber: true },
  A3: { abstand: 0, ueber200: true, steigt200: true, r3: 8, G: -.6, P: 1.2, H: -1, vix: 12, anteil: 55, indexHoch: true, adHoch: false, nasdaqUeber: true, russellUeber: true, rspspy3: -5 },
  B1: { abstand: 6, ueber200: true, steigt200: true, r3: -3, G: -.6, P: 0, H: -.7, vix: 20, anteil: 48, hochMinusTief: -2, indizesUnter200: 1 },
  B2: { abstand: 15, ueber200: false, steigt200: false, r3: -8, G: -.7, P: -.7, H: -.1, vix: 26, anteil: 28, hochMinusTief: -5, indizesUnter200: 5 },
  B3: { abstand: 24, ueber200: false, steigt200: false, r3: -18, G: -.6, P: -1.5, H: .7, vix: 42, anteil: 9, hochMinusTief: -20, indizesUnter200: 5, putcallPerzentil: 97 }
};
const ei = (z, b = 'A1') => { const e = R.eiPunkte({ ...basis, ...z }); return { ...e, r: R.rangfolge(e.phasen, b) }; };
for (const k of R.PHASEN) t(`Phase ${k} führt im passenden Beispiel`, () => assert.equal(ei(F[k]).r.fuehrend, k));
t('Pflichtfall: Panik mit negativem Geld, B3 vor B2', () => { for (const H of [.7, .2, -.5]) for (const pc of [50, 97]) { const e = ei({ ...F.B3, H, putcallPerzentil: pc }); assert.ok(e.phasen.B3.prozent > e.phasen.B2.prozent); } });
t('Höchstpunkte 6/7/6/6/7/6', () => assert.deepEqual(R.PHASEN.map((k) => ei(F.A1).phasen[k].max), [6, 7, 6, 6, 7, 6]));
t('Fehlende Breitedaten: nicht prüfbar statt null Punkte', () => { const e = ei({ ...F.B2, anteil: null, anteilVor20: null, anteilKreuz30: null, adHoch: null, hochMinusTief: null }); assert.equal(e.phasen.B2.pruefbar, 6); assert.equal(e.r.fuehrend, 'B2'); });
t('Fehlende Kurse: keine Phase', () => { const e = ei({ abstand: null, ueber200: null, steigt200: null, r3: null, indexHoch: null }); assert.equal(e.r.fuehrend, null); });
t('Unter 60 % prüfbar: scheidet aus', () => { const e = ei({ ...F.B2, G: null, P: null, H: null, anteil: null }); assert.equal(e.phasen.B3.beurteilbar, false); });
t('UND/ODER mit fehlenden Teilen', () => { assert.equal(R.und(false, null), false); assert.equal(R.und(true, null), null); assert.equal(R.oder(true, null), true); assert.equal(R.oder(false, null), null); });
const ph = (o) => Object.fromEntries(R.PHASEN.map((k) => [k, { beurteilbar: true, prozent: o[k] ?? 0 }]));
t('Gleichstand: bisherige Phase gilt', () => assert.equal(R.rangfolge(ph({ A2: 50, B1: 50 }), 'B1').fuehrend, 'B1'));
t('Gleichstand ohne bisherige Phase: im Zyklus nächste', () => assert.equal(R.rangfolge(ph({ A2: 50, B2: 50 }), 'B1').fuehrend, 'B2'));
t('Abstand unter 15: unklar', () => { assert.equal(R.rangfolge(ph({ A2: 60, B2: 50 }), 'A1').unklar, true); assert.equal(R.rangfolge(ph({ A2: 65, B2: 50 }), 'A1').unklar, false); });
const z = (fuehrend, abstand = 20) => ({ datum: 'x', fuehrend, abstand });
t('Wechsel nach zwei klaren Wochen, nicht nach einer', () => { assert.equal(R.bestaetigung([z('B2')], 'B1').phase, 'B1'); assert.equal(R.bestaetigung([z('B2'), z('B2')], 'B1').phase, 'B2'); });
t('Wechsel nach vier knappen Wochen, nicht nach drei', () => { const k = z('B2', 5); assert.equal(R.bestaetigung([k, k, k], 'B1').phase, 'B1'); assert.equal(R.bestaetigung([k, k, k, k], 'B1').phase, 'B2'); });
t('Woche ohne Phase unterbricht nicht', () => assert.equal(R.bestaetigung([z('B2'), z(null, null), z('B2')], 'B1').phase, 'B2'));
t('Andere Phase dazwischen unterbricht', () => assert.equal(R.bestaetigung([z('B2'), z('B1'), z('B2')], 'B1').phase, 'B1'));
t('Übersprungene Phase wird markiert', () => { assert.equal(R.bestaetigung([z('B3'), z('B3')], 'B1').sprung, true); assert.equal(R.bestaetigung([z('B2'), z('B2')], 'B1').sprung, false); });
t('Strengste Stufe gilt; Schwellen genau getroffen', () => { assert.equal(R.stufe(24, R.REGELN.feargreed), 2); assert.equal(R.stufe(44, R.REGELN.feargreed), 1); assert.equal(R.stufe(-6, R.REGELN.rspspy), -2); assert.equal(R.stufe(0, R.REGELN.indizes3m), -2); assert.equal(R.stufe(101, R.REGELN.mcclellan), 0); assert.equal(R.stufe(null, R.REGELN.vix), null); });
t('Unter 200 Werten kein Perzentil und kein 52-Wochen-Hoch', () => { assert.equal(R.perzentil(Array(199).fill(1), 1), null); assert.equal(R.extrem52(Array(205).fill(1), 20), null); });
t('Ampelgrenzen ±0,4', () => { const a = (s) => R.bereichswert(s.map((score) => ({ score }))).ampel; assert.equal(a([1, 1, 0, 0, 0]), 'günstig'); assert.equal(a([-1, -1, 0, 0, 0]), 'ungünstig'); assert.equal(a([1, 0, 0]), 'neutral'); });
console.log(n + ' Tests bestanden');
