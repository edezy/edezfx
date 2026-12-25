/* ===== Moteur du robot D1 / H4 / H1 / M15 =====
   Calcul pur (aucun accès à la page) : le même code sert au direct, au backtest du site et aux essais sur le passé.
   Toutes les bougies passées ici sont TERMINÉES ; t = heure d'ouverture, en secondes GMT. */
const RBX=(()=>{
const M15=900,H1=3600,H4=14400,D1=86400;
const P={near:.3,slSup:.5,slAtr:1,rrMin:2,tpBuf:.1,big:2,spr:.1,wick:1.5,maxLoss:3,riskPct:1,piv:5,look1:240,look4:120,flips:2,warm4:120,warm1:240,cheap:.05};
/* Les 12 confirmations de confluence (unité de temps, nom). Les 7 premières ne changent qu'à la clôture d'une bougie H4 ou D1. */
const CF=[['d1','D1','Prix du bon côté de l\'EMA 50'],['d200','D1','Prix du bon côté de l\'EMA 200'],['h4adx','H4','Tendance assez forte (ADX ≥ 20)'],['h4di','H4','Force dans le sens (DMI)'],
 ['h4bar','H4','Dernière bougie dans le sens'],['h4slope','H4','EMA 20 orientée dans le sens'],['e200h4','H4','Prix du bon côté de l\'EMA 200'],
 ['h1rsi','H1','RSI pas déjà trop loin'],['h4conf','H1','Niveau H4 au même endroit'],['m15rsi','M15','Vrai repli (RSI)'],['sess','Heure','Londres / New York (7 h à 17 h GMT)'],['cheap','Frais','Spread ≤ 5 % du stop']];
const HTF=7;
function ema(v,n){const o=Array(v.length).fill(null);if(v.length<n)return o;let s=0;for(let i=0;i<n;i++)s+=v[i];let e=s/n;o[n-1]=e;const k=2/(n+1);for(let i=n;i<v.length;i++){e=v[i]*k+e*(1-k);o[i]=e}return o}
function atr(C,n=14){const o=Array(C.length).fill(null);let a=0,r=null;for(let i=0;i<C.length;i++){const p=i?C[i-1].c:C[i].o,tr=Math.max(C[i].h-C[i].l,Math.abs(C[i].h-p),Math.abs(C[i].l-p));if(i<n){a+=tr;if(i===n-1)r=a/n}else r=(r*(n-1)+tr)/n;o[i]=r}return o}
function rsi(C,n=14){const o=Array(C.length).fill(null);let g=0,l=0;for(let i=1;i<C.length;i++){const ch=C[i].c-C[i-1].c,u=Math.max(ch,0),d=Math.max(-ch,0);if(i<=n){g+=u/n;l+=d/n}else{g=(g*(n-1)+u)/n;l=(l*(n-1)+d)/n}if(i>=n)o[i]=l===0?100:100-100/(1+g/l)}return o}
function dmi(C,n=14){const N=C.length,adx=Array(N).fill(null),pdi=Array(N).fill(null),mdi=Array(N).fill(null);let tr=0,p=0,m=0,a=null,s=0;
 for(let i=1;i<N;i++){const up=C[i].h-C[i-1].h,dn=C[i-1].l-C[i].l,pm=up>dn&&up>0?up:0,mm=dn>up&&dn>0?dn:0,t=Math.max(C[i].h-C[i].l,Math.abs(C[i].h-C[i-1].c),Math.abs(C[i].l-C[i-1].c));
  if(i<=n){tr+=t;p+=pm;m+=mm}else{tr=tr-tr/n+t;p=p-p/n+pm;m=m-m/n+mm}
  if(i<n)continue;const P_=100*p/(tr||1e-12),M=100*m/(tr||1e-12),dx=100*Math.abs(P_-M)/((P_+M)||1e-12);pdi[i]=P_;mdi[i]=M;
  if(i<2*n){s+=dx;if(i===2*n-1){a=s/n;adx[i]=a}}else{a=(a*(n-1)+dx)/n;adx[i]=a}}
 return{adx,pdi,mdi}}
const isHi=(C,i,w)=>{for(let j=1;j<=w;j++)if(!(C[i].h>C[i-j].h&&C[i].h>=C[i+j].h))return false;return true},
 isLo=(C,i,w)=>{for(let j=1;j<=w;j++)if(!(C[i].l<C[i-j].l&&C[i].l<=C[i+j].l))return false;return true};
/* Supports / résistances d'une unité de temps, suivis bougie après bougie. Un sommet ou un creux n'est connu
   qu'après « piv » bougies. Un niveau franchi change de rôle ; franchi plus de 2 fois, il est oublié. */
function tracker(C,A,look){let k=-1;const L=[];return{upto(x){while(k<x){k++;const i=k-P.piv;
   if(i>=P.piv){if(isHi(C,i,P.piv))L.push({p:C[i].h,i,r:'res',f:0});if(isLo(C,i,P.piv))L.push({p:C[i].l,i,r:'sup',f:0})}
   const c=C[k].c,tol=.1*(A[k]||0);
   for(let n=L.length-1;n>=0;n--){const l=L[n];if(l.r==='res'&&c>l.p+tol){l.r='sup';l.f++}else if(l.r==='sup'&&c<l.p-tol){l.r='res';l.f++}
    if(l.f>P.flips||k-l.i>look)L.splice(n,1)}}
  return L}}}
function prep(d){const C4=d.h4,C1=d.h1,C15=d.m15,Cd=d.d1||[],cl4=C4.map(x=>x.c),cld=Cd.map(x=>x.c);
 return{c15:C15,c1:C1,c4:C4,cd:Cd,e20:ema(cl4,20),e50:ema(cl4,50),e200:ema(cl4,200),dm4:dmi(C4),d50:ema(cld,50),d200:ema(cld,200),
  r1:rsi(C1),r15:rsi(C15),a15:atr(C15),a1:atr(C1),a4:atr(C4)}}
/* Dernières bougies H1, H4 et D1 entièrement terminées à l'instant T (les curseurs avancent seulement). */
function upTo(X,cur,T){while(cur.j+1<X.c1.length&&X.c1[cur.j+1].t+H1<=T)cur.j++;while(cur.k+1<X.c4.length&&X.c4[cur.k+1].t+H4<=T)cur.k++;while(cur.m+1<X.cd.length&&X.cd[cur.m+1].t+D1<=T)cur.m++;return cur}
const look=(X,cur,i)=>upTo(X,cur,X.c15[i].t+M15);
const newCur=()=>({j:-1,k:-1,m:-1});
/* Filtre 1 : tendance H4. */
function trendH4(X,k,d){const e20=X.e20[k],e50=X.e50[k],c=X.c4[k];if(e50==null||!c)return false;return d>0?c.c>e50&&e20>e50:c.c<e50&&e20<e50}
/* Les 7 confirmations qui ne dépendent que des bougies D1 et H4 terminées. */
function htfChecks(X,k,m,d){const pos=x=>d>0?x>0:x<0,c=X.c4[k],dc=X.cd[m];
 return{d1:!!dc&&X.d50[m]!=null&&pos(dc.c-X.d50[m]),d200:!!dc&&X.d200[m]!=null&&pos(dc.c-X.d200[m]),
  h4adx:X.dm4.adx[k]!=null&&X.dm4.adx[k]>=20,h4di:X.dm4.pdi[k]!=null&&pos(X.dm4.pdi[k]-X.dm4.mdi[k]),
  h4bar:!!c&&pos(c.c-c.o),h4slope:k>=3&&X.e20[k-3]!=null&&pos(X.e20[k]-X.e20[k-3]),e200h4:!!c&&X.e200[k]!=null&&pos(c.c-X.e200[k])}}
/* Les 12 confirmations à la clôture de la bougie M15 i. */
function conf(X,i,d,cur,lv,L4,a1,spr,risk){const o=htfChecks(X,cur.k,cur.m,d),r1=X.r1[cur.j],r15=X.r15[i],h=new Date((X.c15[i].t+M15)*1000).getUTCHours();
 o.h1rsi=r1!=null&&(d>0?r1<60:r1>40);
 o.h4conf=!!lv&&L4.some(l=>l.r===(d>0?'sup':'res')&&Math.abs(l.p-lv.p)<=.5*a1);
 o.m15rsi=r15!=null&&(d>0?r15<50:r15>50);
 o.sess=h>=7&&h<17;
 o.cheap=risk>0&&spr/risk<=P.cheap;
 const list=CF.map(([id,tf,label])=>({id,tf,label,ok:!!o[id]}));
 return{list,n:list.filter(x=>x.ok).length}}
/* Filtres 1 à 4 à la clôture de la bougie M15 numéro i (d = +1 achat, -1 vente). Rien n'est lu après i. */
function filters(X,i,d,cur,L1){const c=X.c15[i],pv=X.c15[i-1],price=c.c,a1=X.a1[cur.j],a15=X.a15[i-3];
 const f1=trendH4(X,cur.k,d);
 let near=null;const role=d>0?'sup':'res';
 for(const l of L1)if(l.r===role){const g=Math.abs(price-l.p);if(!near||g<Math.abs(price-near.p))near=l}
 const lv=near&&Math.abs(price-near.p)<=P.near*a1?near:null;
 const body=Math.abs(c.c-c.o),dir=d>0?c.c>c.o:c.c<c.o,wick=d>0?Math.min(c.o,c.c)-c.l:c.h-Math.max(c.o,c.c),
  eng=!!pv&&dir&&(d>0?pv.c<pv.o&&c.o<=pv.c&&c.c>=pv.o:pv.c>pv.o&&c.o>=pv.c&&c.c<=pv.o),pin=dir&&body>0&&wick>=P.wick*body;
 let big=0;if(a15!=null)for(let n=i-2;n<=i;n++)big=Math.max(big,(X.c15[n].h-X.c15[n].l)/a15);
 return{f1,f2:!!lv,f3:pin||eng,f4:a15!=null&&big<=P.big,lv,near,pin,eng,big,a1,price}}
/* Stop, objectif et ratio pour une entrée au prix E. */
function plan(d,E,lv,a1,L1,L4){const sl=d>0?Math.min(lv.p-P.slSup*a1,E-P.slAtr*a1):Math.max(lv.p+P.slSup*a1,E+P.slAtr*a1);
 const opp=d>0?'res':'sup';let best=Infinity,res=null;
 for(const[L,tf]of[[L1,'H1'],[L4,'H4']])for(const l of L)if(l.r===opp){const g=d*(l.p-E);if(g>0&&g<best){best=g;res={p:l.p,tf}}}
 const tp=res?E+d*(best-P.tpBuf*a1):null,risk=Math.abs(E-sl),rr=tp==null?0:d*(tp-E)/risk;
 return{e:E,sl,tp,rr,risk,res}}
/* Taille = 1 % du capital / distance du stop, arrondie vers le bas au pas du courtier. */
function size(o,E,risk){const cash=o.capital*P.riskPct/100,q=o.q(E),units=cash/(risk*q),lots=+(Math.floor(units/o.contract/o.step+1e-9)*o.step).toFixed(8);
 return{cash,units,lots,ok:lots>=o.min-1e-12,need:o.min*o.contract*risk*q}}
/* Décision complète : filtres 1 à 5, ratio, taille et confluence. bid = prix affiché au moment de l'entrée. */
function decide(X,i,d,bid,cur,L1,L4,o){const f=filters(X,i,d,cur,L1),spr=o.spread(bid),out={d,f,spr,ok:false,pl:null,sz:null,f5:false,rrOk:false,cf:null};
 if(f.near){const E=d>0?bid+spr:bid,pl=plan(d,E,f.near,f.a1,L1,L4);out.pl=pl;out.f5=spr<=P.spr*pl.risk;out.rrOk=pl.tp!=null&&pl.rr>=P.rrMin;out.sz=size(o,E,pl.risk)}
 out.cf=conf(X,i,d,cur,f.near,L4,f.a1,spr,out.pl?out.pl.risk:0);
 out.ok=f.f1&&f.f2&&f.f3&&f.f4&&out.f5&&out.rrOk&&out.sz.ok&&out.cf.n>=(o.minScore||0);return out}
/* Sortie d'un trade sur une bougie : stop compté avant l'objectif ; trou au-delà du stop = sortie à l'ouverture. */
function exitOn(t,b,first){const s=t.spr;if(t.d>0){if(!first&&b.o<=t.sl)return b.o;if(b.l<=t.sl)return t.sl;if(b.h>=t.tp)return t.tp}
 else{if(!first&&b.o+s>=t.sl)return b.o+s;if(b.h+s>=t.sl)return t.sl;if(b.l+s<=t.tp)return t.tp}return null}
/* Rejoue les règles : signal à la clôture M15, entrée à l'ouverture suivante, un seul trade ouvert,
   arrêt après 3 pertes dans la journée. o.from = date à partir de laquelle on compte les entrées. */
function test(data,o){const X=prep(data),C=X.c15,N=C.length,T=[],cur=newCur(),t1=tracker(X.c1,X.a1,P.look1),t4=tracker(X.c4,X.a4,P.look4),lossDay={},stat={f:0,rr:0,spr:0,size:0,score:0,day:0},need=o.minScore||0;let open=null,first=null;
 for(let i=30;i<N;i++){
  if(open){const x=exitOn(open,C[i],i===open.a);
   if(x!=null){const r=(open.d*(x-open.e)-o.comm(open.e))/open.risk,day=Math.floor(C[i].t/D1);T.push({...open,b:i,x,r,tx:C[i].t});if(r<0)lossDay[day]=(lossDay[day]||0)+1;open=null}}
  if(open||i+1>=N)continue;
  look(X,cur,i);if(cur.j<P.warm1||cur.k<P.warm4)continue;
  const t=C[i+1].t;if(o.from&&t<o.from)continue;if(first==null)first=t;
  const L1=t1.upto(cur.j),L4=t4.upto(cur.k);
  for(const d of[1,-1]){const r=decide(X,i,d,C[i+1].o,cur,L1,L4,o);
   if(!(r.f.f1&&r.f.f2&&r.f.f3&&r.f.f4))continue;stat.f++;
   if(!r.rrOk){stat.rr++;continue}if(!r.f5){stat.spr++;continue}if(!r.sz.ok){stat.size++;continue}
   if(r.cf.n<need){stat.score++;continue}
   if(o.extra&&!o.extra(X,i,d,cur,r))continue;
   if((lossDay[Math.floor(t/D1)]||0)>=P.maxLoss){stat.day++;continue}
   open={d,a:i+1,t,e:r.pl.e,sl:r.pl.sl,tp:r.pl.tp,rr:r.pl.rr,risk:r.pl.risk,spr:r.spr,lots:r.sz.lots,score:r.cf.n};break}}
 return{T,open,stat,first,last:N?C[N-1].t:null}}
function stats(T){const n=T.length;if(!n)return{n:0,win:0,E:0,sum:0,pf:0,dd:0,ms:0,lo:0,hi:0};let w=0,gw=0,gl=0,eq=0,pk=0,dd=0,st=0,ms=0,s=0;
 for(const t of T){const r=t.r;s+=r;if(r>0){w++;gw+=r;st=0}else{gl-=r;st++;ms=Math.max(ms,st)}eq+=r;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq)}
 const E=s/n,sd=n>1?Math.sqrt(T.reduce((a,t)=>a+(t.r-E)**2,0)/(n-1)):0,half=1.96*sd/Math.sqrt(n);
 return{n,win:w/n,E,sum:s,pf:gl?gw/gl:Infinity,dd,ms,lo:E-half,hi:E+half}}
return{M15,H1,H4,D1,P,CF,HTF,ema,atr,rsi,dmi,tracker,prep,upTo,look,newCur,trendH4,htfChecks,conf,filters,plan,size,decide,exitOn,test,stats}})();
