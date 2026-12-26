# Unabhängige Kontrolle (anderer Code, andere Sprache) der Werte in daten/ergebnis.json
import csv, json, datetime as dt
E = json.load(open('daten/ergebnis.json')); ind = {i['id']: i for b in E['bereiche'] for i in b['indikatoren']}
f = lambda n: [float(r[1]) for r in list(csv.reader(open(f'daten/fred/{n}.csv')))[1:] if r[1] not in ('', '.')]
rows = [r for r in csv.DictReader(open('daten/technik.csv')) if r['datum']][::-1]
z = lambda s: float(s.replace(',', '.'))
col = lambda k: [z(r[k]) for r in rows if r[k]]
sp = f('SP500'); m = lambda a: sum(a) / len(a)
def ema(a, n):
    e = a[0]; o = [e]
    for x in a[1:]: e = x * 2 / (n + 1) + e * (1 - 2 / (n + 1)); o.append(e)
    return o
w = []
for r in list(csv.reader(open('daten/mb/kurse.csv')))[1:]:
    if len(r) > 1 and r[1]: w.append(z(r[1]))
g, v = col('gewinner'), col('verlierer'); net = [1000 * (a - b) / (a + b) for a, b in zip(g, v) if a + b]  # Tage ohne Daten (0/0) überspringen
ax, bx = ema(w, 12), ema(w, 26); mac = [a - b for a, b in zip(ax, bx)]
d = [b - a for a, b in zip(w, w[1:])]; up = m([max(x, 0) for x in d[:14]]); dn = m([max(-x, 0) for x in d[:14]])
for x in d[14:]: up = (up * 13 + max(x, 0)) / 14; dn = (dn * 13 + max(-x, 0)) / 14
pc = [float(r[1]) for r in list(csv.reader(open('daten/putcall.csv')))[1:]]; p10 = [m(pc[i - 9:i + 1]) for i in range(9, len(pc))][-252:]
R, S, H, I = col('RSP'), col('SPY'), col('HYG'), col('IEF'); hl = [(a - b) / 5.03 for a, b in zip(col('neue_hochs'), col('neue_tiefs'))]
soll = {
 'sma200': (sp[-1] / m(sp[-200:]) - 1) * 100, 'sma50200': (m(sp[-50:]) / m(sp[-200:]) - 1) * 100, 'abstand': (1 - sp[-1] / max(sp[-252:])) * 100, 'rendite3m': (sp[-1] / sp[-64] - 1) * 100,
 'rsi': 100 * up / (up + dn), 'mcclellan': ema(net, 19)[-1] - ema(net, 39)[-1], 'hochtief': m(hl[-10:]), 'rspspy': (R[-1] / S[-1] * S[-64] / R[-64] - 1) * 100, 'hygief': (H[-1] / I[-1] * I[-64] / H[-64] - 1) * 100,
 'zins': f('DGS10')[-1] - f('DGS10')[-64], 'putcall': 100 * sum(x <= p10[-1] for x in p10) / len(p10), 'rohstoffe': (col('DBC')[-1] / col('DBC')[-64] - 1) * 100 }
schlecht = 0
for k, s in soll.items():
    ist = ind[k]['x']; ok = abs(ist - s) < (0.51 if k == 'putcall' else 1e-6 * max(1, abs(s))); schlecht += not ok
    print(f"{'ok ' if ok else 'ABWEICHUNG'} {k:10} Skript {ist:.4f}  Kontrolle {s:.4f}")
print('MACD', round(mac[-1], 1), 'Signal', round(ema(mac, 9)[-1], 1), '| Seite:', ind['macd']['text'])
ad = sum(a - b for a, b in zip(g, v)); print('AD-Linie Summe', ad, '| Sheet:', col('ad_linie_sheet')[-1])
# Ei-Punkte von Hand aus den Eingangswerten
e = E['eingang']; n = lambda x: int(bool(x)); G, P, Hn, a, r3, ue, st = (e[k] for k in ('G', 'P', 'H', 'abstand', 'r3', 'ueber200', 'steigt200')); pan = e['vix'] >= 30 and a >= 15
hand = {'A1': 2 * n(r3 > 0 and (not ue or a >= 5)) + n(G >= .4) + n(P <= -.4) + n(Hn >= .4) + n(e['anteilKreuz30']),
 'A2': 2 * n(ue and st) + n(a < 5) + n(G > 0) + n(-.4 < P < .7) + n(e['indexHoch'] and e['adHoch']) + n(e['nasdaqUeber'] and e['russellUeber']),
 'A3': 2 * n(ue and a < 3) + n(G <= -.4) + n(Hn <= -.4) + n(P >= .7) + n((e['indexHoch'] and not e['adHoch']) or e['russellAbstand'] > 5 or e['rspspy3'] <= -3),
 'B1': min(3, 2 * n(3 <= a < 10) + n(ue != st) + n(r3 < 0)) + n(G <= -.4) + n(Hn <= -.4) + n(e['hochMinusTief'] < 0 and a < 10),
 'B2': (0 if pan else min(3, 2 * n(not ue or a >= 10) + n(not ue and not st) + n(r3 < 0))) + n(G <= -.4) + n(-1 < P <= -.4) + n(e['anteil'] < 40 and e['anteil'] < e['anteilVor20']) + n(e['indizesUnter200'] >= 3),
 'B3': (3 if pan else n(a >= 15) + n(P <= -1)) + n(Hn >= .4) + n(e['anteil'] < 20) + n(e['putcallPerzentil'] >= 90)}
for k, x in hand.items():
    ist = E['ei']['phasen'][k]['punkte']; schlecht += ist != x; print('Ei', k, 'Skript', ist, 'Kontrolle', x)
print('ALLES GLEICH' if not schlecht else f'{schlecht} ABWEICHUNGEN'); raise SystemExit(bool(schlecht))
