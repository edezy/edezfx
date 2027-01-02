// Un test par correction. Prix et annonces FABRIQUÉS, réseau coupé. Lancer : node tests/test_site.js
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), erreurs = [];
  p.on('pageerror', e => erreurs.push(e.message));
  await p.route(/^https?:/, r => r.abort());
  await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await p.waitForTimeout(3000);
  let ko = 0;
  const test = async (nom, f) => { try { await f(); console.log('OK ', nom); } catch (e) { ko++; console.log('KO ', nom, '\n    ', e.message.split('\n')[0]); } };
  const ev = f => p.evaluate(f);
  const base = `({mode:'live',age:5,ouvert:true,retard:.5,n:800,calOk:true,ev:[],curs:['EUR','USD'],now:1e12,atr:10,spread:1,max:20})`;
  const juger = m => p.evaluate(`gfJuger(Object.assign(${base},${m}))`);

  await test('1. annonces à venir exportées même après 8 annonces passées', async () => {
    const r = await ev(() => { const n = Date.now(); EV.length = 0;
      for (let k = 12; k > 0; k--) EV.push({ ts: n - k * 36e5, c: 'USD', t: 'passée ' + k, i: 1, f: null, p: null, a: null });
      EV.push({ ts: n + 37 * 6e4, c: 'USD', t: 'FOMC Meeting Minutes', i: 3, f: null, p: null, a: null }); return aiEvents(); });
    assert.strictEqual(r[0].titre, 'FOMC Meeting Minutes'); assert.strictEqual(r[0].dans_minutes, 37);
  });
  await test('2. valeur publiée et son lien repris du calendrier', async () => {
    const r = await ev(() => calParse([{ date: '2026-12-31T08:30:00-05:00', title: 'Unemployment Claims', country: 'USD', impact: 'Low', actual: '188K', actual_url: 'https://fred.stlouisfed.org/series/ICSA' }])[0]);
    assert.strictEqual(r.a, 188000); assert.ok(r.au.endsWith('ICSA'));
  });
  await test('3. ATTENDRE de -30 à +30 min autour d\'une annonce forte', async () => {
    for (const [m, attendu] of [[31, 0], [30, 1], [0, 1], [-30, 1], [-31, 0]])
      assert.strictEqual((await juger(`{ev:[{ts:1e12+${m}*6e4,c:'USD',i:3,t:'x'}]}`)).length, attendu, m + ' min');
    assert.strictEqual((await juger(`{ev:[{ts:1e12,c:'USD',i:2,t:'x'}]}`)).length, 0);
  });
  await test('4. prix de 874 s : périmé', async () => {
    assert.ok((await juger('{age:874}'))[0].startsWith('Prix périmé (874 s)')); assert.strictEqual((await juger('{age:60}')).length, 0);
    await ev(() => { S.mode = 'live'; S.tickAt = { [S.pair.s]: Date.now() - 874000 }; }); await p.waitForTimeout(1300);
    assert.ok((await p.textContent('#mode')).startsWith('Prix périmé')); assert.ok((await p.textContent('#gbar')).includes('ATTENDRE'));
  });
  await test('5. chiffres officiels datés, liés, et ignorés une fois périmés', async () => {
    const r = await ev(() => ({ l: OFF.L, v: macVal('USD', 'infl'), apres: (() => { const n = Date.now; Date.now = () => OFF.fin + 1; const x = macVal('USD', 'infl'); Date.now = n; return x; })() }));
    assert.ok(r.l.every(x => /^https:\/\/www\.(federalreserve\.gov|bls\.gov|bea\.gov|ecb\.europa\.eu|bankofengland\.co\.uk|boj\.or\.jp|snb\.ch|rba\.gov\.au|bankofcanada\.ca|rbnz\.govt\.nz)\//.test(x.url) && x.publie && x.source));
    assert.strictEqual(r.v, 3.7); assert.notStrictEqual(r.apres, 3.7);
  });
  await test('6. aucune source écrite par l\'IA n\'est affichée', async () => {
    const h = await ev(() => aiBars([{ titre: 't', poids: 100, sens: 'achat', explication: 'e', source: 'https://exemple.invalid' }]));
    assert.ok(!h.includes('exemple.invalid'));
  });
  await test('7. annonce à venir retirée des poids', async () => {
    assert.deepStrictEqual(await ev(() => gfSansAnnonces([{ titre: 'Taux' }, { titre: 'Minutes', type: 'annonce_a_venir' }, { titre: 'Prochaine réunion de la Fed' }]).map(x => x.titre)), ['Taux']);
  });
  await test('8. Ichimoku : rien sous 100 bougies, valeurs justes au-delà', async () => {
    const r = await ev(() => { const C = Array.from({ length: 120 }, (_, i) => ({ h: i + 2, l: i, c: i + 1, o: i + 1 })); return [gfIchimoku(C.slice(0, 99), 2), gfIchimoku(C, 2)]; });
    assert.strictEqual(r[0], null); assert.strictEqual(r[1].tenkan, 116); assert.strictEqual(r[1].kijun, 107.5); assert.strictEqual(r[1].chikou.comparee_a, 95);
  });
  await test('9. supports présents et zones qui se chevauchent fusionnées', async () => {
    const r = await ev(() => gfZones([{ lo: 1.06727, hi: 1.06749 }, { lo: 1.06749, hi: 1.0676 }], [{ p: 1.05954 }, { p: 1.05958 }], 1.06023, .0005, 5));
    assert.deepStrictEqual(r, [{ type: 'support', bas: 1.05954, haut: 1.05958 }, { type: 'resistance', bas: 1.06727, haut: 1.0676 }]);
  });
  await test('10. frais / ATR au-dessus du seuil réglable : refus', async () => {
    assert.ok((await juger('{atr:5,spread:1.5}'))[0].includes('30 %')); assert.strictEqual((await juger('{atr:5,spread:1.5,max:35}')).length, 0);
  });
  await test('11. test long : nombre de trades et R moyen, frais inclus, réglages rétablis', async () => {
    const r = await ev(() => { const C = simHistory(S.pair, '15m', 3000), avant = JSON.stringify(S.bt.cfg), n = S.candles.length; const x = gfTest(C); return { x, ok: avant === JSON.stringify(S.bt.cfg) && n === S.candles.length }; });
    assert.ok(r.ok && r.x.spread_inclus && r.x.bougies === 3000 && r.x.trades > 0 && isFinite(r.x.resultat_moyen_R));
  });
  await test('12. donnée manquante : ATTENDRE avec la raison', async () => {
    for (const m of ['{calOk:false}', '{atr:null}', '{n:40}', '{age:Infinity}', "{mode:'sim'}", '{ouvert:false}', '{retard:9}']) assert.ok((await juger(m)).length > 0, m);
    assert.strictEqual((await juger('{}')).length, 0);
  });
  await test('13. direction seulement si fondamental et graphique concordent', async () => {
    const r = await ev(() => { const d = (biais, mac) => { S.ai.fund[S.pair.s] = biais ? { biais, _t: Date.now() } : null; return gfFond(mac).d; };
      const s = { S: S.mode }; return [d(null, null), d(null, .4), d('achat', -.4), d('vente', -.4), d('neutre', .4)]; });
    assert.deepStrictEqual(r, [0, 1, 0, -1, 0]);
    const e = await ev(() => { const x = engAnalyze(); return { dir: x.dir, n: x.raisons.length }; });
    assert.ok(e.dir === 0 && e.n > 0);
  });
  await test('14. forex : fondamental calculé avec les taux officiels, métal non noté sur le seul taux', async () => {
    const r = await ev(() => { const avant = S.pair, mac = JSON.stringify(S.mac); CURS.forEach(c => S.mac[c] = { rate: '', infl: '', gdp: '', unemp: '' });
      const f = s => { S.pair = PAIRS.find(p => p.s === s); S.ai.fund[s] = null; return { m: macPaire(macScore()), f: gfFond() }; };
      const out = { eu: f('EUR/USD'), uj: f('USD/JPY'), gu: f('GBP/USD'), or: f('XAU/USD') };
      CURS.forEach((c, i) => S.mac[c].unemp = String(3 + i / 2)); out.or2 = f('XAU/USD'); S.mac = JSON.parse(mac); S.pair = avant; return out; });
    assert.strictEqual(r.eu.f.d, -1); assert.strictEqual(r.uj.f.d, 1); assert.strictEqual(r.gu.f.d, 0); assert.strictEqual(r.gu.f.why, 'Fondamental neutre');
    assert.strictEqual(r.or.m, null); assert.ok(r.or.f.why.startsWith('Métal')); assert.ok(r.or2.m !== null);
  });
  await test('15. taille : la perte au stop, frais compris, ne dépasse pas le risque choisi', async () => {
    const r = await ev(() => { const avant = S.pair, out = {};
      const f = (s, px, d) => { S.pair = PAIRS.find(p => p.s === s); $('pl_bal').value = 1000; $('pl_risk').value = 1;
        const c = planCalc({ side: 'long', entry: px, sl: px - d, tp: px + 2 * d }); return { c, frais: axCost(S.pair).cost(px) }; };
      out.eu = f('EUR/USD', 1.14, .0007); out.btc = f('BTC/USDT', 60000, 200);
      const cap = S.jc.cap; S.jc.cap = 100000; const p = PAIRS.find(x => x.s === 'BTC/USDT'), a = axSize(p, 60000, 600, 1), m = mxMeta(p); S.jc.cap = cap;
      out.robot = { perte: a.q * m.contract * (600 + axCost(p).cost(60000)), cash: a.cash, q: a.q }; S.pair = avant; return out; });
    assert.strictEqual(r.eu.c.size, '0.11 lot'); assert.ok(parseFloat(r.eu.c.size) * 1e5 * (.0007 + r.eu.frais) <= 10);
    assert.ok(Math.abs(parseFloat(r.btc.c.size) * (200 + r.btc.frais) - 10) < .05);
    assert.ok(r.robot.q > 0 && r.robot.perte <= r.robot.cash + 1e-9, JSON.stringify(r.robot));
  });
  await test('15 bis. le risque affiché est celui du lot arrondi, jamais plus que le risque choisi', async () => {
    const r = await ev(() => { const avant = S.pair; S.pair = PAIRS.find(p => p.s === 'EUR/USD'); $('pl_bal').value = 1000; $('pl_risk').value = 1;
      const c = planCalc({ side: 'long', entry: 1.14, sl: 1.1388, tp: 1.1424 }); S.pair = avant; return c; });
    assert.strictEqual(r.size, '0.07 lot'); assert.ok(Math.abs(r.perte - .07 * 1e5 * (.0012 + r.frais)) < 1e-6 && r.perte <= 10);
  });
  await test('16. le blocage s\'appelle « Frais / ATR », pas « Spread / ATR »', async () => {
    assert.ok((await juger('{atr:5,spread:1.5}'))[0].startsWith('Frais / ATR = '));
  });
  await test('17. « 0.00 lot » expliqué, avec ou sans objectif', async () => {
    for (const tp of ['px+.004', 'null']) {
      const m = await ev(`(()=>{const avant=S.pair;S.pair=PAIRS.find(p=>p.s==='EUR/USD');const px=1.14;$('pl_bal').value=20;$('pl_risk').value=1;
        S.plan[S.pair.s]={side:'long',t:S.candles.at(-1).t,entry:px,sl:px-.002,tp:${tp}};renderPlan();const o=$('pl_msg').textContent+' '+$('pl_cons').textContent;
        delete S.plan[S.pair.s];$('pl_bal').value=1000;S.pair=avant;renderPlan();return o})()`);
      assert.ok(m.includes('0,01'), tp + ' : ' + m);
    }
  });
  await test('18. vues : Propre par défaut, toutes les cases restent, « Mes choix » se garde', async () => {
    const lire = () => ev(() => ({ vue: $('vue').value, clean: S.clean, on: VUE_K.filter(k => $('i_' + k).checked), cases: VUE_K.filter(k => $('i_' + k)).length }));
    let r = await lire(); assert.deepStrictEqual([r.vue, r.clean, r.on.sort(), r.cases], ['propre', true, ['cd', 'lg'], 13]);
    await p.selectOption('#vue', 'tout'); assert.strictEqual((await lire()).on.length, 13);
    await p.selectOption('#vue', 'analyse'); assert.ok((await lire()).on.includes('ich'));
    await ev(() => { const e = $('i_ema'); e.checked = true; e.dispatchEvent(new Event('change')); });
    r = await lire(); assert.strictEqual(r.vue, 'perso'); assert.ok(r.on.includes('ema') && !r.clean);
    await p.selectOption('#vue', 'propre'); await p.selectOption('#vue', 'perso'); assert.ok((await lire()).on.includes('ema'));
    await ev(() => { localStorage.removeItem('ind'); vueAppliquer('propre'); });
  });
  await test('19. téléphone : le graphique tient en entier dans l\'écran', async () => {
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(600);
    const r = await ev(() => { scrollTo(0, 0); const b = $('cv').getBoundingClientRect(); return { bas: b.bottom, h: b.height, vh: innerHeight }; });
    assert.ok(r.bas <= r.vh && r.h >= 300, JSON.stringify(r));
    await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(600);
    assert.strictEqual(await ev(() => $('cv').style.height), '');
  });
  await test('20. mes frais : la case de chaque paire change le lot, Lignes et Jour ; vide = valeur supposée', async () => {
    await ev(() => tabTo('fr'));
    assert.strictEqual(await ev(() => document.querySelectorAll('#fr_tout input').length), await ev(() => PAIRS.length));
    const saisir = (s, v) => p.evaluate(([s, v]) => { const i = document.querySelector('#fr_tout label[data-s="' + s + '"] input'); i.focus(); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }, [s, v]);
    const lire = () => ev(() => { const avant = S.pair, f = s => PAIRS.find(p => p.s === s); S.pair = f('EUR/USD'); $('pl_bal').value = 1000; $('pl_risk').value = 1;
      const o = { lot: planCalc({ side: 'long', entry: 1.14, sl: 1.1388, tp: 1.1424 }).size, frais: axCost(S.pair).cost(1.14), lg: lgFrais(S.pair, 1.14), jr: jrM(f('BTC/USDT'), 60000).frais, gbp: axCost(f('GBP/USD')).cost(1.3) }; S.pair = avant; return o; });
    const a = await lire();
    await saisir('EUR/USD', '3,5'); await saisir('BTC/USDT', '0,2');
    const b = await lire();
    assert.ok(Math.abs(b.frais - .00035) < 1e-12); assert.strictEqual(a.lot, '0.07 lot'); assert.strictEqual(b.lot, '0.06 lot');
    assert.ok(Math.abs(b.lg - .00035 / 1.14) < 1e-12); assert.ok(Math.abs(b.jr - .0022) < 1e-12); assert.strictEqual(b.gbp, a.gbp);
    assert.strictEqual(await ev(() => JSON.parse(localStorage.getItem('rob')).cost['EUR/USD']), 3.5);
    await saisir('EUR/USD', 'abc'); assert.strictEqual(await ev(() => S.rb.cost['EUR/USD']), 3.5);
    await saisir('EUR/USD', '19'); assert.ok((await ev(() => document.querySelector('#fr_tout label[data-s="EUR/USD"] .fr_m').textContent)).startsWith('⚠'));
    await saisir('EUR/USD', ''); await saisir('BTC/USDT', '');
    assert.deepStrictEqual(await lire(), a);
  });
  await test('21. case unique : ATTENDRE par défaut, ACHAT seulement sur une règle vérifiée sans blocage', async () => {
    const r = await ev(() => { const b = { paire: 'BTC/USDT', tf: '4h', mode: 'live', forex: false, blocs: [], etat: 'pret', sig: { d: 1, parti: .1 }, cours: 0, fond: null };
      const j = m => cuJuger(Object.assign({}, b, m));
      return [j({}), j({ sig: { d: -1, parti: 0 } }), j({ paire: 'EUR/USD', forex: true }), j({ tf: '1h' }), j({ mode: 'sim' }), j({ mode: 'replay' }), j({ sig: null }), j({ sig: null, cours: 1 }),
        j({ sig: { d: 1, parti: .8 } }), j({ blocs: ['Marché fermé'] }), j({ paire: 'XAU/USD', fond: { d: -1 } }), j({ paire: 'XAU/USD', fond: { d: 0, why: 'Fondamental neutre' } }), j({ paire: 'XAU/USD', fond: { d: 1 } }), j({ sig: { d: 1, parti: 0, petit: true } })]; });
    assert.deepStrictEqual(r.map(x => x.v), ['ACHAT', 'VENTE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ATTENDRE', 'ACHAT', 'ATTENDRE']);
    assert.ok(r[2].raisons[0].includes('forex')); assert.ok(r[7].raisons[0].includes('en retard')); assert.ok(r[9].raisons[0].includes('Marché fermé'));
  });
  await test('22. case unique à l\'écran : entrée, stop et quantité avec les frais', async () => {
    const r = await ev(() => { const g = { lgGet, lgTrades, gfRaisons }, avant = { pair: S.pair, tf: S.tf, mode: S.mode, c: S.candles, cap: S.jc.cap, risk: LG.risk };
      S.pair = PAIRS.find(p => p.s === 'BTC/USDT'); S.tf = '4h'; S.mode = 'live'; S.candles = [{ t: 0, o: 60000, h: 60100, l: 59900, c: 60000 }]; S.jc.cap = 1000; LG.risk = 1;
      window.lgGet = () => ({ n: 1 }); window.gfRaisons = () => []; window.lgTrades = () => [{ e: { i: 0 }, note: 70, tr: { d: 1, e: 60000, sl0: 59000, sl: 59000, risk: 1000, x: null } }];
      cuMaj(); const o = { v: $('gbar').dataset.v, txt: $('gbar').textContent, q: lgQte(S.pair, { e: 60000, risk: 1000 }), f: lgFrais(S.pair, 60000) };
      Object.assign(window, g); S.pair = avant.pair; S.tf = avant.tf; S.mode = avant.mode; S.candles = avant.c; S.jc.cap = avant.cap; LG.risk = avant.risk; cuMaj(); return o; });
    assert.strictEqual(r.v, 'ACHAT'); assert.ok(r.f > 0 && Math.abs(r.q.q - 10 / (1000 + r.f * 60000)) < 1e-12 && r.q.q < .01, JSON.stringify(r.q));
    assert.ok(/Entrée.*Stop.*Quantité/.test(r.txt) && r.txt.includes(r.q.txt), r.txt);
  });
  await test('export et onglets : aucune erreur, rien de retiré', async () => {
    const t = await ev(() => aiCopyText().t), j = JSON.parse(t.slice(t.indexOf('{"paire"')));
    assert.ok(j.ichimoku && j.decision_site.decision === 'ATTENDRE' && j.dernieres_bougies.length === 100);
    for (const h of await p.$$('.tabs button')) { await h.click(); await p.waitForTimeout(150); }
    assert.deepStrictEqual(erreurs, []);
  });
  await b.close(); console.log(ko ? ko + ' échec(s)' : 'Tout est passé'); process.exit(ko ? 1 : 0);
})();
