// Aus Rohdaten werden Indikatoren, Bereichswerte, Ei-Phasen und Texte.
import * as R from './regeln.mjs';

const nf = (n, d = 1) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const pz = (n, d = 1) => (n > 0 ? '+' : '') + nf(n, d) + ' %';
const tag = (d) => (d ? d.split('-').reverse().join('.') : '—');
const EINHEIT = { '%': (x) => nf(x, 1) + ' %', pp: (x) => nf(x, 2) + ' Pp.', '': (x) => nf(x, Number.isInteger(x) ? 0 : 1) };

export function berechnen({ fred, technik, aktien, putcall, wochen, mb, heute }) {
  const alter = (d) => Math.round((Date.parse(heute) - Date.parse(d)) / 864e5);
  const w = (reihe) => (reihe || []).map((x) => x.v), sd = (reihe) => (reihe && reihe.length ? reihe[reihe.length - 1].d : null);
  const S = fred.SP500, sp = w(S), T = technik, t = (k) => w(T[k]);
  const M = mb.manuell, L = mb.live;

  /* Indikator anlegen: zu alte Werte (doppelte Frist) werden nicht gewertet */
  const ind = (o) => {
    const frist = o.frist || 5; let score = o.score, status = 'aktuell', text = o.text, x = o.x;
    if (o.score == null) { status = 'keine Daten'; text = '—'; x = null; }
    else if (!o.stand) status = 'aktuell';
    else if (alter(o.stand) > 2 * frist) { status = 'zu alt, nicht gewertet'; score = null; }
    else if (alter(o.stand) > frist) status = 'veraltet';
    return { id: o.id, name: o.name, text, score, regel: o.regel, herkunft: o.herkunft, quelle: o.quelle, stand: o.stand || null, frist, status, hinweis: o.hinweis || null, ersatz: !!o.ersatz,
      x, regeln: o.regeln || null, einheit: o.einheit ?? '%', skala: o.skala || null, was: o.was || o.name };
  };
  const einfach = (o) => ind({ ...o, score: R.stufe(o.x, o.regeln) });
  const GF = 'Google Finance (Sheet Kostolany-Technik)', FR = 'FRED';

  /* ---- Grundgrößen ---- */
  const kurs = R.letzte(sp), s200 = R.sma(sp, 200), s200v = R.sma(sp, 200, 20), s50 = R.sma(sp, 50);
  const hoch = Math.max(...sp.slice(-252)), abstand = (1 - kurs / hoch) * 100, r3 = R.veraenderung(sp, 63);
  const ad = []; T.gewinner.forEach((g, i) => { ad.push({ d: g.d, v: (i ? ad[i - 1].v : 0) + g.v - T.verlierer[i].v }); });
  const adw = w(ad), indexHoch = R.extrem52(sp, 20), adHoch = R.extrem52(adw, 20);
  const adScore = adw.length < 50 || indexHoch == null || adHoch == null ? null : indexHoch && adHoch ? 2 : indexHoch ? -2 : R.letzte(adw) > R.sma(adw, 50) ? 1 : -1;
  const hl = T.neue_hochs.map((h, i) => 100 * (h.v - T.neue_tiefs[i].v) / aktien), hl10 = hl.length >= 10 ? R.schnitt(hl.slice(-10)) : null;
  const ant = t('anteil200'), anteil = R.letzte(ant), anteil20 = R.letzte(ant, 20);
  const SEK = ['XLK', 'XLF', 'XLV', 'XLY', 'XLP', 'XLE', 'XLI', 'XLB', 'XLU', 'XLRE', 'XLC'];
  const sekDa = SEK.filter((k) => t(k).length >= 200), sekUeber = sekDa.length === 11 ? sekDa.filter((k) => R.letzte(t(k)) > R.sma(t(k), 200)).length : null;
  const mcc = R.mcclellan(t('gewinner'), t('verlierer')), rs = R.verhaeltnis(t('RSP'), t('SPY'), 63);

  const breite = [
    ind({ id: 'ad', name: 'AD-Linie', score: adScore, was: 'die AD-Linie', text: adScore == null ? '' : `Index-Hoch: ${indexHoch ? 'ja' : 'nein'}, AD-Hoch: ${adHoch ? 'ja' : 'nein'}; AD-Linie ${R.letzte(adw) > R.sma(adw, 50) ? 'über' : 'unter'} ihrem 50-Tage-Schnitt`,
      regel: 'Index und AD-Linie mit 52-Wochen-Hoch in 20 Tagen +2; nur Index −2; sonst AD-Linie über 50-Tage-Schnitt +1, darunter −1', herkunft: 'Murphy (Divergenz); Punkte: eigene Faustregel', quelle: GF + ', selbst berechnet aus S&P-500-Aktien', stand: sd(ad), ersatz: true }),
    einfach({ id: 'hochtief', name: 'Neue Hochs minus Tiefs (10 Tage)', x: hl10, regeln: R.REGELN.hochtief, skala: 5, text: hl10 == null ? '' : pz(hl10) + ' der Aktien', was: 'neue Hochs minus Tiefs',
      regel: '≥ +1 % +1; ≥ +5 % +2; ≤ −1 % −1; ≤ −5 % −2', herkunft: 'Murphy; Schwellen: eigene Faustregel', quelle: GF + ', S&P-500-Aktien, Schlusskurse', stand: sd(T.neue_hochs), ersatz: true }),
    anteil != null || sekUeber == null ? einfach({ id: 'anteil', name: 'Aktien über der 200-Tage-Linie', x: anteil, regeln: R.REGELN.anteil, skala: 25, text: anteil == null ? '' : nf(anteil) + ' %', was: 'der Anteil über der 200-Tage-Linie',
      regel: '≥ 60 % +1; ≥ 75 % +2; ≤ 40 % −1; ≤ 25 % −2', herkunft: 'eigene Faustregel', quelle: GF + ', selbst berechnet', stand: sd(T.anteil200) })
      : einfach({ id: 'anteil', name: 'Sektor-ETFs über der 200-Tage-Linie (Ersatz)', x: sekUeber, regeln: R.REGELN.sektoren, einheit: '', skala: 4, text: sekUeber + ' von 11', was: 'die Sektorbreite', regel: '≥ 8 +1; ≥ 10 +2; ≤ 4 −1; ≤ 2 −2', herkunft: 'eigene Faustregel', quelle: GF, stand: sd(T.XLK), ersatz: true }),
    einfach({ id: 'mcclellan', name: 'McClellan-Oszillator (normiert)', x: mcc, regeln: R.REGELN.mcclellan, einheit: '', skala: 100, text: mcc == null ? '' : nf(mcc, 0), was: 'der McClellan-Oszillator', hinweis: mcc > 100 ? 'überkauft' : mcc < -100 ? 'überverkauft' : null,
      regel: '0 bis +100 +1; 0 bis −100 −1; außerhalb ±100: 0', herkunft: 'Murphy; Normierung auf die Aktienzahl: eigene Anpassung', quelle: GF + ', selbst berechnet', stand: sd(T.gewinner), ersatz: true }),
    einfach({ id: 'rspspy', name: 'RSP/SPY, 3 Monate', x: rs, regeln: R.REGELN.rspspy, skala: 5, text: rs == null ? '' : pz(rs), was: 'der gleich gewichtete Index gegen den normalen', regel: '≥ +3 % +1; ≤ −3 % −1; ≤ −6 % −2', herkunft: 'MB', quelle: GF, stand: sd(T.RSP) })
  ];

  /* ---- Indexvergleich ---- */
  const IX = [['S&P 500', S], ['Nasdaq Composite', fred.NASDAQCOM], ['Russell 2000', T.RUT], ['Dow Industrials', fred.DJIA], ['Dow Transports', fred.DJTA]].map(([name, reihe]) => {
    const a = w(reihe); if (a.length < 200) return { name, ueber: null, r3: null, abstand: null, stand: sd(reihe) };
    return { name, kurs: R.letzte(a), sma200: R.sma(a, 200), ueber: R.letzte(a) > R.sma(a, 200), r3: R.veraenderung(a, 63), abstand: (1 - R.letzte(a) / Math.max(...a.slice(-252))) * 100, stand: sd(reihe) };
  });
  const alle5 = IX.every((i) => i.ueber != null), standIx = IX.map((i) => i.stand).filter(Boolean).sort()[0];
  const n200 = alle5 ? IX.filter((i) => i.ueber).length : null, n3 = alle5 ? IX.filter((i) => i.r3 > 0).length : null;
  const nq = R.verhaeltnis(w(fred.NASDAQCOM), sp, 63), ru = R.verhaeltnis(t('RUT'), sp, 63);
  const dj = w(fred.DJIA), tr = w(fred.DJTA), dh = R.extrem52(dj, 60), th = R.extrem52(tr, 60), dt = R.extrem52(dj, 60, -1), tt = R.extrem52(tr, 60, -1);
  const dow = [dh, th, dt, tt].some((x) => x == null) ? null : dt && tt ? -2 : dh && th ? 1 : dh !== th ? -1 : 0;
  const jn = (x) => (x ? 'ja' : 'nein');
  const index = [
    einfach({ id: 'indizes200', name: 'Indizes über der 200-Tage-Linie', x: n200, regeln: R.REGELN.indizes200, einheit: '', skala: 3, text: n200 + ' von 5', was: 'die Zahl der Indizes über ihrer 200-Tage-Linie', regel: '5 +2; 4 +1; 3 0; 2 −1; 0–1 −2', herkunft: 'Murphy (Bestätigung); Punkte: eigene Faustregel', quelle: 'FRED, Russell: ' + GF, stand: standIx }),
    einfach({ id: 'indizes3m', name: 'Indizes mit positiver 3-Monats-Rendite', x: n3, regeln: R.REGELN.indizes3m, einheit: '', skala: 3, text: n3 + ' von 5', was: 'die Zahl der Indizes im Plus', regel: '5 +1; 1–2 −1; 0 −2', herkunft: 'eigene Faustregel', quelle: 'FRED, Russell: ' + GF, stand: standIx }),
    einfach({ id: 'nasdaq', name: 'Nasdaq gegen S&P 500, 3 Monate', x: nq, regeln: R.REGELN.nasdaq, skala: 4, text: nq == null ? '' : pz(nq), was: 'Nasdaq gegen S&P 500', regel: '≥ +3 % +1; ≤ −3 % −1', herkunft: 'Murphy (relative Stärke); Schwellen: eigene Faustregel', quelle: FR, stand: sd(fred.NASDAQCOM) }),
    einfach({ id: 'russell', name: 'Russell 2000 gegen S&P 500, 3 Monate', x: ru, regeln: R.REGELN.russell, skala: 5, text: ru == null ? '' : pz(ru), was: 'Nebenwerte gegen S&P 500', regel: '≥ +3 % +1; ≤ −3 % −1; ≤ −6 % −2', herkunft: 'Murphy (relative Stärke); Schwellen: eigene Faustregel', quelle: GF + ', FRED', stand: sd(T.RUT) }),
    ind({ id: 'dow', name: 'Dow-Theorie (60 Tage)', score: dow, was: 'die Dow-Theorie', text: `52-Wochen-Hoch: Industrials ${jn(dh)}, Transports ${jn(th)}; Tief: ${jn(dt)}, ${jn(tt)}`, regel: 'beide mit 52-Wochen-Tief −2; beide mit Hoch +1; nur einer mit Hoch −1', herkunft: 'Murphy (Dow-Theorie); Umsetzung vereinfacht', quelle: FR, stand: sd(fred.DJTA) })
  ];

  /* ---- Stimmung ---- */
  const aa = M.aaii_bull != null && M.aaii_bear != null ? M.aaii_bull - M.aaii_bear : null;
  const pcw = w(putcall), pc10 = pcw.map((_, i) => (i >= 9 ? R.schnitt(pcw.slice(i - 9, i + 1)) : null)).filter((x) => x != null).slice(-252);
  const pcp = pc10.length ? R.perzentil(pc10, R.letzte(pc10)) : null;
  const stimmung = [
    einfach({ id: 'aaii', name: 'AAII Bullen minus Bären', x: aa, regeln: R.REGELN.aaii, einheit: 'pp', skala: 20, frist: 10, text: aa == null ? '' : (aa > 0 ? '+' : '') + nf(aa) + ' Pp.', was: 'die Stimmung der Privatanleger', regel: '≤ −10 +1; ≤ −20 +2; ≥ +10 −1; ≥ +20 −2', herkunft: 'MB, konträr gewertet', quelle: 'AAII über MB', stand: M.aaii_woche }),
    einfach({ id: 'feargreed', name: 'Fear & Greed (CNN)', x: M.feargreed, regeln: R.REGELN.feargreed, einheit: '', skala: 25, frist: 10, text: M.feargreed == null ? '' : nf(M.feargreed, 0) + ' von 100', was: 'der Fear-&-Greed-Index', regel: '≤ 44 +1; ≤ 24 +2; ≥ 56 −1; ≥ 75 −2', herkunft: 'MB, konträr gewertet', quelle: 'CNN über MB', stand: M.feargreed_datum }),
    einfach({ id: 'vix', name: 'VIX', x: L.vix, regeln: R.REGELN.vix, einheit: '', skala: 8, text: L.vix == null ? '' : nf(L.vix, 2), was: 'der VIX', regel: '≥ 22 +1; ≥ 30 +2; ≤ 16 −1; ≤ 13 −2', herkunft: 'MB, konträr gewertet', quelle: 'Google Finance über MB', stand: L.markt_datum }),
    einfach({ id: 'kasse', name: 'Kassenquote der Fondsmanager (BofA)', x: M.fms_cash, regeln: R.REGELN.kasse, skala: 1.2, frist: 40, text: M.fms_cash == null ? '' : nf(M.fms_cash) + ' %', was: 'die Kassenquote der Fondsmanager', regel: '≥ 5,0 % +1; ≥ 6,0 % +2; ≤ 4,0 % −1; ≤ 3,5 % −2', herkunft: 'MB', quelle: 'BofA-Umfrage über MB', stand: M.fms_datum }),
    einfach({ id: 'putcall', name: 'Put/Call-Ratio Einzelaktien (10 Tage)', x: pcp, regeln: R.REGELN.putcall, einheit: '', skala: 40, text: pcp == null ? '' : `${nf(R.letzte(pc10), 2)}; ${pcp}. Perzentil in 12 Monaten`, was: 'das Put/Call-Perzentil', regel: 'Perzentil ≥ 75 +1; ≥ 90 +2; ≤ 25 −1; ≤ 10 −2', herkunft: 'Murphy (konträr); Schwellen: eigene Faustregel', quelle: 'Cboe', stand: sd(putcall) }),
    ind({ id: 'ii', name: 'Investors Intelligence, Bullen', score: null, regel: 'unter 35 % +1; über 55 % −1', herkunft: 'Murphy', quelle: 'keine freie, regelmäßige Quelle' })
  ];

  /* ---- Intermarket ---- */
  const zi = w(fred.DGS10), zd = zi.length > 63 ? R.letzte(zi) - R.letzte(zi, 63) : null, hy = R.verhaeltnis(t('HYG'), t('IEF'), 63), db = R.veraenderung(t('DBC'), 63);
  const usd = R.veraenderung(t('UUP'), 63), kor = t('SPY').length > 63 && t('IEF').length > 63 ? R.korrelation(R.renditen(t('SPY').slice(-64)), R.renditen(t('IEF').slice(-64))) : null;
  const intermarket = [
    einfach({ id: 'zins', name: '10-jährige US-Rendite, 3 Monate', x: zd, regeln: R.REGELN.zins, einheit: 'pp', skala: 0.7, text: zd == null ? '' : `${(zd > 0 ? '+' : '') + nf(zd, 2)} Pp. auf ${nf(R.letzte(zi), 2)} %`, was: 'die Anleiherendite', regel: '≤ −0,5 Pp. +1; ≤ −1,0 +2; ≥ +0,5 −1; ≥ +1,0 −2', herkunft: 'Murphy (Anleihen führen Aktien); Schwellen: eigene Faustregel', quelle: FR, stand: sd(fred.DGS10) }),
    einfach({ id: 'hygief', name: 'Hochzins- gegen Staatsanleihen (HYG/IEF), 3 Monate', x: hy, regeln: R.REGELN.hygief, skala: 3, text: hy == null ? '' : pz(hy), was: 'Hochzins- gegen Staatsanleihen', regel: '≥ +1 % +1; ≥ +3 % +2; ≤ −1 % −1; ≤ −3 % −2', herkunft: 'MB', quelle: GF, stand: sd(T.HYG) }),
    einfach({ id: 'rohstoffe', name: 'Rohstoffe (DBC), 3 Monate', x: db, regeln: R.REGELN.rohstoffe, skala: 12, text: db == null ? '' : pz(db), was: 'die Rohstoffpreise', regel: '≤ −10 % +1; ≥ +10 % −1; ≥ +20 % −2', herkunft: 'Murphy (Rohstoffe gegen Anleihen); Schwellen: eigene Faustregel', quelle: GF, stand: sd(T.DBC) }),
    einfach({ id: 'yen', name: 'USD/JPY, 3 Monate', x: L.yen3m, regeln: R.REGELN.yen, skala: 5, text: L.yen3m == null ? '' : `${pz(L.yen3m)} auf ${nf(L.usdjpy, 1)}`, was: 'der Yen', regel: '≤ −3 % −1; ≤ −7 % −2', herkunft: 'MB', quelle: 'Google Finance über MB', stand: L.markt_datum })
  ];
  const nurAnzeige = [
    { name: 'US-Dollar (UUP), 3 Monate', text: usd == null ? 'keine Daten' : pz(usd), stand: sd(T.UUP) },
    { name: 'Korrelation Aktien/Anleihen (SPY, IEF), 63 Tage', text: kor == null ? 'keine Daten' : nf(kor, 2) + (kor > 0.2 ? ' – laufen gleich, Anleihen dämpfen kaum' : kor < -0.2 ? ' – laufen gegenläufig, Anleihen dämpfen' : ' – kaum Zusammenhang'), stand: sd(T.IEF) }
  ];

  /* ---- Trend ---- */
  const wk = w(wochen), mc = R.macd(wk), rsi = R.rsi(wk);
  const ueber = s200 == null ? null : kurs > s200, steigt = s200v == null ? null : s200 > s200v;
  const trScore = ueber == null || steigt == null ? null : ueber ? (steigt ? 2 : 1) : steigt ? -1 : -2;
  const x50 = s50 && s200 ? (s50 / s200 - 1) * 100 : null, xk = s200 ? (kurs / s200 - 1) * 100 : null;
  const trendRegeln = steigt ? [['>', 0, 2], ['<=', 0, -1]] : [['>', 0, 1], ['<=', 0, -2]];
  const trend = [
    ind({ id: 'sma200', name: 'Kurs und Richtung der 200-Tage-Linie', score: trScore, x: xk, regeln: trendRegeln, skala: 6, was: 'der S&P 500 gegen seine 200-Tage-Linie', text: trScore == null ? '' : `${pz(xk)} zur Linie (${nf(s200, 0)}), Linie ${steigt ? 'steigt' : 'fällt'}`, regel: 'darüber und steigt +2; darüber und fällt +1; darunter und steigt −1; darunter und fällt −2', herkunft: 'Murphy; Punkte: eigene Faustregel', quelle: FR, stand: sd(S) }),
    einfach({ id: 'sma50200', name: '50- gegen 200-Tage-Linie', x: x50, regeln: R.REGELN.sma50200, skala: 5, text: x50 == null ? '' : `${pz(x50)}`, was: 'die 50- gegen die 200-Tage-Linie', regel: 'darüber +1, darunter −1', herkunft: 'Murphy', quelle: FR, stand: sd(S) }),
    einfach({ id: 'abstand', name: 'Abstand zum 52-Wochen-Hoch', x: abstand, regeln: R.REGELN.abstand, skala: 10, text: `${nf(abstand)} % darunter`, was: 'der Abstand zum Hoch', regel: 'unter 5 % +1; ≥ 10 % −1; ≥ 20 % −2', herkunft: 'eigene Faustregel (10 % Korrektur, 20 % Baisse)', quelle: FR, stand: sd(S) }),
    einfach({ id: 'rendite3m', name: '3-Monats-Rendite', x: r3, regeln: R.REGELN.rendite3m, skala: 8, text: r3 == null ? '' : pz(r3, 2), was: 'die 3-Monats-Rendite', regel: '≥ +5 % +1; ≤ −5 % −1; ≤ −10 % −2', herkunft: 'eigene Faustregel', quelle: FR, stand: sd(S) }),
    ind({ id: 'macd', name: 'MACD (Woche, 12/26/9)', score: mc == null ? null : mc.macd > mc.signal && mc.macd > 0 ? 1 : mc.macd < mc.signal && mc.macd < 0 ? -1 : 0, was: 'der Wochen-MACD', text: mc ? `${nf(mc.macd, 0)}, Signal ${nf(mc.signal, 0)}` : '', regel: 'über Signal- und Nulllinie +1; unter beiden −1', herkunft: 'Murphy', quelle: 'Google Finance über MB (Wochenschlüsse)', stand: sd(wochen), frist: 10 }),
    einfach({ id: 'rsi', name: 'RSI (Woche, 14)', x: rsi, regeln: R.REGELN.rsi, einheit: '', skala: 20, frist: 10, text: rsi == null ? '' : nf(rsi, 0), was: 'der Wochen-RSI', regel: '≤ 30 +1; ≥ 70 −1', herkunft: 'Murphy', quelle: 'Google Finance über MB (Wochenschlüsse)', stand: sd(wochen) })
  ];

  const bereiche = [['breite', 'Marktbreite', breite], ['index', 'Indexvergleich', index], ['stimmung', 'Stimmung', stimmung], ['intermarket', 'Intermarket', intermarket], ['trend', 'Trend & Momentum', trend]]
    .map(([id, name, l]) => ({ id, name, indikatoren: l, ...R.bereichswert(l) }));

  /* ---- Ei: veraltete Werte zählen auch hier nicht ---- */
  const g = (l, id) => { const i = l.find((x) => x.id === id); return i && i.score != null; };
  const ok = g(trend, 'sma200');
  const eingang = {
    abstand: ok ? abstand : null, ueber200: ok ? ueber : null, steigt200: ok ? steigt : null, r3: ok ? r3 : null, G: mb.G, P: mb.P, H: mb.Hei, vix: g(stimmung, 'vix') ? L.vix : null,
    anteil: g(breite, 'anteil') ? anteil : null, anteilVor20: g(breite, 'anteil') ? anteil20 : null,
    anteilKreuz30: g(breite, 'anteil') && anteil != null && ant.length > 20 ? anteil > 30 && Math.min(...ant.slice(-21, -1)) < 30 : null,
    indexHoch: ok ? indexHoch : null, adHoch: g(breite, 'ad') ? adHoch : null, nasdaqUeber: IX[1].ueber, russellUeber: IX[2].ueber, russellAbstand: IX[2].abstand,
    rspspy3: g(breite, 'rspspy') ? rs : null, hochMinusTief: g(breite, 'hochtief') ? hl10 : null, indizesUnter200: g(index, 'indizes200') ? 5 - n200 : null, putcallPerzentil: g(stimmung, 'putcall') ? pcp : null
  };
  const ei = R.eiPunkte(eingang);

  /* ---- Auslöser: nächstgelegene Schwellen, Abstand in Bruchteilen einer typischen Spanne ---- */
  const ausl = (ri) => bereiche.flatMap((b) => b.indikatoren.filter((i) => i.score != null && i.regeln && i.x != null && i.skala).map((i) => {
    const n = R.naechsteSchwelle(i.x, i.regeln, ri); if (!n) return null;
    const e = EINHEIT[i.einheit];
    return { bereich: b.name, name: i.name, aktuell: e(i.x), schwelle: e(n.grenze), abstand: Math.abs(n.grenze - i.x) < 0.05 ? 'liegt praktisch auf der Schwelle' : 'Abstand ' + e(Math.abs(n.grenze - i.x)), von: i.score, nach: n.neu, naehe: Math.abs(n.grenze - i.x) / i.skala };
  }).filter(Boolean)).sort((a, b) => a.naehe - b.naehe).slice(0, 2);

  /* ---- Texte ---- */
  const satz = (b) => {
    if (b.mittel == null) return 'Keine verwertbaren Daten.';
    const s = b.indikatoren.filter((i) => i.score != null), plus = s.filter((i) => i.score > 0).sort((x, y) => y.score - x.score), minus = s.filter((i) => i.score < 0).sort((x, y) => x.score - y.score);
    const p = plus[0], m = minus[0];
    const was = (i) => i.was + ' (' + (i.score > 0 ? '+' : '−') + Math.abs(i.score) + ')';
    if (b.ampel === 'günstig') return `Stützt den Markt, vor allem ${was(p)}${m ? '; dagegen spricht ' + was(m) : ''}.`;
    if (b.ampel === 'ungünstig') return `Belastet den Markt, vor allem ${was(m)}${p ? '; dafür spricht ' + was(p) : ''}.`;
    return p && m ? `Kein klares Bild: Dafür spricht ${was(p)}, dagegen ${was(m)}.` : p ? `Leicht positiv durch ${was(p)}, sonst unauffällig.` : m ? `Leicht negativ durch ${was(m)}, sonst unauffällig.` : 'Alle Werte liegen im neutralen Bereich.';
  };
  bereiche.forEach((b) => { b.satz = satz(b); });
  const wider = [];
  const da = bereiche.filter((b) => b.mittel != null);
  for (const a of da) for (const b of da) if (a.ampel === 'günstig' && b.ampel === 'ungünstig') wider.push({ text: `${a.name} ist günstig (${(a.mittel > 0 ? '+' : '') + nf(a.mittel, 2)}), ${b.name} ungünstig (${nf(b.mittel, 2)}).`, d: a.mittel - b.mittel });
  if (mb.G != null) for (const b of da) if ((b.ampel === 'günstig' && mb.G <= -0.4) || (b.ampel === 'ungünstig' && mb.G >= 0.4)) wider.push({ text: `${b.name} ist ${b.ampel} (${(b.mittel > 0 ? '+' : '') + nf(b.mittel, 2)}), der Faktor Geld aber ${mb.G < 0 ? 'negativ' : 'positiv'} (${(mb.G > 0 ? '+' : '') + nf(mb.G, 2)}).`, d: Math.abs(b.mittel - mb.G) });
  if (!wider.length && da.length > 1) {
    const s = da.slice().sort((a, b) => b.mittel - a.mittel), a = s[0], b = s[s.length - 1];
    if (a.mittel - b.mittel >= 0.4) wider.push({ text: `Kein Gegensatz günstig/ungünstig; am weitesten auseinander liegen ${a.name} (${(a.mittel > 0 ? '+' : '') + nf(a.mittel, 2)}) und ${b.name} (${(b.mittel > 0 ? '+' : '') + nf(b.mittel, 2)}).`, d: a.mittel - b.mittel });
  }
  wider.sort((a, b) => b.d - a.d);

  /* ---- Reihen für die Charts ---- */
  const kurz = (reihe, n, d = 2) => (reihe || []).slice(-n).map((x) => [x.d, Math.round(x.v * 10 ** d) / 10 ** d]);
  const smaR = (reihe, n, m) => { const a = w(reihe), o = []; for (let i = Math.max(n - 1, a.length - m); i < a.length; i++) o.push([reihe[i].d, Math.round(R.schnitt(a.slice(i - n + 1, i + 1)) * 100) / 100]); return o; };
  const idx = (reihe, n) => { const a = (reihe || []).slice(-n); return a.map((x) => [x.d, Math.round(10000 * x.v / a[0].v) / 100]); };
  const hyR = T.HYG.length === T.IEF.length ? T.HYG.map((x, i) => ({ d: x.d, v: x.v / T.IEF[i].v })) : [];
  const charts = {
    breite: { sp: kurz(S, 252), ad: kurz(ad, 252, 0), anteil: kurz(T.anteil200, 81, 1) },
    index: [['S&P 500', S], ['Nasdaq', fred.NASDAQCOM], ['Russell 2000', T.RUT], ['Dow Industrials', fred.DJIA], ['Dow Transports', fred.DJTA]].map(([n, a]) => ({ name: n, werte: idx(a, 127) })),
    stimmung: kurz(fred.VIXCLS, 252),
    intermarket: [['HYG/IEF', hyR], ['Rohstoffe (DBC)', T.DBC], ['US-Dollar (UUP)', T.UUP]].map(([n, a]) => ({ name: n, werte: idx(a, 127) })),
    trend: { kurs: kurz(S, 252), s50: smaR(S, 50, 252), s200: smaR(S, 200, 252) }
  };
  return { stand: sd(S), sp500: kurs, bereiche, nurAnzeige, indizes: IX, ei, eingang, faktoren: { G: mb.G, P: mb.P, H: mb.H, Hei: mb.Hei, komponenten: mb.komponenten }, extreme: mb.extreme,
    ausloeser: { hoch: ausl(1), runter: ausl(-1) }, widersprueche: wider.map((x) => x.text), charts, sektoren: sekUeber, tag: tag(sd(S)) };
}
