// SheWolf robot visitor: opens the real site in a real browser and fails when a page is broken for a visitor. No sign-in, no secrets.
//   node visit.js            the site        BASE=http://localhost:8766 node visit.js   a local copy
const {chromium}=require('playwright');
const BASE=process.env.BASE||'https://shewolfoptiontrader.com';
// add ['/terminal',/terminal/i] once v69 is deployed
// page, and what a visitor must see there
const KEY=[['/',/SheWolf/i],['/chart',null,'canvas'],['/option-desk',/option/i],['/model-desks',/desk/i],['/big-investors',/investor/i],['/indicators',/indicator/i],['/us-stocks',/stock/i],['/terminal',/terminal/i],['/course-candles',/candle/i],['/course-profile',/profile/i]];
const MORE=[['/academy',/course|lesson/i],['/sector-cycle',/sector/i],['/market-cockpit',/market/i],['/commodity-desk',/commodity/i],['/crypto-desk',/crypto/i],['/deep-dive',/deep dive/i],['/whats-new',/new/i],['/economic-calendar',/calendar/i],['/coins',/coin/i]];
const NOISE=/ResizeObserver|Script error\.?$|Load failed$|NetworkError/i;
(async()=>{const h=new Date().getUTCHours(),all=process.env.ALL||new Date().getUTCMinutes()<30,list=all?KEY.concat(MORE):KEY,bad=[],br=await chromium.launch();
 const visit=async([path,re,sel],phone)=>{const cx=await br.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:900}}),p=await cx.newPage(),errs=[],miss=[];
  p.on('pageerror',e=>{if(!NOISE.test(e.message))errs.push(e.message.slice(0,160))});p.on('response',r=>{if(r.url().startsWith(BASE)&&r.status()>=400)miss.push(r.status()+' '+r.url().slice(BASE.length,BASE.length+90))});const why=[];
  try{const r=await p.goto(BASE+path,{waitUntil:'load',timeout:45000});if(!r||r.status()>=400)why.push('page answered '+(r&&r.status()));await p.waitForTimeout(3500);
   const t=await p.evaluate(()=>document.body.innerText);if(t.trim().length<200)why.push('almost empty page');if(re&&!re.test(t))why.push('expected words not on the page');if(/demo mode/i.test(t))why.push('demo band showing');
   if(sel)await p.waitForSelector(sel,{timeout:15000}).catch(()=>why.push('no '+sel+' drawn'));
   if(phone&&await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))why.push('scrolls sideways on a phone')}catch(e){why.push(String(e.message).split('\n')[0].slice(0,160))}
  if(errs.length)why.push('page error: '+[...new Set(errs)].slice(0,3).join(' | '));if(miss.length)why.push('missing: '+[...new Set(miss)].slice(0,4).join(', '));await cx.close();return why};
 for(const x of list)for(const phone of all?[false,true]:[false]){let w=await visit(x,phone);if(w.length){await new Promise(z=>setTimeout(z,8000));w=await visit(x,phone)}   // only a fault seen twice counts
  console.log((w.length?'BROKEN ':'ok     ')+x[0]+(phone?' (phone)':'')+(w.length?': '+w.join('; '):''));if(w.length)bad.push(x[0])}
 await br.close();if(bad.length){console.log('\n'+bad.length+' broken: '+bad.join(', '));process.exit(1)}console.log('\nAll '+list.length+' pages fine.')})();
