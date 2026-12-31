/* MOT Photography client portal: the shared app.
   Runs on the couple's page (GitHub Pages, MOT.mode 'couple') and inside Tom's Overview
   (Google Apps Script, MOT.mode 'tom'). The host page sets window.MOT = {mode, api(action,args)->Promise}.
   Everything a person types is saved about a second after they stop typing. */
{
const M=window.MOT,TOM=M.mode==='tom';
// Two looks, one set of colors: the couple's page leads with their photo, Tom's Overview is a studio with a side panel.
document.documentElement.dataset.look=TOM?'studio':'photo';
const P1='{P1}',P2='{P2}';
const TABS=[['h','Home','Home'],['q','Questionnaires','Questions'],['s','Portraits','Portraits'],['v','Vendor team','Vendors'],['t','Timeline','Timeline'],['f','Files','Files'],['n','Messages','Messages'],['c','Consult notes','Consult']];
const ICON={h:'<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6"/>',pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',q:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',s:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15.5 14.5c3 0 5.5 1.8 5.5 5.5"/>',v:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.4 1.6-2 3-2s2.5.6 3 2M14 10h4M14 13h4"/>',t:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',f:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',n:'<path d="M4 5h16v11H9l-5 4z"/>',c:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
const ROLES=['Venue','Planner / Coordinator','Florist','Caterer','Dessert','DJ/Musician','Hair','Makeup','Rentals','Videographer','Officiant',`${P1}'s Dress / Suit Shop`,`${P1}'s Dress / Suit Brand`,`${P2}'s Dress / Suit Shop`,`${P2}'s Dress / Suit Brand`,`${P1}'s Ring`,`${P2}'s Ring`];
const TIMES=Array.from({length:288},(_,k)=>String(Math.floor(k/12)).padStart(2,'0')+':'+String(k%12*5).padStart(2,'0'));
const MONO=M.mono||'mot-monogram.png';

const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S={view:TOM?'overview':'portal',tab:'h',mtab:'couples',cf:'lead',mn:null,c:null,qs:'w',q:[],eq:[],ex:[],list:[],set:{}};
const nm=(s,a,b)=>String(s).split(P1).join(a??(S.c?.p1||'Person 1')).split(P2).join(b??(S.c?.p2||'Person 2'));
const sw=s=>esc(nm(s));
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const isQ=q=>['t','l','s','m'].includes(q.k);
const now=()=>new Date();
const todayShort=()=>now().toLocaleDateString('en-US',{month:'short',day:'numeric'});
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const fmtLong=s=>s?pd(s).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}):'Date not set';
const fmtShort=s=>s?pd(s).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'}):'Date not set';
const daysTo=s=>Math.round((pd(s)-new Date(now().getFullYear(),now().getMonth(),now().getDate()))/864e5);
const to24=t=>{const m=String(t).match(/(\d+):(\d+)\s*(am|pm)/i);if(!m)return '';let h=+m[1]%12;if(m[3].toLowerCase()==='pm')h+=12;return String(h).padStart(2,'0')+':'+m[2]};
const to12=t=>{if(!t)return '';let[h,m]=t.split(':').map(Number);const ap=h>=12?'pm':'am';h=h%12||12;return `${h}:${String(m).padStart(2,'0')} ${ap}`};
const kb=n=>n>1e6?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
const uid=()=>Math.random().toString(36).slice(2,10);
// Last names are for Tom's side only. The couple's page never gets them.
const full=c=>[[c.p1,c.l1],[c.p2,c.l2]].map(x=>x.filter(Boolean).join(' ')).join(' & ');
const couple=()=>`${S.c.p1} & ${S.c.p2}`;
const getPath=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
function setPath(o,p,v){const k=p.split('.');for(let i=0;i<k.length-1;i++){if(o[k[i]]==null)o[k[i]]=/^\d+$/.test(k[i+1])?[]:{};o=o[k[i]]}o[k[k.length-1]]=v}

// ---------- saving ----------
const ITEM={ans:1,eans:1,ex:1,consult:1};
const snap=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
// base = the last version the back office and this page agreed on. Each save sends it along, so only this person's changes are applied.
const norm=c=>{c.ans=c.ans||{};c.eans=c.eans||{};c.recap=c.recap||{};c.misc=c.misc||{};c.ex=c.ex||{};c.who=c.who||{};c.who.a=c.who.a||{};c.who.b=c.who.b||{};if(c.tl?.rows)c.tl.rows.sort(rowOrder);c.base=snap(c);return c};
const pend=new Map(),sending=new Set();let inflight=0;
// was = the version just before this save. If it isn't the one on this page, the other person changed something: fetch it as soon as it's safe.
function saved(c,r){if(!r||!r.u)return;if(r.share){c.share=r.share;const b=$('share');if(b)b.outerHTML=shareBox()}if(r.was===c.u)c.u=r.u;else if(S.c===c)stale=true}
function status(t,err){for(const id of ['saved','nsaved']){const el=$(id);if(el){el.textContent=t;el.classList.toggle('err',!!err)}}}
function queue(part,path,get){const c=S.c,key=c.id+'|'+part+'|'+path,old=pend.get(key);if(old)clearTimeout(old.t);status('Saving...');const job={part,path,get:()=>get(c),c};job.t=setTimeout(()=>flush(key,job),800);pend.set(key,job)}
async function flush(key,job,leaving){
  // one save at a time for the same list, so they can't arrive out of order
  if(sending.has(key)&&!leaving){job.t=setTimeout(()=>flush(key,job),250);pend.set(key,job);return}
  pend.delete(key);inflight++;sending.add(key);
  const c=job.c,at=job.path?job.part+'.'+job.path:job.part,sent=snap(job.get());
  try{
    const r=await M.api('set',{id:c.id,part:job.part,path:job.path,value:sent,base:snap(getPath(c.base,at))});
    setPath(c.base,at,sent);saved(c,r);
    inflight--;sending.delete(key);if(!pend.size&&!inflight){status('All changes saved');catchUp()}
  }catch(e){inflight--;sending.delete(key);status('Not saved yet. Trying again...',1);job.t=setTimeout(()=>flush(key,job),5000);if(!pend.has(key))pend.set(key,job)}
}
function flushAll(leaving){return Promise.all([...pend].map(([key,job])=>{clearTimeout(job.t);return flush(key,job,leaving===true)}))}
function commit(path,val){
  setPath(S.c,path,val);const[part,...rest]=path.split('.');
  if(ITEM[part]&&rest.length){const p=rest[0];queue(part,p,c=>c[part][p])}
  else queue(part,'',c=>c[part]);
}
const saveWhole=part=>queue(part,'',c=>c[part]);

// ---------- live sync ----------
const typing=()=>{const a=document.activeElement;return !!a&&(a.isContentEditable||(/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&!!a.closest('#main,#mbody')))};
let stale=false;
// Safe to redraw: nobody is mid-word, mid-drag or in a pop-up, and everything typed here is saved.
const idle=()=>!typing()&&!pend.size&&!inflight&&$('modal').hidden&&dragI==null;
function catchUp(){if(stale&&idle())reload().catch(()=>{})}
async function reload(){const c=S.c;if(!c)return;const r=await M.api('load',{id:c.id});if(r.err||S.c!==c)return;if(!idle()){stale=true;return}stale=false;S.c=norm(r.c);S.q=r.q;S.eq=r.eq||[];S.ex=r.ex;const y=scrollY;redraw();scrollTo(0,y)}
async function poll(){
  if(!S.c||document.hidden||pend.size||inflight)return;
  if(TOM&&S.view!=='portal'&&S.mn==null)return;
  try{const r=await M.api('poll',{id:S.c.id});if(r&&r.u&&r.u!==S.c.u){if(!idle()){stale=true;return}await reload()}}catch(e){if(!TOM&&e&&e.message==='closed')closed()}
}
setInterval(poll,20000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAll(true);else poll()});
addEventListener('pagehide',()=>flushAll(true));
document.addEventListener('focusout',()=>setTimeout(catchUp,400));

// ---------- questionnaires (wedding, plus engagement when Tom turns it on for a couple) ----------
const QN={w:'Wedding Questionnaire',e:'Engagement Questionnaire'};
const engOn=()=>!!(S.c&&S.c.misc&&S.c.misc.eng)&&S.eq.length>0;
const curW=()=>S.qs==='e'&&engOn()?'e':'w';
const curList=()=>curW()==='e'?S.eq:S.q;
const curPart=()=>curW()==='e'?'eans':'ans';
function answered(q,ans){const v=(ans||S.c[curPart()])[q.id];if(v==null)return false;if(typeof v==='string')return !!v.trim();if(q.k==='m')return !!(v.c?.length||v.x?.trim());return v.c!=null||!!v.x?.trim()}
function sections(list=curList()){const out=[];let cur=null;list.forEach(q=>{if(q.k==='h'){cur={t:q.t,items:[]};out.push(cur)}else if(cur)cur.items.push(q)});return out.filter(s=>s.items.length)}
function qProg(list=curList(),ans=S.c[curPart()]){const qs=list.filter(isQ);const a=qs.filter(q=>answered(q,ans)).length;return[a,qs.length,qs.length?Math.round(a/qs.length*100):0]}
const qText=(a,t)=>`${a} of ${t} answered.`;
function hint(h){if(!h)return '';const lines=h.split('\n');const li=lines.filter(l=>l.startsWith('- '));const top=lines.filter(l=>!l.startsWith('- ')).join(' ');return `<div class="hint">${sw(top)}${li.length?`<ul>${li.map(l=>`<li>${sw(l.slice(2))}</li>`).join('')}</ul>`:''}</div>`}
// The permission questions come already checked: every place, and yes to names. That is only what shows on the screen.
// Nothing counts as a yes until the couple taps the button or changes a box, so Tom never sees a yes they didn't give.
const NOSH=/don.t share/i,isPm=q=>q.k==='m'&&(q.o||[]).some(o=>NOSH.test(o)),isPs=q=>q.k==='s'&&(q.o||[]).some(o=>/^yes.*use our names/i.test(o));
const permQs=()=>{const l=curList(),m=l.find(isPm);return {m,s:m&&l.find(isPs)}};
const permDef=q=>isPm(q)?{c:q.o.map((o,j)=>NOSH.test(o)?-1:j).filter(j=>j>=0),x:''}:{c:q.o.findIndex(o=>/^yes/i.test(o)),x:''};
function permWait(){ // which permission answers are still only suggestions
  const {m,s}=permQs(),a=S.c[curPart()];if(!m)return [];
  if(a[m.id]&&(a[m.id].c||[]).some(j=>NOSH.test(m.o[j])))return [];
  return [m,s].filter(q=>q&&a[q.id]==null);
}
function permBar(){
  const w=permWait().length;
  return TOM?`<div class="tomonly" id="permbar" ${w?'':'hidden'}>Only you see this: they haven't confirmed these yet. The checks are only the starting choices, so please don't count them as a yes.</div>`
    :`<div class="permbar" id="permbar" ${w?'':'hidden'}><p>I've checked these to start. Change anything you like, then tap the button.</p><button class="pri" data-act="permok">Save these choices</button></div>`;
}
function rItem(q){
  if(q.k==='i')return `<div class="info">${sw(q.t).split(/\n+/).map(p=>`<p>${p}</p>`).join('')}</div>`;
  if(q.k==='n')return `<div class="info"><p><b class="imp">Important:</b> ${sw(q.t)}</p></div>`;
  const req=/\s\*$/.test(q.t),text=q.t.replace(/\s*\*$/,''),pq=permQs(),v=S.c[curPart()][q.id]??(q===pq.m||q===pq.s?permDef(q):undefined);
  const lab=`${sw(text)}${req?'<span class="req">Required</span>':''}`;
  if(q.k==='t')return `<div class="qi"><label for="${q.id}">${lab}</label>${hint(q.h)}<input id="${q.id}" data-q="${q.id}" value="${esc(typeof v==='string'?v:'')}"></div>`;
  if(q.k==='l')return `<div class="qi"><label for="${q.id}">${lab}</label>${hint(q.h)}<textarea id="${q.id}" data-q="${q.id}" rows="4">${esc(typeof v==='string'?v:'')}</textarea></div>`;
  const type=q.k==='s'?'radio':'checkbox',opts=q.o||[],hasOther=opts.includes('Other');
  const on=j=>q.k==='m'?(v?.c||[]).includes(j):v?.c===j;
  return `<fieldset class="qi" style="border:0;padding:0;margin:0"><legend class="ql">${lab}${q.k==='m'?'<span class="req">Check all that apply</span>':''}</legend>${hint(q.h)}<div class="opts">${opts.map((o,j)=>o==='Other'?'':`<label class="opt"><input type="${type}" name="${q.id}" id="${q.id}-${j}" value="${j}" data-q="${q.id}" ${on(j)?'checked':''}><span>${sw(o)}</span></label>`).join('')}${hasOther?`<label class="other"><span>Other:</span><input id="${q.id}-x" data-q="${q.id}" data-x="1" value="${esc(v?.x||'')}"></label>`:''}</div></fieldset>${q===(pq.s||pq.m)?permBar():''}`;
}
// Each person's own contact details, above the questionnaire buttons. They also show at the top of the team list on Home.
const people=()=>[['a',S.c.p1],['b',S.c.p2]].map(([k,first])=>({k,first,n:S.c.who[k].n??first,e:S.c.who[k].e||'',p:S.c.who[k].p||'',i:S.c.who[k].i||''}));
const igClean=v=>{v=String(v||'').trim();const m=v.match(/instagram\.com\/([^/?#]*)/i);return (m?m[1]:v).replace(/^@+/,'').trim()};
const igUrl=i=>'https://instagram.com/'+encodeURIComponent(igClean(i));
function rWho(){
  const f=(x,l,k,a='')=>`<label>${l}<input id="who-${x.k}${k}" data-path="who.${x.k}.${k}" value="${esc(x[k])}" ${a}></label>`;
  return `<section class="card whoc"><h3>Your contact details</h3><div class="whos">${people().map(x=>`<div class="whop fields" role="group" aria-label="${esc(x.first)}'s contact details"><h4>${esc(x.first)}</h4>
  ${f(x,'Name','n','autocomplete="off"')}${f(x,'Email','e','type="email" autocomplete="off"')}${f(x,'Phone','p','type="tel" autocomplete="off"')}
  <label>Instagram<div class="ig"><span>@</span><input id="who-${x.k}i" data-path="who.${x.k}.i" value="${esc(x.i)}" autocapitalize="off" autocomplete="off" spellcheck="false"></div></label>
  <a class="iglink" href="${esc(igUrl(x.i))}" target="_blank" rel="noopener" ${x.i?'':'hidden'}>Open @${esc(x.i)} on Instagram</a></div>`).join('')}</div></section>`;
}
function rQ(){
  const w=curW(),[a,t,p]=qProg(),secs=sections();
  const open=secs.findIndex(s=>s.items.some(q=>isQ(q)&&!answered(q)));
  const pct={w:qProg(S.q,S.c.ans)[2],e:engOn()?qProg(S.eq,S.c.eans)[2]:0};
  return (TOM?`<div class="card engsw tomcard"><div class="tog"><div><b>Engagement session</b><span class="small">Only you see this switch. Turn it on and the engagement questionnaire shows up in ${esc(S.c.p1)} &amp; ${esc(S.c.p2)}'s Questions tab.</span></div><span class="sw"><input type="checkbox" id="engsw" ${S.c.misc.eng?'checked':''} aria-label="Engagement session for this couple"><i></i></span></div></div>`:'')+
  rWho()+(engOn()?`<div class="seg qsel qpick" role="group" aria-label="Which questionnaire">${['e','w'].map(k=>`<button data-act="qs" data-m="${k}" aria-pressed="${w===k}">${QN[k]} <span>${pct[k]}%</span></button>`).join('')}</div>`:'')+
  `<div class="tabhead"><h2>${QN[w]}</h2><p id="qcount">${qText(a,t)}</p><div class="gbar">Fill in what you know now and come back anytime. Everything saves as you type.</div><div class="bar"><i id="qbar" style="width:${p}%"></i></div><div class="tools" style="margin:14px 0 0"><button data-act="qpdf">Download as PDF</button></div></div>`+
  secs.map((s,i)=>{const qs=s.items.filter(isQ),d=qs.filter(q=>answered(q)).length;return `<details class="sec" ${i===open||i===0?'open':''}><summary><span>${sw(s.t)}</span><small id="sc-${i}" class="${qs.length&&d===qs.length?'ok':''}">${qs.length?`${d} of ${qs.length}`:''}</small></summary><div class="qs">${s.items.map(rItem).join('')}</div></details>`}).join('');
}

// ---------- portraits (family shot list) ----------
const SL={
  imp:"This page is where you plan who's in your portraits. The photos you list here are specifically for the formal family portraits planned in your timeline.",
  intro:'List the family groups you would like photographed, names only. Add them in any order. I may move them into an order that goes faster on the wedding day.',
  who:`For each group, remember to include whether ${P1}, ${P2} or both of you are in the photo.`,
  fam:"Family doesn't mean blood. It can be anyone on that person's side of the relationship who they want included in the formal portraits."
};
// Wedding party is on until someone picks No. No only hides the boxes: what was typed stays saved and comes back with Yes.
const wpOn=c=>(c.ex||{}).wpOn!=='No';
function rS(){
  const c=S.c,parts=[`${esc(c.p1)}'s family`,`${esc(c.p2)}'s family`,'Both families together'];
  const ta=(k,ph,rows,lab)=>`<textarea id="ex-${k}" data-path="ex.${k}" rows="${rows}" placeholder="${esc(ph)}"${lab?` aria-label="${esc(lab)}"`:''}>${esc(c.ex[k]??(k==='people1'?c.ex.people||'':''))}</textarea>`;
  return `<div class="tabhead">${TOM?'<div class="tomonly tomdl"><button data-act="sxls">Download Excel</button><span>Only you</span></div>':''}<h2>Portraits</h2><div class="gbar"><span class="imp">Important: </span>${esc(SL.imp)}</div></div>
  <section class="psec"><h3>Who's in your family photos</h3><div class="gbar">A name and relationship for each person, one per line, like "Jerry (dad)".</div><div class="gbar">${esc(SL.fam)}</div>
  <div class="cols"><label class="col f1"><b>${esc(c.p1)}'s family</b>${ta('people1','Sandy (mom)\nJerry (dad)\nShane (brother)',6)}</label><label class="col f2"><b>${esc(c.p2)}'s family</b>${ta('people2','Pat (mom)\nLuis (dad)\nAna (sister)',6)}</label></div></section>
  <section class="psec"><h3>Directions</h3>${TOM?'<div class="tomonly">Only you see this: drag rows, or use the arrows, to put the groups in your fastest shooting order. The couple sees the same list in the same order.</div>':''}<div class="gbar">${sw(SL.intro)}</div><div class="gbar">${sw(SL.who)}</div>
  <div class="tools exbtn"><button data-act="shotex" data-i="0">See how other couples filled this out</button></div>
  ${c.misc.sorted?`<div class="${TOM?'tomonly':'note'}">${TOM?'The couple sees: ':''}Sorted by Tom for the fastest flow on the day.</div>`:''}
  <div class="keys">${parts.map((p,i)=>`<span class="f${i+1}">${p}</span>`).join('')}</div>
  <ol class="shots" id="shots">${c.shots.map((s,i)=>`<li class="shot f${s.f}" draggable="true" data-i="${i}"><span class="grip" aria-hidden="true">&#8942;&#8942;</span><span class="num">${i+1}</span><textarea rows="1" id="shot-${esc(s.id)}" data-path="shots.${i}.t" placeholder="Who's in this photo?" aria-label="Group ${i+1}, ${parts[s.f-1]}">${esc(s.t)}</textarea><span class="mv"><button data-act="up" data-i="${i}" aria-label="Move group ${i+1} up" ${i?'':'disabled'}>&#8593;</button><button data-act="down" data-i="${i}" aria-label="Move group ${i+1} down" ${i<c.shots.length-1?'':'disabled'}>&#8595;</button><button data-act="delshot" data-i="${i}" aria-label="Remove group ${i+1}">&times;</button></span></li>`).join('')}</ol>
  <div class="addrow"><input id="newshot" placeholder="New group, like: ${esc(c.p1)} &amp; ${esc(c.p2)}, Grandpa Joe" aria-label="New group"><select id="newfam" aria-label="Which family">${parts.map((p,i)=>`<option value="${i+1}">${p}</option>`).join('')}</select><button class="pri" data-act="addshot">Add group</button></div></section>
  <section class="psec"><h3>Wedding party</h3><div class="wpq"><span id="wpq">Do you have a wedding party?</span><div class="seg" role="group" aria-labelledby="wpq">${['Yes','No'].map(o=>`<button data-act="wpon" data-m="${o}" aria-pressed="${wpOn(c)===(o==='Yes')}">${o}</button>`).join('')}</div></div>
  ${wpOn(c)?`  <div class="cols"><label class="col f1"><b>${esc(c.p1)}'s wedding party</b>${ta('wp1','Kate (Maid of Honor)\nMia (sister)\nLauren',5)}</label><label class="col f2"><b>${esc(c.p2)}'s wedding party</b>${ta('wp2','Chris (Best Man)\nShane (brother)\nDev',5)}</label></div>
  <div class="fl"><label for="ex-wp"><b>Wedding party photos</b></label><div class="gbar">We'll capture group and individual photos, but if you have any specific requests, list them here.</div>${ta('wp','Example: one photo with just our college friends',3)}</div>`:''}</section>
  <section class="psec"><h3><label for="ex-mob">Mobility notes</label></h3><div class="gbar">List any mobility issues or concerns I need to be mindful of. Example: Jerry is in a wheelchair. Example: Shane is blind.</div>${ta('mob','Example: Jerry uses a wheelchair',3)}</section>`;
}
function moveShot(from,to){const sh=S.c.shots;if(to<0||to>=sh.length||from===to)return;const[x]=sh.splice(from,1);sh.splice(to,0,x);saveWhole('shots');if(TOM&&!S.c.misc.sorted){S.c.misc.sorted=true;saveWhole('misc')}redraw()}
// Real shot lists from past weddings, with every name changed. Order: Person 1's family, Person 2's family, both together.
const SHOTEX=[
{p1:'Ella',p2:'Marcus',
 f1:['Linda (mom)','Paul (dad)','Ben (brother and groomsman)','Luke (brother and groomsman)','Ruth (grandma)','Walt (grandpa)'],
 f2:['Carol (mom)','Jim (dad)',"Frank (grandpa, mom's side)","Hal (grandpa, dad's side)","June (grandma, dad's side)"],
 s:[[1,'Ella & Marcus, Paul, Linda, Ben, Luke'],[1,'Ella & Marcus, Walt, Ruth'],[1,'Ella, Ben, Luke'],[1,'Ella & Marcus, Ben, Luke'],[1,'Ella & Marcus, Paul, Linda'],[2,'Ella & Marcus, Carol, Jim'],[2,'Ella & Marcus, Hal, June'],[2,'Ella & Marcus, Frank'],[3,'Ella & Marcus, whole family'],[3,'Ella & Marcus, Carol, Jim, Linda, Paul']],
 w1:['Tess','Nora','Ivy',"Luke (Ella's brother)"],w2:['Drew','Maya',"Ben (Ella's brother)"],
 wp:['Ella & Marcus with the whole wedding party',"Just Ella's side","Just Marcus's side",'A series of "awkward family photos" with the wedding party','Ella & Marcus: cheesy grins','Ella & Marcus: fast food hot sauce packets'],
 mob:'June has a hard time hearing.'},
{p1:'Hannah',p2:'Claire',
 f1:['Deb (mom)','Rick (dad)','Nate (brother)','Jess (sister-in-law)','Beth (sister)','Tony (brother-in-law)','Lily (niece)','Sean (brother)','Rose (niece)',"Mia (Sean's partner, in some photos but not all)"],
 f2:['Gail (mom)','Glen (dad)','Evan (brother)','Nina (cousin)','Joel (cousin-in-law)','Theo (godson and nephew)','Anna (exchange sister)',"Leo (Anna's partner)"],
 s:[[1,'Hannah, Claire, Deb + Rick'],[1,'Hannah, Claire, Deb, Rick, Beth, Tony, Lily, Rose, Sean, Nate + Jess'],[1,'Hannah, Claire, Deb, Rick, Beth, Tony, Lily, Rose, Sean, Mia, Nate + Jess'],[1,'Hannah, Deb, Rick, Beth, Tony, Lily, Rose, Sean, Nate + Jess'],[1,'Hannah, Beth, Sean + Nate'],[1,'Hannah, Rose + Lily'],[1,'Hannah + Lily'],[1,'Hannah, Claire, Rose + Lily'],[1,'Hannah + Deb'],[1,'Hannah + Rick'],[1,'Hannah, Deb + Rick'],
   [2,'Claire, Hannah, Glen, Gail + Evan'],[2,'Claire, Hannah, Glen + Gail'],[2,'Claire, Hannah, Glen, Gail, Evan + Anna'],[2,'Claire, Hannah, Glen, Gail, Evan, Anna, Leo, Nina, Joel + Theo'],[2,'Claire + Glen'],[2,'Claire + Gail'],[2,'Claire, Glen + Gail'],[2,'Claire, Glen, Gail + Evan'],[2,'Claire, Hannah, Nina, Joel + Theo'],[2,'Claire, Hannah + Theo'],[2,'Claire, Hannah, Anna + Leo'],[2,'Claire, Evan, Nina + Anna'],[2,'Claire + Theo (if possible)'],
   [3,'Hannah, Claire and all family members'],[3,'Hannah, Claire, Deb + Gail'],[3,'Hannah, Claire, Rick + Glen'],[3,'Hannah, Claire, Deb, Rick, Glen + Gail'],[3,'Hannah, Claire, Beth, Sean, Nate + Evan']],
 w1:['Nate','Beth','Rose','Sean','Kara','Jess','Paige','Tara'],w2:['Evan','Nina','Anna','Sofia','Eli','Grace','Laura','Abby'],
 wp:["We're close with some wedding party members on both sides, so we'd love photos with them (and people in honorary roles):",'Hannah, Claire + Adam (officiant)','Hannah, Claire + Kyle','Hannah, Claire + Noah','Adam (officiant) with us and both of our wedding parties'],
 mob:"Rick has limited mobility and can't stand for too long. Mia is Sean's partner, but it's complicated. We'd like to include her in some photos but not all, without making it feel weird if possible!"},
{p1:'Sophie',p2:'Daniel',
 f1:['Mark (dad)','Karen (mom)','Emma (sister)',"Zoe (half sister, mom's side)","Dot (grandma, dad's side)","Sue (aunt, dad's side)","Greg (uncle, dad's side)","Wes (cousin, dad's side)","Piper (cousin, dad's side)","Lisa (dad's partner)"],
 f2:['Ingrid (mom)','Sam (brother)','Leah (sister)','Ryan (brother-in-law)'],
 s:[[1,'Sophie, Karen, Emma, Zoe'],[1,'Sophie, Karen'],[1,'Sophie, Emma, Wes, Piper'],[1,'Sophie, Mark'],[1,'Sophie, Mark, Lisa, Emma'],[1,'Sophie, Mark, Emma'],[1,'Sophie, Dot'],[1,'Sophie, Dot, Mark, Emma'],[1,'Sophie, Dot, Sue, Emma, Piper'],[1,'Sophie & Daniel, Mark, Emma, Wes, Piper, Sue, Greg, Dot'],[1,'Sophie & Daniel, Mark, Emma, Wes, Piper, Sue, Greg, Dot, Lisa'],[1,'Sophie & Daniel, Karen'],[1,'Sophie & Daniel, Karen, Emma, Zoe'],[1,'Sophie & Daniel, Mark'],[1,'Sophie & Daniel, Mark, Emma'],[1,'Sophie & Daniel, Mark, Emma, Dot'],[1,'Sophie & Daniel, Emma, Wes, Piper'],
   [2,'Sophie & Daniel, Ingrid'],[2,'Sophie & Daniel, Ingrid, Ryan, Leah, Sam'],[2,'Sophie & Daniel, Leah, Ryan'],[2,'Daniel, Ingrid'],[2,'Daniel, Ingrid, Sam, Leah'],[2,'Daniel, Sam, Leah'],
   [3,'Everyone'],[3,'Sophie & Daniel, Ingrid, Karen'],[3,'Sophie & Daniel, Ingrid, Karen, Mark'],[3,'Sophie & Daniel, Leah, Sam, Emma, Zoe']],
 w1:['Emma','Piper','Zoe','Leah','Clara','Jade','Erin'],w2:['Sam','Ravi','Cole','Shawn','Jonah','Seth','Ryan','Wes (officiant)'],
 wp:['Entire wedding party (both sides)','Sophie & Daniel, Jonah, Erin','Sophie & Daniel, Shawn, Jade','Sophie, Jade, Erin','Sophie, Emma, Piper','Sophie, Emma, Zoe'],
 mob:''}
];
function shotEx(i){
  const x=SHOTEX[i],L=a=>a.length?`<p class="exl">${a.map(esc).join('<br>')}</p>`:'<p class="small">None listed</p>';
  openModal(`<h2>How other couples filled this out</h2><p class="small" style="margin-top:6px">Real lists from weddings I've photographed, with the names changed.</p>
  <div class="seg qsel" role="group" aria-label="Examples">${SHOTEX.map((e,j)=>`<button data-act="shotex" data-i="${j}" aria-pressed="${i===j}">Example ${j+1}</button>`).join('')}</div>
  <div class="exs"><h3>${esc(x.p1)} &amp; ${esc(x.p2)}</h3>
  <h4>Who's in their family photos</h4><div class="cols"><div class="col f1"><b>${esc(x.p1)}'s family</b>${L(x.f1)}</div><div class="col f2"><b>${esc(x.p2)}'s family</b>${L(x.f2)}</div></div>
  <h4>Family photos</h4><div class="keys"><span class="f1">${esc(x.p1)}'s family</span><span class="f2">${esc(x.p2)}'s family</span><span class="f3">Both families together</span></div>
  <ol class="shots ro">${x.s.map((s,j)=>`<li class="shot f${s[0]}"><span class="num">${j+1}</span><span class="st">${esc(s[1])}</span></li>`).join('')}</ol>
  <h4>Wedding party</h4><div class="cols"><div class="col f1"><b>${esc(x.p1)}'s wedding party</b>${L(x.w1)}</div><div class="col f2"><b>${esc(x.p2)}'s wedding party</b>${L(x.w2)}</div></div>
  ${x.wp.length?`<p class="exlab">Wedding party photo requests</p><ul class="exu">${x.wp.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
  ${x.mob?`<p class="exlab">Mobility notes</p><p>${esc(x.mob)}</p>`:''}</div>`);
  $('modal').querySelector('.sheet').scrollTop=0;
}

// ---------- vendors ----------
const vHas=v=>!!(v.n||v.e||v.p||v.i);
const vFilled=()=>S.c.vendors.filter(vHas).length;
// The venue is always first. Everyone else stays in the order they were added.
const vFirst=v=>[...v.filter(x=>x.r==='Venue'),...v.filter(x=>x.r!=='Venue')];
const vSort=()=>{S.c.vendors=vFirst(S.c.vendors)};
function rV(){
  const vs=S.c.vendors;
  return `<div class="tabhead"><h2>Vendor team</h2><div class="gbar">Add everyone working on your day. I'll reach out to coordinate when it helps, like with your planner or videographer.</div></div>
  <div class="card vpick"><h3>Which vendors are you working with?</h3><div class="gbar" style="margin:10px 0 0">Check each one. A box for it appears below, ready to fill in when you're ready. Your venue is already there.</div><div class="vchecks">${ROLES.slice(1).map((r,k)=>`<label class="opt"><input type="checkbox" id="vc-${k}" data-vr="${esc(r)}" ${vs.some(v=>v.fixed&&v.r===r)?'checked':''}><span>${sw(r)}</span></label>`).join('')}</div><p class="small" id="vcmsg" style="margin:10px 0 0"></p></div>
  <div class="vlist">${vs.map((v,i)=>`<details class="card vend" data-i="${i}" ${v.o?'open':''}><summary><span class="vr">${v.r?sw(v.r):'New vendor'}</span><span class="vn">${esc(v.n)}</span></summary><div class="vbody">
  ${v.fixed?'':`<label>Type of vendor<input id="v${i}r" data-path="vendors.${i}.r" value="${esc(v.r)}" placeholder="Like: Photo booth"></label>`}
  <label>Name or company<input id="v${i}n" data-path="vendors.${i}.n" value="${esc(v.n)}"></label>
  <label>Email<input id="v${i}e" type="email" data-path="vendors.${i}.e" value="${esc(v.e)}"></label>
  <label>Phone<input id="v${i}p" type="tel" data-path="vendors.${i}.p" value="${esc(v.p)}"></label>
  <label>Instagram<div class="ig"><span>@</span><input id="v${i}i" data-path="vendors.${i}.i" value="${esc(v.i)}" autocapitalize="off"></div></label>
  <a class="iglink" id="v${i}l" href="https://instagram.com/${encodeURIComponent(v.i||'')}" target="_blank" rel="noopener" ${v.i?'':'hidden'}>Open @${esc(v.i)} on Instagram</a>
  ${v.r==='Venue'?'':`<div><button class="link" data-act="delv" data-i="${i}">Remove this vendor</button></div>`}</div></details>`).join('')}</div>
  <button class="pri" data-act="addv">+ Add a vendor</button>
  ${TOM?`<div class="tomonly vexp"><button data-act="vexport">Export Vendor List</button><span>Only you see this. Saves a file with every vendor's email and Instagram, with working links.</span></div>`:''}`;
}

// ---------- timeline ----------
function rT(){
  const tl=S.c.tl;
  if(!tl.mode)return `<div class="tabhead"><h2>Timeline</h2><div class="gbar">Let's plan your day. If your planner is building the timeline, just tell me here. Which fits?</div></div>
  <div class="choice"><button data-act="tlmode" data-m="planner"><b>Our planner or coordinator is building our timeline</b><span>Add their contact and upload their timeline here when it's ready.</span></button><button data-act="tlmode" data-m="build"><b>We'll build it here</b><span>Start from scratch, or start from an example day and make it yours.</span></button></div>`;
  if(tl.mode==='planner'){
    const i=S.c.vendors.findIndex(v=>v.r==='Planner / Coordinator'),v=S.c.vendors[i]||{};
    const tf=S.c.files.filter(f=>f.tl);
    return `<div class="tabhead"><h2>Timeline</h2><div class="gbar">Your planner is building the timeline. Add their contact so we can work together, and upload their timeline when it's ready.</div></div>
    <div class="card fields" style="margin-bottom:16px"><label>Planner or coordinator name<input id="pl-n" data-path="vendors.${i}.n" value="${esc(v.n)}"></label><div class="two"><label>Email<input id="pl-e" type="email" data-path="vendors.${i}.e" value="${esc(v.e)}"></label><label>Phone<input id="pl-p" type="tel" data-path="vendors.${i}.p" value="${esc(v.p)}"></label></div><p class="small" style="margin:0">They're also on your Vendor team.</p></div>
    <label class="drop" id="tldrop"><b>Upload their timeline</b><span class="small">A PDF, a photo or a spreadsheet. Drop it here or tap to choose.</span><input type="file" id="tlup" multiple></label>
    ${tf.length?`<ul class="flist">${tf.map(fileLi).join('')}</ul>`:''}
    <p style="margin-top:16px"><button class="link" data-act="tlmode" data-m="build">Switch: we'll build it here instead</button></p>`;
  }
  const rows=tl.rows;
  return `<div class="tabhead"><h2>Timeline</h2><div class="gbar">Add the moments of your day: a time, what's happening and where. Times go in 5-minute steps, and rows sort themselves by time. Once the day is mostly built, add Who and Notes.</div></div>
  <div class="tools"><button data-act="examples">See example timelines</button><button data-act="tlpdf" ${rows.length?'':'disabled'}>Download PDF</button><button data-act="tlxls" ${rows.length?'':'disabled'}>Download Excel</button>${rows.length?`<button data-act="tlmore">${tl.more?'Hide Who and Notes':'Add Who and Notes columns'}</button>`:''}<button class="link" data-act="tlmode" data-m="planner">Switch: our planner is building it</button></div>
  ${rows.length?`<div class="tl ${tl.more?'more':''}"><div class="tlr tlh"><span class="c-t">Start time</span><span class="c-s">Stop time</span><span class="c-e">What's happening</span><span class="c-p">Where</span>${tl.more?'<span class="c-w">Who</span><span class="c-n">Notes</span>':''}<span></span></div>${rows.map((r,i)=>`<div class="tlr"><select class="c-t" id="tl${i}t" data-path="tl.rows.${i}.t" aria-label="Start time">${TIMES.map(t=>`<option value="${t}" ${t===r.t?'selected':''}>${to12(t)}</option>`).join('')}</select><select class="c-s" id="tl${i}s" data-path="tl.rows.${i}.s" aria-label="Stop time"><option value="" ${r.s?'':'selected'}>Stop time</option>${TIMES.map(t=>`<option value="${t}" ${t===r.s?'selected':''}>${to12(t)}</option>`).join('')}</select><input class="c-e" id="tl${i}e" data-path="tl.rows.${i}.e" value="${esc(r.e)}" placeholder="What's happening" aria-label="What's happening"><input class="c-p" id="tl${i}p" data-path="tl.rows.${i}.p" value="${esc(r.p)}" placeholder="Where" aria-label="Where">${tl.more?`<input class="c-w" id="tl${i}w" data-path="tl.rows.${i}.w" value="${esc(r.w)}" placeholder="Who" aria-label="Who"><input class="c-n" id="tl${i}n" data-path="tl.rows.${i}.n" value="${esc(r.n)}" placeholder="Notes" aria-label="Notes">`:''}<button class="c-x" data-act="delrow" data-i="${i}" aria-label="Remove this row">&times;</button></div>`).join('')}</div>`
  :`<div class="card" style="margin-bottom:14px"><p style="margin:0">Nothing here yet. Start from one of my example days, or add your first row.</p></div>`}
  <button class="pri" data-act="addrow">Add a row</button>`;
}
function examples(){
  openModal(`<h2>Example timelines</h2><p style="margin-top:10px">Real days I've photographed, with names taken out. Pick one to start from, then make it yours.</p>${S.ex.map((t,i)=>`<div class="ex"><h3>${esc(t.n)}</h3><p class="small" style="margin-top:6px">${esc(t.s)}</p><ol>${t.r.slice(0,6).map(r=>`<li><span>${esc(r[0])}</span><span>${sw(r[1])}</span></li>`).join('')}</ol>${t.r.length>6?`<details><summary class="small" style="cursor:pointer;margin-bottom:10px">See the whole day (${t.r.length} moments)</summary><ol>${t.r.slice(6).map(r=>`<li><span>${esc(r[0])}</span><span>${sw(r[1])}</span></li>`).join('')}</ol></details>`:''}<button class="pri" data-act="useex" data-i="${i}">Use as starting point</button></div>`).join('')||'<p>No examples yet.</p>'}`);
}
// Sort by start time. Same start: the shorter one goes first; rows with no stop time go last.
const mins=t=>{if(!t)return null;const[h,m]=t.split(':').map(Number);return h*60+m};
const dur=r=>{const a=mins(r.t),b=mins(r.s);if(a==null||b==null)return 1e9;let d=b-a;if(d<0)d+=1440;return d};
const rowOrder=(a,b)=>(a.t||'99').localeCompare(b.t||'99')||dur(a)-dur(b);
const sortRows=()=>S.c.tl.rows.sort(rowOrder);
const span=r=>to12(r.t)+(r.s?' to '+to12(r.s):'');

// ---------- files ----------
function fileLi(f){const i=S.c.files.indexOf(f);const ext=(f.n.split('.').pop()||'').slice(0,4).toUpperCase();return `<li><span class="ftype">${esc(ext)}</span><span class="fname"><b>${TOM&&f.url?`<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.n)}</a>`:esc(f.n)}</b><span class="small">${kb(f.s)} · added by ${esc(f.by)} · ${esc(f.d)}</span></span><button class="link" data-act="delfile" data-i="${i}">Remove</button></li>`}
function rF(){
  return `<div class="tabhead"><h2>Files</h2><div class="gbar">Add anything that helps me plan: venue maps, your planner's timeline, inspiration photos. Everything you add comes straight to me.</div></div>
  <label class="drop" id="fdrop"><b>Add files</b><span class="small" id="fstat">PDFs and photos, up to 25 MB each. Drop them here or tap to choose.</span><input type="file" id="fileup" multiple accept=".pdf,image/*,.doc,.docx,.xlsx,.xls,.csv,.txt"></label>
  ${S.c.files.length?`<ul class="flist">${S.c.files.map(fileLi).join('')}</ul>`:'<p class="small">No files yet.</p>'}`;
}
async function addFiles(list,tl){
  const files=[...list];if(!files.length)return;
  const st=$('fstat')||$('tldrop')?.querySelector('.small');
  for(const f of files){
    if(f.size>25*1024*1024){if(st)st.textContent=`${f.name} is over 25 MB. Please send it to Tom another way.`;continue}
    if(st)st.textContent=`Uploading ${f.name}...`;
    try{
      const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(f)});
      const r=await M.api('upload',{id:S.c.id,name:f.name,mime:f.type,data,tl:!!tl});
      if(r.err)throw new Error(r.err);S.c.files=r.files;S.c.base.files=snap(r.files);saved(S.c,r);
    }catch(e){if(st)st.textContent=`${f.name} didn't upload. Check your connection and try again.`;return}
  }
  redraw();status('All changes saved');
}

// ---------- notes ----------
function rN(){
  return `${rAsk()}<div class="tabhead" style="margin-top:34px"><h2>Notes from Tom</h2>${TOM?'<div class="tomonly">Only you see this: pin notes for the couple. They can reply.</div>':'<div class="gbar">Things I want you to have handy. Reply anytime.</div>'}</div>
  ${TOM?`<div class="card tomcard" style="margin-bottom:14px"><label for="newnote" style="color:var(--ink)">New note</label><textarea id="newnote" rows="3" style="margin:8px 0"></textarea><button class="pri" data-act="addnote">Pin note</button></div>`:''}
  <div class="notes">${S.c.notes.length?S.c.notes.map((n,i)=>`<div class="card"><div class="pin">Pinned by Tom · ${esc(n.d)}${TOM?` · <button class="link" data-act="delnote" data-i="${i}" style="padding:0">Remove</button>`:''}</div><p style="color:var(--ink);white-space:pre-wrap">${esc(n.t)}</p>${(n.r||[]).map(r=>`<div class="reply"><b>${esc(r.by)}</b> · <span class="small">${esc(r.d)}</span><br>${esc(r.t)}</div>`).join('')}<div class="rbox"><input id="rp-${i}" placeholder="Write a reply" aria-label="Reply to this note"><button data-act="reply" data-i="${i}">Reply</button></div></div>`).join(''):'<p class="small">No notes yet.</p>'}</div>`;
}

// ---------- questions: the couple asks, Tom answers ----------
// What someone is typing stays in drafts until it's sent, so a refresh never loses it.
const drafts={};
const qLast=m=>m.r&&m.r.length?m.r[m.r.length-1]:m;
const qOpen=m=>!m.done&&qLast(m).by==='c';
const when=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const dBox=(k,ph,lab,rows=2)=>`<textarea data-draft="${esc(k)}" id="d-${esc(k)}" rows="${rows}" maxlength="4000" placeholder="${esc(ph)}" aria-label="${esc(lab)}">${esc(drafts[k]||'')}</textarea>`;
const bubble=(m,who)=>`<div class="msg ${m.by==='t'?'mt':'mc'}"><p class="small">${esc(m.by==='t'?'Tom':who)} · ${when(m.at)}</p><p>${esc(m.t)}</p></div>`;
// Tom's newest answer the couple hasn't opened yet. Remembered on their own phone or computer.
const seenKey=()=>'mot-seen-'+S.c.id;
const lastAns=()=>(S.c.msgs||[]).flatMap(m=>(m.r||[]).filter(r=>r.by==='t').map(r=>({...r,q:m.t}))).sort((a,b)=>b.at.localeCompare(a.at))[0];
function newAns(){if(TOM)return null;const a=lastAns();let s='';try{s=localStorage.getItem(seenKey())||''}catch(e){}return a&&a.at>s?a:null}
function markSeen(){const a=!TOM&&lastAns();if(a)try{localStorage.setItem(seenKey(),a.at)}catch(e){}}
const okMail=e=>/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(String(e||'').trim());
const mailNote=ok=>S.set.answerMail===false?'Answer emails are off in Settings.':ok?'They get one email, 30 minutes after your last answer.':"<b>No email on file,</b> so they won't get one. Add it in Consult notes.";
function rAsk(){
  const c=S.c,ms=c.msgs||[],who=couple();
  const one=m=>`<div class="card thread ${TOM&&qOpen(m)?'wait':''}">${bubble(m,who)}${(m.r||[]).map(r=>bubble(r,who)).join('')}
    <div class="rbox">${dBox(m.id,TOM?'Write your answer':'Add to this question',TOM?'Your answer':'Add to this question',TOM&&qOpen(m)?3:1)}<button class="${TOM&&qOpen(m)?'pri':''}" data-act="sendmsg" data-k="${esc(m.id)}" data-id="${esc(c.id)}">${TOM?'Answer':'Send'}</button></div>
    ${TOM?(qOpen(m)?`<button class="link" data-act="donemsg" data-k="${esc(m.id)}" data-id="${esc(c.id)}">Already answered another way</button>`:''):(qOpen(m)?'<p class="small">Sent. Tom will answer right here.</p>':'')}</div>`;
  return `<div class="tabhead"><h2>${TOM?'Their questions':'Ask Tom'}</h2>${TOM?'<div class="tomonly">They ask in their portal and see your answer there. '+mailNote(okMail(c.em))+'</div>':'<div class="gbar">Wondering about anything? Ask me here. My answer shows up right below your question.</div>'}</div>
  ${TOM?'':`<div class="card askbox">${dBox('new','What would you like to know?','Your question for Tom',3)}<div><button class="pri" data-act="sendmsg" data-k="new" data-id="${esc(c.id)}">Send to Tom</button></div></div>`}
  <div class="notes">${ms.map(one).join('')||(TOM?`<p class="small">No questions from ${esc(c.p1)} and ${esc(c.p2)} yet.</p>`:'')}</div>`;
}
// The dashboard's list of everything waiting on Tom, oldest first.
const allAsks=()=>S.list.flatMap(c=>(c.asks||[]).map(m=>({c,m}))).sort((a,b)=>qLast(a.m).at.localeCompare(qLast(b.m).at));
function rAsks(){
  const l=allAsks();if(!l.length)return '';
  return `<section class="asks"><h3>Waiting for your answer <span class="cnt">${l.length}</span></h3>${l.map(({c,m})=>`<div class="card tomcard thread"><p class="askwho"><button class="namelink" data-act="open" data-id="${esc(c.id)}" data-go="n">${esc(full(c))}</button></p>${bubble(m,c.p1+' & '+c.p2)}${(m.r||[]).map(r=>bubble(r,c.p1+' & '+c.p2)).join('')}
  <div class="rbox">${dBox(m.id,'Write your answer','Your answer to '+c.p1+' and '+c.p2)}<button class="pri" data-act="sendmsg" data-k="${esc(m.id)}" data-id="${esc(c.id)}">Answer</button></div>
  <p class="small" style="margin:8px 0 0">${mailNote(c.mail)}</p><button class="link" data-act="donemsg" data-k="${esc(m.id)}" data-id="${esc(c.id)}">Already answered another way</button></div>`).join('')}</section>`;
}
async function sendMsg(b,done){
  const k=b.dataset.k,id=b.dataset.id,t=(drafts[k]||'').trim();if(!t&&!done){$('d-'+k)?.focus();return}
  if(b.disabled)return;b.disabled=true;let r;
  try{r=await M.api('msg',Object.assign({id,t:done?'':t},k==='new'?{}:{q:k},done?{done:true}:{}));if(r.err)throw new Error(r.err)}
  catch(e){b.disabled=false;alertBox(e&&/full/.test(e.message)?'This list of questions is full. Please email or text instead.':"That didn't send. What you wrote is still here. Check your connection and try again.");return}
  if(!done)delete drafts[k];
  const x=S.list.find(x=>x.id===id);if(x)x.asks=r.msgs.filter(qOpen);
  if(S.c&&S.c.id===id){S.c.msgs=r.msgs;saved(S.c,r)}
  const y=scrollY;if(S.view==='portal')redraw();else render();scrollTo(0,y);
}
// The dashboard checks for new questions every 2 minutes, when you aren't in the middle of something.
setInterval(async()=>{
  const calm=()=>TOM&&S.view==='overview'&&S.mtab==='couples'&&S.mn==null&&!S.c&&!document.hidden&&!typing()&&$('modal').hidden;
  if(!calm())return;
  try{const r=await M.api('list',{});const sig=l=>JSON.stringify(l.map(c=>[c.id,c.u,c.stage,(c.asks||[]).length]));if(!calm()||sig(r.list)===sig(S.list))return;S.list=r.list;const y=scrollY;render();scrollTo(0,y)}catch(e){}
},120000);

// ---------- consult notes (Tom only) ----------
// The sections and questions come from the Consult script (S.set.plan), shared by every card. Only the answers live on the card, in consult.a.
// Three rows are tied to the rest of the card: the venue (vendor team), the planner, and the package.
const cnPlan=()=>S.set?.plan?.s||[];
const cnA=k=>S.c.consult.a?.[k]||'';
const cnVenue=()=>S.c.vendors.find(x=>x.r==='Venue')||{};
const cnBooked=()=>S.c.stage==='client'||(isDone(S.c)&&S.c.key);
const cnTitle=x=>x.id==='pkg'&&cnBooked()&&x.t==='Package I pitched'?'Package booked':nm(x.t);
function cnHas(x){
  const c=S.c,t=v=>String(v||'').trim();
  if(x.id==='venue')return t(cnVenue().n);if(x.id==='pkg')return t(c.consult.pkg);
  if(x.id==='planner')return [c.pl==='Yes'||c.pl==='No'?c.pl:'',t(c.pln)].filter(Boolean).join(': ');
  return [cnA(x.id+'-c'),t(cnA(x.id))].filter(Boolean).join(': ');
}
// Something taken out of the script still shows on a card that has an answer under it.
const cnGone=(s,x)=>s.off||x.off;
const cnItems=s=>s.i.filter(x=>!cnGone(s,x)||(x.k!=='r'&&cnHas(x)));
const cnSecs=()=>cnPlan().filter(s=>!s.off||cnItems(s).length);
const cnBare=h=>{const d=new DOMParser().parseFromString(String(h||'').replace(/<(br|\/div|\/p|\/li)[^>]*>/gi,'\n'),'text/html');return d.body.textContent.replace(/\s+/g,' ').trim()};
// Notes typed before December 21, 2026 sit in one big box. A copy of the old script nobody typed in isn't worth showing.
const cnOld=()=>{const o=cnBare(S.c.consult.call);return !!o&&o!==cnBare(S.set?.consultTpl)};
function cnNav(){
  const b=(id,t,n)=>`<button data-act="cngo" data-go="${id}"><span>${t}</span>${n?`<small id="n-${id}"></small>`:''}</button>`;
  return `<nav class="cj" aria-label="Jump to">${S.view==='portal'?'<button class="cjb" data-tab="h">&larr; Their portal</button>':''}<div class="cseg">${[['call','On the call'],['read','Read back']].map(([k,l])=>`<button data-act="cnview" data-v="${k}" aria-pressed="${(S.cv||'call')===k}">${l}</button>`).join('')}</div>${cnOld()?b('old','Earlier notes'):''}${cnSecs().map(s=>b(s.id,esc(nm(s.t)),1)).join('')}${S.c.key?b('interview','Wedding day interview'):''}</nav>`;
}
function rConsult(){
  const c=S.c,read=S.cv==='read';
  return `<div class="cn"><div class="facts" id="facts"></div>
  <p class="cpriv">${svg('c')}<span>Only you see this page. ${esc(c.p1)} and ${esc(c.p2)} never do, even with their link.</span><span id="nsaved" role="status">Saves as you type</span></p>
  ${read?cnRead():`<div class="card cinq"><h3><label for="cn-inq">Their inquiry message</label></h3><textarea id="cn-inq" data-path="consult.inq" rows="1" placeholder="Paste their first message here.">${esc(c.consult.inq||'')}</textarea></div>
  ${cnOld()?`<section id="old"><h2>Earlier notes</h2><p class="s">From before this page had sections, just as you left them. You can still edit them.</p><div id="cn-call" class="call" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Earlier notes" data-path="consult.call">${c.consult.call}</div></section>`:''}
  ${cnSecs().map(cnSec).join('')}`}</div>
  ${c.key&&!read?rInterview():''}
  <aside class="cside" id="cside" aria-label="Quick notes"><button class="cx" data-act="cnshut">Close</button><h3><label for="cn-words">Their exact words</label></h3><p>Always here, wherever you are on the page. Type what they say, the way they say it.</p><textarea id="cn-words" data-path="consult.a.words">${esc(cnA('words'))}</textarea></aside>
  <button class="pri cqn" data-act="cnquick">Quick note</button>`;
}
function cnSec(s){
  const it=cnItems(s),r=it.filter(x=>x.k==='r'),q=it.filter(x=>x.k!=='r'),big=q.filter(x=>x.k==='w'||x.k==='n'),rows=q.filter(x=>x.k!=='w'&&x.k!=='n');
  return `<section id="${esc(s.id)}"><h2>${esc(nm(s.t))}</h2>${s.s?`<p class="s">${esc(nm(s.s))}</p>`:''}
  ${r.length?`<div class="card rem">${r.map(x=>`<details ${x.c?'':'open'}><summary>${esc(nm(x.t))}</summary><ul>${(x.o||[]).map(l=>`<li>${esc(nm(l))}</li>`).join('')}</ul></details>`).join('')}</div>`:''}
  ${rows.length?`<div class="card ${s.l==='ab'?'ab':s.l==='kp'?'kp':''}">${rows.map(x=>cnRow(s,x)).join('')}</div>`:''}
  ${big.map(x=>x.k==='w'?cnWave(s,x):`<div class="card cfree"><textarea id="cn-${x.id}" data-path="consult.a.${x.id}" aria-label="${esc(nm(x.t))}">${esc(cnA(x.id))}</textarea></div>`).join('')}</section>`;
}
const cnKept=(s,x)=>cnGone(s,x)?'<span class="kept">No longer in your script. Kept here because you wrote an answer.</span>':'';
const cnBox=x=>`<textarea id="cn-${x.id}" data-path="consult.a.${x.id}" rows="1" ${x.k==='y'?'placeholder="Comment"':''}>${esc(cnA(x.id))}</textarea>`;
function cnRow(s,x){
  const lab=`<label for="cn-${x.id}"><b>${esc(cnTitle(x))}</b>${x.q?`<span>${esc(nm(x.q))}</span>`:''}${cnKept(s,x)}</label>`;
  let f;
  if(x.id==='venue'){let i=S.c.vendors.findIndex(v=>v.r==='Venue');if(i<0){S.c.vendors.unshift({id:'v-Venue',r:'Venue',n:'',e:'',p:'',i:'',fixed:true,o:true});i=0}
    f=`<div class="cv"><input id="cn-venue" data-path="vendors.${i}.n" value="${esc(S.c.vendors[i].n||'')}">${mapLink(S.c.vendors[i].n,S.c.loc,'cn-map')}</div>`}
  else if(x.id==='pkg')f=`<div><textarea id="cn-pkg" data-path="consult.pkg" rows="1">${esc(S.c.consult.pkg||'')}</textarea></div>`;
  else if(x.k==='y')f=`<div class="cyn"><div class="ynb" role="group" aria-label="${esc(cnTitle(x))}">${['Yes','No','TBD'].map(o=>`<button data-act="cnyn" data-q="${x.id}" data-o="${o}" aria-pressed="false">${o}</button>`).join('')}</div>${x.id==='planner'?`<textarea id="cn-planner" data-path="pln" rows="1" placeholder="Name and contact">${esc(S.c.pln||'')}</textarea>`:cnBox(x)}</div>`;
  else f=`<div>${cnBox(x)}${x.k==='c'?`<div class="chips">${(x.o||[]).map(o=>`<button data-act="cnchip" data-q="${x.id}" data-o="${esc(o)}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>`:''}</div>`;
  return `<div class="q${x.k==='y'?' ynq':''}">${lab}${f}</div>`;
}
function cnWave(s,x){
  const o=x.o||[],w=Math.min(S.cw||0,Math.max(0,o.length-1));
  return `<div class="card wave" data-w="${x.id}"><div class="dots">${o.map((_,i)=>`<button data-act="cnstep" data-i="${i}" aria-current="${i===w}" aria-label="Step ${i+1}">${i+1}</button>`).join('')}</div><p class="say" aria-live="polite">${esc(nm(o[w]||''))}</p><div class="big"><label for="cn-${x.id}">${esc(nm(x.t))}${cnKept(s,x)}</label>${cnBox(x)}</div></div>`;
}
function cnRead(){
  const sec=(t,rows)=>rows.length?`<section><h2>${t}</h2><div class="card rb"><dl>${rows.map(([l,v])=>`${l?`<dt>${esc(l)}</dt>`:''}<dd>${esc(v)}</dd>`).join('')}</dl></div></section>`:'';
  const inq=String(S.c.consult.inq||'').trim(),w=cnA('words').trim();
  const h=sec('Their inquiry message',inq?[['',inq]]:[])+sec('Their exact words',w?[['',w]]:[])+cnSecs().map(s=>sec(esc(nm(s.t)),cnItems(s).filter(x=>x.k!=='r'&&cnHas(x)).map(x=>[x.k==='n'?'':cnTitle(x),cnHas(x)]))).join('')
    +(cnOld()?`<section><h2>Earlier notes</h2><div class="card rb"><div class="call" style="border:0;padding:0;min-height:0">${S.c.consult.call}</div></div></section>`:'');
  return h||'<p class="s" style="margin-top:26px">Nothing written down yet.</p>';
}
// The strip on top, the counts in the menu and the pressed buttons
function cnCount(){
  if(!$('facts')||!S.c)return;const c=S.c,all=cnPlan().flatMap(s=>s.i),by=id=>{const x=all.find(y=>y.id===id);return x?cnHas(x):''};
  const row=(l,v)=>`<div><small>${l}</small>${v?esc(v):'<i>Ask</i>'}</div>`,d=c.date?daysTo(c.date):0;
  $('facts').innerHTML=row('Wedding date',c.date?`${fmtShort(c.date)} · ${d>=0?`${d} days`:`${-d} days ago`}`:'')+row('Venue',by('venue'))+(all.some(x=>x.id==='guests'&&!x.off)?row('Guests',by('guests')):'')+row('Phone',c.ph)+row('Planner',by('planner'))+row(cnBooked()?'Package booked':'Package pitched',by('pkg'))+'<button data-act="cndetails">Edit details</button>';
  cnSecs().forEach(s=>{const e=$('n-'+s.id);if(!e)return;const l=s.l==='ab'?[]:cnItems(s).filter(x=>x.k!=='r'&&x.k!=='n'),n=l.filter(cnHas).length;e.textContent=!l.length?'':l.length===1?(n?'Done':''):n+' of '+l.length;e.className=l.length&&n===l.length?'done':''});
  document.querySelectorAll('[data-act=cnyn]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q==='planner'?(c.pl===b.dataset.o||(b.dataset.o==='TBD'&&c.pl!=='Yes'&&c.pl!=='No')):cnA(b.dataset.q+'-c')===b.dataset.o));
  document.querySelectorAll('[data-act=cnchip]').forEach(b=>b.setAttribute('aria-pressed',cnA(b.dataset.q).split(', ').includes(b.dataset.o)));
}
const cnTop=()=>{const f=$('facts');if(f)document.documentElement.style.setProperty('--cnt',(innerWidth<=760?document.querySelector('.cj').offsetHeight:f.offsetHeight)+'px')};
let cnCur='';
function cnSpy(){
  if(!$('facts'))return;let cur='';document.querySelectorAll('.cj [data-go]').forEach(b=>{const s=$(b.dataset.go);if(s&&s.getBoundingClientRect().top<innerHeight*.35)cur=b.dataset.go});
  document.querySelectorAll('.cj [data-go]').forEach(b=>{const on=b.dataset.go===cur;b.setAttribute('aria-current',on);if(on&&cur!==cnCur&&innerWidth<=760){const n=b.closest('nav');n.scrollTo({left:b.offsetLeft-40,behavior:'smooth'})}});cnCur=cur;
}
function cnClick(a,b){
  const d=b.dataset,k=d.q;
  if(a==='cnview'){S.cv=d.v;render();scrollTo(0,0);return}
  if(a==='cngo'){if(S.cv==='read'){S.cv='call';render()}$(d.go)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});return}
  if(a==='cnyn'){if(k==='planner')commit('pl',d.o==='TBD'||S.c.pl===d.o?'Not sure yet':d.o);else commit('consult.a.'+k+'-c',cnA(k+'-c')===d.o?'':d.o);cnCount();return}
  if(a==='cnchip'){let l=cnA(k).trim()?cnA(k).split(', '):[];l=l.includes(d.o)?l.filter(x=>x!==d.o):[...l,d.o];commit('consult.a.'+k,l.join(', '));const t=$('cn-'+k);t.value=cnA(k);grow1(t);cnCount();return}
  if(a==='cnstep'){const w=b.closest('.wave'),x=cnPlan().flatMap(s=>s.i).find(y=>y.id===w.dataset.w);S.cw=+d.i;w.querySelector('.say').textContent=nm(x.o[S.cw]);w.querySelectorAll('.dots button').forEach((e,i)=>e.setAttribute('aria-current',i===S.cw));return}
  if(a==='cnquick'){$('cside').classList.add('on');$('cn-words').focus();return}
  if(a==='cnshut'){$('cside').classList.remove('on');return}
  if(a==='cndetails'){const v=f=>esc(S.c[f]||''),i=(l,f,x='')=>`<label>${l}<input data-path="${f}" value="${v(f)}" ${x}></label>`;
    openModal(`<h2>Names, date and contact</h2><p class="small" style="margin-top:8px">Saves as you type.</p><div class="fields" style="margin-top:12px"><div class="two">${i('Person 1 first name','p1')}${i('Person 1 last name','l1')}</div><div class="two">${i('Person 2 first name','p2')}${i('Person 2 last name','l2')}</div><div class="two">${i('Phone','ph','type="tel"')}${i('Email','em','type="email"')}</div><div class="two">${i('Wedding date','date','type="date"')}${i('Location','loc','placeholder="City, State"')}</div></div><div class="prow"><button class="pri" data-act="cndone">Done</button></div>`);return}
  if(a==='cndone'){closeModal();const y=scrollY;render();scrollTo(0,y)}
}
// ---------- wedding day interview (Tom only) ----------
function rInterview(){
  return `<div class="card fields tomcard" id="interview" style="margin-top:30px"><h3>Wedding day interview</h3>
  <p style="margin:0;color:var(--ink)">A five minute talk with Claude about how the day went, while it's fresh.</p>
  <ol class="ivsteps"><li><b>Before you drive,</b> tap the button. It copies the interview for ${esc(couple())} and opens Claude.</li><li>Paste it, send it, then start voice mode. Talk hands-free, and leave your phone alone until you're parked.</li><li><b>Once you're parked,</b> type "write it up". Copy what Claude writes and paste it below.</li></ol>
  <div><a class="btn pri" id="ivgo" data-act="interview" href="https://claude.ai/new" target="_blank" rel="noopener">Copy interview and open Claude</a></div><p class="small" id="ivmsg" role="status" style="margin:0">Claude gets their names, date, venue, timeline and vendor names. Nothing from your consult notes.</p>
  <details class="ivd"><summary>See what Claude is told</summary><textarea id="ivtext" readonly rows="10" aria-label="Interview instructions">${esc(interviewText())}</textarea></details>
  <label>What you said<textarea id="cn-recap" data-path="recap.t" rows="5" placeholder="Paste the write-up from Claude here, or type your own notes.">${esc(S.c.recap.t||'')}</textarea></label></div>`;
}
function interviewText(){
  const c=S.c,v=(c.vendors.find(x=>x.r==='Venue')||{}).n,rows=(c.tl.rows||[]).filter(r=>r.e).map(r=>`- ${to12(r.t)}: ${r.e}${r.p?` (${r.p})`:''}`),team=c.vendors.filter(x=>x.n&&x.r!=='Venue').map(x=>`- ${nm(x.r)}: ${x.n}`);
  return `Interview me about the wedding I just photographed. I'm Tom, a wedding photographer. I want to catch the moments while they're fresh, so I can use them later in a blog post, a Reel or a carousel.

THE WEDDING
Couple: ${couple()}
Date: ${fmtLong(c.date)}
Venue: ${v||'Not listed'}${c.loc?`, ${c.loc}`:''}
${rows.length?`Planned timeline:\n${rows.join('\n')}`:'Planned timeline: not listed'}
${team.length?`Vendors:\n${team.join('\n')}\n`:''}
HOW TO TALK WITH ME
- We're using voice, and I may be driving. Never ask me to look at, tap, read or type anything.
- Ask one short question at a time, then wait. Pauses are fine.
- Keep it to about five minutes, around eight questions.
- When something sounds special, ask one follow-up: what did it look like, who was there, what was said?
- The timeline is only the plan. Let me tell you what really happened, and never fill in details I didn't say.
- If I say "off the record", leave that part out of everything.

WHAT TO ASK ABOUT
1. The moment I can't stop thinking about
2. Something that happened only at this wedding
3. A quiet or touching moment, and who was in it
4. What made them laugh
5. Anything that would make a good Reel or carousel
6. A photo I can't wait to edit, and the story behind it
7. Vendors who stood out
8. What surprised me, or what people should know about this couple

When we're done, say a short goodbye and nothing else.

WHEN I TYPE "write it up"
Write one message I can copy, in plain text, with these parts:
- Best moments: five or fewer, each with the detail that makes it special
- Ideas: which moments fit a blog post, a Reel or a carousel
- Vendors to thank
- Everything I said: each question and my full answer in my own words, only cleaned up for "um" and repeats
Use only what I told you. Don't use em dashes.

Start now with a quick hello and your first question.`;
}

// ---------- downloads ----------
const libs={};
function lib(url,g){return libs[url]||(libs[url]=new Promise((ok,no)=>{if(window[g])return ok(window[g]);const s=document.createElement('script');s.src=url;s.onload=()=>ok(window[g]);s.onerror=()=>{delete libs[url];no(new Error('lib'))};document.head.appendChild(s)}))}
const JSPDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',XLSXJS='https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
const L1=s=>String(s??'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/\u2026/g,'...').replace(/[\u2013\u2014]/g,'-').replace(/[^\x00-\xFF]/g,'');
function saveBlob(blob,name){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function makePdf(title,draw){
  const{jsPDF}=await lib(JSPDF,'jspdf');const d=new jsPDF({unit:'pt',format:'letter'});const W=612,H=792,Mg=54;let y=Mg;
  const need=h=>{if(y+h>H-Mg){d.addPage();y=Mg}};
  const text=(s,size,style,ind=0,col=[36,35,32])=>{d.setFont('times',style);d.setFontSize(size);d.setTextColor(...col);for(const ln of d.splitTextToSize(L1(s),W-2*Mg-ind)){need(size*1.3);d.text(ln,Mg+ind,y+size);y+=size*1.3}};
  const gap=n=>{y+=n};
  text(couple(),24,'normal');text(`${title} · ${fmtLong(S.c.date)} · ${S.c.loc}`,11,'normal',0,[125,125,125]);gap(16);
  draw({d,text,gap,need,get y(){return y},set y(v){y=v},Mg});
  d.save(`${couple()} - ${title}.pdf`);
}
async function dl(btn,fn){if(M.preview){alertBox(M.preview);return}const t=btn.textContent;btn.textContent='Preparing...';btn.disabled=true;try{await fn()}catch(e){btn.textContent="Couldn't make the file. Try again.";setTimeout(()=>{btn.textContent=t;btn.disabled=false},2500);return}btn.textContent=t;btn.disabled=false}
const qPdf=()=>{const w=curW(),list=curList(),A=S.c[curPart()];return makePdf(QN[w],({text,gap})=>{
  const ans=q=>{const v=A[q.id];if(!answered(q,A))return null;if(typeof v==='string')return v;const o=q.o||[];const pk=(q.k==='m'?v.c||[]:v.c!=null?[v.c]:[]).map(j=>nm(o[j]));if(v.x?.trim())pk.push('Other: '+v.x);return pk.join('\n')};
  if(w==='w'){gap(8);text('Contact details',15,'bold');gap(4);for(const x of people()){text(x.n||x.first,11.5,'bold');const d=[x.p,x.e,x.i&&'@'+x.i+' on Instagram'].filter(Boolean).join('\n');d?text(d,11.5,'normal'):text('Not answered yet',11.5,'italic',0,[125,125,125]);gap(8)}}
  for(const s of sections(list)){const qs=s.items.filter(isQ);if(!qs.length)continue;gap(8);text(nm(s.t),15,'bold');gap(4);
    for(const q of qs){text(nm(q.t.replace(/\s*\*$/,'')),11.5,'bold');const a=ans(q);a==null?text('Not answered yet',11.5,'italic',0,[125,125,125]):text(a,11.5,'normal');gap(8)}}
})};
const tlPdf=()=>makePdf('Timeline',p=>{
  for(const r of S.c.tl.rows){p.need(18);const y0=p.y;p.d.setFont('times','bold');p.d.setFontSize(12);p.d.setTextColor(36,35,32);p.d.text(to12(r.t),p.Mg,y0+12);if(r.s){p.d.setFont('times','normal');p.d.setFontSize(10.5);p.d.setTextColor(125,125,125);p.d.text('to '+to12(r.s),p.Mg,y0+25)}
    p.text(r.e||' ',12,'normal',78);const sub=[r.p,r.w,r.n].filter(Boolean).join(' · ');if(sub)p.text(sub,10.5,'normal',78,[125,125,125]);if(r.s)p.y=Math.max(p.y,y0+30);p.gap(6)}
});
// Portraits as one color-coded Excel sheet: yellow = Person 1, green = Person 2, blue = both families
async function sXls(){
  const X=await lib(XLSXJS,'XLSX'),c=S.c,ex=c.ex||{};
  const FILL={1:'FBF3D2',2:'E3F1E4',3:'E2ECF8'},EDGE={1:'C7A53B',2:'6B9F72',3:'6B8FC2'},LBL={1:`${c.p1}'s family`,2:`${c.p2}'s family`,3:'Both families together'};
  const font=(o={})=>({name:'Georgia',sz:11,...o}),thin=col=>({style:'thin',color:{rgb:col}});
  const cell=(v,o={})=>({v:v==null?'':String(v),t:'s',s:{font:font(o.font),alignment:{vertical:'top',wrapText:true},...(o.f?{fill:{patternType:'solid',fgColor:{rgb:FILL[o.f]}},border:{top:thin(EDGE[o.f]),bottom:thin(EDGE[o.f]),left:thin(EDGE[o.f]),right:thin(EDGE[o.f])}}:{})}});
  const head=t=>[cell(t,{font:{bold:true,sz:14}})],rows=[],merges=[];
  const lines=t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const two=(a,b)=>{const A=lines(a),B=lines(b);for(let i=0;i<Math.max(A.length,B.length,1);i++)rows.push([cell(''),cell(A[i]||'',{f:1}),cell(B[i]||'',{f:2})])};
  const para=t=>{rows.push([cell(''),cell(t||'(nothing yet)')]);merges.push({s:{r:rows.length-1,c:1},e:{r:rows.length-1,c:2}})};
  rows.push([cell(`${couple()} - Portraits`,{font:{bold:true,sz:18}})]);
  rows.push([cell(`Printed ${new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}. Yellow is ${c.p1}'s family, green is ${c.p2}'s family, blue is both families together.`,{font:{italic:true,color:{rgb:'7D7D7D'}}})]);merges.push({s:{r:1,c:0},e:{r:1,c:2}});
  rows.push([]);rows.push(head("Who's in your family photos"));
  rows.push([cell(''),cell(LBL[1],{f:1,font:{bold:true}}),cell(LBL[2],{f:2,font:{bold:true}})]);two(ex.people1??ex.people,ex.people2);
  rows.push([]);rows.push(head('Shot list'));
  rows.push([cell('#',{font:{bold:true}}),cell("Who's in the photo",{font:{bold:true}}),cell('Group',{font:{bold:true}})]);
  const shots=c.shots.filter(x=>x.t&&String(x.t).trim());
  shots.forEach((x,i)=>rows.push([cell(i+1,{f:x.f}),cell(x.t,{f:x.f}),cell(LBL[x.f]||'',{f:x.f})]));
  if(!shots.length)para('(no groups yet)');
  rows.push([]);rows.push(head('Wedding party'));
  if(!wpOn(c))para('No wedding party');else{rows.push([cell(''),cell(`${c.p1}'s wedding party`,{f:1,font:{bold:true}}),cell(`${c.p2}'s wedding party`,{f:2,font:{bold:true}})]);two(ex.wp1,ex.wp2);
  rows.push([cell(''),cell('Wedding party photos',{font:{bold:true}})]);para(ex.wp)}
  rows.push([]);rows.push(head('Mobility notes'));para(ex.mob);
  const ws=X.utils.aoa_to_sheet(rows);ws['!cols']=[{wch:5},{wch:58},{wch:34}];ws['!merges']=merges;
  const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Portraits');
  const out=X.write(wb,{bookType:'xlsx',type:'array'});
  saveBlob(new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),`${couple()} - Portraits.xlsx`);
}
async function tlXls(){
  const X=await lib(XLSXJS,'XLSX');
  const ws=X.utils.aoa_to_sheet([["Start time","Stop time","What's happening","Where","Who","Notes"],...S.c.tl.rows.map(r=>[to12(r.t),to12(r.s),r.e,r.p,r.w,r.n])]);
  ws['!cols']=[{wch:10},{wch:10},{wch:44},{wch:26},{wch:20},{wch:34}];
  const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Timeline');
  const out=X.write(wb,{bookType:'xlsx',type:'array'});
  saveBlob(new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),`${couple()} - Timeline.xlsx`);
}

// ---------- vendor list export (Tom only) ----------
const VSHORT={'Planner / Coordinator':'Planner'};
function vRows(){
  return S.c.vendors.filter(v=>v.n||v.e).map(v=>({type:nm(VSHORT[v.r]||v.r||'Vendor').toUpperCase(),n:v.n||'',e:(v.e||'').trim(),i:(v.i||'').replace(/^@+/,'').trim()}));
}
function rtfEsc(t){return String(t).replace(/[\\{}]/g,m=>'\\'+m).replace(/[^\x00-\x7f]/g,ch=>{const c=ch.charCodeAt(0);return '\\u'+(c>32767?c-65536:c)+'?'})}
const rtfLink=(url,text)=>`{\\field{\\*\\fldinst{HYPERLINK "${rtfEsc(url)}"}}{\\fldrslt{\\cf1\\ul ${rtfEsc(text)}\\ulnone\\cf0}}}`;
function vRtf(){
  const rows=vRows(),out=['{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Georgia;}}{\\colortbl;\\red26\\green85\\blue170;}\\f0\\fs24',`{\\b\\fs32 ${rtfEsc(couple())} - Vendor List}\\par\\par`,'{\\b VENDOR EMAILS}\\par'];
  rows.forEach(r=>out.push(`${rtfEsc(r.n||r.type)}: ${r.e?rtfLink('mailto:'+r.e,r.e):'(no email yet)'}\\par`));
  out.push('\\par{\\b VENDORS AND INSTAGRAM}\\par');
  rows.filter(r=>r.n).forEach(r=>out.push(`${rtfEsc(r.type)}: ${rtfEsc(r.n)}${r.i?' '+rtfLink('https://instagram.com/'+encodeURIComponent(r.i),'@'+r.i):''}\\par`));
  out.push('}');return out.join('\n');
}
function vExport(){
  const rows=vRows(),name=`${couple()} - Vendor List.rtf`;
  if(!rows.length){alertBox('No vendors with a name or email yet.');return}
  if(M.preview){
    openModal(`<h2>Export Vendor List</h2><p class="small" style="margin-top:6px">Downloads are turned off on this testing site. On the live portal this saves "${esc(name)}". Here is what's inside:</p>
    <div class="vprev"><p><b>VENDOR EMAILS</b></p>${rows.map(r=>`<p>${esc(r.n||r.type)}: ${r.e?`<a href="mailto:${esc(r.e)}">${esc(r.e)}</a>`:'(no email yet)'}</p>`).join('')}
    <p style="margin-top:14px"><b>VENDORS AND INSTAGRAM</b></p>${rows.filter(r=>r.n).map(r=>`<p>${esc(r.type)}: ${esc(r.n)}${r.i?` <a href="https://instagram.com/${encodeURIComponent(r.i)}" target="_blank" rel="noopener">@${esc(r.i)}</a>`:''}</p>`).join('')}</div>`);return}
  saveBlob(new Blob([vRtf()],{type:'application/rtf'}),name);
}

// ---------- portal shell ----------
const tabsFor=()=>TABS.filter(t=>t[0]!=='c'||TOM);
function badge(k){return {h:'',q:qProg(S.q,S.c.ans)[2]+'%',s:S.c.shots.filter(x=>x.t.trim()).length,v:vFilled(),t:S.c.tl.mode==='planner'?'Planner':S.c.tl.mode?S.c.tl.rows.length:'Not started',f:S.c.files.length,n:TOM&&S.c.msgs?.some(qOpen)?S.c.msgs.filter(qOpen).length+' to answer':newAns()?'New answer':S.c.notes.length+(S.c.msgs||[]).length,c:'Only you'}[k]}
// Photo permission, for Tom only. a = [website, social media, email, names]: 1 yes, 0 no, null not answered.
const LT={y:'<path d="M5 10.5l3.4 3.4L15 7"/>',s:'<path d="M10 5v6.2M10 14.6v.1"/>',n:'<path d="M6 6l8 8M14 6l-8 8"/>',q:'<path d="M7.4 7.6a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3.9-1.3 1.9M10 14.7v.1"/>'};
const light=k=>`<svg class="lt ${k}" viewBox="0 0 20 20" aria-hidden="true">${LT[k]}</svg>`;
const shLevel=a=>a[0]==null?'q':!(a[0]||a[1]||a[2])?'n':a.every(x=>x===1)?'y':'s';
function shSay(a){
  const k=shLevel(a);if(k==='y')return '';if(k==='q')return 'Not answered yet';if(k==='n')return "Don't share";
  const p=['Website','social','email'].filter((_,i)=>a[i]).join(' and ');
  return (a[0]&&a[1]&&a[2]?'OK to share':p[0].toUpperCase()+p.slice(1)+' only')+(a[3]===1?'':a[3]===0?', no names':', ask about names');
}
function sharePills(s){
  const pill=(l,a)=>{const t=shSay(a);return `<span class="lp">${light(shLevel(a))}<span><b>${l}${t?':':''}</b>${t?' '+t:'<span class="vh">: OK to share, names too</span>'}</span></span>`};
  if(!s||!(s.w||s.e))return '';
  return `<div class="lts" title="Photo permission">${s.w&&s.e&&shLevel(s.w)===shLevel(s.e)&&shSay(s.w)===shSay(s.e)?pill('Engagement and Wedding',s.w):(s.e?pill('Engagement',s.e):'')+(s.w?pill('Wedding',s.w):'')}</div>`;
}
function shareBox(){
  const s=S.c.share;if(!TOM||!s||!(s.w||s.e))return '';
  const row=(l,a)=>a?`<tr><th scope="row">${l}</th>${a.map(v=>`<td><span>${light(v==null?'q':v?'y':'n')}${v==null?'No answer':v?'Yes':'No'}</span></td>`).join('')}</tr>`:'';
  return `<div class="tomonly share" id="share"><span class="ony">Only you see this</span><table><thead><tr><th scope="col">Photo permission</th>${['Website','Social','Email','Names'].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${row('Engagement',s.e)}${row('Wedding',s.w)}</tbody></table></div>`;
}
function rTab(){if(S.tab==='n')markSeen();return ({h:rH,q:rQ,s:rS,v:rV,t:rT,f:rF,n:rN,c:rConsult})[S.tab]()}
// A plain stand-in until the couple adds their photo.
const SIL=['data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 500%22 preserveAspectRatio=%22xMidYMax slice%22%3E%3Cdefs%3E%3ClinearGradient id=%22s%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%23b9b3a8%22/%3E%3Cstop offset=%221%22 stop-color=%22%23f0dcc4%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%22400%22 height=%22500%22 fill=%22url%28%23s%29%22/%3E%3Cg%3E%3Ccircle cx=%22292%22 cy=%22196%22 r=%2226%22 fill=%22%23fff%22 opacity=%22.55%22/%3E%3Cpath d=%22M0 310L62 250 96 272 168 168 196 204 214 192 282 282 330 252 400 304V500H0z%22 fill=%22%23a39e98%22/%3E%3Cpath d=%22M168 168l-30 44 18-8 10 14 14-12 12 10 4-12z%22 fill=%22%23fff%22 opacity=%22.6%22/%3E%3Cpath d=%22M0 352C60 322 110 342 160 326S290 304 400 346V500H0z%22 fill=%22%237d786f%22/%3E%3Cpath d=%22M0 402C90 366 190 372 400 408V500H0z%22 fill=%22%2356524a%22/%3E%3Cpath d=%22M0 462C120 428 260 432 400 466V500H0z%22 fill=%22%232b2925%22/%3E%3Cg fill=%22%232b2925%22%3E%3Ccircle cx=%22186%22 cy=%22345%22 r=%2210%22/%3E%3Cpath d=%22M174 360q12-7 24 0l3 40-4 48h-9l-2-40-3 40h-9l-3-48z%22/%3E%3Ccircle cx=%22217%22 cy=%22352%22 r=%229.500%22/%3E%3Cpath d=%22M206 367q11-7 22 0l3 37-4 44h-8l-2-36-3 36h-8l-3-44z%22/%3E%3Cpath d=%22M196 366l16 22-4 5-15-16z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E',
'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 500%22 preserveAspectRatio=%22xMidYMax slice%22%3E%3Cdefs%3E%3ClinearGradient id=%22s%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%23a9b0b3%22/%3E%3Cstop offset=%221%22 stop-color=%22%23e9e2d8%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%22400%22 height=%22500%22 fill=%22url%28%23s%29%22/%3E%3Cg transform=%22translate%28400 0%29 scale%28-1 1%29%22%3E%3Ccircle cx=%22292%22 cy=%22196%22 r=%2226%22 fill=%22%23fff%22 opacity=%22.55%22/%3E%3Cpath d=%22M0 310L62 250 96 272 168 168 196 204 214 192 282 282 330 252 400 304V500H0z%22 fill=%22%2398a0a1%22/%3E%3Cpath d=%22M168 168l-30 44 18-8 10 14 14-12 12 10 4-12z%22 fill=%22%23fff%22 opacity=%22.6%22/%3E%3Cpath d=%22M0 352C60 322 110 342 160 326S290 304 400 346V500H0z%22 fill=%22%23727a79%22/%3E%3Cpath d=%22M0 402C90 366 190 372 400 408V500H0z%22 fill=%22%234d5452%22/%3E%3Cpath d=%22M0 462C120 428 260 432 400 466V500H0z%22 fill=%22%23262a29%22/%3E%3Cg fill=%22%23262a29%22%3E%3Ccircle cx=%22186%22 cy=%22345%22 r=%2210%22/%3E%3Cpath d=%22M174 360q12-7 24 0l3 40-4 48h-9l-2-40-3 40h-9l-3-48z%22/%3E%3Ccircle cx=%22217%22 cy=%22352%22 r=%229.500%22/%3E%3Cpath d=%22M206 367q11-7 22 0l3 37-4 44h-8l-2-36-3 36h-8l-3-44z%22/%3E%3Cpath d=%22M196 366l16 22-4 5-15-16z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E'];
// The photo inside its frame. pos keeps the faces in view: the same spot and zoom work in every shape of frame.
const posOf=c=>c&&c.photo?(c.misc&&c.misc.pos)||c.pos||null:null;
const posCss=p=>p?`object-position:${p.x}% ${p.y}%;transform:scale(${p.z});transform-origin:${p.x}% ${p.y}%`:'';
const pimg=(c,big)=>`<span class="crop"><img src="${pic(c,big)}" alt="" style="${posCss(posOf(c))}"></span>`;
// big = the sharp copy for the header; cards use the small one
const pic=(c,big)=>c&&c.photo?(big&&c.photoL)||c.photo:SIL[c&&c.id?c.id.charCodeAt(0)%2:0];
function rPortal(){
  const c=S.c;
  return `${TOM?`<div class="topbar"><div><button data-act="toover">&larr; Tom's Overview</button></div></div>`:''}<header class="band"><div class="hd"><button class="cphoto" data-act="photo" aria-label="Add or change the photo of ${esc(c.p1)} and ${esc(c.p2)}" title="Add or change the photo">${pimg(c,1)}<span class="plus" aria-hidden="true">+</span></button><div class="who"><h1>${esc(c.p1)} &amp; ${esc(c.p2)}</h1><p>${fmtLong(c.date)} · ${esc(c.loc)}</p><p class="sub">${c.date?`<span class="days">${daysTo(c.date)>=0?daysTo(c.date)+' days to go':(-daysTo(c.date))+' days since wedding'}</span> · `:''}<span id="saved">All changes saved</span></p></div><img class="mono" src="${MONO}" alt="MOT Photography"></div></header>
  <div class="shell${S.tab==='c'?' cshell':''}">${S.tab==='c'?cnNav():''}<nav class="tabs" aria-label="Portal sections">${tabsFor().map(([k,l,sh])=>`<button data-tab="${k}" ${S.tab===k?'aria-current="page"':''}>${svg(k)}<span class="lg">${l}</span><span class="sh">${sh}</span><small id="b-${k}">${badge(k)}</small></button>`).join('')}</nav><main id="main">${rTab()}</main></div>`;
}
function grow(){document.querySelectorAll('li.shot textarea,#cn-recap,.cn textarea').forEach(grow1);cnCount();cnTop();cnSpy()}
function grow1(t){t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}
function redraw(){const m=$('main');if(S.view==='portal'&&m&&S.tab!=='c'){m.innerHTML=rTab();updProg();grow();navSync()}else render()}
function updProg(){
  if(S.view!=='portal'||!S.c)return;
  tabsFor().forEach(([k])=>{const b=$('b-'+k);if(b)b.textContent=badge(k)});
  const[a,t,p]=qProg();if($('qbar')){$('qbar').style.width=p+'%';$('qcount').textContent=qText(a,t)}
  sections().forEach((s,i)=>{const el=$('sc-'+i);if(!el)return;const qs=s.items.filter(isQ),d=qs.filter(q=>answered(q)).length;el.textContent=qs.length?`${d} of ${qs.length}`:'';el.className=qs.length&&d===qs.length?'ok':''});
}
// ---------- couple photo ----------
function photoModal(first){
  openModal(`<h2>${first?'Add a photo of the two of you':'Your photo'}</h2><p style="margin-top:10px">${first?"I'd love a photo of the two of you. It shows at the top of your portal.":'Choose a photo from your phone or computer. It replaces the one there now.'}</p><p>Please pick a close-up of your faces.</p>
  <div class="prow"><label class="btn pri" for="photoin">Choose a photo</label><input type="file" id="photoin" accept="image/*" class="vh">${first?'<button data-act="mclose">Will do later</button>':''}</div><p class="small" id="pmsg"></p>`);
}
// Where the faces sit. Drag any of the frames, or use the arrow keys. It saves by itself.
const POS0={x:50,y:28,z:1};let posNow=null,posT=null;
function placeModal(fresh){
  const c=S.c;posNow={...POS0,...(posOf(c)||{})};
  const fr=(k,l,x='')=>`<figure class="pfw pfw-${k}"><div class="pf pf-${k}" tabindex="0" role="group" aria-label="${l}. Drag the photo, or use the arrow keys to move it."><img src="${pic(c,1)}" alt="" draggable="false">${x}</div><figcaption>${l}</figcaption></figure>`;
  openModal(`<h2>${fresh?'Now place your photo':'Your photo'}</h2><p style="margin-top:10px">Drag the photo until ${TOM?'both faces show':'both of your faces show'} well in every frame. Moving one moves them all.</p>
  <div class="pfs">${fr('d','On a computer')}${fr('m','On a phone',`<span class="pfn">${esc(c.p1)} &amp; ${esc(c.p2)}</span>`)}${TOM?fr('c','On your cards'):''}</div>
  <label class="pz" for="pzoom"><span>Zoom</span><input type="range" id="pzoom" min="1" max="2.5" step="0.05" value="${posNow.z}"></label>
  <p class="small" id="pmsg" role="status">It saves as you move it. If the photo won't move, zoom in a little first.</p>
  <div class="prow"><button class="pri" data-act="posdone">Done</button><button data-act="posreset">Start over</button><label class="btn" for="photoin">Choose a different photo</label><input type="file" id="photoin" accept="image/*" class="vh"></div>`);
  posDraw();
}
function posDraw(){document.querySelectorAll('.pf img').forEach(i=>i.style.cssText=posCss(posNow))}
// How far the photo can slide inside this frame, in pixels
function posRoom(f){const i=f.querySelector('img'),W=f.clientWidth,H=f.clientHeight;if(!i.naturalWidth)return[0,0];const s=Math.max(W/i.naturalWidth,H/i.naturalHeight)*posNow.z;return[i.naturalWidth*s-W,i.naturalHeight*s-H]}
function posMove(f,dx,dy){const[rx,ry]=posRoom(f),c=v=>Math.min(100,Math.max(0,v));if(rx>1)posNow.x=c(posNow.x-dx/rx*100);if(ry>1)posNow.y=c(posNow.y-dy/ry*100);posDraw();posSave()}
function posSave(){
  const c=S.c,p={x:Math.round(posNow.x*100)/100,y:Math.round(posNow.y*100)/100,z:posNow.z};
  c.misc.pos=p;(c.base.misc=c.base.misc||{}).pos=snap(p);
  const h=document.querySelector('.cphoto img');if(h)h.style.cssText=posCss(p);
  clearTimeout(posT);const go=async()=>{posT=null;const say=t=>{const m=$('pmsg');if(m)m.textContent=t};try{saved(c,await M.api('photoPos',{id:c.id,pos:p}));say('Saved.')}catch(e){say("That didn't save yet. Trying again...");if(!posT)posT=setTimeout(go,4000)}};
  posT=setTimeout(go,600);
}
let posDrag=null;
document.addEventListener('pointerdown',e=>{const f=e.target.closest?.('.pf');if(!f||e.button)return;posDrag={f,x:e.clientX,y:e.clientY};f.setPointerCapture(e.pointerId);f.classList.add('on')});
document.addEventListener('pointermove',e=>{if(!posDrag)return;posMove(posDrag.f,e.clientX-posDrag.x,e.clientY-posDrag.y);posDrag.x=e.clientX;posDrag.y=e.clientY});
for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{posDrag?.f.classList.remove('on');posDrag=null});
document.addEventListener('keydown',e=>{const f=e.target.closest?.('.pf'),d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(f&&d){e.preventDefault();posMove(f,...d)}});
// Makes two copies of their photo: small for the cards, large for the header.
async function shrink(file){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
    const fit=(max,q,limit)=>{
      for(let i=0;i<9;i++){const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.round(img.naturalWidth*s),h=Math.round(img.naturalHeight*s);
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);
        const out=cv.toDataURL('image/jpeg',q);if(out.length<limit)return out;max*=.84;q=Math.max(.6,q-.05)}
      throw new Error('big')};
    return {s:fit(560,.86,46000),l:fit(1600,.84,310000)};
  }finally{URL.revokeObjectURL(url)}
}
async function setPhoto(f){
  if(!f)return;const c=S.c,m=$('pmsg'),say=t=>{if(m)m.textContent=t};say('Getting your photo ready...');
  let p;try{p=await shrink(f)}catch(e){say("That photo didn't work. Try a JPG or PNG photo.");return}
  say('Saving your photo...');
  try{const r=await M.api('photo',{id:c.id,s:p.s,l:p.l});c.photo=p.s;c.photoL=p.l;delete c.misc.pos;if(c.base.misc)delete c.base.misc.pos;saved(c,r);const im=document.querySelector('.cphoto img');if(im){im.src=p.l;im.style.cssText=''}placeModal(true)}
  catch(e){say("Your photo didn't save. Check your connection and try again.")}
}

// ---------- Tom's Overview ----------
const linkFor=k=>{const u=S.set.portalUrl||'';return u?u+(u.includes('?')?'&':'?')+'k='+k:''};
const MT=[['couples','Couples'],['bw','Wedding Qs'],['be','Engagement Qs'],['tpl','Consult script'],['settings','Settings']];
function rOverview(){
  const lc=S.mtab==='couples'&&S.mn!=null&&S.c?S.c:null;
  if(lc){const d=inqDays({inqAt:lc.misc&&lc.misc.inqAt,retAt:lc.misc&&lc.misc.retAt});
    return `<div class="topbar"><div><button data-act="back">&larr; Tom's Overview</button></div></div><header class="band"><div class="hd"><button class="cphoto" data-act="photo" aria-label="Add or change the photo of ${esc(lc.p1)} and ${esc(lc.p2)}" title="Add or change the photo">${pimg(lc,1)}<span class="plus" aria-hidden="true">+</span></button><div class="who"><h1>${esc(full(lc))}</h1><p>${[lc.date?fmtLong(lc.date):'Date not set',esc(lc.loc||'Location not set')].join(' · ')}</p><p class="sub">${d!=null?`<span class="inqhd"><b>${d}</b> ${d===1?'day':'days'} since inquiry</span>`:''}<span id="saved">All changes saved</span></p></div><img class="mono" src="${MONO}" alt="MOT Photography"></div></header>
  <div class="shell cshell">${cnNav()}<main id="main">${rConsult()}</main></div>`}
  return `<header class="band"><div class="hd"><div class="who"><h1>Tom's Overview</h1><p>Only you can open this page, signed in as your work Google account.</p></div><img class="mono" src="${MONO}" alt="MOT Photography"></div></header>
  <div class="mtop"><div class="mbar"><div class="seg">${MT.map(([k,l])=>`<button data-act="mtab" data-m="${k}" aria-pressed="${S.mtab===k}">${l}</button>`).join('')}</div>
  ${S.mtab==='couples'&&S.mn==null?`<div class="nl"><button class="pri" data-act="newlead">New lead</button><p class="small">Starts a file for a new inquiry: their details plus your consult script. No portal link or Drive folder until you mark them Booked.</p></div>`:''}</div>
  ${S.mtab==='couples'?rCouples():S.mtab==='bw'?rBank('w'):S.mtab==='be'?rBank('e'):S.mtab==='tpl'?rTpl():rSet()}</div>`;
}
// Archived couples sort by wedding date. No date goes last.
const byWedding=(a,b)=>!a.date||!b.date?(a.date?-1:b.date?1:0):(S.ao==='old'?1:-1)*a.date.localeCompare(b.date);
function rArchived(list){
  if(!list.length)return '';
  const years=[...new Set(list.map(c=>c.date?c.date.slice(0,4):''))];
  return `<div class="seg ao" role="group" aria-label="Order">${[['new','Newest wedding first'],['old','Oldest wedding first']].map(([k,l])=>`<button data-act="ao" data-m="${k}" aria-pressed="${(S.ao||'new')===k}">${l}</button>`).join('')}</div>
  ${years.map(y=>{const l=list.filter(c=>(c.date||'').slice(0,4)===y);return `<h3 class="rgrp">${y||'No wedding date'} <span class="small">(${l.length})</span></h3>${l.map(card).join('')}`}).join('')}`;
}
function rCouples(){
  const newest=(a,b)=>(b.retAt||b.date||'').localeCompare(a.retAt||a.date||'');
  const list=S.list.filter(c=>c.stage===S.cf).sort((a,b)=>S.cf==='retired'?newest(a,b):S.cf==='archived'?byWedding(a,b):S.cf==='lead'?(b.inqAt||b.u||'').localeCompare(a.inqAt||a.u||''):(a.date||'9').localeCompare(b.date||'9'));
  const n=k=>S.list.filter(c=>c.stage===k).length;
  const sub={lead:'Newest inquiries. No portal link until they book.',client:'Booked couples, soonest wedding first. Click any part to jump to it.',retired:"Links are off. Backed up once a month. Newest first.",archived:'Finished and put away. Links are off and backups have stopped.'}[S.cf];
  return `${rAsks()}<div class="mbar"><div class="seg">${[['lead','Leads'],['client','Clients'],['retired','Retired'],['archived','Archived']].map(([k,l])=>`<button data-act="cf" data-m="${k}" aria-pressed="${S.cf===k}">${l} (${n(k)})</button>`).join('')}</div><span class="small">${sub}</span></div>
  ${list.length?'':'<p class="small">Nobody here right now.</p>'}
  ${S.cf==='archived'?rArchived(list):S.cf==='retired'?[['Completed',list.filter(c=>!isLost(c))],['Lost',list.filter(isLost)]].map(([h,l])=>`<h3 class="rgrp">${h} <span class="small">(${l.length})</span></h3>${l.length?l.map(card).join(''):'<p class="small">Nobody here yet.</p>'}`).join(''):list.map(card).join('')}`;
}
// Lost: retired before they booked. Completed: retired after they were a client.
const isDone=c=>c.stage==='retired'||c.stage==='archived';
const isLost=c=>c.prev?c.prev==='lead':c.why==="Didn't book";
// Days since the inquiry came in. It stops on the day they are retired.
function inqDays(c){const a=c.inqAt?new Date(c.inqAt):null;if(!a||isNaN(a))return null;const b=c.retAt?new Date(c.retAt):new Date();return Math.max(0,Math.floor((b-a)/864e5))}
const dayPill=(c,stop)=>{const d=inqDays(c);return d==null?'':`<div class="inqd${stop?' stopped':''}" title="${stop?'Stopped counting when retired':'Days since the inquiry came in'}"><b>${d}</b><span>${d===1?'day':'days'} since inquiry</span></div>`};
const longDay=t=>{const d=t?new Date(t):null;return d&&!isNaN(d)?d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''};
// Days till, or since, the wedding. Called off before the day: nothing to count.
function wedDays(c){const d=daysTo(c.date),n=Math.abs(d),w=n===1?'day':'days';
  return d===0?'wedding day is today':d<0?`${n} ${w} since wedding`:isDone(c)?'':`${n} ${w} till wedding`}
// Opens Apple Maps with directions to the venue.
const mapUrl=(v,loc)=>'https://maps.apple.com/?daddr='+encodeURIComponent([v,loc].map(x=>String(x||'').trim()).filter(Boolean).join(', '))+'&dirflg=d';
const hasVenue=v=>!!String(v||'').trim()&&!/^tbd$/i.test(String(v).trim());
const mapLink=(v,loc,id)=>`<a class="map"${id?` id="${id}"`:''} target="_blank" rel="noopener" href="${esc(mapUrl(v,loc))}"${hasVenue(v)?'':' hidden'} title="Directions in Apple Maps">${svg('pin')}${id?'Directions in Apple Maps':esc(v)}</a>`;
function card(c){const id=esc(c.id),go=c.stage==='lead'?'notes':'open';
  const plain=c.stage==='lead',inq=plain||(isDone(c)&&isLost(c)),or=(l,v)=>v?esc(v):l+': TBD',wd=!inq&&c.date?wedDays(c):'';
  // One fact per row, always in the same order.
  const rows=`<p>${c.date?fmtShort(c.date):'Date: TBD'}${wd?` (${wd})`:''}</p>${inq?dayPill(c,!plain)||'<p>Days since inquiry: TBD</p>':''}<p>${or('Location',c.loc)}</p><p>${hasVenue(c.venue)?mapLink(c.venue,c.loc):'Venue: TBD'}</p><p class="pkg">Package: ${esc(c.pkg)||'TBD'}</p>`;
  const head=()=>`<div class="cid">${plain?`<span class="cpic">${pimg(c)}</span>`:`<button class="cpic" data-act="${go}" data-id="${id}" aria-label="Open ${esc(c.p1)} and ${esc(c.p2)}">${pimg(c)}</button>`}<div><div class="nrow"><h3>${plain?`<span class="namelink">${esc(full(c))}</span>`:`<button class="namelink" data-act="${go}" data-id="${id}">${esc(full(c))}</button>`}</h3>${plain||isLost(c)?'':sharePills(c.share)}</div>${(c.asks||[]).length?`<button class="askpill" data-act="open" data-id="${id}" data-go="n">${c.asks.length} question${c.asks.length===1?'':'s'} to answer</button>`:''}<div class="dets">${rows}`;
  if(c.stage==='lead')return `<article class="card cpl leadc" data-act="notes" data-id="${id}">${head()}<p class="last">Inquiry: ${esc(longDay(c.inqAt)||c.got)||'TBD'}</p></div></div></div>
  <div class="inq">${esc(c.inq)||'No inquiry message saved.'}</div>
  <div class="cact"><button class="pri" data-act="notes" data-id="${id}">Consult notes</button><button data-act="book" data-id="${id}">Booked</button><button data-act="retire" data-id="${id}">Didn't book</button></div></article>`;
  if(c.stage==='retired')return `<article class="card cpl retc">${head()}<p class="last">${esc(c.why||'')}${c.retAt?'<br>Retired '+longDay(c.retAt):''}</p></div></div></div><div></div>
  <div class="cact"><button data-act="notes" data-id="${id}">Consult notes</button><button data-act="unretire" data-id="${id}">Bring back</button><button data-act="archive" data-id="${id}">Archive</button></div></article>`;
  if(c.stage==='archived'){const wipe=new Date(new Date(c.arcAt).getTime()+30*864e5);
    return `<article class="card cpl retc">${head()}<p class="last">${esc(c.why||'')}<br>Archived ${longDay(c.arcAt)}${c.wiped?'':`<br>Old backups delete ${longDay(wipe)}`}</p></div></div></div><div></div>
  <div class="cact"><button class="pri" data-act="open" data-id="${id}">Open portal</button><button data-act="notes" data-id="${id}">Consult notes</button><button data-act="reinstate" data-id="${id}">Reinstate</button></div></article>`}
  const m=c.prog,mt=(l,val,p,tab,qs)=>`<button class="m" data-act="open" data-id="${id}" data-go="${tab}"${qs?` data-qs="${qs}"`:''} aria-label="Open ${esc(c.p1)} and ${esc(c.p2)}: ${l}, ${esc(val)}"><span class="ml">${l}</span><span class="bar"><i style="width:${p}%"></i></span><b>${esc(val)}</b></button>`;
  const since=c.date?-daysTo(c.date):-1,talk=since>=0&&since<=30&&!c.recap; // from the wedding day until the interview is saved
  return `<article class="card cpl clic">${head()}<p class="last">Last changed: ${longDay(c.u)||'TBD'}</p></div></div></div>
  <div class="meters">${m.e!=null?mt('Engagement Qs',m.e+'%',m.e,'q','e'):`<button class="m off" data-act="open" data-id="${id}" data-go="q" aria-label="Open ${esc(c.p1)} and ${esc(c.p2)}: Engagement Qs, inactive"><span class="ml">Engagement Qs</span><span class="bar" style="visibility:hidden"></span><b>Inactive</b></button>`}${mt('Wedding Qs',m.q+'%',m.q,'q','w')}${mt('Portraits',`${m.s} group${m.s===1?'':'s'}`,m.s?100:0,'s')}${mt('Vendors',`${m.v} vendor${m.v===1?'':'s'}`,Math.min(100,m.v*20),'v')}${mt('Timeline',m.t,m.t==='Not started'?0:100,'t')}${mt('Files',`${m.f} file${m.f===1?'':'s'}`,m.f?100:0,'f')}</div>
  <div class="cact">${talk?`<button class="pri talk" data-act="open" data-id="${id}" data-go="c" data-to="interview">Day interview</button>`:''}<button class="${talk?'':'pri'}" data-act="open" data-id="${id}">Open portal</button><button data-act="open" data-id="${id}" data-go="c">Consult notes</button><button data-act="copy" data-id="${id}">Copy link</button><button data-act="retire" data-id="${id}">Retire</button></div></article>`;
}
function rBank(b){
  const list=b==='e'?S.eq:S.q,name=b==='e'?'engagement':'wedding';let n=0;
  const tok=s=>esc(s).split(P1).join('<em>Person 1</em>').split(P2).join('<em>Person 2</em>');
  const short=s=>esc(nm(s,'Person 1','Person 2').slice(0,60));
  const opts=list.map(q=>{if(isQ(q)){n++;return `<option value="${esc(q.id)}">After ${n}: ${short(q.t)}</option>`}return q.k==='h'?`<option value="${esc(q.id)}">Top of section: ${short(q.t)}</option>`:''}).join('');n=0;
  return `<div class="card addq"><h3>Add a question</h3><p class="small" style="margin:0">It shows up in every couple's ${name} questionnaire, in the spot you pick. To use their first names, type <b>{P1}</b> or <b>{P2}</b>, with the curly brackets.</p>
  <label for="nq-t" style="color:var(--ink)">Question</label><input id="nq-t" placeholder="Like: Will {P1} and {P2} have a sparkler exit?">
  <div class="two"><label style="color:var(--ink)">Answer type<select id="nq-k" style="margin-top:6px"><option value="t">Short answer</option><option value="l">Long answer</option><option value="s">Pick one</option><option value="m">Check all that apply</option></select></label><label style="color:var(--ink)">Where it goes<select id="nq-a" style="margin-top:6px">${opts}</select></label></div>
  <label for="nq-o" style="color:var(--ink)">Choices, one per line (for Pick one and Check all)</label><textarea id="nq-o" rows="3"></textarea>
  <div><button class="pri" data-act="addq" data-b="${b}">Add to every ${name} questionnaire</button></div><div id="nq-msg"></div>
  <div class="addsec"><h3>Add a section</h3><p class="small" style="margin:0">A new title with its own group of questions. Couples see it once you add a question to it.</p>
  <div class="two"><label style="color:var(--ink)">Section title<input id="ns-t" maxlength="200" placeholder="Like: Your rehearsal dinner" style="margin-top:6px"></label><label style="color:var(--ink)">Where it goes<select id="ns-a" style="margin-top:6px"><option value="">At the very end</option>${list.filter(q=>q.k==='h').map(q=>`<option value="${esc(q.id)}">Before: ${short(q.t)}</option>`).join('')}</select></label></div>
  <div><button class="pri" data-act="addsec" data-b="${b}">Add this section</button></div><div id="ns-msg"></div></div></div>
  <p class="small"><b>Edit</b> changes the words of a question, note or section title for every couple. Answers they already gave stay with it.</p>
  <p class="small">Drag a row, or use the arrows, to move it. The new order shows up in every couple's ${name} questionnaire. The &times; removes a question or note: couples who already answered it keep it, with their answer. Everyone else stops seeing it.</p>
  <ol class="bank" data-b="${b}">${list.map((q,i)=>{const num=isQ(q)?++n:'',cls=q.k==='h'?'bh':isQ(q)?'':'bi';
    const txt=q.k==='h'?tok(q.t):isQ(q)?tok(q.t.replace(/\s*\*$/,'')):'Note: '+tok(q.t.length>140?q.t.slice(0,140)+'...':q.t);
    return `<li class="bq ${cls} ${q.id===S.newQ?'new':''}" draggable="true" data-i="${i}"><span class="grip" aria-hidden="true">&#8942;&#8942;</span><b>${num}</b><span class="bt">${txt}</span><span class="mv"><button class="bed" data-act="bedit" data-b="${b}" data-i="${i}" aria-label="Edit ${short(q.t)}">Edit</button><button data-act="bup" data-b="${b}" data-i="${i}" aria-label="Move up" ${i?'':'disabled'}>&#8593;</button><button data-act="bdown" data-b="${b}" data-i="${i}" aria-label="Move down" ${i<list.length-1?'':'disabled'}>&#8595;</button>${q.k==='h'&&(!i||(list[i+1]&&list[i+1].k!=='h'))?'<span class="nox"></span>':`<button data-act="brm" data-b="${b}" data-i="${i}" aria-label="Remove">&times;</button>`}</span></li>`}).join('')}</ol>`;
}
const bankName=q=>q.k==='h'?'section title':isQ(q)?'question':'note';
function editBank(b,i){
  const q=(b==='e'?S.eq:S.q)[i],req=isQ(q)&&/\s\*$/.test(q.t),n=bankName(q);
  openModal(`<h2>Edit this ${n}</h2><p style="margin-top:10px">It changes for every couple. Any answers they already gave stay with it.</p>
  <label for="eq-t" class="vh">New words</label><textarea id="eq-t" rows="${q.k==='i'?9:3}">${esc(isQ(q)?q.t.replace(/\s*\*$/,''):q.t)}</textarea>
  ${isQ(q)?`<label class="opt" style="margin-top:12px"><input type="checkbox" id="eq-r" ${req?'checked':''}><span>Show "Required" next to it</span></label>`:''}
  <p class="small" style="margin-top:12px">To use their first names, type <b>{P1}</b> or <b>{P2}</b>, with the curly brackets.</p>
  <div class="prow"><button class="pri" data-act="dobedit" data-b="${b}" data-qid="${esc(q.id)}">Save</button><button data-act="mclose">Cancel</button></div><p class="small" id="eq-msg" role="status"></p>`);
  const t=$('eq-t');t.focus();t.setSelectionRange(t.value.length,t.value.length);
}
async function moveBank(b,from,to){
  const list=b==='e'?S.eq:S.q;if(to<0||to>=list.length||from===to)return;
  const[x]=list.splice(from,1);list.splice(to,0,x);render();
  try{const r=await M.api('moveQ',{b,ids:list.map(q=>q.id)});if(b==='e')S.eq=r.q;else S.q=r.q}
  catch(e){alertBox("That move didn't save. Refresh the page and try again.")}
}
// ---------- Consult script: edit the sections and questions every card draws from ----------
const PKIND={a:'Answer box',y:'Yes, No or TBD, plus a comment',c:'Choices to tap, plus a box',r:'Reminder to read',w:'Script, one step at a time',n:'Big notes box'};
const PFIX=['venue','planner','pkg','free'];
const ptok=s=>esc(s).split(P1).join('<em>Person 1</em>').split(P2).join('<em>Person 2</em>');
function rTpl(){
  const p=S.set.plan.s,live=p.filter(s=>!s.off),gone=p.flatMap(s=>s.off?[[s.id,'',nm(s.t,'Person 1','Person 2'),'Section']]:s.i.filter(x=>x.off).map(x=>[s.id,x.id,nm(x.t,'Person 1','Person 2'),nm(s.t,'Person 1','Person 2')]));
  const mv=(s,x,first,last,fix,name)=>{const d=`data-s="${s.id}" data-x="${x?x.id:''}"`;return `<span class="mv">${x&&x.k==='n'?'':`<button class="bed" data-act="pl-edit" ${d} aria-label="Edit ${name}">Edit</button>`}<button data-act="pl-up" ${d} aria-label="Move ${name} up" ${first?'disabled':''}>&#8593;</button><button data-act="pl-down" ${d} aria-label="Move ${name} down" ${last?'disabled':''}>&#8595;</button>${fix?'<span class="nox"></span>':`<button data-act="pl-del" ${d} aria-label="Remove ${name}">&times;</button>`}</span>`};
  return `<div class="tabhead"><h2>Consult script</h2><p>These are the sections on every card's Consult notes. A change here shows on every lead and client card. Answers you already typed always stay.</p></div>
  <p class="small">To use their first names, type <b>{P1}</b> or <b>{P2}</b>, with the curly brackets. Venue, planner, package and Other Notes connect to the rest of the card, so you can reword or move them but not remove them.</p>
  ${live.map((s,i)=>{const it=s.i.filter(x=>!x.off);return `<div class="card plan" id="pl-${s.id}"><div class="ph"><h3>${ptok(s.t)}</h3>${mv(s,null,!i,i===live.length-1,s.i.some(x=>PFIX.includes(x.id)),esc(s.t))}</div>${s.s?`<p class="small">${ptok(s.s)}</p>`:''}
  <ol class="bank">${it.map((x,j)=>`<li class="bq"><span class="bt">${ptok(x.t)}<small>${PKIND[x.k]}${x.q?': '+ptok(x.q):x.o&&x.k!=='w'?': '+esc(x.o.join(' / ').slice(0,160)):x.k==='w'?`: ${x.o.length} steps`:''}</small></span>${mv(s,x,!j,j===it.length-1,PFIX.includes(x.id),esc(x.t))}</li>`).join('')}</ol>
  <button data-act="pl-add" data-s="${s.id}">Add to this section</button></div>`}).join('')}
  <div class="prow"><button class="pri" data-act="pl-newsec">Add a section</button></div>
  ${gone.length?`<div class="card plan"><h3>Removed</h3><p class="small">Cards with an answer still show it. You can bring any of these back.</p><ol class="bank">${gone.map(([s,x,t,w])=>`<li class="bq"><span class="bt">${esc(t)}<small>${esc(w)}</small></span><span class="mv"><button class="bed" data-act="pl-back" data-s="${s}" data-x="${x}">Bring back</button></span></li>`).join('')}</ol></div>`:''}
  ${S.set.consultTpl?`<details class="card oldtpl"><summary>Your old script, for reference</summary><div class="call" style="margin-top:12px">${S.set.consultTpl}</div></details>`:''}`;
}
async function savePlan(change){
  const s=snap(S.set.plan.s);change(s);
  const r=await M.api('savePlan',{v:S.set.plan.v,plan:s});S.set.plan=r.plan;const y=scrollY;render();scrollTo(0,y);
  if(r.err){alertBox('This script was changed on another device. You now have the newest version, so please make that change again.');return false}return true;
}
const pstep=v=>`<li><textarea rows="3" aria-label="Step">${esc(v)}</textarea><div><button class="link" data-act="pl-stepadd">Add a step below</button><button class="link" data-act="pl-stepdel">Remove this step</button></div></li>`;
function planForm(sid,x,isNew){
  const f=(id,l,v,rows)=>`<label for="${id}" style="display:block;margin-top:14px;color:var(--ink)">${l}</label>${rows?`<textarea id="${id}" rows="${rows}" style="margin-top:6px">${esc(v||'')}</textarea>`:`<input id="${id}" value="${esc(v||'')}" maxlength="300" style="margin-top:6px">`}`;
  openModal(`<h2>${isNew?'Add to this section':'Edit'}</h2><p style="margin-top:10px">It changes on every card.${isNew?'':' Answers you already typed stay with it.'}</p>
  ${isNew?`<label for="pf-k" style="display:block;color:var(--ink)">What kind?</label><select id="pf-k" style="margin-top:6px">${['a','y','c','r'].map(k=>`<option value="${k}">${PKIND[k]}</option>`).join('')}</select>`:`<input type="hidden" id="pf-k" value="${x.k}">`}
  ${f('pf-t','Short name',x.t)}<div id="pf-qw">${f('pf-q','What you ask out loud (you can leave this blank)',x.q,3)}</div><div id="pf-ow">${f('pf-o',x.k==='r'?'Lines, one per line':'Choices or lines, one per line',(x.o||[]).join('\n'),7)}</div>
  ${x.k==='w'?`<p style="margin:16px 0 6px;color:var(--ink)">The steps</p><ol class="psteps">${(x.o||[]).map(pstep).join('')}</ol>`:''}
  <div class="prow"><button class="pri" data-act="pl-save" data-s="${sid}" data-x="${isNew?'':x.id}">Save</button><button data-act="mclose">Cancel</button></div><p class="small" id="pf-msg" role="status"></p>`);
  planShow();$('pf-t').focus();
}
function planShow(){const k=$('pf-k').value;$('pf-qw').hidden=k==='r'||k==='w';$('pf-ow').hidden=k!=='r'&&k!=='c'}
document.addEventListener('change',e=>{if(e.target.id==='pf-k')planShow()});
function planSecForm(s){
  openModal(`<h2>${s?'Edit this section':'Add a section'}</h2><p style="margin-top:10px">It changes on every card.${s?'':" It goes at the end. Use the arrows to move it, then add what goes in it."}</p><label for="pf-t" style="display:block;color:var(--ink)">Section title</label><input id="pf-t" maxlength="200" value="${esc(s?.t||'')}" style="margin-top:6px"><label for="pf-s" style="display:block;margin-top:14px;color:var(--ink)">Small note under the title (you can leave this blank)</label><input id="pf-s" maxlength="500" value="${esc(s?.s||'')}" style="margin-top:6px"><div class="prow"><button class="pri" data-act="pl-savesec" data-s="${s?s.id:''}">Save</button><button data-act="mclose">Cancel</button></div><p class="small" id="pf-msg" role="status"></p>`);$('pf-t').focus();
}
async function planClick(op,b){
  const sid=b.dataset.s,xid=b.dataset.x,find=p=>{const s=p.find(y=>y.id===sid);return[s,xid&&s?s.i.find(y=>y.id===xid):null]},[sec,it]=find(S.set.plan.s),need=(id,m)=>{$('pf-msg').textContent=m;$(id).focus()};
  const put=async fn=>{b.disabled=true;try{if(await savePlan(fn))closeModal();return true}catch(e){b.disabled=false;const m=$('pf-msg');if(m)m.textContent="That didn't save. Your words are still here, so try again.";else alertBox("That didn't save. Refresh the page and try again.");return false}};
  if(op==='edit'){it?planForm(sid,it,false):planSecForm(sec);return}
  if(op==='add'){planForm(sid,{k:'a',t:''},true);return}
  if(op==='newsec'){planSecForm(null);return}
  if(op==='stepadd'){b.closest('li').insertAdjacentHTML('afterend',pstep(''));b.closest('li').nextElementSibling.querySelector('textarea').focus();return}
  if(op==='stepdel'){b.closest('li').remove();return}
  if(op==='up'||op==='down'){
    if(await put(p=>{const[s]=find(p),l=xid?s.i:p,i=l.findIndex(y=>y.id===(xid||sid)),d=op==='up'?-1:1;let j=i+d;while(l[j]&&l[j].off)j+=d;if(!l[j])return;const[m]=l.splice(i,1);l.splice(j,0,m)}))document.querySelector(`[data-act="pl-${op}"][data-s="${sid}"][data-x="${xid}"]`)?.focus();return}
  if(op==='del'){openModal(`<h2>Remove this ${it?'from every card':'section'}?</h2><p style="margin-top:10px;color:var(--ink)">${ptok((it||sec).t)}</p><p>Cards where you already typed an answer keep it. You can bring it back later.</p><div class="prow yn"><button class="pri" data-act="pl-dodel" data-s="${sid}" data-x="${xid}">Yes</button><button data-act="mclose">No</button></div>`);return}
  if(op==='dodel'){await put(p=>{const[s,x]=find(p);(x||s).off=1});return}
  if(op==='back'){await put(p=>{const[s,x]=find(p);delete(x||s).off});return}
  if(op==='savesec'){const t=$('pf-t').value.trim(),s2=$('pf-s').value.trim();if(!t)return need('pf-t','It needs a title.');const id='s'+uid();
    await put(p=>{let s=find(p)[0];if(!s)p.push(s={id,i:[]});s.t=t;s.s=s2});return}
  if(op==='save'){
    const k=$('pf-k').value,t=$('pf-t').value.trim(),q=$('pf-q').value.trim(),o=k==='w'?[...document.querySelectorAll('.psteps textarea')].map(y=>y.value.trim()).filter(Boolean):$('pf-o').value.split('\n').map(y=>y.trim()).filter(Boolean);
    if(!t)return need('pf-t','It needs a short name.');if((k==='c'||k==='r')&&!o.length)return need('pf-o','Add at least one line.');if(k==='w'&&!o.length){$('pf-msg').textContent='Keep at least one step.';return}
    await put(p=>{const[s,x0]=find(p);let x=x0;if(!x)s.i.push(x={id:'x'+uid(),k});x.t=t;if(k!=='r'&&k!=='w')x.q=q;if(k==='c'||k==='r'||k==='w')x.o=o});return}
}
function rSet(){
  const tg=(k,t,s)=>`<div class="tog"><div><b>${t}</b><span class="small">${s}</span></div><span class="sw"><input type="checkbox" id="set-${k}" data-set="${k}" ${S.set[k]?'checked':''} aria-label="${t}"><i></i></span></div>`;
  return `<div class="card">${tg('tomMail','Morning email','One email at 6 am listing every couple who changed something or asked you a question. Quiet day, no email.')}${tg('answerMail','Email couples when I answer','One email, 30 minutes after your last answer to that couple. Another answer starts the 30 minutes over.')}${tg('coupleMail','Email couples when I make other changes','Built and ready. Off for now.')}
  <div class="tog"><div><b>Portal web address</b><span class="small">Your GitHub Pages address for the couple page. Couple links are built from it.</span><input id="set-portalUrl" data-set="portalUrl" value="${esc(S.set.portalUrl||'')}" placeholder="https://yourname.github.io/portal/" style="margin-top:8px"></div></div></div>
  <div class="card bkset"><h3>Couples' Home page</h3><label for="set-tomPhone">Your phone number</label><input id="set-tomPhone" data-set="tomPhone" type="tel" value="${esc(S.set.tomPhone||'')}" style="margin-top:8px"><p class="small">Shows in the first row of their vendor team. Leave it blank to show only your email.</p>
  <label for="set-weatherKey">Google Weather key</label><input id="set-weatherKey" data-set="weatherKey" type="password" autocomplete="off" value="${esc(S.set.weatherKey||'')}" style="margin-top:8px"><p class="small" id="homemsg" role="status">Turns on the live 10-day forecast. Couples never see it. Without it, they see past weather only.</p></div>
  <div class="card bkset"><h3>Backups</h3><label for="set-backupDays">Back up every lead and client card every</label>
  <div class="bkrow"><input id="set-backupDays" data-set="backupDays" type="number" inputmode="numeric" min="1" max="365" step="1" value="${esc(S.set.backupDays||15)}"><span>days</span></div>
  <p class="small" id="bkmsg" role="status">1 is every day. Backups run around 3 am and save to each couple's folder in your Drive.</p>
  <ul class="small"><li><b>Leads and clients:</b> on the schedule above.</li><li><b>Retired:</b> once a month.</li><li><b>Archived:</b> no new backups. After 30 days, the old ones are deleted. Their card and one final record stay.</li></ul></div>`;
}
function setBackupMsg(t){const m=$('bkmsg');if(m)m.textContent=t}
// Yes / No check before anything is deleted
function askYesNo(title,msg,act,i){openModal(`<h2>${title}</h2><p style="margin-top:10px">${msg}</p><div class="prow yn"><button class="pri" data-act="${act}" data-i="${i}">Yes</button><button data-act="mclose">No</button></div>`)}
async function refreshList(){const r=await M.api('list',{});S.list=r.list;S.q=r.q;S.eq=r.eq||[];S.ex=r.ex;S.set=r.s||{}}
// ---------- read a pasted inquiry email ----------
// Works with "LABEL" on one line and the answer below it, or "Label: answer" on one line.
const LF=[['got',/^(inquired( on)?|inquiry date|date (they )?(wrote|inquired))$/],['p1',/^(your |person 1 )?(first )?name$|^first name$/],['last',/^(your )?last name$/],
  ['l2',/(partner|fianc|spouse|significant other|person 2|other half)\S*('s)? last name$/],['p2',/(partner|fianc|spouse|significant other|person 2|other half|future (husband|wife|spouse))\S*('s)?( first)?( name)?$/],
  ['em',/e-?mail/],['ph',/phone|cell|mobile|number$/],['date',/date/],['venue',/^(?!.*(location|city)).*venue/],['loc',/venue|location|where|city|town/],
  ['pl',/planner|coordinator/],['inq',/message|tell (me|us)|details|comments|anything else|questions?$|about (you|your)/]];
const ymdOf=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function parseInquiry(txt){
  const lines=String(txt).replace(/\r/g,'').split('\n').map(l=>l.trim());const out={},extra=[];let key=null,label='',buf=[];
  const kind=l=>{const t=l.replace(/[:*]+$/,'').trim().toLowerCase();const k=LF.find(([,r])=>r.test(t));return k?k[0]:null};
  const caps=l=>/^[^a-z]*[A-Z][^a-z]*$/.test(l)&&/[A-Z]{3}/.test(l);
  // A line ending in ? or : is a heading only when it isn't the answer right under another heading, and never inside a message.
  const isLabel=l=>l&&l.length<70&&(kind(l)&&!(key==='inq'&&buf.length&&/[a-z]/.test(l))||caps(l)||/[?:]$/.test(l)&&(!label||buf.length>0)&&key!=='inq');
  const nice=l=>{l=l.replace(/[:]+$/,'');return /[a-z]/.test(l)?l:l.charAt(0)+l.slice(1).toLowerCase()};
  const flush=()=>{const v=buf.join('\n').trim();if(label&&v){if(key&&!out[key])out[key]=v;else extra.push(`${nice(label)}: ${v}`)}buf=[]};
  for(const l of lines){
    const m=l.match(/^([A-Za-z' ’/()?-]{2,60}):\s+(.+)$/);
    if(m&&kind(m[1])){flush();label=m[1];key=kind(m[1]);buf=[m[2]];continue}
    if(isLabel(l)){flush();label=l;key=kind(l);continue}
    if(label)buf.push(l)}
  flush();
  if(out.p1){const [one,two]=out.p1.split(/\s*(?:&|\band\b|\+)\s*/i);const [a,...b]=one.trim().split(/\s+/);out.p1=a;if(!out.last&&b.length)out.last=b.join(' ');if(two&&!out.p2)out.p2=two.trim()}
  if(out.p2){const [a,...b]=out.p2.split(/\s+/);out.p2=a;if(!out.l2&&b.length)out.l2=b.join(' ')}
  out.l1=out.last;
  if(out.ph){const d=out.ph.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');if(d.length===10)out.ph=`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`}
  if(out.em)out.em=(out.em.match(/[^\s<>()]+@[^\s<>()]+\.[a-z]{2,}/i)||[out.em])[0];
  for(const k of ['date','got'])if(out[k]){const d=new Date(out[k].replace(/(\d)(st|nd|rd|th)\b/,'$1'));out[k]=isNaN(d)?'':ymdOf(d)}
  if(out.pl){const v=out.pl;out.pl=/^\s*no\b|not yet|none/i.test(v)?'No':/^\s*(yes|yep|yeah)\b/i.test(v)?'Yes':/not sure|maybe|unsure/i.test(v)?'Not sure yet':'Yes';if(out.pl==='Yes'&&!/^\s*(yes|yep|yeah)\s*$/i.test(v))out.pln=v.replace(/^\s*(yes|yep|yeah)[,.!:\s-]*/i,'')}
  out.inq=[out.inq||'',extra.length?extra.join('\n'):''].filter(Boolean).join('\n\n');
  return out;
}
function fillLead(txt){
  const f=parseInquiry(txt),map={p1:'c-p1',l1:'c-l1',p2:'c-p2',l2:'c-l2',ph:'c-ph',em:'c-em',date:'c-d',loc:'c-l',venue:'c-v',pl:'c-pl',pln:'c-pln',inq:'c-inq',got:'c-got'};
  Object.entries(map).forEach(([k,id])=>{const el=$(id);if(el)el.value=f[k]||(k==='pl'?'Not sure yet':k==='got'?ymdOf(new Date()):'')});
  const nice={p1:'Person 1',l1:'Person 1 last name',p2:'Person 2',l2:'Person 2 last name',em:'email',ph:'phone',date:'wedding date',venue:'venue',loc:'location',inq:'message'};
  const got=Object.keys(nice).filter(k=>f[k]),miss=Object.keys(nice).filter(k=>!f[k]);
  $('c-found').innerHTML=txt.trim()?`<b>Found:</b> ${got.map(k=>nice[k]).join(', ')||'nothing yet'}.${miss.length?` <b>Missing:</b> ${miss.map(k=>nice[k]).join(', ')}. Add them below now or later.`:''}${!f.p2?' Person 2 saves as TBD.':''}`:'';
}
function newLead(){
  openModal(`<h2>New lead</h2>
  <div class="gbar" style="margin-top:12px">Copy the whole inquiry email and paste it here. I'll fill in what I find below. Check it, add anything missing now or later, then save.</div>
  <label class="fl" style="display:block">Paste the inquiry email<textarea id="c-paste" rows="5" placeholder="Paste the inquiry email here"></textarea></label>
  <p class="small" id="c-found" aria-live="polite"></p>
  <form id="cform" class="fields" style="margin-top:16px"><div class="two"><label>Person 1 first name<input id="c-p1" required></label><label>Person 1 last name<input id="c-l1"></label></div>
  <div class="two"><label>Person 2 first name<input id="c-p2" placeholder="Leave blank if unknown (saves as TBD)"></label><label>Person 2 last name<input id="c-l2"></label></div>
  <div class="two"><label>Phone<input id="c-ph" type="tel"></label><label>Email<input id="c-em" type="email"></label></div>
  <div class="two"><label>Wedding date (if they know it)<input id="c-d" type="date"></label><label>Location<input id="c-l" placeholder="City, State"></label></div>
  <div class="two"><label>Venue<input id="c-v"></label><label>Date they wrote to you<input id="c-got" type="date" value="${ymdOf(new Date())}" max="${ymdOf(new Date())}"></label></div>
  <div class="two"><label>Working with a planner or coordinator?<select id="c-pl"><option>Not sure yet</option><option>Yes</option><option>No</option></select></label><label>Planner name and contact<input id="c-pln"></label></div>
  <label>Their inquiry message<textarea id="c-inq" rows="4"></textarea></label><div><button class="pri" id="c-go">Save lead</button></div></form>`);
}
function bookModal(id){
  const c=S.list.find(x=>x.id===id);
  openModal(`<h2>${esc(c.p1)} &amp; ${esc(c.p2)} booked</h2><p class="small" style="margin-top:8px">This turns them into a client, turns on their portal link and makes their Drive folder.</p>
  <form id="bform" class="fields" data-id="${esc(id)}" style="margin-top:16px"><label>Wedding date<input id="b-d" type="date" required value="${esc(c.date)}"></label><div><button class="pri" id="b-go">Make them a client</button></div></form><div id="bres"></div>`);
}
function retireModal(id){
  const c=S.list.find(x=>x.id===id),r=c.stage==='lead'?["Didn't book"]:['Wedding called off','Final gallery delivered'];
  openModal(`<h2>Retire ${esc(c.p1)} &amp; ${esc(c.p2)}</h2><p class="small" style="margin-top:8px">${c.stage==='lead'?'':'Their portal link has stayed on until now. This turns it off right away. '}Everything stays saved, and you can bring them back.</p>
  <div class="opts" style="margin:16px 0">${r.map((x,j)=>`<label class="opt"><input type="radio" name="why" id="why-${j}" value="${esc(x)}" ${j===0?'checked':''}><span>${esc(x)}</span></label>`).join('')}</div><button class="pri" data-act="doretire" data-id="${esc(id)}">Retire</button>`);
}

// ---------- home ----------
// The few things a couple needs right now. Weather comes in a moment later, so the page never waits for it.
const wx={sig:'',d:null,err:false,busy:false};
const wxSig=()=>{const c=S.c,v=c.vendors.find(x=>x.r==='Venue');return [c.id,c.date,c.loc,v?v.n:''].join('|')};
async function loadWx(){
  const sig=wxSig();if(wx.sig===sig&&(wx.busy||Date.now()-wx.at<36e5))return;
  Object.assign(wx,{sig,d:null,err:false,busy:true,at:Date.now()});let d=null,err=false;
  try{d=await M.api('home',{id:S.c.id});if(d.err)throw new Error(d.err)}catch(e){err=true}
  if(wx.sig!==sig)return;Object.assign(wx,{d,err,busy:false});if(err)wx.at=0;
  const el=$('hwx');if(el)el.outerHTML=rWx();
}
// Up to 3 things still open, most useful first.
function nextSteps(){
  const c=S.c,left=c.date?daysTo(c.date):null,o=[],go=(t,s,tab,qs)=>o.push({t,s,tab,qs});
  if(left!==null&&left<0)return o;
  const wq=qProg(S.q,c.ans)[2],eq=engOn()?qProg(S.eq,c.eans)[2]:100,back=m=>{const d=pd(c.date);const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()-m);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d.toLocaleDateString('en-US',{month:'short',day:'numeric'})};
  if(!c.photo)o.push({t:'Add a photo of you two',s:'It goes at the top of this page.',photo:1});
  if(eq<90)go(eq?'Finish your engagement questionnaire':'Start your engagement questionnaire',eq?eq+'% done':'For your engagement session.','q','e');
  if(wq<90)go(wq?'Keep going on your wedding questionnaire':'Start your wedding questionnaire',(wq?wq+'% done. ':'')+(left>61?`Best filled out ${back(4)} to ${back(2)}.`:'It helps to finish this soon.'),'q','w');
  if(!c.shots.some(x=>x.t.trim()))go('List your family portraits',"Who you'd like in each photo.",'s');
  const todo=c.vendors.filter(v=>v.r!=='Venue'&&v.r&&!vHas(v)).map(v=>nm(v.r)),got=c.vendors.filter(v=>v.r!=='Venue'&&vHas(v)).length;
  if(todo.length)go('Add contact info for your '+(todo.length>1?'vendors':'vendor'),todo.slice(0,3).join(', ')+(todo.length>3?` and ${todo.length-3} more`:'')+'.','v');
  else if(!got)go('Add your vendor team','So I can reach them when it helps.','v');
  if(!c.tl.mode)go('Start your timeline',"Share your ideas for the day, and I'll help you fit it all together.",'t');
  return o.slice(0,3);
}
const rainSay=r=>r==null?'Rain not recorded':r>0?`Rain: ${r<.1?'a trace':r.toFixed(1)+' in'}`:'No rain';
const titled=s=>String(s).toLowerCase().replace(/\b[a-z]/g,x=>x.toUpperCase());
function rWx(){
  const c=S.c,d=wx.sig===wxSig()?wx.d:null,box=h=>`<div id="hwx" class="hwx">${h}</div>`,one=(t,p)=>box(`<section class="card"><h3>${t}</h3><p class="small">${p}</p></section>`);
  if(c.date&&daysTo(c.date)<0)return box('');
  if(!c.date)return one('Weather and best light','These show up once your wedding date is set.');
  if(wx.err)return one('Weather and best light',"The weather isn't loading right now. Please check back later.");
  if(!d)return one('Weather and best light','Checking the weather...');
  if(d.over)return box('');
  if(d.need)return one('Weather and best light',TOM?"I can't find this place on the map. Check the venue and location in Consult notes.":'These show up once your venue is on the map.');
  const day=pd(c.date).toLocaleDateString('en-US',{month:'long',day:'numeric'}),y=d.past&&d.past.years;let w;
  if(d.fc&&d.fc.length){
    const me=d.fc.find(x=>x.d===c.date);
    w=`<section class="card"><h3>Your 10-day forecast</h3>${me?`<p class="hbig">${me.hi}&deg; on your wedding day</p><p>${esc(me.say)}. Low of ${me.lo}&deg;. Chance of rain: ${me.rain}%.</p>`:''}
    <div class="fc">${d.fc.map(x=>`<div class="${x.d===c.date?'wd':''}"${x.d===c.date?' aria-label="Your wedding day"':''}><span>${pd(x.d).toLocaleDateString('en-US',{weekday:'short'})} ${pd(x.d).getDate()}</span><b>${x.hi}&deg;</b><span>${x.lo}&deg;</span><span class="fs">${esc(x.say)}</span><span>${x.rain}% rain</span></div>`).join('')}</div>
    <p class="small">Forecasts can change, so check back each day. ${M.preview?'Sample forecast for this testing site. ':''}Source: Includes weather data from Google.</p></section>`;
  }else if(y&&y.length){
    const avg=Math.round(y.reduce((a,x)=>a+x.hi,0)/y.length),start=pd(c.date);start.setDate(start.getDate()-9);
    w=`<section class="card"><h3>${day} over the last ${y.length} years</h3><p class="hbig">${avg}&deg; average high</p><div class="yrs">${y.map(x=>`<div><span>${x.y}</span><b>${x.hi}&deg;</b><span>${x.lo==null?'Low not recorded':`Low ${x.lo}&deg;`}</span><span>${rainSay(x.rain)}</span></div>`).join('')}</div>
    <p class="small">${d.live?'The live forecast will show here when it is ready.':`Your live 10-day forecast starts ${start.toLocaleDateString('en-US',{month:'long',day:'numeric'})}.`} Past weather from NOAA's ${esc(titled(d.past.station))} station${d.past.mi>1?`, about ${d.past.mi} miles from your venue`:''}.</p></section>`;
  }else w=`<section class="card"><h3>Weather</h3><p class="small">No past weather is on record near your venue.</p></section>`;
  const l=d.light?`<section class="card"><h3>Sunset and best light</h3><p class="hbig">Sunset ${esc(d.light.set)}</p><div class="sunbar" aria-hidden="true"></div><p>${d.light.soft?`The softest light starts around ${esc(d.light.soft)}. It's a great time for photos of just you two.`:''}</p><p class="small">For ${day}. Hills and trees can hide the sun a little sooner.</p></section>`:'';
  return box(w+l+(TOM?`<div class="tomonly">Only you see this. Map pin: ${esc(d.place)}. If it's wrong, fix the venue or location in Consult notes.${d.nokey?' Add your Google Weather key in Settings to turn on the live forecast.':''}</div>`:''));
}
function rH(){
  const c=S.c,st=nextSteps(),past=c.date&&daysTo(c.date)<0,n=c.notes[0],na=newAns(),tom=c.tom||{},team=vFirst(c.vendors.filter(vHas)),open=c.vendors.filter(v=>v.r&&!vHas(v)).map(v=>nm(v.r));
  setTimeout(loadWx,0);
  const tel=p=>p?`<a href="tel:${esc(String(p).replace(/[^\d+]/g,''))}">${esc(p)}</a>`:'',mail=e=>e?`<a href="mailto:${esc(e)}">${esc(e)}</a>`:'';
  const row=(r,nme,p,e,i)=>`<tr><td data-l="Vendor type">${esc(r)}</td><td data-l="Business (or person) name">${nme}</td><td data-l="Phone">${tel(p)}</td><td data-l="Email">${mail(e)}</td><td data-l="Instagram">${igClean(i)?`<a href="${esc(igUrl(i))}" target="_blank" rel="noopener">@${esc(igClean(i))}</a>`:''}</td></tr>`;
  return `${shareBox()}<div class="tabhead"><h2>Home</h2></div><div class="home1">
  <section class="card"><h3>Your next steps</h3>${st.length?`<ol class="steps">${st.map(x=>`<li><button ${x.photo?'data-act="photo"':`data-act="gotab" data-go="${x.tab}" data-qs="${x.qs||''}"`}><span><b>${esc(x.t)}</b><span class="small">${esc(x.s)}</span></span><i aria-hidden="true">&rsaquo;</i></button></li>`).join('')}</ol>`:`<p>${past?"Nothing left for you to do here. Your portal stays open, so come back anytime.":"You're all caught up. Nothing needed from you right now."}</p>`}</section>
  <section class="card"><h3>Q&amp;A w/ Tom</h3>${na?`<p class="small">Tom answered: ${esc(na.q.length>90?na.q.slice(0,90)+'...':na.q)}</p><p class="hnote">${esc(na.t)}</p><button data-act="gotab" data-go="n">See the answer</button>`:n?`<p class="hnote">${esc(n.t)}</p><p class="small">${esc(n.d)}</p><button data-act="gotab" data-go="n">${c.notes.length>1?`See all ${c.notes.length} notes`:'Reply to this note'}</button>`:'<p class="small">No notes yet.</p>'}${TOM?'':'<button data-act="gotab" data-go="n">Ask Tom a question</button>'}</section></div>
  ${rWx()}
  <section class="card"><h3>You and your vendor team</h3><table class="vt"><thead><tr><th>Vendor type</th><th>Business (or person) name</th><th>Phone</th><th>Email</th><th>Instagram</th></tr></thead><tbody>${people().map(x=>row('Couple',esc(x.n||x.first),x.p,x.e,x.i)).join('')}${row('Photographer','Tom, MOT Photography',tom.p,tom.e,'MOTphotography')}${team.some(v=>v.r==='Venue')?'':row('Venue','TBD')}${team.map(v=>row(nm(v.r||'Vendor'),v.r==='Venue'&&hasVenue(v.n)?mapLink(v.n,c.loc):esc(v.n),v.p,v.e,v.i)).join('')}</tbody></table>
  ${open.length?`<p class="small">Still to add: ${esc(open.join(', '))}.</p>`:''}<div class="vtb"><button data-act="gotab" data-go="q">Edit your details</button><button data-act="gotab" data-go="v">Edit vendor team</button></div></section>
  <div class="card home"><img src="${MONO}" alt="MOT icon"><div><h3>Put your portal on your phone's home screen</h3><p class="small" style="margin:6px 0 0">iPhone: tap Share, then Add to Home Screen. Android: tap the menu, then Add to Home screen. It opens like an app.</p></div></div>`;
}

// ---------- shared ----------
function ensureModal(){if($('modal'))return;const d=document.createElement('div');d.className='modal';d.id='modal';d.hidden=true;d.innerHTML='<div class="sheet" role="dialog" aria-modal="true"><button class="x" data-act="mclose" aria-label="Close">&times;</button><div id="mbody"></div></div>';document.body.appendChild(d)}
function openModal(h){$('mbody').innerHTML=h;$('modal').hidden=false;$('modal').querySelector('.x').focus()}
function closeModal(){$('modal').hidden=true;$('mbody').innerHTML=''}
function render(){
  const app=$('app');
  if(S.view==='portal'){if(S.tab==='c'&&!TOM)S.tab='h';app.innerHTML=rPortal();grow()}else{app.innerHTML=rOverview();grow()}
  rail();navSync();
}
// The side panel's menu starts right under the names, however long they are.
function rail(){const w=document.querySelector('.hd .who');if(TOM&&w&&innerWidth>760)document.documentElement.style.setProperty('--menu',Math.round(w.getBoundingClientRect().bottom+24)+'px')}
addEventListener('resize',rail);document.fonts?.ready.then(rail);
// Retired: their access ends, even on a page that was already open.
function closed(){pend.forEach(j=>clearTimeout(j.t));pend.clear();S.c=null;closeModal();gone('This portal is closed','Thank you for letting me be part of your day. Reach out to Tom anytime.')}
function gone(title,msg){$('app').innerHTML=`<div class="gone"><img src="${MONO}" alt="MOT Photography" style="width:64px;height:64px;margin-bottom:20px"><h1>${esc(title)}</h1><p>${esc(msg)}</p></div>`}
// Copies right away, before the phone switches apps.
function copyNow(text){const t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';document.body.appendChild(t);t.select();t.setSelectionRange(0,text.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}t.remove();return ok}
async function copy(text,btn){const t=btn.textContent;try{await navigator.clipboard.writeText(text);btn.textContent='Copied'}catch(e){btn.textContent=copyNow(text)?'Copied':'Copy blocked'}setTimeout(()=>btn.textContent=t,1600)}
async function busy(btn,fn){btn?.classList.add('fbusy');try{return await fn()}catch(e){alertBox("That didn't go through. Check your connection and try again.");throw e}finally{btn?.classList.remove('fbusy')}}
function alertBox(t){openModal(`<p style="margin:10px 0 0">${esc(t)}</p>`)}
async function openCouple(id,view,tab='h',qs='w'){const r=await M.api('load',{id});S.c=norm(r.c);S.q=r.q;S.eq=r.eq||[];S.ex=r.ex;S.tab=tab;S.qs=qs;S.cv='call';S.cw=0;if(view==='portal'){S.view='portal'}else{S.mn=id}render();scrollTo(0,0)}

document.addEventListener('click',async e=>{
  if(e.target.closest('a.map'))return;
  if(e.target.closest('#ivgo')){const ok=copyNow($('ivtext').value);$('ivmsg').textContent=ok?'Copied. Paste it into Claude.':"Your browser blocked the copy. Open 'See what Claude is told' and copy it from there.";return} // the link itself opens Claude
  // a venue link on a lead card opens Maps, not the card
  const b=e.target.closest('button,[data-act]');if(!b)return;
  if(b.dataset.tab){S.tab=b.dataset.tab;render();const s=document.querySelector('.shell');if(s&&scrollY>s.offsetTop)s.scrollIntoView();return}
  const a=b.dataset.act,i=+b.dataset.i,id=b.dataset.id;if(!a)return;
  const c=S.c;
  if(a==='mclose'){closeModal();return}
  if(a==='wpon'){const y=scrollY;commit('ex.wpOn',b.dataset.m);redraw();scrollTo(0,y);document.querySelector(`[data-act=wpon][data-m=${b.dataset.m}]`)?.focus({preventScroll:true});return}
  if(a==='permok'){permWait().forEach(q=>commit(curPart()+'.'+q.id,permDef(q)));updProg();const p=$('permbar');p.innerHTML='<p role="status">Saved. Thank you! You can change these anytime.</p>';return}
  if(a==='qs'){S.qs=b.dataset.m;redraw();return}
  if(a==='shotex'){shotEx(i);return}
  if(a==='photo'){S.c.photo?placeModal():photoModal(false);return}
  if(a==='posdone'){if(!posOf(c))posSave();closeModal();return}
  if(a==='posreset'){posNow={...POS0};$('pzoom').value=1;posDraw();posSave();return}
  if(a==='gotab'){S.tab=b.dataset.go;if(b.dataset.qs)S.qs=b.dataset.qs;render();const s=document.querySelector('.shell');if(s)s.scrollIntoView();return}
  if(a==='bup'||a==='bdown'){const to=a==='bup'?i-1:i+1;await moveBank(b.dataset.b,i,to);document.querySelector(`[data-act="${a}"][data-i="${to}"]`)?.focus();return}
  if(a==='bedit'){editBank(b.dataset.b,i);return}
  if(a==='dobedit'){const bk=b.dataset.b,q=(bk==='e'?S.eq:S.q).find(x=>x.id===b.dataset.qid);let t=$('eq-t').value.trim();if(!t){$('eq-msg').textContent="It can't be blank.";$('eq-t').focus();return}
    if(isQ(q)){t=t.replace(/\s*\*$/,'');if($('eq-r').checked)t+=' *'}
    b.disabled=true;try{const r=await M.api('editQ',{b:bk,qid:q.id,t});if(bk==='e')S.eq=r.q;else S.q=r.q;S.newQ=q.id;closeModal();const y=scrollY;render();scrollTo(0,y)}catch(e){b.disabled=false;const m=$('eq-msg');if(m)m.textContent="That didn't save. Your words are still here, so try again."}return}
  if(a==='addsec'){const t=$('ns-t').value.trim();if(!t){$('ns-t').focus();return}
    const bk=b.dataset.b,r=await busy(b,()=>M.api('addSection',{b:bk,t,before:$('ns-a').value}));if(bk==='e')S.eq=r.q;else S.q=r.q;S.newQ=r.id;render();$('nq-a').value=r.id;$('ns-msg').innerHTML='<p class="okmsg">Added. Now add its first question above. "Where it goes" is already set to this section.</p>';return}
  if(a==='brm'){const bk=b.dataset.b,q=(bk==='e'?S.eq:S.q)[i];openModal(`<h2>Remove this ${bankName(q)}?</h2><p style="margin-top:10px;color:var(--ink)">${esc(nm(q.t,'Person 1','Person 2'))}</p><p>${isQ(q)?'Couples who already answered it keep it, with their answer. Everyone else stops seeing it.':q.k==='h'?'This section is empty, so nothing else is removed.':'Couples stop seeing it.'}</p><div class="prow"><button class="pri" data-act="dobrm" data-b="${bk}" data-qid="${esc(q.id)}">Remove</button><button data-act="mclose">Keep it</button></div>`);return}
  if(a==='dobrm'){const bk=b.dataset.b,r=await busy(b,()=>M.api('removeQ',{b:bk,qid:b.dataset.qid}));if(bk==='e')S.eq=r.q;else S.q=r.q;closeModal();render();return}
  if(a.startsWith('cn')){cnClick(a,b);return}
  if(a.startsWith('pl-')){await planClick(a.slice(3),b);return}
  if(a==='up'||a==='down'){const to=a==='up'?i-1:i+1;moveShot(i,to);document.querySelector(`[data-act="${a}"][data-i="${to}"]`)?.focus();return}
  if(a==='delshot'){c.shots.splice(i,1);saveWhole('shots');redraw();return}
  if(a==='addshot'){const t=$('newshot').value.trim();if(!t){$('newshot').focus();return}c.shots.push({id:uid(),f:+$('newfam').value,t});saveWhole('shots');redraw();$('newshot').focus();return}
  if(a==='addv'){c.vendors.push({id:uid(),r:'',n:'',e:'',p:'',i:'',o:true});saveWhole('vendors');redraw();$('v'+(c.vendors.length-1)+'r')?.focus();return}
  if(a==='delv'){c.vendors.splice(i,1);saveWhole('vendors');redraw();return}
  if(a==='tlmode'){c.tl.mode=b.dataset.m;if(c.tl.mode==='planner'&&!c.vendors.some(v=>v.r==='Planner / Coordinator')){c.vendors.push({id:'v-Planner / Coordinator',r:'Planner / Coordinator',n:'',e:'',p:'',i:'',fixed:true});vSort();saveWhole('vendors')}saveWhole('tl');redraw();return}
  if(a==='addrow'){const r=c.tl.rows,last=r.length?r[r.length-1].t:'';const t=last?TIMES[Math.min(287,TIMES.indexOf(last)+1)]:'08:00';r.push({id:uid(),t,s:'',e:'',p:'',w:'',n:''});saveWhole('tl');redraw();$('tl'+(r.length-1)+'e')?.focus();return}
  if(a==='tlmore'){c.tl.more=!c.tl.more;saveWhole('tl');redraw();return}
  if(a==='delrow'){const r=c.tl.rows[i];askYesNo('Delete this row?',`${r.e?`"${esc(r.e)}"`:'This row'}${r.t?' at '+to12(r.t):''} will be removed from the timeline.`,'dodelrow',i);return}
  if(a==='dodelrow'){closeModal();c.tl.rows.splice(i,1);saveWhole('tl');redraw();return}
  if(a==='examples'){examples();return}
  if(a==='useex'){if(c.tl.rows.length&&!b.dataset.sure){b.dataset.sure=1;b.textContent=`This replaces your ${c.tl.rows.length} rows. Tap again to use it.`;return}
    c.tl.rows=S.ex[i].r.map(r=>({id:uid(),t:to24(r[0])||'08:00',s:'',e:nm(r[1]),p:nm(r[2]||''),w:nm(r[3]||''),n:''}));sortRows();saveWhole('tl');closeModal();redraw();return}
  if(a==='qpdf'){dl(b,qPdf);return}
  if(a==='vexport'){vExport();return}
  if(a==='sxls'){dl(b,sXls);return}
  if(a==='tlpdf'){dl(b,tlPdf);return}
  if(a==='tlxls'){dl(b,tlXls);return}
  if(a==='delfile'){c.files.splice(i,1);saveWhole('files');redraw();return}
  if(a==='reply'){const inp=$('rp-'+i),t=inp.value.trim();if(!t)return;(c.notes[i].r=c.notes[i].r||[]).push({id:uid(),by:TOM?'Tom':couple(),t,d:todayShort()});saveWhole('notes');redraw();return}
  if(a==='sendmsg'||a==='donemsg'){await sendMsg(b,a==='donemsg');return}
  if(a==='addnote'){const t=$('newnote').value.trim();if(!t)return;c.notes.unshift({id:uid(),t,d:todayShort(),r:[]});saveWhole('notes');redraw();return}
  if(a==='delnote'){const t=(c.notes[i]?.t||'').replace(/<[^>]+>/g,'');askYesNo('Delete this note?',`"${esc(t.slice(0,90))}${t.length>90?'...':''}" and its replies will be removed for you and the couple.`,'dodelnote',i);return}
  if(a==='dodelnote'){closeModal();c.notes.splice(i,1);saveWhole('notes');redraw();return}
  // Tom's Overview
  if(a==='toover'){const f=flushAll();S.view='overview';S.c=null;S.mn=null;await busy(null,async()=>{await f;await refreshList()});render();scrollTo(0,0);return}
  if(a==='mtab'){S.mtab=b.dataset.m;S.mn=null;render();return}
  if(a==='cf'){S.cf=b.dataset.m;S.mn=null;render();return}
  if(a==='open'){await busy(b,()=>openCouple(id,'portal',b.dataset.go||'h',b.dataset.qs||'w'));if(b.dataset.to)$(b.dataset.to)?.scrollIntoView();return}
  if(a==='notes'){await busy(b,()=>openCouple(id,'notes'));return}
  if(a==='back'){const f=flushAll();S.mn=null;S.c=null;await busy(null,async()=>{await f;await refreshList()});render();return}
  if(a==='copy'){const x=S.list.find(x=>x.id===id),l=linkFor(x.key);if(!l){alertBox('Add your portal web address in Settings first.');return}copy(l,b);return}
  if(a==='copynew'){copy($('newlink').value,b);return}
  if(a==='newlead'){newLead();return}
  if(a==='book'){bookModal(id);return}
  if(a==='retire'){retireModal(id);return}
  if(a==='doretire'){const why=document.querySelector('input[name=why]:checked').value;await busy(b,()=>M.api('retire',{id,why}));closeModal();if(S.mn===id){S.mn=null;S.c=null}await refreshList();render();return}
  if(a==='ao'){S.ao=b.dataset.m;render();return}
  if(a==='archive'){const x=S.list.find(x=>x.id===id);openModal(`<h2>Archive ${esc(x.p1)} &amp; ${esc(x.p2)}?</h2><p style="margin-top:10px">I'll save one final record in their Drive folder. Backups stop, and their old backups are deleted after 30 days. Their card stays in Archived, and you can reinstate them anytime.</p><div class="prow"><button class="pri" data-act="doarchive" data-id="${esc(id)}">Archive</button><button data-act="mclose">Not now</button></div>`);return}
  if(a==='doarchive'){await busy(b,()=>M.api('archive',{id}));closeModal();await refreshList();render();return}
  if(a==='reinstate'){const x=S.list.find(x=>x.id===id),was=isLost(x)?'Leads':'Clients';openModal(`<h2>Reinstate ${esc(x.p1)} &amp; ${esc(x.p2)}</h2><p style="margin-top:10px">Where should they go? Backups start again either way.${isLost(x)?'':' Moving them to Clients turns their portal link back on.'}</p><div class="prow"><button class="pri" data-act="doreinstate" data-m="active" data-id="${esc(id)}">Back to ${was}</button><button data-act="doreinstate" data-m="retired" data-id="${esc(id)}">Back to Retired</button></div>`);return}
  if(a==='doreinstate'){const r=await busy(b,()=>M.api('reinstate',{id,to:b.dataset.m}));closeModal();await refreshList();S.cf=r.stage;render();return}
  if(a==='unretire'){await busy(b,()=>M.api('unretire',{id}));await refreshList();render();return}
  if(a==='addq'){
    const t=$('nq-t').value.trim();if(!t){$('nq-t').focus();return}
    const k=$('nq-k').value,after=$('nq-a').value,o=$('nq-o').value.split('\n').map(x=>x.trim()).filter(Boolean);
    if((k==='s'||k==='m')&&o.length<2){$('nq-msg').innerHTML='<p class="small">Add at least two choices, one per line.</p>';$('nq-o').focus();return}
    const bk=b.dataset.b||'w',r=await busy(b,()=>M.api('addQ',{b:bk,t,k,o,after}));if(bk==='e')S.eq=r.q;else S.q=r.q;S.newQ=r.id;
    const spot=r.q.filter(isQ).findIndex(q=>q.id===r.id)+1;
    render();$('nq-msg').innerHTML=`<p class="okmsg">Added at spot ${spot}. It now shows in every client's questionnaire.</p>`;return}
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.draft){drafts[el.dataset.draft]=el.value;return}
  if(el.id==='pzoom'){posNow.z=+el.value;posDraw();posSave();return}
  if(el.id==='c-paste'){fillLead(el.value);return}
  if(!S.c&&!el.dataset.set)return;
  if(el.dataset.vr!=null){const r=el.dataset.vr,k=S.c.vendors.findIndex(v=>v.fixed&&v.r===r);
    if(el.checked){if(k<0){S.c.vendors.push({id:'v-'+r,r,n:'',e:'',p:'',i:'',fixed:true,o:false});vSort()}}
    else if(k>=0){if(vHas(S.c.vendors[k])){el.checked=true;$('vcmsg').textContent=`${nm(r)} has details filled in. To take it off, open it below and choose Remove this vendor.`;return}S.c.vendors.splice(k,1)}
    saveWhole('vendors');const y=scrollY;redraw();scrollTo(0,y);return}
  if(el.dataset.q){const q=curList().find(x=>x.id===el.dataset.q);let v;
    if(q.k==='t'||q.k==='l')v=el.value;
    else{const o=S.c[curPart()][q.id];v=o&&typeof o==='object'?{...o}:{c:q.k==='m'?[]:null,x:''};
      if(el.dataset.x)v.x=el.value;else if(q.k==='m'){
        // "Please don't share" and the places can't both be checked
        if(isPm(q)&&el.checked){const no=NOSH.test(q.o[+el.value]);document.querySelectorAll(`input[name="${q.id}"]:checked`).forEach(x=>{if(NOSH.test(q.o[+x.value])!==no)x.checked=false})}
        v.c=[...document.querySelectorAll(`input[name="${q.id}"]:checked`)].map(x=>+x.value)}else v.c=+el.value}
    commit(curPart()+'.'+q.id,v);updProg();if($('permbar'))$('permbar').hidden=!permWait().length;return}
  if(el.dataset.set){if(el.type!=='checkbox')return;const v=el.checked;S.set[el.dataset.set]=v;M.api('setSetting',{key:el.dataset.set,val:v}).catch(()=>alertBox("That setting didn't save. Try again."));return}
  if(el.dataset.path){const p=el.dataset.path;let val=el.isContentEditable?el.innerHTML:el.value;
    if(/^(vendors\.\d+|who\.[ab])\.i$/.test(p)){val=igClean(val);const l=el.closest('.vend,.whop')?.querySelector('.iglink');if(l){l.hidden=!val;l.href=igUrl(val);l.textContent=`Open @${val} on Instagram`}}
    if(/^tl\.rows\.\d+\.[ts]$/.test(p))return;
    if(el.matches('li.shot textarea')){el.style.height='auto';el.style.height=el.scrollHeight+2+'px'}
    commit(p,val);
    if($('facts')){if(el.closest('.cn')&&el.matches('textarea'))grow1(el);cnCount();const m=$('cn-map');if(m){const v=cnVenue().n||'';m.hidden=!hasVenue(v);m.href=mapUrl(v,S.c.loc)}}
    if(/^vendors\.\d+\.[nr]$/.test(p)){const d=el.closest('details.vend');if(d){const v=S.c.vendors[+d.dataset.i];d.querySelector('.vn').textContent=v.n;d.querySelector('.vr').textContent=v.r?nm(v.r):'New vendor'}}
    updProg()}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(/^tl\.rows\.\d+\.[ts]$/.test(el.dataset.path||'')){setPath(S.c,el.dataset.path,el.value);sortRows();saveWhole('tl');redraw();return}
  if(el.dataset.set==='backupDays'){const v=+el.value;
    if(!Number.isInteger(v)||v<1||v>365){setBackupMsg('Pick a whole number from 1 to 365.');el.value=S.set.backupDays;return}
    M.api('setSetting',{key:'backupDays',val:v}).then(()=>{S.set.backupDays=v;setBackupMsg(`Saved. Leads and clients now back up ${v===1?'every day':'every '+v+' days'}.`)}).catch(()=>{el.value=S.set.backupDays;setBackupMsg("That didn't save. Try again.")});return}
  if(el.dataset.set==='tomPhone'||el.dataset.set==='weatherKey'){const k=el.dataset.set,v=el.value.trim();M.api('setSetting',{key:k,val:v}).then(()=>{S.set[k]=v;const m=$('homemsg');if(m)m.textContent='Saved.'}).catch(()=>alertBox("That setting didn't save. Check it and try again."));return}
  if(el.dataset.set==='portalUrl'){const v=el.value.trim();S.set.portalUrl=v;M.api('setSetting',{key:'portalUrl',val:v}).catch(()=>alertBox("That setting didn't save. Try again."));return}
  if(el.id==='fileup'||el.id==='tlup'){addFiles(el.files,el.id==='tlup');return}
  if(el.id==='photoin'){setPhoto(el.files[0]);return}
  if(el.id==='engsw'){S.c.misc.eng=el.checked;saveWhole('misc');if(!el.checked)S.qs='w';redraw();return}
});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.id==='cform'){
    const f={p1:$('c-p1').value.trim(),p2:$('c-p2').value.trim()||'TBD',l1:$('c-l1').value.trim(),l2:$('c-l2').value.trim(),ph:$('c-ph').value.trim(),em:$('c-em').value.trim(),date:$('c-d').value,loc:$('c-l').value.trim(),venue:$('c-v').value.trim(),pl:$('c-pl').value,pln:$('c-pln').value.trim(),inq:$('c-inq').value.trim(),got:$('c-got').value};
    if(!f.p1){$('c-p1').focus();return}
    const r=await busy($('c-go'),()=>M.api('newLead',{f}));closeModal();S.cf='lead';await refreshList();await openCouple(r.id,'notes');return}
  if(e.target.id==='bform'){
    const id=e.target.dataset.id,d=$('b-d').value;if(!d)return;
    const r=await busy($('b-go'),()=>M.api('book',{id,date:d}));e.target.hidden=true;
    $('bres').innerHTML=`<p class="okmsg" style="margin-top:16px">They're now a client.</p><p style="margin-top:14px;color:var(--ink)">Their private link</p>${r.link?`<div class="linkbox"><input id="newlink" readonly value="${esc(r.link)}"><button class="pri" data-act="copynew">Copy link</button></div><p class="small">Text it to them yourself.</p>`:'<p class="small">Add your portal web address in Settings, then use Copy link on their card.</p>'}<p style="margin-top:14px;color:var(--ink)">Their Drive folder</p><p class="small">${esc(r.folder)}</p>`;
    await refreshList();S.cf='client';$('app').innerHTML=rOverview();return}
});
let dragI=null,dragB=null;
const dragSel=()=>dragB?'li.bq':'li.shot[draggable]';
document.addEventListener('dragstart',e=>{const li=e.target.closest?.('li.shot[draggable],li.bq');if(!li)return;dragI=+li.dataset.i;dragB=li.classList.contains('bq')?li.closest('.bank').dataset.b:null;li.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragI))});
document.addEventListener('dragover',e=>{const li=dragI!=null&&e.target.closest?.(dragSel());const dz=e.target.closest?.('.drop');if(li){e.preventDefault();document.querySelectorAll('li.over').forEach(x=>x!==li&&x.classList.remove('over'));li.classList.add('over')}else if(dz){e.preventDefault();dz.classList.add('over')}});
document.addEventListener('dragleave',e=>{const dz=e.target.closest?.('.drop');if(dz)dz.classList.remove('over')});
document.addEventListener('drop',e=>{const li=dragI!=null&&e.target.closest?.(dragSel());const dz=e.target.closest?.('.drop');if(li){e.preventDefault();const to=+li.dataset.i,from=dragI,b=dragB;dragI=null;dragB=null;b?moveBank(b,from,to):moveShot(from,to)}else if(dz&&e.dataTransfer.files.length){e.preventDefault();dz.classList.remove('over');addFiles(e.dataTransfer.files,dz.id==='tldrop')}});
document.addEventListener('dragend',()=>{dragI=null;dragB=null;document.querySelectorAll('li.drag,li.over').forEach(x=>x.classList.remove('drag','over'))});
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('details.vend')&&S.c){const v=S.c.vendors[+d.dataset.i];if(v)v.o=d.open}},true);
document.addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('modal')&&!$('modal').hidden)closeModal()});
addEventListener('resize',grow);
addEventListener('scroll',cnSpy,{passive:true});

// ---------- back button: each screen is one step in the browser's history ----------
// The host page may give MOT.hist (Tom's Overview uses google.script.history); otherwise the normal browser history.
const H=M.hist||{push:(s,h)=>{try{history.pushState(s,'','#'+h)}catch(e){}},replace:(s,h)=>{try{history.replaceState(s,'','#'+h)}catch(e){}},onPop:f=>addEventListener('popstate',e=>f(e.state,location.hash.slice(1)))};
const navNow=()=>TOM?{view:S.view,id:S.view==='portal'?S.c?.id||null:S.mn,mtab:S.mtab,cf:S.cf,tab:S.tab,qs:S.qs}:{tab:S.tab,qs:S.qs};
const navHash=n=>TOM?(n.id?`${n.view==='portal'?'portal':'notes'}/${n.id}/${n.tab}/${n.qs}`:`${n.mtab}/${n.cf}`):`${n.tab}/${n.qs}`;
function navParse(h){const p=decodeURIComponent(h||'').split('/').filter(Boolean);if(!p.length)return null;
  if(!TOM)return TABS.some(t=>t[0]===p[0])?{tab:p[0],qs:p[1]==='e'?'e':'w'}:null;
  if((p[0]==='portal'||p[0]==='notes')&&p[1])return{view:p[0]==='portal'?'portal':'overview',id:p[1],mtab:'couples',cf:S.cf,tab:p[2]||'h',qs:p[3]==='e'?'e':'w'};
  return{view:'overview',id:null,mtab:p[0],cf:['lead','client','retired','archived'].includes(p[1])?p[1]:'lead',tab:'h',qs:'w'}}
let navCur=null,navBusy=false,navReady=false;
function navSync(){if(!navReady)return;const n=navNow(),k=JSON.stringify(n);if(navBusy){navCur=k;return}if(k===navCur)return;if(navCur===null)H.replace(n,navHash(n));else H.push(n,navHash(n));navCur=k}
async function navApply(n){
  if(!n)return;navBusy=true;
  try{
    if(TOM){
      S.mtab=n.mtab||'couples';S.cf=n.cf||S.cf;
      if(n.id){S.view='overview';S.mn=null;if(S.c?.id!==n.id){if(S.c)flushAll();await openCouple(n.id,n.view==='portal'?'portal':'notes',n.tab,n.qs)}
        if(n.view==='portal'){S.view='portal';S.mn=null}else{S.view='overview';S.mn=n.id}}
      else if(S.c||S.mn){const f=flushAll();S.view='overview';S.c=null;S.mn=null;await f;await refreshList()}
      else S.view='overview';
    }
    S.tab=n.tab||'h';S.qs=n.qs||'w';render();scrollTo(0,0);
  }catch(e){S.view=TOM?'overview':'portal';S.c=TOM?null:S.c;S.mn=null;render()}
  finally{navBusy=false}
}
// Back with a pop-up open just closes the pop-up and stays on this screen.
H.onPop(async(st,h)=>{if(navBusy)return;if($('modal')&&!$('modal').hidden){closeModal();navCur=JSON.stringify(navNow());const n=navNow();H.push(n,navHash(n));return}
  const n=st||navParse(h);if(!n||JSON.stringify(n)===navCur)return;await navApply(n)});
const navStart=async()=>{const h=M.hash?await M.hash():location.hash.slice(1);const n=navParse(h);if(n)await navApply(n);navReady=true;navCur=null;navSync()};

// ---------- start ----------
(async()=>{
  ensureModal();
  try{
    if(TOM){await refreshList();render();await navStart();return}
    if(!M.key){gone('This link is missing a piece','Please open the full link Tom sent you.');return}
    const r=await M.api('load',{});
    if(r.err==='closed'){closed();return}
    if(r.err){gone("This link isn't working",'Please check the link Tom sent you, or reach out to him.');return}
    S.c=norm(r.c);S.q=r.q;S.eq=r.eq||[];S.ex=r.ex;document.title=`${S.c.p1} & ${S.c.p2} · MOT Photography`;render();await navStart();if(!S.c.photo)photoModal(true);
  }catch(e){gone("We couldn't load your portal",'Check your internet connection and refresh the page.')}
})();
}
