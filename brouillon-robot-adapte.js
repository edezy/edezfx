/* BROUILLON, pas encore branché au site (27/12/2026). Robot adapté à chaque actif : profils, protection du capital,
   suivi des trades. Le moteur de calcul (TRN) est déjà dans index.html. Ne pas charger ce fichier seul. */
/* ===== Robot adapté à l'actif : règle « tendance H4 » (moteur TRN) essayée sur le passé, profil par actif, protection du capital ===== */
var AX={bars:{},res:{},msg:'',busy:0,cfg:{risk:.5,max:'un',dd:15,auto:1,al:1,watch:['BTC/USDT','ETH/USDT','BNB/USDT','SOL/USDT','XAU/USD']},open:[],hist:[],seen:[],stop:0,check:0};
try{const g=(k,v)=>JSON.parse(localStorage.getItem(k)||v);Object.assign(AX.cfg,g('axc','{}'));AX.open=g('axo','[]');AX.hist=g('axh','[]');AX.seen=g('axn','[]');AX.stop=+g('axs','0')||0;AX.check=+g('axk','0')||0}catch(e){}
if(![.25,.5,1].includes(+AX.cfg.risk))AX.cfg.risk=.5;if(!['un','mix','deux'].includes(AX.cfg.max))AX.cfg.max='un';if(![10,15,20].includes(+AX.cfg.dd))AX.cfg.dd=15;
if(!Array.isArray(AX.cfg.watch))AX.cfg.watch=[];['open','hist','seen'].forEach(k=>{if(!Array.isArray(AX[k]))AX[k]=[]});
const axSave=()=>{save('axc',AX.cfg);save('axo',AX.open);save('axh',AX.hist.slice(-300));save('axn',AX.seen.slice(-200));save('axs',AX.stop);save('axk',AX.check)};
/* Essais hors site avec le même calcul : [gain moyen par trade en R, nombre de trades], période ancienne puis récente. */
const AXP={'BTC/USDT':{st:'ok',f:1,a:[.43,232],b:[.32,108]},'ETH/USDT':{st:'ok',f:1,a:[.38,247],b:[.21,122]},'BNB/USDT':{st:'ok',f:1,a:[.43,218],b:[.23,120]},
 'SOL/USDT':{st:'half',f:.5,a:[.39,122],b:[.04,115]},'XRP/USDT':{st:'paper',f:0,a:[.08,184],b:[-.05,122]},'XAU/USD':{st:'ok',f:1,a:[.16,244],b:[.22,138]}};
const AXFX=['EUR/USD','GBP/USD','USD/JPY','AUD/USD','USD/CAD','USD/CHF','EUR/JPY','GBP/JPY','EUR/GBP','EUR/CHF','AUD/JPY'];
const AXST={ok:['TESTÉ','Gagnant sur les essais','up'],half:['FRAGILE','Fragile : risque divisé par 2',''],paper:['FICTIF','Observation seulement','dn']};
const axProf=p=>AXP[p.s]||{st:'paper',f:0,fx:!p.bin&&!p.cat&&!/^XA/.test(p.s)?(AXFX.includes(p.s)?1:2):0};
function axProof(p){const P=axProf(p);
 if(AXP[p.s]){const per=p.bin?['avant 2024','2024 à 2026']:['2013 à mars 2022','avril 2022 à nov. 2026'];return per[0]+' : '+rbSg(P.a[0])+' R par trade ('+P.a[1]+' trades) · '+per[1]+' : '+rbSg(P.b[0])+' R ('+P.b[1]+' trades)'}
 return P.fx?(P.fx>1?'Paire non essayée. ':'')+'Sur 11 paires de devises (2013 à 2022), cette règle a PERDU : −0.08 R par trade (2849 trades)':'Actif jamais essayé : aucune preuve'}
const axHm=t=>new Date(t*1000).toISOString().slice(11,16)+' GMT',axDM=t=>{const s=new Date(t*1000).toISOString();return s.slice(8,10)+'/'+s.slice(5,7)+' à '+s.slice(11,16)+' GMT'};
/* ---------- Données : bougies H4 et D1 terminées (hors crypto : sans le week-end) ---------- */
const axClosed=(p,h4,d1,now)=>({h4:h4.filter(c=>c.t+14400<=now&&(p.bin||forexOpen(c.t)||forexOpen(c.t+14399))),d1:d1.filter(c=>c.t+86400<=now&&(p.bin||![0,6].includes(new Date(c.t*1000).getUTCDay())))});
/* Une nouvelle demande seulement quand une bougie H4 est finie. */
async function axLoad(p){const B=AX.bars[p.s]=AX.bars[p.s]||{},now=Date.now()/1000;
 if(!B.h4||(now>=B.next&&now-B.at>60&&(p.bin||forexOpen(now|0)||now-B.at>3600))){
  const n=B.h4?Math.min(1000,Math.ceil((now-B.at)/14400)+10):p.bin?1000:1500,m=B.d1?Math.min(500,Math.ceil((now-B.at)/86400)+5):500;
  const h4=await mxPage(p,'4h',n,0),d1=await mxPage(p,'1D',m,0);if(!h4.length||!d1.length)throw new Error('aucune bougie reçue');
  B.h4=mxMerge(B.h4||[],h4).slice(-6000);B.d1=mxMerge(B.d1||[],d1).slice(-3000);B.at=now}
 const data=axClosed(p,B.h4,B.d1,now),L=data.h4[data.h4.length-1];B.next=L?L.t+28830:0;return data}
/* Prix réel récent, sinon null (jamais un prix inventé). */
async function axPrice(p){const age=p.bin?90000:180000;let x=realPx(p.s,age);if(x!=null)return x;
 try{if(p.bin){const j=await(await ftimeout('https://api.binance.com/api/v3/ticker/price?symbol='+p.bin,8000)).json();setReal(p.s,+j.price)}else if(S.key&&!p.oa)await tdPrices([p.s])}catch(e){}
 x=realPx(p.s,age);if(x!=null)return x;
 const B=AX.bars[p.s],L=B&&B.h4&&B.h4[B.h4.length-1],now=Date.now()/1000;return L&&now-B.at<120&&now<L.t+14400?L.c:null}
/* Frais identiques aux essais : spread et frais à l'aller-retour, puis frais par nuit. */
function axCost(p){const c=rbCost(p);return{cost:x=>p.bin?x*(c/100+.0002):rbCostPx(p,c,x),swap:(x,d)=>p.bin?(d<0?x*.0003:0):p.cat||/^XA/.test(p.s)?x*.0002:.5*pipSize(p)}}
/* ---------- Annonces ---------- */
const axCurs=p=>p.bin||/^XA/.test(p.s)?['USD']:[mxMeta(p).b,mxMeta(p).q].filter(c=>CURS.includes(c));
function axNews(p){const now=Date.now(),c=axCurs(p);return EV.filter(e=>e.i>=3&&e.ts>now-30*6e4&&e.ts<now+60*6e4&&(c.includes(e.c)||e.c==='ALL')).sort((a,b)=>a.ts-b.ts)}
const axCalOk=()=>{let t=0;try{t=+localStorage.getItem('calt')||0}catch(e){}return Date.now()-t<30*36e5||Date.now()-AX.check<4*36e5};
/* ---------- Protection du capital (vaut aussi pour le robot D1/H4/H1/M15) ---------- */
function axDD(){let eq=+S.jc.cap||0,pk=eq;S.jr.slice().sort((a,b)=>a.ts-b.ts).forEach(t=>{eq+=+t.res||0;pk=Math.max(pk,eq)});return pk>0?(pk-eq)/pk*100:0}
function axStops(){const out=[],j=jRisk(),dd=axDD(),day=dayKey(Date.now());
 if(AX.stop)out.push('Arrêt d\'urgence activé');
 if(dd>=AX.cfg.dd)out.push('Capital en baisse de '+dd.toFixed(1)+' % depuis son plus haut (limite '+AX.cfg.dd+' %) : arrêt');
 if(j.hitLoss)out.push('Limite de perte du jour atteinte (Journal)');
 if(j.hitN)out.push('Nombre maximum de trades du jour atteint (Journal)');
 if(Math.max(S.jr.filter(t=>t.res<0&&dayKey(t.ts)===day).length,AX.hist.concat(MX.hist).filter(t=>t.r<0&&dayKey(t.tx*1000)===day).length)>=3)out.push('3 pertes aujourd\'hui : arrêt jusqu\'à demain');
 return out}
const axPos=()=>AX.open.concat(MX.open);
function axLimit(p){const o=axPos(),who=o.map(t=>t.s).join(', '),mx=MX.open.length?' (pas pris ? retirez-le avec la règle « Multi-unités »)':'';
 if(o.some(t=>t.s===p.s))return'Un trade est déjà ouvert sur cet actif'+mx;
 if(AX.cfg.max==='un'&&o.length)return'Un trade est déjà ouvert ('+who+') : un seul à la fois'+mx;
 if(AX.cfg.max==='mix'&&o.some(t=>!!(mxPair(t.s)||{}).bin===!!p.bin))return'Un trade '+(p.bin?'crypto':'hors crypto')+' est déjà ouvert ('+who+')'+mx;
 if(AX.cfg.max==='deux'&&o.length>=2)return'Deux trades sont déjà ouverts ('+who+')'+mx;
 return''}
function axCorr(a,b){const A=AX.bars[a]&&AX.bars[a].h4,B=AX.bars[b]&&AX.bars[b].h4;if(!A||!B)return null;const m=new Map(B.map(c=>[c.t,c.c])),P=A.filter(c=>m.has(c.t)).slice(-181);if(P.length<80)return null;
 let n=0,sx=0,sy=0,xx=0,yy=0,xy=0;for(let i=1;i<P.length;i++){const x=Math.log(P[i].c/P[i-1].c),y=Math.log(m.get(P[i].t)/m.get(P[i-1].t));n++;sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y}
 const vx=xx-sx*sx/n,vy=yy-sy*sy/n;return vx>0&&vy>0?(xy-sx*sy/n)/Math.sqrt(vx*vy):null}
/* Même pari qu'un trade ouvert : refus, ou risque divisé par 2. */
function axExposure(p,d){let k=1,why='';for(const t of axPos()){if(t.s===p.s)continue;const c=axCorr(p.s,t.s);
  if(c==null){const q=mxPair(t.s);if(q&&!!q.bin===!!p.bin&&k>.5){k=.5;why='Corrélation inconnue avec '+t.s+' : risque divisé par 2'}continue}
  const same=c*d*t.d;if(same>=.85)return{k:0,why:'Même pari que le trade ouvert sur '+t.s+' (corrélation '+c.toFixed(2)+')'};
  if(same>=.6&&k>.5){k=.5;why='Proche du trade ouvert sur '+t.s+' (corrélation '+c.toFixed(2)+') : risque divisé par 2'}}
 return{k,why}}
/* Taille : capital du Journal × risque × part de l'actif ÷ distance du stop, arrondie vers le bas. */
function axSize(p,price,dist,k){const m=mxMeta(p),cap=Math.max(0,jRisk().eq),pct=+(AX.cfg.risk*axProf(p).f*k).toFixed(4),cash=cap*pct/100,
  min=+(p.bin?Math.ceil(5/price/m.step-1e-9)*m.step:m.step).toFixed(8),q=+(Math.floor(cash/(dist*m.contract)/m.step+1e-9)*m.step).toFixed(8);
 return{q,min,cap,pct,cash,risk:q*m.contract*dist,ok:q>0&&q>=min-1e-12,minRisk:min*m.contract*dist,need:min*m.contract*dist/(pct/100),unit:p.bin?' '+m.b:' lot'}}
/* ---------- Verdict d'un actif sur la dernière bougie H4 terminée ---------- */
async function axEval(p){const P=axProf(p),data=await axLoad(p),now=Date.now()/1000;
 if(data.h4.length<300||data.d1.length<60)return{p,P,err:'Pas assez d\'historique pour juger ('+data.h4.length+' bougies H4)',at:Date.now()};
 const X=TRN.prep(data.h4,data.d1),cost=axCost(p),R=TRN.replay(X,cost),i=data.h4.length-1,L=data.h4[i],a=X.a[i],k=TRN.dayAt(X,L.t+TRN.H4),s=R.pend;
 const x={p,P,at:Date.now(),t:L.t,a,dir:TRN.day(X,k),lv:TRN.levels(X.C,i+1),pos:R.pos,trades:R.T,sig:s,why:[],warn:[]};
 const atrp=[];for(let j=Math.max(14,i-499);j<=i;j++)atrp.push(X.a[j]/X.C[j].c);atrp.sort((u,v)=>u-v);x.vol={pct:a/L.c*100,r:a/L.c/atrp[atrp.length>>1]};
 if(L.h-L.l>3*a)x.warn.push('Dernière bougie H4 très grande (plus de 3 ATR) : mouvement violent, prudence');
 if(!p.bin){const d=new Date(now*1000);if(d.getUTCDay()===5&&d.getUTCHours()>=16)x.warn.push('Vendredi soir : un trade gardé le week-end peut rouvrir au-delà du stop (trou)')}
 if(p.bin&&p.s!=='BTC/USDT')try{const b=await axLoad(mxPair('BTC/USDT')),Y=TRN.prep(b.h4,b.d1);x.btc=TRN.day(Y,Y.D.length-1)}catch(e){}
 const m=mxMeta(p);try{await cxLoadFx()}catch(e){}try{await cxLoadCot([m.b,m.q])}catch(e){}
 try{const b=ctxBias(p);if(b&&b.dir)x.bias=b}catch(e){}
 x.px=s?await axPrice(p):realPx(p.s,pxAge(p));
 if(s){const d=s.d,px=x.px;x.until=s.t+2*TRN.H4;x.stop=px==null?null:px-d*s.risk;
  if(now-(L.t+TRN.H4)>TRN.H4+900&&(p.bin||forexOpen(now|0)))x.why.push('Données en retard : la dernière bougie reçue est trop ancienne');
  if(!p.bin){if(!forexOpen(now|0))x.why.push('Marché fermé');const h=holidayInfo(now|0);if(h&&h.lv>1)x.why.push('Jour de fête : très peu de volume, ne pas trader')}
  if(px==null)x.why.push('Prix en direct indisponible');
  else{if(d*(px-s.c)>TRN.P.chase*s.a)x.why.push('Le prix a déjà avancé de plus de 0,5 ATR : trop tard, ne courez pas après');
   if(d*(px-(s.c-d*s.risk))<=0)x.why.push('Le prix est revenu jusqu\'au niveau du stop : signal annulé');
   x.fee=cost.cost(px)/s.risk;
   if(P.f){const ex=axExposure(p,d);if(!ex.k)x.why.push(ex.why);else{x.size=axSize(p,px,s.risk,ex.k);if(ex.why)x.warn.push(ex.why);
     if(!x.size.ok)x.why.push('Capital trop petit : le lot minimum ('+x.size.min+x.size.unit+') risquerait '+x.size.minRisk.toFixed(2)+' $, le maximum autorisé est '+x.size.cash.toFixed(2)+' $. Il faudrait au moins '+Math.ceil(x.size.need)+' $ de capital')}}}
  const n=axNews(p);if(n.length)x.why.push('Annonce forte : '+n[0].c+' · '+n[0].t+' ('+rel(n[0].ts-Date.now())+') : attendre 30 min après');
  if(!axCalOk()){x.cal=1;x.why.push('Calendrier non chargé : annonces inconnues')}
  if(x.bias&&x.bias.dir===-d)x.warn.push('Contexte de fond contraire (grands fonds, force des devises) : information, non essayé sur le passé');
  if(x.btc&&x.btc===-d)x.warn.push('Tendance du Bitcoin contraire : information (ce filtre n\'a pas amélioré les essais)');
  if(d<0&&p.bin)x.warn.push('Vente à découvert : il faut un compte marge ou futures. Sinon ne rien faire');
  const key=p.s+'|'+s.t;if(!AX.seen.some(e=>e.k===key))AX.seen.push({k:key,s:p.s,d,t:s.t,at:now|0,px:x.px,stop:x.stop})}
 /* résultat des signaux déjà vus : calculé par la même règle, après coup */
 for(const e of AX.seen)if(e.s===p.s&&e.r==null){const t=R.T.find(t=>t.d===e.d&&t.t>e.t&&t.t<=e.t+3*86400);if(t)e.r=+t.r.toFixed(3)}
 axSave();return x}
/* Raisons de refus au moment de l'affichage (expiration, limites et arrêts peuvent changer après l'analyse). */
function axAll(x){if(!x.sig)return[];const l=axLimit(x.p);return x.why.concat(Date.now()/1000>=x.until?['Signal expiré : attendre la prochaine clôture H4']:[],axStops(),l?[l]:[])}
const axGo=x=>!x.err&&!!x.sig&&x.P.st!=='paper'&&!axAll(x).length;
function axNotify(x){if(!AX.cfg.al||!axGo(x))return;const e=AX.seen.find(e=>e.k===x.p.s+'|'+x.sig.t);if(!e||e.al)return;e.al=1;axSave();
 fire('Robot adapté : '+(x.sig.d>0?'ACHAT ':'VENTE ')+x.p.s+' · entrée ~'+fmt(x.px,x.p.d)+' · stop '+fmt(x.stop,x.p.d)+' · valable jusqu\'au '+axDM(x.until))}
const axList=()=>[...new Set([S.pair.s,...AX.cfg.watch])].map(mxPair).filter(p=>p&&mxCanLoad(p));
async function axRun(list){if(AX.busy)return;AX.busy=1;try{for(const p of list){AX.msg='Analyse de '+p.s+'…';axRender();
   try{const x=await axEval(p);AX.res[p.s]=x;if(!x.err)axNotify(x)}catch(e){AX.res[p.s]={p,P:axProf(p),err:e.message||'données indisponibles',at:Date.now()}}}
  AX.msg='Dernière analyse : '+axHm(Date.now()/1000)+'. Prochaine clôture H4 : '+axHm((Math.floor(Date.now()/144e5)+1)*14400)+'.'}finally{AX.busy=0;axRender()}}
/* ---------- Suivi des trades pris ---------- */
/* Même stop suiveur que les essais (bougies H4) ; passage du stop contrôlé en H1. Le stop ne recule jamais. */
async function axTrackOne(t){const p=mxPair(t.s);if(!p||!mxCanLoad(p)||t.hit)return;
 const data=await axLoad(p),X=TRN.prep(data.h4,data.d1),now=Date.now()/1000,h1=await mxPage(p,'1h',Math.min(1000,Math.ceil((now-t.at)/3600)+3),0);
 const pos={d:t.d,sl:t.sl0,best:t.e};let q=data.h4.findIndex(b=>b.t+14400>t.at),hit=null;
 const trail=until=>{for(;q>=0&&q<data.h4.length&&data.h4[q].t+14400<=until;q++){const b=data.h4[q];TRN.follow(pos,b.t<t.at?{h:Math.max(t.e,b.c),l:Math.min(t.e,b.c)}:b,X.a[q])}};
 for(const c of h1){if(c.t+3600<=t.at)continue;trail(c.t);if(c.t>=t.at&&(t.d>0?c.l<=pos.sl:c.h>=pos.sl)){hit={x:t.d>0?Math.min(c.o,pos.sl):Math.max(c.o,pos.sl),tx:c.t};break}}
 if(!hit){trail(now);const px=await axPrice(p);if(px!=null&&t.d*(px-pos.sl)<=0)hit={x:pos.sl,tx:now|0}}
 if(!AX.open.includes(t))return;t.sl=pos.sl;t.seenAt=now|0;
 if(hit){t.hit=hit;fire('Robot : stop touché sur '+t.s+' vers '+fmt(hit.x,p.d)+'. Vérifiez chez le courtier puis confirmez dans l\'onglet Robot.')}
 else if(t.d*(pos.sl-t.ns)>=.25*t.a){t.ns=pos.sl;fire('Robot : déplacez le stop de '+t.s+' à '+fmt(pos.sl,p.d))}
 axSave()}
async function axTrack(){if(AX.tracking||!AX.open.length)return;AX.tracking=1;try{for(const t of[...AX.open])try{await axTrackOne(t)}catch(e){}}finally{AX.tracking=0;axRender()}}
/* contrôle rapide avec le dernier prix connu */
function axQuick(){let ch=0;for(const t of AX.open){if(t.hit)continue;const p=mxPair(t.s),px=p&&realPx(t.s,pxAge(p));if(px!=null&&t.d*(px-t.sl)<=0){t.hit={x:t.sl,tx:Date.now()/1000|0};ch=1;fire('Robot : stop touché sur '+t.s+' vers '+fmt(t.sl,p.d)+'. Vérifiez chez le courtier puis confirmez dans l\'onglet Robot.')}}if(ch){axSave();axRender()}}
function axClose(t,x,usd,journal){const p=mxPair(t.s),c=axCost(p),m=mxMeta(p),end=t.hit?t.hit.tx:Date.now()/1000,
  fee=c.cost(t.e)+Math.max(0,Math.floor(end/86400)-Math.floor(t.at/86400))*c.swap(t.e,t.d),cash=t.risk*t.q*m.contract,
  res=usd==null?(t.d*(x-t.e)-fee)*t.q*m.contract:usd,r=usd==null?(t.d*(x-t.e)-fee)/t.risk:usd/cash;
 AX.hist.push({...t,x,r,res:+res.toFixed(2),tx:Date.now()/1000|0});AX.open=AX.open.filter(y=>y!==t);
 if(journal){S.jr.push({ts:Date.now(),pair:t.s,side:t.d>0?'buy':'sell',res:+res.toFixed(2),risk:+cash.toFixed(2),plan:true,emo:'calme',note:'Robot adapté'});jSave();renderJournal();renderRbar()}
 axSave();axRender()}
/* ---------- Saisies : trade pris, trade fermé ---------- */
const axFormOff=()=>{AX.form=0;$('ax_form').innerHTML='';axRender()};
function axTakeForm(x){const p=x.p,m=mxMeta(p),s=x.sig;AX.form=1;
 $('ax_form').innerHTML='<form class="rows" style="gap:8px"><div class="ph" style="border:0">'+(s.d>0?'Achat ':'Vente ')+p.s+' : ce que vous avez fait</div><label class="rsr"><span>Prix d\'entrée réel</span><input id="ax_fe" type="number" step="any" value="'+x.px.toFixed(p.d)+'"></label><label class="rsr"><span>Taille réelle ('+(p.bin?m.b:'lot')+')</span><input id="ax_fq" type="number" step="any" value="'+x.size.q+'"></label><p class="note" id="ax_fs"></p><button class="btn" type="submit">Enregistrer et suivre</button><button class="btn ghost" type="button" id="ax_fx">Annuler</button></form>';
 const show=()=>{const e=parseFloat($('ax_fe').value),q=parseFloat($('ax_fq').value);$('ax_fs').textContent=e>0?'Stop à placer chez le courtier : '+fmt(e-s.d*s.risk,p.d)+(q>0?' · perte au stop : environ '+(q*m.contract*s.risk).toFixed(2)+' $':''):''};
 $('ax_fe').oninput=$('ax_fq').oninput=show;show();$('ax_fx').onclick=axFormOff;
 $('ax_form').firstChild.onsubmit=ev=>{ev.preventDefault();const e=parseFloat($('ax_fe').value),q=parseFloat($('ax_fq').value);if(!(e>0&&q>0)||AX.open.some(t=>t.s===p.s))return;const sl=e-s.d*s.risk;
  AX.open.push({k:p.s+'|'+s.t,s:p.s,d:s.d,e,sl,sl0:sl,ns:sl,risk:s.risk,a:s.a,st:s.t,at:Date.now()/1000|0,q});axSave();axFormOff();toast('Trade suivi. Placez le stop à '+fmt(sl,p.d)+' chez votre courtier.')}}
function axCloseForm(t){const p=mxPair(t.s),def=t.hit?t.hit.x:realPx(t.s,pxAge(p));AX.form=1;
 $('ax_form').innerHTML='<form class="rows" style="gap:8px"><div class="ph" style="border:0">Fermeture : '+t.s+' '+(t.d>0?'achat':'vente')+'</div><label class="rsr"><span>Prix de sortie</span><input id="ax_cx" type="number" step="any" value="'+(def!=null?def.toFixed(p.d):'')+'"></label><label class="rsr"><span>Résultat réel en $ (facultatif)</span><input id="ax_cu" type="number" step="any" placeholder="calculé"></label><label class="rsr"><span>Noter dans le Journal</span><input id="ax_cj" type="checkbox" checked></label><button class="btn" type="submit">Valider</button><button class="btn ghost" type="button" id="ax_fx">Annuler</button></form>';
 $('ax_fx').onclick=axFormOff;
 $('ax_form').firstChild.onsubmit=ev=>{ev.preventDefault();const x=parseFloat($('ax_cx').value),u=parseFloat($('ax_cu').value),j=$('ax_cj').checked;if(!(x>0))return;AX.form=0;$('ax_form').innerHTML='';axClose(t,x,isFinite(u)?u:null,j)}}
function axDraw(x){const s=x.sig,d=x.p.d,rnd=v=>+v.toFixed(d),C=S.candles;
 addPlan({side:s.d>0?'long':'short',t:C.length?C[C.length-1].t:s.t,entry:rnd(x.px),sl:rnd(x.stop),tp:null});renderPlan();requestDraw();tabTo('p3')}
/* ---------- Affichage ---------- */
function axCard(x){const p=x.p,d=p.d;if(x.err)return'<div class="rows">'+row(p.s,esc(x.err),'–','')+'</div>';
 const P=x.P,s=x.sig,st=AXST[P.st],all=axAll(x),go=axGo(x),buy=s&&s.d>0;
 let h='<div class="rbsig '+(go?(buy?'buy':'sell'):'')+'"'+(go?'':' style="background:var(--mute);color:#fff"')+'><b>'+(go?(buy?'▲ ACHETER':'▼ VENDRE'):x.pos?'DÉJÀ PARTI : NE PAS ENTRER':'NE RIEN FAIRE')+'</b><span>'+p.s+' · règle H4 · '+st[0]+'</span></div><div class="rows">';
 h+=row(st[1],axProof(p),st[0],st[2])+row('Tendance du jour (D1)','clôture et pente de la moyenne 50 jours',x.dir>0?'Haussière':x.dir<0?'Baissière':'Pas claire',x.dir>0?'up':x.dir<0?'dn':'');
 if(go)h+=row('Entrée','au marché, maintenant (prix relevé à '+axHm(x.at/1000)+')',fmt(x.px,d))+row('Stop loss','à placer tout de suite chez le courtier (2 ATR H4)',fmt(x.stop,d),'dn')
   +row('Objectif','aucun : le stop suit le prix (3 ATR), le robot dit quand le déplacer','stop suiveur')
   +row('Taille à prendre',x.size.pct+' % de '+x.size.cap.toFixed(2)+' $ (capital du Journal) = '+x.size.cash.toFixed(2)+' $ au plus ; perte au stop : '+x.size.risk.toFixed(2)+' $',x.size.q+x.size.unit)
   +row('Spread + frais','en part du risque',x.fee.toFixed(2)+' R',x.fee>.1?'dn':'')+row('Valable jusqu\'au','après, ne plus entrer',axDM(x.until));
 else if(s)h+=row(P.st==='paper'?'Signal d\'observation (fictif)':'Signal détecté mais refusé',(buy?'Achat':'Vente')+(x.px!=null?' · prix '+fmt(x.px,d)+' · stop '+fmt(x.stop,d):'')+' · valable jusqu\'au '+axDM(x.until),P.st==='paper'?'fictif':'non')+all.map(w=>row('✖ '+esc(w),'','','dn')).join('');
 else if(x.pos)h+=row('Signal plus tôt, encore en cours',(x.pos.d>0?'Achat':'Vente')+' du '+axDM(x.pos.t)+' à '+fmt(x.pos.e,d)+' · stop actuel '+fmt(x.pos.sl,d),'ne pas entrer');
 else if(x.dir)h+=row(x.dir>0?'À guetter : achat':'À guetter : vente','si une bougie H4 clôture '+(x.dir>0?'au-dessus':'en dessous')+' · prochaine clôture à '+axHm(x.t+28800),(x.dir>0?'> ':'< ')+fmt(x.dir>0?x.lv.hh:x.lv.ll,d),x.dir>0?'up':'dn');
 else h+=row('Rien à guetter','la tendance du jour n\'est pas claire','–');
 h+=row('Volatilité','ATR H4 : '+x.vol.pct.toFixed(2)+' % du prix',x.vol.r>1.5?'forte':x.vol.r<.7?'faible':'normale',x.vol.r>1.5?'dn':'')+x.warn.map(w=>row('⚠ '+esc(w),'','','')).join('');
 if(x.bias)h+=row('Contexte (information)',esc(x.bias.why.slice(0,3).join(' · ')),x.bias.dir>0?'plutôt achat':'plutôt vente');
 h+='</div>';
 if(go)h+='<button class="btn" type="button" data-ax="take">J\'ai pris ce trade</button>';
 if(s&&x.px!=null)h+='<button class="btn ghost" type="button" data-ax="draw">Voir sur le graphique</button>';
 if(s&&x.cal)h+='<p class="note">Vérifiez vous-même les annonces fortes ('+axCurs(p).join(', ')+') des 2 prochaines heures : <a href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener">calendrier ForexFactory</a>.</p><button class="btn ghost" type="button" data-ax="cal">J\'ai vérifié : aucune annonce forte proche</button>';
 return h}
function axOthers(){const list=Object.values(AX.res).filter(y=>y.p!==S.pair&&AX.cfg.watch.includes(y.p.s));if(!list.length)return'';
 return'<div class="ph" style="border:0">Autres actifs surveillés (touchez pour voir)</div><div class="rows">'+list.map(y=>{const go=axGo(y);
  const txt=y.err||(go?'entrée ~'+fmt(y.px,y.p.d)+' · stop '+fmt(y.stop,y.p.d):y.sig?(axAll(y)[0]||'observation seulement'):y.pos?'signal plus tôt en cours':y.dir?'à guetter : '+(y.dir>0?'achat au-dessus de '+fmt(y.lv.hh,y.p.d):'vente sous '+fmt(y.lv.ll,y.p.d)):'tendance pas claire');
  return'<div class="row" data-s="'+y.p.s+'" style="cursor:pointer"><span><b>'+y.p.s+'</b>'+esc(txt)+'</span><em class="'+(go?(y.sig.d>0?'up':'dn'):'')+'">'+(go?(y.sig.d>0?'ACHETER':'VENDRE'):'RIEN')+'</em></div>'}).join('')+'</div>'}
function axTrades(){const el=$('ax_tr');if(!el)return;
 el.innerHTML=(AX.open.length?'<div class="ph" style="border:0">Vos trades suivis</div>':'')+AX.open.map((t,n)=>{const p=mxPair(t.s),m=mxMeta(p);return'<div class="rows">'+row(t.s+' · '+(t.d>0?'ACHAT':'VENTE')+' · '+t.q+(p.bin?' '+m.b:' lot'),'entrée '+fmt(t.e,p.d)+' · stop à garder chez le courtier '+fmt(t.sl,p.d)+(t.seenAt?' · vérifié à '+axHm(t.seenAt):''),t.hit?'STOP TOUCHÉ':'ouvert',t.hit?'dn':'up')+'</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn'+(t.hit?'':' ghost')+'" type="button" data-close="'+n+'">Je l\'ai fermé</button><button class="btn ghost" type="button" data-rm="'+n+'">Pas pris : retirer</button></div>'}).join('');
 el.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>axCloseForm(AX.open[+b.dataset.close]));
 el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{if(b.dataset.ok){AX.open.splice(+b.dataset.rm,1);axSave();axRender()}else{b.dataset.ok=1;b.textContent='Confirmer le retrait'}})}
function axHistory(){let h=AX.hist.length?'<div class="rows">'+mxStatRow('Vos trades fermés',RBX.stats(AX.hist))+'</div>':'';
 if(AX.seen.length){const done=AX.seen.filter(e=>e.r!=null),ok=done.filter(e=>(AXP[e.s]||{}).f>0),obs=done.filter(e=>!((AXP[e.s]||{}).f>0));
  h+='<div class="ph" style="border:0">Signaux vus par le robot (contrôle en direct)</div><div class="rows">'+(ok.length?mxStatRow('Actifs testés : signaux terminés',RBX.stats(ok)):'')+(obs.length?mxStatRow('Observation (fictif) : signaux terminés',RBX.stats(obs)):'')+AX.seen.slice(-6).reverse().map(e=>row(e.s+' · '+(e.d>0?'achat':'vente'),'clôture du '+axDM(e.t+14400)+(e.px!=null?' · vu à '+fmt(e.px,(mxPair(e.s)||{d:2}).d):''),e.r!=null?rbSg(e.r)+' R':'en cours',e.r>0?'up':e.r<0?'dn':'')).join('')+'</div>'}
 return h}
function axProt(){const j=jRisk(),dd=axDD();return row('Capital (Journal)','baisse depuis le plus haut : '+dd.toFixed(1)+' % (arrêt à '+AX.cfg.dd+' %) · aujourd\'hui : '+money(j.t.res),j.eq.toFixed(2)+' $',dd>=AX.cfg.dd||j.hitLoss?'dn':'')}
function axBar(){const b=$('axstop');if(!b)return;
 const h=AX.stop?'<div class="rbv dn">ARRÊT D\'URGENCE depuis le '+axDM(AX.stop/1000)+' : les robots ne donnent plus aucun signal. Fermez vos positions chez votre courtier (le site ne passe aucun ordre).</div><button class="btn ghost" type="button" id="ax_resume">'+(AX.ask?'Confirmer la reprise':'Reprendre les signaux')+'</button>':'<button class="btn ghost" type="button" id="ax_panic" style="color:var(--down);border-color:var(--down)">⛔ Arrêt d\'urgence</button>';
 if(b._h===h)return;b._h=h;b.innerHTML=h;
 const redo=()=>{axBar();axRender();mxRender();rbRender()};
 if($('ax_panic'))$('ax_panic').onclick=()=>{AX.stop=Date.now();AX.ask=0;axSave();fire('Arrêt d\'urgence : plus aucun signal. Fermez vos positions chez votre courtier.');redo()};
 if($('ax_resume'))$('ax_resume').onclick=()=>{if(!AX.ask)AX.ask=1;else{AX.stop=0;AX.ask=0;axSave()}redo()}}
function axRender(){axBar();const el=$('ax_out');if(!el||!$('rb').classList.contains('on')||S.rb.rule!=='auto')return;
 $('ax_msg').textContent=AX.msg;const x=AX.res[S.pair.s];
 el.innerHTML=(!mxCanLoad(S.pair)?'<p class="note">Cet actif demande une clé (bouton Données). Les cryptos marchent sans clé.</p>':x?axCard(x):'<p class="note">'+S.pair.s+' pas encore analysé : appuyez sur « Analyser maintenant ».</p>')+axOthers();
 el.querySelectorAll('[data-ax]').forEach(b=>b.onclick=()=>{const k=b.dataset.ax;if(k==='take')axTakeForm(x);else if(k==='draw')axDraw(x);else{AX.check=Date.now();for(const y of Object.values(AX.res))if(y.cal){y.cal=0;y.why=y.why.filter(w=>!w.startsWith('Calendrier'))}axSave();Object.values(AX.res).forEach(y=>{if(!y.err)axNotify(y)});axRender()}});
 el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const i=PAIRS.findIndex(p=>p.s===b.dataset.s),w=$('watch').children[i];if(w)w.click()});
 if(!AX.form)axTrades();$('ax_prot').innerHTML=axProt();$('ax_hist').innerHTML=axHistory()}
/* ---------- Test sur le passé de l'actif affiché ---------- */
async function axDeep(p){const now=Date.now()/1000;let h4=[],d1=[],end=0;
 for(let n=0;n<(p.bin?6:1);n++){const a=await mxPage(p,'4h',p.bin?1000:5000,end);if(!a.length)break;h4=mxMerge(a,h4);end=a[0].t;if(a.length<1000)break}
 end=0;for(let n=0;n<(p.bin?2:1);n++){const a=await mxPage(p,'1D',p.bin?1000:1500,end);if(!a.length)break;d1=mxMerge(a,d1);end=a[0].t;if(a.length<1000)break}
 return axClosed(p,h4,d1,now)}
async function axTest(){const el=$('ax_bt'),p=S.pair;if(!mxCanLoad(p)){el.innerHTML='<p class="note">Clé nécessaire pour cet actif.</p>';return}if(AX.testing)return;AX.testing=1;el.innerHTML='<p class="note">Chargement d\'un long historique et calcul…</p>';
 try{const data=await axDeep(p);if(data.h4.length<300)throw new Error('Pas assez d\'historique');const T=TRN.replay(TRN.prep(data.h4,data.d1),axCost(p)).T;
  const line=(l,a)=>mxStatRow(l,RBX.stats(a)),an=t=>new Date(t.t*1000).getUTCFullYear(),years=[...new Set(T.map(an))];
  if(S.pair!==p)return;el.innerHTML='<p class="note">'+p.s+' · '+rbDay(data.h4[0].t)+' → '+rbDay(data.h4[data.h4.length-1].t)+' · spread et frais comptés. Annonces, limites et « prix déjà parti » non rejoués.</p><div class="rows">'+line('Tous les trades',T)+line('↳ achats',T.filter(t=>t.d>0))+line('↳ ventes',T.filter(t=>t.d<0))+years.map(y=>line('↳ '+y,T.filter(t=>an(t)===y))).join('')+'</div><p class="note">Environ 1 trade sur 3 gagne avec cette règle : les gains sont plus grands que les pertes. Moins de 30 trades : aucune conclusion.</p>'}
 catch(e){el.innerHTML='<p class="note">'+esc(e.message||'Données indisponibles')+'</p>'}finally{AX.testing=0}}
function axEvidence(){const r=(l,s,v,c)=>row(l,s,v,c);
 return'<p class="note">R = le risque d\'un trade. +0.20 R de moyenne = 20 % du risque gagné par trade. Frais comptés. Essais faits hors du site, avec le même calcul.</p><div class="rows">'
  +r('BTC','avant 2024 : +0.43 R (232) · 2024-2026 : +0.32 R (108)','testé','up')+r('ETH','avant 2024 : +0.38 R (247) · 2024-2026 : +0.21 R (122)','testé','up')+r('BNB','avant 2024 : +0.43 R (218) · 2024-2026 : +0.23 R (120)','testé','up')
  +r('SOL','avant 2024 : +0.39 R (122) · 2024-2026 : +0.04 R (115)','fragile','')+r('XRP','avant 2024 : +0.08 R (184) · 2024-2026 : −0.05 R (122)','fictif','dn')+r('Or (XAU/USD)','2013 à mars 2022 : +0.16 R (244) · avril 2022 à nov. 2026 : +0.22 R (138)','testé','up')
  +r('Devises (11 paires)','2013-2019 : −0.08 R (2176) · 2020-2022 : −0.06 R (673)','perd','dn')+r('5 autres cryptos','ADA, AVAX, DOGE, DOT, LINK, jamais utilisées pour régler : environ 0 R depuis 2022','nul','dn')+'</div>'
  +'<p class="note"><b>Portefeuille rejoué de 2024 à nov. 2026</b> (BTC, ETH, BNB et or, risque 0.5 %) : un seul trade à la fois : +8 % par an, pire baisse 11 %, 12 pertes de suite. 1 crypto + 1 or : +12 % par an, baisse 8 %, 15 pertes de suite. 2 cryptos + or : +16 % par an, baisse 14 %, 18 pertes de suite.</p>'
  +'<p class="note"><b>Prudence :</b> ces actifs ont été retenus après avoir vu les résultats, l\'avenir sera sans doute moins bon. 5 % des trades font tout le gain : prenez tous les signaux et ne coupez pas les gagnants vous-même. Les annonces et le carnet d\'ordres ne sont pas dans les essais. Aucun gain n\'est garanti.</p>'}
/* ---------- Onglet ---------- */
function axChips(){const w=AX.cfg.watch;$('ax_w').replaceChildren(...PAIRS.filter(mxCanLoad).map(p=>{const b=document.createElement('button');b.type='button';b.className='btn'+(w.includes(p.s)?'':' ghost');b.textContent=p.s;
 b.onclick=()=>{const i=w.indexOf(p.s);if(i>=0)w.splice(i,1);else if(w.length<8)w.push(p.s);else{AX.msg='8 actifs au maximum : retirez-en un.';axRender();return}axSave();axChips()};return b}))}
function axMode(){const box=$('ax');if(!box)return;const on=S.rb.rule==='auto';box.style.display=on?'flex':'none';axBar();
 if(AX.lastPair!==S.pair.s){AX.lastPair=S.pair.s;$('ax_bt').innerHTML='';$('ax_form').innerHTML='';AX.form=0}
 if(!on)return;
 $('ax_risk').value=AX.cfg.risk;$('ax_max').value=AX.cfg.max;$('ax_dd').value=AX.cfg.dd;$('ax_auto').checked=!!AX.cfg.auto;$('ax_al').checked=!!AX.cfg.al;
 $('ax_cl').textContent=S.pair.bin?'Frais aller-retour crypto (%)':'Spread de l\'actif (pips)';const c=$('ax_cost');if(document.activeElement!==c)c.value=rbCost(S.pair);
 axChips();axRender();
 if(AX.cfg.auto&&!AX.res[S.pair.s]&&!AX.busy&&S.mode!=='replay'&&mxCanLoad(S.pair))axRun([S.pair])}
(function(){const sec_=$('rb'),box=document.createElement('div'),bar=document.createElement('div');
 box.id='ax';box.className='axkeep';box.style.cssText='display:none;flex-direction:column;gap:10px';bar.id='axstop';bar.className='axkeep';bar.style.cssText='display:flex;flex-direction:column;gap:6px';
 const opt=(v,l)=>v.map((x,i)=>'<option value="'+x+'">'+l[i]+'</option>').join('');
 box.innerHTML='<p class="note">Une règle, essayée sur des années de vrais prix : une bougie H4 casse le plus haut ou le plus bas des 20 précédentes, dans le sens du jour (D1). Stop à 2 ATR, puis stop suiveur. Le traitement change selon l\'actif. Dans le doute : NE RIEN FAIRE. Aucun ordre n\'est passé.</p>'+
 '<button class="btn" type="button" id="ax_go">Analyser maintenant</button><p class="note" id="ax_msg"></p><div id="ax_out" class="rows" style="gap:8px"></div><div id="ax_form"></div><div id="ax_tr" class="rows" style="gap:8px"></div><div id="ax_prot" class="rows"></div><div id="ax_hist" class="rows" style="gap:8px"></div>'+
 '<div class="rows" style="gap:8px"><label class="rsr"><span>Risque par trade</span><select id="ax_risk">'+opt([.25,.5,1],['0,25 %','0,5 % (conseillé)','1 %'])+'</select></label>'+
 '<label class="rsr"><span>Trades ouverts en même temps</span><select id="ax_max">'+opt(['un','mix','deux'],['1 seul','1 crypto + 1 autre','2 au maximum'])+'</select></label>'+
 '<label class="rsr"><span>Arrêt si le capital baisse de</span><select id="ax_dd">'+opt([10,15,20],['10 %','15 %','20 %'])+'</select></label>'+
 '<label class="rsr"><span>Analyser à chaque clôture H4 (site ouvert)</span><input type="checkbox" id="ax_auto"></label>'+
 '<label class="rsr"><span>M\'alerter (site ouvert)</span><input type="checkbox" id="ax_al"></label>'+
 '<label class="rsr"><span id="ax_cl">Spread / frais</span><input id="ax_cost" type="number" step="any" min="0"></label></div>'+
 '<div class="ph" style="border:0">Actifs surveillés</div><div id="ax_w" style="display:flex;flex-wrap:wrap;gap:6px"></div>'+
 '<button class="btn ghost" type="button" id="ax_test">Tester sur le passé (actif affiché)</button><div id="ax_bt" class="rows" style="gap:8px"></div>'+
 '<details><summary>Ce que les essais montrent (et ne montrent pas)</summary>'+axEvidence()+'</details>'+
 '<p class="note">Ouvrez le site juste après 8 h, 12 h, 16 h et 20 h GMT (clôtures H4) : dans les essais ce rythme restait gagnant, une seule visite à midi faisait perdre sur l\'or. La taille ne monte jamais après une perte (pas de martingale). Notez vos trades dans le Journal : les arrêts en dépendent.</p>';
 sec_.firstElementChild.after(bar);
 const sel=$('rb_rule');sel.insertAdjacentHTML('afterbegin','<option value="auto">Adapté à l\'actif, testé (recommandé)</option>');sel.value=S.rb.rule;
 sel.closest('.rows').after(box);
 ['risk','max','dd'].forEach(k=>$('ax_'+k).onchange=e=>{AX.cfg[k]=k==='max'?e.target.value:+e.target.value;axSave();axRun(axList())});
 ['auto','al'].forEach(k=>$('ax_'+k).onchange=e=>{AX.cfg[k]=e.target.checked?1:0;axSave()});
 $('ax_cost').onchange=e=>{const v=parseFloat(e.target.value);if(v>=0)S.rb.cost[S.pair.s]=v;else delete S.rb.cost[S.pair.s];rbSave();axRun([S.pair])};
 $('ax_go').onclick=()=>{axRun(axList()).then(axTrack)};$('ax_test').onclick=axTest;
 MX.after=axMode;axBar();
 /* analyse après chaque clôture H4 ; suivi des trades chaque heure et au prix courant */
 let slot=0,hour=0;setInterval(()=>{if(S.mode==='replay'||AX.busy)return;const n=Date.now()/1000,sl=Math.floor((n-90)/14400),hr=Math.floor((n-120)/3600);
  if(AX.cfg.auto&&S.rb.rule==='auto'&&sl!==slot){slot=sl;hour=hr;axRun(axList().filter(p=>p.bin||forexOpen(n|0)||!AX.res[p.s])).then(axTrack)}
  else if(AX.open.length&&hr!==hour){hour=hr;axTrack()}},5000);
 setInterval(axQuick,15000)})();

