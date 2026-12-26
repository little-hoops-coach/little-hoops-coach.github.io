{
// ---------- helpers ----------
const $=q=>document.querySelector(q),H=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copyOf=o=>JSON.parse(JSON.stringify(o));
const short=s=>s?dayOf(s).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'Any day';
const long=s=>s?dayOf(s).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}):'Any day';
const COLORS={blue:['Blue','#0a5fb4'],navy:['Navy','#1d3a78'],teal:['Teal','#0b7570'],green:['Green','#1b7a3d'],purple:['Purple','#5b3a9e'],pink:['Pink','#b02a72'],red:['Red','#b3202c'],maroon:['Maroon','#7a1f3d'],orange:['Orange','#b84a00'],black:['Black','#3a424c']};
const top=(()=>{try{return window.top===window}catch(e){return false}})();

// ---------- saving: everything stays in this browser ----------
const LS='lhc:';let S={},canSave=true;
try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(LS)&&k!==LS+'ui')S[k.slice(LS.length)]=JSON.parse(localStorage.getItem(k))}}catch(e){canSave=false}
const def=k=>k==='team'?DEFAULTS():k[0]==='p'&&k[1]===':'?{absent:[],extra:0,cond:{},swap:{},ack:{},trim:null,cur:0,notes:''}:k[0]==='g'&&k[1]===':'?{av:{},lu:null,cur:0,live:false,guard:{},to:0,poss:'',done:false,notes:''}:{};
const get=k=>S[k]??=def(k);
function save(k){try{localStorage.setItem(LS+k,JSON.stringify(S[k]))}catch(e){canSave=false}}
function loadTeam(){S.team={...DEFAULTS(),...(S.team||{})};S.team.order=S.team.order.filter(n=>S.team.kids.includes(n));for(const n of S.team.kids)if(!S.team.order.includes(n))S.team.order.push(n);setTeam(S.team);useDrills(allDrills());paint()}
const allDrills=()=>DRILLS.concat((S.team||{}).mine||[]);
let undo=null,tt;
function change(k,fn,msg){const before=copyOf(get(k));fn(S[k]);if(k==='team')loadTeam();save(k);render();if(msg)toast(msg,()=>{S[k]=before;if(k==='team')loadTeam();save(k);render()})}
function toast(m,un){undo=un;const t=$('#toast');t.innerHTML=`<span>${H(m)}</span>${un?'<button data-a="undo">Undo</button>':''}`;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,6000)}
function paint(){const c=(COLORS[T.color]||COLORS.blue)[1];document.documentElement.style.setProperty('--blue',c);$('meta[name=theme-color]')?.setAttribute('content','#0e1116')}

// ---------- the season ----------
const today=isoOf(new Date());
let ui={tab:'',k:-1,g:-1,open:'',q:'',sk:'',sit:[],lk:0,lb:0,txt:'welcome',t:null,step:0};
try{Object.assign(ui,JSON.parse(localStorage.getItem(LS+'ui'))||{})}catch(e){}
const keep=()=>{try{localStorage.setItem(LS+'ui',JSON.stringify(ui))}catch(e){}};
const dates=()=>{const d=practiceDates();return d.length?d:['']};
const games=()=>T.games.length?[...T.games].sort((a,b)=>(a.date||'9')<(b.date||'9')?-1:1):[{id:'any',date:'',time:'',opp:'',ha:'',loc:'',snack:''}];
const pk=()=>'p:'+(dates()[ui.k]||'any'),gkey=i=>'g:'+games()[i].id,gk=()=>gkey(ui.g);
const P=()=>{const p=get(pk());p.outdoor??=isOutside(ui.k);p.balls??=T.balls;p.parent??=T.parent?1:0;return p},G=()=>get(gk()),meta=()=>get('drills');
function aim(force){
 const d=dates(),g=games(),np=d.findIndex(x=>x>=today),ng=g.findIndex((x,i)=>x.date>=today&&!get(gkey(i)).done);
 if(force||ui.day!==today||ui.k<0||ui.k>=d.length||ui.g<0||ui.g>=g.length){ui.day=today;ui.k=np<0?d.length-1:np;ui.g=ng<0?g.length-1:ng;ui.open='';if(!ui.tab||ui.day!==today)ui.tab=ng>=0&&(np<0||g[ng].date<d[np])?'game':'practice'}
 if(!ui.tab)ui.tab='practice';
}

// ---------- captains ----------
const swaps=()=>get('caps'),listed=i=>swaps()[games()[i].id]&&T.kids.includes(swaps()[games()[i].id])?swaps()[games()[i].id]:T.order[i%Math.max(1,T.order.length)]||'';
const outP=k=>n=>(get('p:'+(dates()[k]||'any')).absent||[]).includes(n),outG=i=>n=>{const g=get(gkey(i));return avail(g,n).slice(g.cur||0).every(x=>!x)};
// The practice captain is the captain of the next game within a week. No games entered yet: go down the list.
const gameFor=k=>{if(!T.games.length)return k%Math.max(1,T.kids.length);const d=dates()[k];if(!d)return-1;return games().findIndex(g=>g.date&&g.date>=d&&g.date<=plus(d,7))};
const orderAt=()=>T.games.length?games().map((_,i)=>listed(i)):T.order;
const later=(i,isOut)=>{const o=orderAt();for(let j=i+1;j<o.length;j++)if(!isOut(o[j])&&o[j]!==o[i])return o[j];return backupFor(T.order,Math.max(0,T.order.indexOf(o[i])),isOut)};
const pickCap=(i,isOut,fill)=>!T.caps||i<0||!T.kids.length?'':fill&&!isOut(fill)?fill:isOut(orderAt()[i])?later(i,isOut):orderAt()[i];
const capP=k=>pickCap(gameFor(k),outP(k),get('p:'+(dates()[k]||'any')).fill),capG=i=>pickCap(T.games.length?i:0,outG(i),get(gkey(i)).fill);

// ---------- small pieces ----------
const lead=s=>T.caps?s:String(s??'').replace(/\bcaptain’s\b/g,'leader’s').replace(/\bcaptain\b/g,'leader').replace(/\bCaptain\b/g,'Leader');
const X=s=>H(lead(s)),tag=sk=>`<span class="tag" style="--c:var(--${sk})">${SKILLS[sk]}</span>`;
const base=()=>{const[h,m]=(T.ptime||'18:00').split(':').map(Number);return h*60+m};
const clock=m=>{const t=(base()+m)%1440,h=Math.floor(t/60);return`${h%12||12}:${String(t%60).padStart(2,'0')}`};
const nice=t=>{if(!/^\d\d:\d\d$/.test(t||''))return t||'';const[h,m]=t.split(':').map(Number);return`${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'am':'pm'}`};
const mm=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const press=(a,v,on,txt,c='')=>`<button data-a="${a}" data-v="${H(v)}" aria-pressed="${!!on}" class="${c}">${H(txt)}</button>`;
const stepper=(a,val,name,v='')=>`<div class="step"><button data-a="${a}" data-v="${v}-1" aria-label="Less: ${H(name)}">−</button><output>${val}</output><button data-a="${a}" data-v="${v}1" aria-label="More: ${H(name)}">+</button><span>${H(name)}</span></div>`;
const mark=()=>`<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#0e1116" stroke="#3a4552" stroke-width="2"/><text x="50" y="86" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="700" font-size="${T.team?74:60}" fill="${T.color==='black'?'#fff':`color-mix(in srgb,var(--blue) 70%,#fff)`}">${H((T.team||'LH').trim().slice(0,T.team?1:2).toUpperCase())}</text><g transform="translate(80 21)"><circle r="14" fill="#f28a2e"/><path d="M0-14V14M-14 0H14M-10-10Q0 0-10 10M10-10Q0 0 10 10" stroke="#0e1116" stroke-width="1.8" fill="none"/></g></svg>`;
const head=(title,sub,pills='')=>`<header><div class="w"><div class="row">${mark()}<h1>${H(title)}</h1></div><p>${sub}</p>${pills}</div>${T.sample?'<div class="w"><div class="sample">This is a made-up team so you can look around. <button data-a="own">Set up my team</button></div></div>':''}</header>`;
const field=(k,label,ph='',type='text',x='')=>`<label for="f-${k}">${H(label)}</label><input id="f-${k}" type="${type}" data-i="t:${k}" value="${H(T[k])}" placeholder="${H(ph)}" ${x}>`;
const COND={nohoop:'No hoop',tiny:'Tiny space',hot:'Hot',cold:'Cold',windy:'Windy',wet:'Wet court',dark:'Dark'};
const cheer=()=>T.cheer||`1, 2, 3, ${(T.team||'Team').toUpperCase()}!`;
const tell=(say,cap)=>say.replace('{intro}',cap?`Today’s captain is ${cap}! `:'').replace('{follow}',cap?'Go when the captain goes. ':'Go when I say go. ').replace('{askcap}',cap?`${cap}, who did something great today?`:'Who saw a teammate do something great?').replace('{count}',cap?`${cap}, count us down.`:'Count with me.').replace('{cheer}',cheer()).replace('{goes}',cap?`${cap}, you go first! `:'').replace('{rules}',T.rules.map(r=>`“${r}”`).join(' ')||'Add your team rules on the Team page.');
const coaches=()=>[T.coach,T.helpers].filter(Boolean).join(' and ');

function drillBody(d,fix=[]){
 const r=meta()[d.id]||{},block=v=>`<ol>${v.st.map(x=>`<li>${X(x)}</li>`).join('')}</ol>${v.say?`<div class="say"><small>Say this</small>${X(v.say)}</div>`:''}`;
 return`<div class="body"><p>${tag(d.sk)} <span class="soft">About ${d.m} min${d.id>=1000?'. Your own drill':''}</span></p>
 ${fix.length?`<div class="warn"><b>Change it today:</b> ${X(fix.join(' '))}</div>`:''}
 ${d.mat?`<p><b>You need:</b> ${X(d.mat)}</p>`:''}${d.note?`<p>${X(d.note)}</p>`:''}
 ${d.v?d.v.map(v=>`<h3 style="margin-top:14px">${H(v.n)}</h3>${block(v)}`).join(''):block(d)}
 ${d.ex?`<p><b>Show them:</b> ${X(d.ex)}</p>`:''}${d.sh?`<p><b>Short on balls:</b> ${X(d.sh)}</p>`:''}${d.nh?`<p><b>No helper:</b> ${X(d.nh)}</p>`:''}
 <div class="chips">${[['love','Loved it'],['ok','It was okay'],['flop','It flopped']].map(([v,t])=>press('rate',d.id+':'+v,r.r===v,t)).join('')}</div>
 <label for="dn${d.id}">My notes</label><textarea id="dn${d.id}" data-i="dnote:${d.id}" rows="2" placeholder="What worked, what to change">${H(r.n)}</textarea>
 ${d.id>=1000?`<div class="row" style="margin-top:10px"><button data-a="editmine" data-v="${d.id}">Edit</button><button data-a="delmine" data-v="${d.id}">Delete</button></div>`:''}</div>`;
}
const optRow=(d,r,a,v,t)=>`<div class="opt" style="--c:var(--${d.sk})"><i></i><span><b>${X(d.n)}</b><br>${tag(d.sk)} <span class="soft sm">Usually ${d.m} min${meta()[d.id]?.r==='love'?', loved it':''}</span>${r.fix.length?`<span class="fix">${X(r.fix.join(' '))}</span>`:''}<details><summary class="sm">Quick look</summary><ol>${d.st.map(x=>`<li>${X(x)}</li>`).join('')}</ol></details></span><button class="go" data-a="${a}" data-v="${H(v)}">${t}</button></div>`;

// ---------- practice ----------
const at=(rows,p)=>{let i=Math.min(p.cur||0,rows.length-1);while(i<rows.length-1&&!rows[i].m)i++;return i};
const nameOf=x=>x.fix?x.n:lead(byId[x.id].n);
function practice(){
 const k=ui.k,p=P(),d=dates(),rows=rowsFor(k,p);
 if(!T.kids.length)return head('Practice','Add your players first, and I’ll build your practices.')+`<main class="w"><p><button class="go" data-a="setup" data-v="1">Add my players</button></p></main>`;
 if(!rows.length)return head('Practice','Your warm-up and ending are empty.')+`<main class="w"><p><button class="go" data-a="setup" data-v="6">Build my warm-up</button></p></main>`;
 const c=context(p),im=impacts(k,p,meta()),cur=at(rows,p),r=rows[cur],tot=sum(rows.map(x=>x.m));let t=T.plen-tot;
 const starts=rows.map(x=>{const y=t;t+=x.m;return y}),next=rows.slice(cur+1).find(x=>x.m),cap=capP(k),gi=gameFor(k),real=T.caps&&gi>=0?orderAt()[gi]:'',capOut=real&&p.absent.includes(real),canTrade=capOut&&T.games.length&&orderAt().indexOf(cap,gi+1)>gi,conds=Object.keys(COND).filter(x=>p.cond[x]),plan=PLANS[k%PLANS.length];
 return head(plan.t,`${H(long(d[k]))}, ${clock(0)} to ${clock(T.plen)}, <b>${p.outdoor?'outside':'indoors'}</b>.${T.caps?` Captain: <b>${H(cap||T.coach||'Coach')}</b>${cap&&T.kids.length>1?`. Backup: ${H(later(Math.max(0,gi),n=>p.absent.includes(n)||n===cap))}`:''}`:''}`,d.length>1?`<div class="pills" role="group" aria-label="Pick a practice">${d.map((x,i)=>press('week',i,i===k,short(x))).join('')}</div>`:'')+`
 <section class="now"><div class="w"><h2 style="margin:0">${H(nameOf(r))}</h2><span>${next?'Next: '+H(nameOf(next)):'Last one'}</span>
 <div class="big clock" id="clock">${mm(left(pk(),r.m*60))}</div>
 <div class="row"><button data-a="timer" class="grow">${running(pk())?'Pause':'Start timer'}</button><button class="ghost" data-a="go" data-v="-1" ${cur?'':'disabled'}>Back</button><button class="ghost grow" data-a="go" data-v="1" ${next?'':'disabled'}>Next</button></div>
 <div class="bar" aria-hidden="true">${rows.map((x,i)=>x.m?`<i style="--m:${x.m}" class="${i===cur?'on':i<cur?'past':''}"></i>`:'').join('')}</div></div></section>
 <main class="w"><p>${H(plan.f)}</p>
 ${d[0]?'':'<div class="warn"><b>No practice days yet.</b> You can still use this plan any day. <button data-a="setup" data-v="2">Add my days</button></div>'}
 <div class="row"><button class="dark grow" data-a="who">${c.n} kids, ${c.balls} balls, ${p.outdoor?'outside':'indoors'}${conds.length?', '+conds.map(x=>COND[x].toLowerCase()).join(', '):''}. Change</button><button data-a="late">Running late</button></div>
 <div id="behind"></div>
 ${im.length?`<div class="warn"><b>${im.length} ${im.length===1?'part needs':'parts need'} a look.</b><p>I have a fix ready for ${im.length===1?'it':'each one'}.</p><button class="go" data-a="impacts">See the fixes</button></div>`:''}
 ${capOut?`<div class="warn"><b>${H(real)} is out, so ${H(cap)} is captain today.</b>${T.games.length?`<p>${H(real)} is still captain for the game. Missing the game too? Trade weeks so nobody loses a turn.</p>${canTrade?`<button class="go" data-a="trade" data-v="${gi}:${H(cap)}">Trade weeks with ${H(cap)}</button>`:''}`:''}<details><summary>Pick someone else</summary><div class="chips">${T.kids.filter(x=>!p.absent.includes(x)).map(x=>press('fillp',x,x===cap,x)).join('')}</div></details></div>`:''}
 ${p.cond.wet?'<div class="warn"><b>Don’t run on a wet court.</b> Move inside or under cover if you can. If you can’t, do standing drills or call it off.</div>':''}
 ${p.cond.hot?'<div class="warn"><b>It’s hot.</b> Add a quick water stop between every drill and stay in the shade when you can.</div>':''}
 ${p.cond.cold?'<div class="warn"><b>It’s cold.</b> Keep talks short, and have kids in line jog in place.</div>':''}
 <h2>Today’s plan</h2><p class="soft sm">Ends at ${clock(T.plen)}. Tap any part for the steps and script.</p>
 ${rows.map((x,i)=>slot(x,i,starts[i],cur,c,cap)).join('')}
 <h2>My notes</h2><textarea data-i="pnotes" id="pn" rows="3" aria-label="Practice notes" placeholder="What to remember for next time">${H(p.notes)}</textarea>
 <div class="row" style="margin:14px 0"><button class="line" data-a="resetp">Start this plan over</button></div></main>`;
}
function fixedNote(t,c){
 if(t==='free')return c.balls===0?'No balls: play Line Tag or Penguin Shuffle.':c.nohoop?'No hoop: just dribble and pass with a partner.':c.balls<c.n?'Share: one shoots, one rebounds, then trade.':'';
 if(t==='lines')return c.wet?'Wet court: march in place instead of running.':c.tiny?'Small space: do it in place.':c.hot?'Hot: go back and forth once.':'';
 return'';
}
function slot(x,i,st,cur,c,cap){
 const d=x.fix?null:byId[x.id],r=d?check(d,c):{lvl:0,fix:[],why:[]},open=ui.open==='s'+x.key,note=x.fix?fixedNote(x.t,c):r.lvl===2?'Won’t work today. '+r.why[0]:r.fix.join(' ');let body='';
 if(open&&x.fix){const f=STEPS[x.t];body=`<div class="body">${f?`<ol>${f.st.map(y=>`<li>${H(y)}</li>`).join('')}</ol>`:''}${f||x.say?`<div class="say"><small>Say this</small>${H(f?tell(f.say,cap):x.say)}</div>`:'<p class="soft">Your own step.</p>'}${x.t==='shout'?`<p><b>Shout-outs.</b> Tap each kid as you go.</p><div class="kids">${T.kids.filter(n=>!P().absent.includes(n)).map(n=>press('shout',n,(get('shout')[pk()]||[]).includes(n),n)).join('')}</div>`:''}</div>`}
 else if(open)body=`<div class="row"><button class="go" data-a="swap" data-v="${x.key}">Swap this drill</button>${x.swapped&&byId[x.orig]?`<button data-a="unswap" data-v="${x.key}">Back to ${X(byId[x.orig].n)}</button>`:''}<button data-a="jump" data-v="${i}">Run it now</button></div>${drillBody(d,r.fix)}`;
 return`<div class="slot ${i===cur?'cur':''} ${x.m?'':'cut'}"><button data-a="open" data-v="s${x.key}" aria-expanded="${open}"><span class="t">${x.m?clock(st):'Cut'}</span><span><b>${H(nameOf(x))}</b>${d?tag(d.sk)+(x.swapped?' <span class="soft sm">Swapped in</span>':''):''}${note?`<span class="fix">${X(note)}</span>`:''}</span><span class="t">${x.m} min</span></button>${body}</div>`;
}

// ---------- timers ----------
let ac;
const running=id=>ui.t&&ui.t.id===id&&ui.t.end;
const left=(id,full)=>!ui.t||ui.t.id!==id?full:ui.t.end?Math.max(0,Math.ceil((ui.t.end-Date.now())/1000)):ui.t.left;
const full=()=>ui.tab==='game'?T.gmin*60:(R=>R.length?R[at(R,P())].m*60:0)(rowsFor(ui.k,P()));
const tid=()=>ui.tab==='game'?gk():pk();
function beep(){try{for(let i=0;i<3;i++){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.35,ac.currentTime+i*.35);g.gain.linearRampToValueAtTime(0,ac.currentTime+i*.35+.25);o.start(ac.currentTime+i*.35);o.stop(ac.currentTime+i*.35+.26)}}catch(e){}try{navigator.vibrate?.([300,150,300])}catch(e){}}
setInterval(()=>{
 const t=ui.t;if(t&&t.end&&!t.rang&&Date.now()>=t.end){t.rang=1;keep();beep();toast(t.id[0]==='g'?'Period over. Tap Next period.':'Time’s up. Tap Next.')}
 const el=$('#clock');if(el){const v=mm(left(tid(),full()));if(el.textContent!==v)el.textContent=v}
 const b=$('#behind');if(b&&dates()[ui.k]===isoOf(new Date())&&running(pk())){
  const n=new Date(),rows=rowsFor(ui.k,P()),ci=at(rows,P()),st=sum(rows.slice(0,ci).map(x=>x.m)),gone=rows[ci].m-left(pk(),0)/60,late=Math.round(n.getHours()*60+n.getMinutes()-base()-(T.plen-sum(rows.map(x=>x.m)))-st-gone);
  const h=late>=3&&late<=T.plen-10?`<div class="warn"><b>You’re about ${late} minutes behind.</b><p><button class="go" data-a="trim" data-v="${late}">Trim the rest to end at ${clock(T.plen)}</button></p></div>`:'';if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}}
},300);

// ---------- game ----------
const avail=(g,n)=>(g.av[n]&&g.av[n].length===T.periods)?g.av[n]:Array(T.periods).fill(1),avOf=g=>Object.fromEntries(T.kids.map(n=>[n,avail(g,n)]));
function totals(except=-1){const t=Object.fromEntries(T.kids.map(n=>[n,0]));games().forEach((_,i)=>{if(i!==except&&get(gkey(i)).done){const c=tally(luOf(i),T.kids);T.kids.forEach(n=>t[n]+=c[n])}});return t}
const memo={},seed=i=>i*97+13;
const good=L=>L&&L.length===T.periods&&(L.every(x=>x.length<=T.court));
function luOf(i){const g=get(gkey(i));if(good(g.lu))return g.lu;const cap=capG(i),key=[i,cap,T.kids,T.periods,T.court,T.first,JSON.stringify(g.av)].join('|');return memo[key]??=lineups(T.kids,avOf(g),[],0,seed(i),{},cap)}
function redo(g,i,start){g.lu=lineups(T.kids,avOf(g),good(g.lu)?g.lu:luOf(i),start,seed(i)+start,totals(i),capG(i))}
// Anything that changes who plays rebuilds games that haven't started.
function refresh(){games().forEach((_,i)=>{const g=get(gkey(i));if(g.lu&&!g.live&&!g.done){g.lu=null;save(gkey(i))}})}
const jersey=g=>g.ha==='home'?'light':g.ha==='away'?'dark':'';
const SPOTS={3:[[50,78],[24,32],[76,32]],4:[[50,82],[17,54],[83,54],[50,26]],5:[[50,82],[17,60],[83,60],[27,24],[73,24]]};
function game(){
 const all=games(),i=ui.g,g=G(),gm=all[i],N=T.periods,half=Math.ceil(N/2);
 if(T.kids.length<1)return head('Game','Add your players first, and I’ll build your lineups.')+`<main class="w"><p><button class="go" data-a="setup" data-v="1">Add my players</button></p></main>`;
 const L=luOf(i),cur=Math.min(g.cur||0,N-1),on=L[cur],av=avOf(g),c=tally(L,T.kids),out=T.kids.filter(n=>!av[n].slice(cur).some(Boolean)),here=T.kids.filter(n=>av[n][cur]),bench=here.filter(n=>!on.includes(n)),nx=L[cur+1],inn=nx?nx.filter(n=>!on.includes(n)):[],off=nx?on.filter(n=>!nx.includes(n)):[],spots=SPOTS[T.court]||SPOTS[5],warn=[];
 const tooMany=here.length*half>N*T.court;
 if(tooMany)warn.push(`With ${here.length} kids and ${T.court} on the court, there isn’t enough time for everyone to play half. Ask the league how they want you to handle it.`);
 T.kids.forEach(n=>{const a=av[n].filter(Boolean).length;if(a&&c[n]<half&&!tooMany)warn.push(a<half?`${n} can only play ${a} periods today, so half the game isn’t possible. Tell the ref.`:`${n} is under ${half} periods, which breaks the half-game rule.`);if(c[n]===N&&here.length>T.court)warn.push(`${n} is playing the whole game. The league doesn’t allow that.`)});
 if(here.length===T.court)warn.push(`You have exactly ${T.court}, so everyone would play the whole game. The league says no one should. Before tip-off, ask the ref about playing with one fewer or borrowing a player.`);
 if(here.length<T.court)warn.push(`You only have ${here.length}. Ask the ref and the other coach about playing ${here.length} on ${here.length} or borrowing a player.`);
 const cap=capG(i),real=T.caps?orderAt()[T.games.length?i:0]:'',capOut=real&&out.includes(real)&&!c[real],canTrade=capOut&&T.games.length&&orderAt().indexOf(cap,i+1)>i,guard=n=>{for(let p=cur;p>=0;p--)if(g.guard[p]?.[n])return g.guard[p][n];return''};
 return head(T.games.length?`Game ${i+1}${gm.opp?' vs. '+gm.opp:''}`:'Game day',`${H(long(gm.date))}${gm.time?', '+H(nice(gm.time)):''}.${cap?` Captain: <b>${H(cap)}</b>, starts period 1.`:''}${gm.snack?` Snack: <b>${H(gm.snack)}</b>.`:''}${jersey(gm)?` Wear <b>${jersey(gm)}</b>.`:''}`,all.length>1?`<div class="pills" role="group" aria-label="Pick a game">${all.map((x,j)=>press('gsel',j,j===i,(j+1)+': '+short(x.date))).join('')}</div>`:'')+`
 <section class="now"><div class="w"><div class="row"><h2 class="grow" style="margin:0">Period ${cur+1} of ${N}</h2><span>${g.to||0} of 2 time-outs used</span></div>
 <div class="big clock" id="clock">${mm(left(gk(),T.gmin*60))}</div>
 <div class="row"><button data-a="timer" class="grow">${running(gk())?'Pause (time-out)':'Start period'}</button><button class="ghost" data-a="per" data-v="-1" ${cur?'':'disabled'}>Back</button><button class="ghost grow" data-a="per" data-v="1" ${cur<N-1?'':'disabled'}>Next period</button></div></div></section>
 <div class="court"><svg viewBox="0 0 100 80" preserveAspectRatio="none" fill="none" stroke="#fff" stroke-width=".7" opacity=".75" aria-hidden="true"><path d="M2 1H98V79H2ZM33 1V34H67V1M33 34a17 13 0 0 0 34 0M10 1V20C14 62 86 62 90 20V1M36 79a14 11 0 0 1 28 0"/><path d="M44 5H56" stroke-width="1.4"/><ellipse cx="50" cy="8" rx="2.8" ry="2.4" stroke="#ffc52e" stroke-width="1"/></svg>${on.map((n,j)=>`<button data-a="kid" data-v="${H(n)}" style="left:${spots[j][0]}%;top:${spots[j][1]}%">${H(n)}${n===cap?' (C)':''}</button>`).join('')}</div>
 <main class="w"><p><b>Bench:</b> ${bench.map(n=>`<button class="line" data-a="kid" data-v="${H(n)}">${H(n)}</button>`).join(' ')||'Nobody'}</p>
 ${nx?`<p><b>Next period:</b> ${inn.length?`${H(inn.join(', '))} in. ${H(off.join(', '))} out.`:'Same players.'}</p>`:''}
 <p class="soft sm">Tap a name to sub, or if someone gets hurt, shows up late, or the ref sits them.</p>
 ${warn.map(w=>`<div class="warn"><b>${H(w)}</b></div>`).join('')}
 ${capOut?`<div class="warn"><b>${H(real)} is out, so ${H(cap)} is captain and starts period 1.</b>${canTrade?`<p>Trade weeks so ${H(real)} still gets a turn.</p><button class="go" data-a="trade" data-v="${i}:${H(cap)}">Trade weeks with ${H(cap)}</button>`:''}<details><summary>Pick someone else</summary><div class="chips">${here.map(n=>press('fillg',n,n===cap,n)).join('')}</div></details></div>`:''}
 <h2>Who’s out today?</h2><p class="soft sm">Tap a kid who can’t make it. Lineups redo themselves.</p>
 <div class="kids">${T.kids.map(n=>{const o=!av[n].slice(cur).some(Boolean);return`<button data-a="sick" data-v="${H(n)}" aria-pressed="${!o}" class="${o?'out':''}">${H(n)}</button>`}).join('')}</div>
 <h2>All ${N} periods</h2><table class="grid"><thead><tr><th>Player</th>${L.map((_,p)=>`<th class="${p===cur?'cur':''}">${p+1}</th>`).join('')}<th>All</th></tr></thead><tbody>${T.kids.map(n=>`<tr><th>${H(n)}</th>${L.map((x,p)=>`<td class="${x.includes(n)?'in':av[n][p]?'':'na'}">${x.includes(n)?'●':''}</td>`).join('')}<td><b>${c[n]}</b></td></tr>`).join('')}</tbody></table>
 <p class="soft sm">Each period is ${T.gmin} minutes. Everyone needs at least ${half} periods, and nobody plays all ${N}.</p>
 <div class="row"><button class="line" data-a="even">Even out the rest</button><button class="line" data-a="resetg">Start lineups over</button></div>
 <h2>Who guards who</h2><p class="soft sm">Type the other team’s jersey numbers. Each kid keeps their number until you change it.</p>
 ${on.map((n,j)=>`<div class="row" style="margin:6px 0"><label class="grow" for="gn${j}">${H(n)} guards number</label><input id="gn${j}" data-i="guard:${T.kids.indexOf(n)}" value="${H(guard(n))}" inputmode="numeric" maxlength="3" style="width:86px;text-align:center"></div>`).join('')}
 <h2>Time-outs and possession</h2><div class="chips">${press('to',1,0,'Use a time-out')}${press('to',-1,0,'Take one back')}</div>
 <p class="sm">Visitors get the ball first. After that, teams take turns on held balls and at the start of each period.</p><div class="chips">${press('poss','us',g.poss==='us','We get it next')}${press('poss','them',g.poss==='them','They get it next')}</div>
 ${T.caps?'<h2>Captain’s jobs</h2><ul><li>Walk out with you to meet the ref and the other captain.</li><li>Lead the warm-up line.</li><li>Lead the cheer before and after the game.</li><li>Go first in the good-game line.</li></ul>':''}
 <h2>Shout-outs</h2><div class="kids">${T.kids.filter(n=>!out.includes(n)).map(n=>press('gshout',n,(get('shout')[gk()]||[]).includes(n),n)).join('')}</div>
 <h2>My notes</h2><textarea data-i="gnotes" id="gnote" rows="3" aria-label="Game notes" placeholder="What to work on at practice">${H(g.notes)}</textarea>
 <div class="row" style="margin:14px 0"><button class="${g.done?'':'go'} grow" data-a="done">${g.done?'Game is finished. Tap to reopen':'Finish game and save playing time'}</button><button data-a="rules">Rules</button></div></main>`;
}

// ---------- drill library ----------
const SIT={few:'Only 2 to 4 kids',extra:'Extra kids',nohoop:'No hoop',tiny:'Tiny space',hot:'Hot',cold:'Cold',windy:'Windy',wet:'Wet court',dark:'Dark',wild:'Kids are wild',tired:'Kids are tired',upset:'Somebody’s upset',bored:'Kids are bored',calm:'Need calm'};
function drills(){
 const c={n:ui.lk,balls:ui.lb,parent:1,out:false};for(const x of ui.sit)if(COND[x])c[x]=1;
 const moods=ui.sit.filter(x=>!COND[x]),q=ui.q.toLowerCase();
 const list=allDrills().filter(d=>(!ui.sk||d.sk===ui.sk)&&(!q||(d.n+' '+d.st.join(' ')).toLowerCase().includes(q))&&moods.every(x=>(d.t||[]).includes(x))&&(!ui.fav||meta()[d.id]?.r==='love')&&check(d,c).lvl<2)
  .sort((a,b)=>ui.sit.filter(x=>(b.t||[]).includes(x)).length-ui.sit.filter(x=>(a.t||[]).includes(x)).length||a.id-b.id);
 return head('Drills',`${allDrills().length} drills with steps and scripts.`)+`<main class="w"><p><button class="line" data-a="newmine">Add my own drill</button></p>
 <p><input id="q" data-i="q" type="search" placeholder="Search drills" aria-label="Search drills" value="${H(ui.q)}"></p>
 <div class="row">${stepper('lk',ui.lk,'kids')}${stepper('lb',ui.lb,'balls')}</div>
 <div class="chips">${press('sk','',!ui.sk,'All')}${Object.entries(SKILLS).map(([v,t])=>press('sk',v,ui.sk===v,t)).join('')}${press('fav',1,ui.fav,'Loved ones')}</div>
 <details ${ui.sit.length?'open':''}><summary>What’s going on?${ui.sit.length?' ('+ui.sit.length+' picked)':''}</summary><div class="chips">${Object.entries(SIT).map(([v,t])=>press('sit',v,ui.sit.includes(v),t)).join('')}</div></details>
 <p class="soft" id="count">${list.length} drills work.</p><div id="list">${list.map(d=>{const r=check(d,c),o=ui.open==='d'+d.id,m=meta()[d.id]?.r;return`<div class="slot"><button data-a="open" data-v="d${d.id}" aria-expanded="${o}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${X(d.n)}</b>${tag(d.sk)} <span class="soft sm">${d.id>=1000?'Yours':''}${m==='love'?' Loved it':m==='flop'?' Flopped':''}</span>${r.fix.length?`<span class="fix">${X(r.fix.join(' '))}</span>`:''}</span><span class="t">${d.m} min</span></button>${o?`<button class="go" data-a="usein" data-v="${d.id}">Put this in a practice</button>${drillBody(d,r.fix)}`:''}</div>`}).join('')||'<p>Nothing fits all of that. Take one filter off.</p>'}</div></main>`;
}
// ---------- fix it ----------
const FIX=[
 ['The kids are wild',['wild'],['Blow one long whistle and freeze. Wait until it’s quiet. Don’t talk over them.','Get them moving for 2 minutes, then do something calm.'],'“Freeze! Show me your best statue. Good. Let’s get those wiggles out.”'],
 ['They’re tired',['tired'],['Water first. Then do a sitting or slow drill.','Trim the plan and end with something fun.'],'“You’ve worked hard. Get some water, and then we’ll do an easy one.”'],
 ['They’re bored',['bored'],['Turn it into a game against you, or cut the lines in half.','Let the captain pick between two drills.'],'“New game! It’s all of you against me.”'],
 ['Everybody’s bunching up',[],['Freeze them and let them look around.','Give each kid a spot and say it out loud.'],'“Freeze! Are we squished like a bunch of grapes? Spread out so I can see you!”',[72,71,79]],
 ['Somebody’s crying or upset',['upset'],['Get down on their level and ask what happened.','Let them be your helper for a minute, then invite them back in. Don’t force it.'],'“I’m glad you told me. Want to be my assistant coach for a minute?”'],
 ['Somebody’s hurt',[],['Stop the drill. Everyone else takes a knee or gets water.','Check on them and call their parent over.','If they hit their head, they’re done for the day, even if they say they’re fine.','Don’t move them if it’s their neck or back. Call 911 for anything serious.','In a game, tap their name to redo the lineup.'],'“Everybody take a knee and give them some space.”'],
 ['One kid won’t listen',['calm'],['Walk over, use their name, and give one clear direction.','If it keeps up, they sit with you for one minute, then go right back in.'],'“I need you to hold your ball while I talk. Can you do that for me?”'],
 ['Somebody’s hogging the ball',[],['New rule: everyone touches it before a shot.','Praise the next good pass loudly.'],'“Everybody on your team has to touch the ball before you shoot. Find a friend!”',[79,38,78]],
 ['Two kids are fighting over it',['upset','calm'],['Separate them first, then talk.','Put them on the same team next.'],'“We’re on the same team. Take a breath. Now let’s try that again together.”'],
 ['Kids keep missing shots',[],['Move them closer. Closer than you think.','Pick one thing to fix: bent knees or hand in the cookie jar.'],'“Take one big step in. Bend your knees and reach into the cookie jar!”',[42,43,41]],
 ['A kid won’t join in',['upset','calm'],['Give them a job, like handing out balls or counting.','Ask again after one drill.'],'“I need a helper. Can you count for me?”'],
 ['I have extra time',[],['Pick a quick finisher.'],'“We’ve got time for one more!”',[84,83,48,82]],
 ['The other team has our court',['tiny','nohoop'],['Use the sideline. Tap “Tiny space” and “No hoop” in today’s setup and the app will redo the plan.'],'“We’re starting over here today. Grab a ball and find a spot.”'],
 ['Lightning, smoke, or bad weather',[],['If you see lightning or hear thunder, everyone goes inside or into cars right away. Wait 30 minutes after the last thunder.','If you call it off, use the Canceled text on the Team page.'],'“Everybody grab your stuff and walk inside with me.”']
];
const GFIX=[
 ['The other team is double teaming or pressing','Tell the ref politely. The league doesn’t allow zone defense, pressure before half court, or double teaming outside the paint. It’s okay in the paint, or if our dribbler runs into another defender.'],
 ['We’re losing badly','Pick one small goal, like three passes before a shot. Cheer every try.','“Forget the score. I want to see three good passes!”'],
 ['We’re winning by a lot','New goal: everyone passes before we shoot. Let quieter kids bring the ball up.'],
 ['A kid doesn’t want to go in','Sit them by you, tell them who they’re guarding, and try the next period. Lineups can be fixed by tapping their name.'],
 ['The ref sat a kid for rough play','The kid sits one period, and the ref picks the sub. Tap the kid’s name on the Game page to put that in.'],
 ['Parents are coaching from the sideline','“I love the cheering! Please let me do the coaching so the kids only hear one voice.”'],
 ['Nobody remembers who to guard','Line up the five and have each kid point to their player before the period starts.']
];
function fixit(){
 const c=context(P()),used=rowsFor(ui.k,P()).map(r=>r.id);
 return head('Fix it','Something’s going sideways? Tap it.')+`<main class="w"><h2>At practice</h2>
 ${FIX.map((f,i)=>{const o=ui.open==='f'+i;let ds=[];if(o)ds=(f[4]?f[4].map(x=>byId[x]):DRILLS.filter(d=>(d.t||[]).some(t=>f[1].includes(t)))).filter(d=>check(d,c).lvl<2&&!used.includes(d.id)).slice(0,5);
 return`<div class="slot"><button data-a="open" data-v="f${i}" aria-expanded="${o}" style="grid-template-columns:1fr"><b>${H(f[0])}</b></button>${o?`<div class="body"><ul>${f[2].map(x=>`<li>${X(x)}</li>`).join('')}</ul><div class="say"><small>Say this</small>${X(f[3])}</div>${ds.length?'<b>Quick drills that work with today’s group</b>':''}${ds.map(d=>optRow(d,check(d,c),'usefix',d.id,'Use now')).join('')}</div>`:''}</div>`}).join('')}
 <h2>At a game</h2>${GFIX.map((f,i)=>{const o=ui.open==='h'+i;return`<div class="slot"><button data-a="open" data-v="h${i}" aria-expanded="${o}" style="grid-template-columns:1fr"><b>${H(f[0])}</b></button>${o?`<div class="body"><p>${H(f[1])}</p>${f[2]?`<div class="say"><small>Say this</small>${H(f[2])}</div>`:''}</div>`:''}</div>`}).join('')}</main>`;
}
// ---------- setup, one page at a time, and again later from the Team page ----------
const dayRow=()=>`<div class="chips">${DAYS.map((d,i)=>press('pday',i,T.pdays.includes(i),d.slice(0,3))).join('')}</div>`;
function builder(which){
 const L=T[which],room=drillTime();
 return`${L.map((x,i)=>`<div class="item"><div class="row"><b class="grow">${H(x.t==='drill'?lead(byId[x.id]?.n||'Drill removed'):x.t==='own'?x.n:STEPS[x.t].n)}</b><button class="line" data-a="bmove" data-v="${which}:${i}:-1" aria-label="Move up" ${i?'':'disabled'}>↑</button><button class="line" data-a="bmove" data-v="${which}:${i}:1" aria-label="Move down" ${i<L.length-1?'':'disabled'}>↓</button><button class="line" data-a="bdel" data-v="${which}:${i}">Remove</button></div>${stepper('bmin',x.m,'minutes',which+':'+i+':')}</div>`).join('')||'<p>Nothing here yet. Add a step below.</p>'}
 <p><b>${sum(L.map(x=>x.m))} minutes here.</b> That leaves ${Math.max(0,room)} minutes for drills${T.water?`, plus ${T.water} water ${T.water===1?'break':'breaks'}`:''}.</p>${room<8?'<div class="warn"><b>That doesn’t leave much time for drills.</b> Shorten a step or make practice longer.</div>':''}
 <h3>Add a step</h3><div class="chips">${Object.entries(STEPS).map(([t,s])=>press('badd',which+':'+t,0,s.n)).join('')}${press('bdrill',which,0,'A drill')}${press('bown',which,0,'My own step')}</div>`;
}
const DRIVE=[['Make the folder',['On a computer, go to drive.google.com and sign in.','Click New at the top left, then New folder.','Name it something like “Comets Basketball” and click Create.']],['Make the snack sign-up',['Open the folder. Click New, then Google Sheets.','Make four columns: Game date, Snack family, What you’re bringing, Captain.','Put each game on its own row.']],['Share the sign-up sheet so parents can type in it',['Open the sheet and click Share.','Under General access, change Restricted to Anyone with the link.','Change Viewer to Editor so parents can add their names.','Click Copy link, then Done. Paste the link below.']],['Share the folder so parents can only look',['Go back to the folder and click Share.','Under General access, pick Anyone with the link, and leave it on Viewer.','Click Copy link, then Done.']]];
const GENIUS=[['Make the sign-up',['Go to signupgenius.com. Make a free account or log in, and verify your email if it asks.','Click Create a Sign Up.','Give it a title like “Comets snack sign-up.”','Add each game date, with one slot called Snack.','Look it over and publish it.']],['Send it to parents',['Open the Share tab and copy your link.','Paste the link below, so it shows up in your parent texts.','Parents don’t need an account to sign up.']]];
const steps=l=>l.map(([h,s])=>`<h3 style="margin-top:14px">${h}</h3><ol>${s.map(x=>`<li>${x}</li>`).join('')}</ol>`).join('');
const PAGES=[
 ['Your team',()=>`${field('team','Team name','Comets')}${field('coach','Your name, the way kids say it','Coach Sam')}${field('helpers','Other coaches, if any','Coach Lee')}
  <p><b>Team color</b></p><div class="chips">${Object.entries(COLORS).map(([k,[n,c]])=>`<button data-a="color" data-v="${k}" aria-pressed="${T.color===k}" style="background:${c};color:#fff;${T.color===k?'outline:3px solid var(--gold);outline-offset:2px':''}">${n}</button>`).join('')}</div>
  ${field('cheer','Team cheer, if you have one',`1, 2, 3, ${(T.team||'Comets').toUpperCase()}!`)}`],
 ['Your players',()=>`<p>First names only. If two kids share a name, add a last initial.</p><label for="kid">Add a player, or paste a whole list</label><div class="row"><input id="kid" class="grow" style="width:auto" autocomplete="off" placeholder="Ava, Ben, Cora"><button class="go" data-a="addkid">Add</button></div>
  <div class="chips">${T.kids.map((n,i)=>`<button data-a="delkid" data-v="${i}" aria-label="Remove ${H(n)}">${H(n)} ✕</button>`).join('')||'<span class="soft">No players yet.</span>'}</div><p class="soft">${T.kids.length} ${T.kids.length===1?'player':'players'}. Tap a name to remove it.</p>`],
 ['Practice days',()=>`<p><b>Which days?</b></p>${dayRow()}<div class="row"><div class="grow">${field('pstart','First practice','','date')}</div><div class="grow">${field('ptime','Start time','','time')}</div></div>
  <p><b>How long?</b></p><div class="chips">${[45,60,75,90].map(m=>press('tset','plen:'+m,T.plen===m,m+' min')).join('')}</div>${stepper('tstep',T.pcount,'practices','pcount:')}${stepper('tstep',T.water,'water breaks','water:')}
  <p><b>Where?</b></p><div class="chips">${[['gym','Always inside'],['out','Always outside'],['gymfirst','Switches, inside first'],['outfirst','Switches, outside first']].map(([v,t])=>press('tset','place:'+v,T.place===v,t)).join('')}</div>${field('where','Practice place','YMCA gym')}
  <label for="skip">Any dates off?</label><div class="row"><input id="skip" type="date" class="grow" style="width:auto"><button data-a="addskip">Add</button></div><div class="chips">${T.skip.map((d,i)=>`<button data-a="delskip" data-v="${i}">${short(d)} ✕</button>`).join('')}</div>
  ${practiceDates().length?`<p><b>Your practices:</b> ${practiceDates().map(short).join(', ')}</p>`:'<p class="soft">Pick your days and first practice to see your dates.</p>'}`],
 ['Games',()=>`<p>No schedule yet? Skip this and come back.</p><div class="row"><div class="grow"><label for="g1">First game</label><input id="g1" type="date"></div><div style="width:110px"><label for="gn">How many</label><input id="gn" type="number" min="1" max="20" value="8" inputmode="numeric"></div></div><p><button class="go" data-a="weekly">Fill in weekly games</button> <button data-a="addgame">Add one game</button></p>
  ${T.games.length?gameList():''}
  <details><summary>Game rules (set for YMCA 1st and 2nd grade)</summary>${stepper('tstep',T.periods,'periods','periods:')}${stepper('tstep',T.gmin,'minutes each','gmin:')}<div class="chips">${[3,4,5].map(n=>press('tset','court:'+n,T.court===n,n+' on the court')).join('')}</div></details>
  <details><summary>Who plays extra when it can’t be even?</summary><p>If nobody is picked, it goes to whoever has played the least this season.</p><div class="chips">${T.kids.map(n=>press('first',n,T.first.includes(n),n)).join('')}</div></details>`],
 ['Captains',()=>`<p>Each kid is captain for one game and the practice before it. If a captain is out, the next kid steps in.</p><div class="chips">${press('tset','caps:true',T.caps,'Use captains')}${press('tset','caps:false',!T.caps,'No captains')}</div>
  ${T.caps&&T.kids.length?`<p><button class="go" data-a="draw">Draw a random order</button></p>${T.order.map((n,i)=>`<div class="row item"><b class="grow">${i+1}. ${H(n)}</b><button class="line" data-a="omove" data-v="${i}:-1" aria-label="Move ${H(n)} up" ${i?'':'disabled'}>↑</button><button class="line" data-a="omove" data-v="${i}:1" aria-label="Move ${H(n)} down" ${i<T.order.length-1?'':'disabled'}>↓</button></div>`).join('')}`:''}`],
 ['Balls and gear',()=>`${stepper('tstep',T.balls,'balls at a usual practice','balls:')}<p class="soft">Your drills are picked to work with this many. You can change it on any practice day.</p><p><b>Do kids bring their own ball?</b></p><div class="chips">${press('tset','own:true',T.own,'Yes')}${press('tset','own:false',!T.own,'No')}</div><p><b>Do you usually have a helper at practice?</b></p><div class="chips">${press('tset','parent:true',T.parent,'Yes')}${press('tset','parent:false',!T.parent,'No')}</div>${field('bring','What should kids bring?','water and court shoes')}<p class="soft">You’ll also want cones, a whistle, and a small first aid kit.</p>`],
 ['Create your warm-up',()=>`<p>This is how every practice starts. Kids do best when it’s the same each time.</p>${builder('warm')}`],
 ['Create your ending',()=>`<p>This is how every practice ends.</p>${builder('close')}`],
 ['Snack sign-up',()=>`<p>Pick whichever is easier for you. You only need one.</p><details><summary>Google Drive folder and sign-up sheet</summary>${steps(DRIVE)}<p class="soft">Anyone with these links can open them. Use first names only, and keep phone numbers and allergies out.</p></details><details><summary>SignUpGenius</summary>${steps(GENIUS)}</details>${field('link','Paste your sign-up link here','https://','url')}<p class="soft">It gets added to your parent texts. When a family signs up, type their name into that game on the Team page.</p>`],
 ['Rules and notes',()=>`<p><b>Team rules</b></p>${T.rules.map((r,i)=>`<div class="row" style="margin:8px 0"><input class="grow" style="width:auto" id="r${i}" data-i="rule:${i}" value="${H(r)}" aria-label="Rule ${i+1}"><button class="line" data-a="delrule" data-v="${i}">Remove</button></div>`).join('')}<p><button data-a="addrule">Add a rule</button></p><label for="tnotes">Anything else you want to keep handy</label><textarea id="tnotes" rows="5" data-i="t:notes" placeholder="League contact, parent helpers, parking">${H(T.notes)}</textarea><p class="soft">Please don’t keep medical details in here. Ask parents to tell you those directly.</p>`]
];
const gameList=()=>games().map((g,i)=>`<div class="item"><div class="row"><h3 class="grow">Game ${i+1}</h3><button class="line" data-a="delgame" data-v="${g.id}">Remove</button></div><div class="row"><div class="grow"><label for="gd-${g.id}">Date</label><input type="date" id="gd-${g.id}" data-i="g:${g.id}:date" value="${H(g.date)}"></div><div class="grow"><label for="gt-${g.id}">Time</label><input type="time" id="gt-${g.id}" data-i="g:${g.id}:time" value="${H(g.time)}"></div></div><details><summary>Opponent, home or away, place, snack</summary><label for="go-${g.id}">Playing</label><input id="go-${g.id}" data-i="g:${g.id}:opp" value="${H(g.opp)}"><label for="gh-${g.id}">We are</label><select id="gh-${g.id}" data-i="g:${g.id}:ha"><option value="">Not sure yet</option><option value="home" ${g.ha==='home'?'selected':''}>Home, light jerseys</option><option value="away" ${g.ha==='away'?'selected':''}>Away, dark jerseys</option></select><label for="gl-${g.id}">Where</label><input id="gl-${g.id}" data-i="g:${g.id}:loc" value="${H(g.loc)}"><label for="gs-${g.id}">Snack family</label><input id="gs-${g.id}" data-i="g:${g.id}:snack" value="${H(g.snack)}"></details></div>`).join('');
function setup(){
 const i=ui.step,[t,b]=PAGES[i];
 return`<header><div class="w"><div class="row">${mark()}<h1>${H(t)}</h1></div><p>Step ${i+1} of ${PAGES.length}. You can change any of this later.</p><div class="bar" aria-hidden="true">${PAGES.map((_,j)=>`<i style="--m:1" class="${j===i?'on':j<i?'past':''}"></i>`).join('')}</div></div></header><main class="w form">${b()}<div class="row" style="margin:26px 0">${i?'<button data-a="snav" data-v="-1">Back</button>':''}<button class="go grow" data-a="snav" data-v="1">${i<PAGES.length-1?'Next':'Finish'}</button></div>${i<PAGES.length-1&&T.kids.length?'<button class="line" data-a="finish">Finish later and go to my app</button>':''}</main>`;
}
function hello(){
 return`<header class="hero"><div class="w">${mark()}<h1>Little Hoops Coach</h1><p>Practices, fair lineups, and quick fixes for 1st and 2nd grade YMCA basketball. No coaching experience needed.</p><div class="row"><button class="go" data-a="begin">Set up my team</button><button data-a="sample">Look around first</button></div></div></header>
 <main class="w"><h2>What it does</h2><ul class="big-list"><li><b>Builds your practices.</b> ${DRILLS.length} drills with steps and what to say to the kids.</li><li><b>Fixes them on the spot.</b> Kids absent, two balls, no hoop, rain, running late.</li><li><b>Makes fair lineups.</b> Equal time, and they redo themselves when someone’s sick or hurt.</li><li><b>Writes your parent texts.</b></li></ul>
 <h2>Your team stays with you</h2><p>There’s no account. What you type is saved in this browser on this device. Nobody else can see it, including whoever sent you this link.</p><p>Already set up on another device? <button data-a="restore">Use my backup</button></p></main>`;
}

// ---------- team page ----------
const RULES=[['Time','8 periods, 4 minutes each. Subs go in after each period. The clock only stops for time-outs or injuries. 2 time-outs a game.'],['Defense','Guard one player and stay within arm’s length. No zone. No guarding until the other player has both feet over half court.'],['Double teaming','Only in the paint, or if the dribbler runs into another defender.'],['No clearing out','Don’t send everyone to one side so one kid can go one-on-one.'],['8 seconds','Get the ball over half court in 8 seconds or the other team gets it.'],['Playing time','Everyone plays at least half. Nobody plays the whole game. Breaking this could mean a forfeit.'],['Inbound passes','Nobody guards the pass. You can’t catch it in the key. Throwing it straight to the other team is a turnover.'],['Possession','Visitors start with the ball. After that, teams take turns on held balls and at the start of each period.'],['Fouls','Not counted for 1st and 2nd grade. A rough player sits a period, and the ref picks the sub.'],['Free throws','None for 1st and 2nd grade.'],['Hoop and ball','8.5 to 9 foot hoop, size 27.5 ball.'],['Jerseys','Home wears light, away wears dark. The second team on the schedule is home.'],['Not covered here?','The ref decides.']];
const rulesHtml=()=>RULES.map(([a,b])=>`<div class="item"><b>${a}</b><br>${H(b)}</div>`).join('');
function message(kind){
 const g=games()[ui.g],k=ui.k,p=P(),d=dates()[k],hi=T.team?`Hi ${T.team} families!`:'Hi families!',sign=coaches()?`\n\n${coaches()}`:'',cap=capP(k),gc=capG(ui.g),time=`${nice(T.ptime)}`,place=T.where?` at ${T.where}`:'',ball=T.own?' and a basketball with your player\'s name on it':'';
 const days=T.pdays.map(x=>DAYS[x]+'s').join(' and ');
 if(kind==='welcome')return`${hi} I'm ${T.coach||'your coach'}, and I'm excited to coach your kids this season.${T.helpers?` ${T.helpers} will be coaching with me.`:''}${days?` We practice ${days} at ${time}${place}${T.pstart?`, starting ${long(T.pstart)}`:''}.`:''}\n\nPlease send your player with ${T.bring||'water'}${ball}.\n\nIf your player will miss a practice or game, please text me as soon as you know. Also let me know privately about any allergies or anything else I should know. See you soon!${sign}`;
 if(kind==='game')return`${hi} Our next game is ${g.date?long(g.date):'coming up'}${g.time?' at '+nice(g.time):''}${g.loc?' at '+g.loc:''}${g.opp?`, and we play ${g.opp}`:''}. Please get there 15 minutes early so we can warm up.${jersey(g)?` We're wearing our ${jersey(g)} jerseys.`:''}${gc?`\n\n${gc} is our captain this week.`:''}${g.snack?`\n\nThank you to ${g.snack} for bringing snack!`:T.link?`\n\nWe still need someone to bring snack. You can sign up here: ${T.link}`:''}\n\nIf your player can't make it, please text me as soon as you know so I can fix the lineup. See you there!${sign}`;
 if(kind==='practice')return`${hi} We have practice ${d?long(d):'this week'} from ${clock(0)} to ${clock(T.plen)}${place}. Please bring ${T.bring||'water'}${ball}.${p.outdoor?' We\'ll be outside, so dress for the weather.':''}${cap?`\n\n${cap} is our captain this week.`:''}\n\nText me if your player can't come. Thanks!${sign}`;
 if(kind==='cancel')return`${hi} I'm sorry for the short notice, but we need to cancel practice${d?' on '+long(d):''}. If your player wants to practice at home, 50 dribbles with each hand would be great.\n\nThanks for understanding. I'll text you about our next one.${sign}`;
 if(kind==='snack')return`${hi} Our snack sign-up is ready. Pick a game that works for you and add your name here: ${T.link||'[paste your link]'}\n\nIf your player has a food allergy, please text me privately so I can let snack families know what to avoid. Thank you!${sign}`;
 return`${hi} I could use one extra set of hands at practice${d?' '+long(d):''}. You don't need to know basketball. You'd mostly be passing and rebounding. If you can help, just text me back. Thank you!${sign}`;
}
const pack=()=>'LHC1.'+btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function unpack(s){const m=String(s).replace(/\s/g,'').match(/LHC1\.([A-Za-z0-9+/=]+)/);if(!m)throw 0;const o=JSON.parse(decodeURIComponent(escape(atob(m[1]))));if(!o.team||!Array.isArray(o.team.kids))throw 0;return o}
const stale=()=>!T.sample&&(!ui.bk||Date.now()-ui.bk>14*864e5);
function team(){
 const t=totals(),sh=get('shout'),cnt=n=>Object.values(sh).filter(x=>Array.isArray(x)&&x.includes(n)).length,past=practiceDates().filter(d=>d<today),att=n=>past.filter(d=>!(get('p:'+d).absent||[]).includes(n)).length,fin=games().filter((_,i)=>get(gkey(i)).done).length;
 const sec=(id,title,body)=>`<div class="slot"><button data-a="open" data-v="m${id}" aria-expanded="${ui.open==='m'+id}" style="grid-template-columns:1fr"><b>${title}</b></button>${ui.open==='m'+id?`<div class="body form">${body()}</div>`:''}</div>`;
 return head(T.team||'My team',H(coaches()||'Add your name in Your team.'))+`<main class="w">
 ${canSave?'':'<div class="warn"><b>This browser isn’t saving.</b> You may be in private browsing. Open the link in a regular window so you don’t lose your team.</div>'}
 ${stale()&&canSave?'<div class="warn"><b>Make a backup.</b> Your team is only saved on this device. A backup lets you get it back or move it to another phone.<p><button class="go" data-a="open" data-v="mbk">Back up my team</button></p></div>':''}
 <h2>This season</h2>
 ${sec('txt','Text the parents',()=>`<div class="chips">${[['welcome','Welcome'],['practice','Practice reminder'],['game','Game reminder'],['snack','Snack sign-up'],['help','Need a helper'],['cancel','Canceled']].map(([v,x])=>press('txt',v,ui.txt===v,x)).join('')}</div><p class="soft sm">Uses the practice and game you last looked at.</p><textarea id="msg" rows="13" aria-label="Message">${H(message(ui.txt))}</textarea><p><button class="go" data-a="copy">Copy text</button></p>`)}
 ${sec('time','Playing time and attendance',()=>`<p class="soft sm">${fin} finished ${fin===1?'game':'games'}. Playing time counts after you tap Finish game.</p><table class="grid"><thead><tr><th>Player</th><th>Periods</th><th>Minutes</th><th>Practices</th></tr></thead><tbody>${T.kids.map(n=>`<tr><th>${H(n)}</th><td>${t[n]}</td><td>${t[n]*T.gmin}</td><td>${att(n)} of ${past.length}</td></tr>`).join('')}</tbody></table>`)}
 ${sec('sh','Shout-outs',()=>`<p>Kids at the top are due for one.</p><table class="grid"><thead><tr><th>Player</th><th>Shout-outs</th></tr></thead><tbody>${[...T.kids].sort((a,b)=>cnt(a)-cnt(b)).map(n=>`<tr><th>${H(n)}</th><td>${cnt(n)}</td></tr>`).join('')}</tbody></table>`)}
 ${T.caps?sec('cap','If a captain is out',()=>`<div class="item"><b>Misses practice only</b><br>The next captain leads practice. The captain still gets the game.</div><div class="item"><b>Misses the game</b><br>The next captain takes it and starts period 1. Tap Trade weeks so nobody loses a turn.</div><div class="item"><b>Leaves in the middle of a game</b><br>That still counts as their turn.</div>`):''}
 ${sec('rules','YMCA rules in plain words',()=>'<p class="soft">Check these against your own league sheet.</p>'+rulesHtml())}
 <h2>My setup</h2>${PAGES.map(([n,b],i)=>sec('p'+i,n,b)).join('')}
 <h2>This app</h2>
 ${sec('bk','Back up or move to another phone',()=>`<p>Your team is saved only in this browser. Copy your backup and send it to yourself in a text or email.</p><p><button class="go" data-a="backup">Copy my backup</button>${top?' <button data-a="file">Save it as a file</button>':''}</p><h3>Use a backup</h3><p>This replaces what’s here now.</p><textarea id="rst" rows="4" aria-label="Paste your backup" placeholder="Paste your backup here"></textarea><p><button data-a="dorestore">Use this backup</button></p>`)}
 ${top?sec('home','Put it on your Home Screen',()=>'<p>It opens like a regular app, even with bad signal.</p><p><b>iPhone:</b> Open this page in Safari, tap Share, then Add to Home Screen. Do this before you set up your team. If you already set it up, back it up first, then paste the backup into the new one.</p><p><b>Android:</b> Open it in Chrome, tap the three dots, then Add to Home screen.</p>'):''}
 ${sec('del','Start over',()=>'<p>This erases your team from this device. It can’t be undone unless you have a backup.</p><label for="sure">Type ERASE to confirm</label><input id="sure" autocomplete="off"><p><button data-a="erase">Erase my team</button></p>')}</main>`;
}

// ---------- pop-ups ----------
const dlg=$('#dlg');let dv=null;
function show(view){dv=view;const[t,b]=view(),y=dlg.scrollTop;dlg.innerHTML=`<div class="top"><h3 class="grow">${H(t)}</h3><button data-a="close">Close</button></div><div class="in form">${b}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=y}
const hide=()=>{dv=null;if(dlg.open)dlg.close()};
dlg.addEventListener('click',e=>{if(e.target===dlg)hide()});dlg.addEventListener('close',()=>dv=null);
const whoV=()=>{const p=P(),n=context(p).n;return['Who and what do you have?',`<p><b>Tap anyone who’s absent.</b></p><div class="kids">${T.kids.map(x=>`<button data-a="abs" data-v="${H(x)}" aria-pressed="${!p.absent.includes(x)}" class="${p.absent.includes(x)?'out':''}">${H(x)}</button>`).join('')}</div>
 ${stepper('balls',p.balls,'balls')}<div class="chips">${[...new Set([2,4,6,n])].map(x=>press('ballset',x,p.balls===x,x===n?'One for every kid':String(x))).join('')}</div>${stepper('extra',p.extra,'extra kids or siblings')}
 <div class="chips">${press('court',0,!p.outdoor,'Inside')}${press('court',1,p.outdoor,'Outside')}${press('parent',1,p.parent,'Someone is helping')}</div>
 <p><b>Anything else going on?</b></p><div class="chips">${Object.entries(COND).map(([v,t])=>press('cond',v,p.cond[v],t)).join('')}</div>
 <button class="go wide" data-a="checkplan">Done. Check my plan</button>`]};
const impV=()=>{const p=P(),im=impacts(ui.k,p,meta()),c=context(p);
 if(!im.length)return['You’re all set',`<p>Everything in today’s plan works with ${c.n} kids and ${c.balls} balls.</p><button class="go wide" data-a="close">Back to practice</button>`];
 return[`${im.length} ${im.length===1?'drill is':'drills are'} affected`,`<button class="go wide" data-a="acceptall">Use all of the first picks</button>
 ${im.map(x=>`<div class="item"><h3>${X(x.d.n)}</h3><p>${x.kind==='back'?`This works again now: ${X(x.to.n)}, your original drill.`:H(x.res.why.join(' '))}</p>
 ${x.kind==='tweak'?`<p class="fix">Keep it, but change this: ${X(x.res.fix.join(' '))}</p>`:x.to?`<p>${x.kind==='back'?'Put back':'First pick'}: <b>${X(x.to.n)}</b> ${tag(x.to.sk)} ${x.kind==='swap'&&check(x.to,c).fix.length?`<span class="fix">${X(check(x.to,c).fix.join(' '))}</span>`:''}</p>`:'<p>Nothing else fits. Cut this and give the time to the next part.</p>'}
 <div class="row"><button class="go" data-a="accept" data-v="${x.key}">${x.kind==='tweak'?'Keep it with that change':x.kind==='back'?'Put it back':x.to?'Swap it in':'Cut it'}</button><button data-a="swap" data-v="${x.key}">Pick a different drill</button>${x.kind==='back'?`<button data-a="stay" data-v="${x.key}">Leave it as is</button>`:''}</div></div>`).join('')}`]};
const swapV=key=>()=>{const p=P(),rows=rowsFor(ui.k,p),r=rows.find(x=>x.key===key),o=byId[r.orig]||byId[r.id],c=context(p),op=options(o,r.m0,c,rows.filter(x=>x.id).map(x=>x.id),meta()),same=op.filter(x=>x.same),oth=op.filter(x=>!x.same),wide=op.some(x=>Math.abs(x.d.m-r.m0)>2);
 return[`Swap ${lead(byId[r.id].n)}`,`<p>${wide?'Nothing within 2 minutes fits today, so these are the closest.':`These are all within 2 minutes of the ${r.m0} you planned.`} It runs for ${r.m||r.m0} minutes, so you still end on time.</p><h3>More ${SKILLS[o.sk].toLowerCase()}</h3>${same.map(x=>optRow(x.d,x.r,'pick',key+':'+x.d.id,'Use')).join('')||'<p>No other drills like this fit today.</p>'}<h3 style="margin-top:20px">Different skills</h3>${oth.map(x=>optRow(x.d,x.r,'pick',key+':'+x.d.id,'Use')).join('')||'<p>Nothing else fits.</p>'}`]};
const lateV=()=>['Running late?',`<p>How many minutes do you need to make up? I’ll trim what’s left so you still end at ${clock(T.plen)}. Water breaks and your ending are the last to go.</p><div class="chips">${[5,8,10,15,20,25].map(m=>press('trim',m,0,m+' min')).join('')}</div>${P().trim?'<button data-a="untrim">Put all the time back</button>':''}`];
const kidV=n=>()=>{const g=G(),cur=g.cur||0,L=luOf(ui.g),av=avOf(g),on=L[cur].includes(n),others=T.kids.filter(x=>av[x][cur]&&L[cur].includes(x)!==on),e=T.kids.indexOf(n),v=(a,b)=>T.kids.indexOf(a)+':'+T.kids.indexOf(b);
 if(!av[n].slice(cur).some(Boolean)||!av[n][cur])return[n,`<p>${H(n)} is out right now.</p><button class="go" data-a="back" data-v="${H(n)}">${H(n)} is here. Add to the periods left</button>`];
 return[n,`<h3>${on?'Sub out this period for':'Put in this period for'}</h3><div class="chips">${others.map(x=>press('sub',on?v(n,x):v(x,n),0,x)).join('')||'Nobody is available to trade.'}</div>
 ${on&&others.length?`<h3 style="margin-top:16px">Ref sat ${H(n)} for rough play</h3><p class="sm">The ref picks who goes in.</p><div class="chips">${others.map(x=>press('sub',v(n,x),0,x+' goes in')).join('')}</div>`:''}
 <h3 style="margin-top:16px">Hurt, sick, or leaving</h3><button data-a="sick" data-v="${H(n)}">${H(n)} is out for the rest</button>
 ${g.live&&on?'':`<h3 style="margin-top:16px">Running late</h3><div class="chips">${[1,2,3,4].map(x=>x+cur).filter(x=>x<T.periods).map(x=>press('lateto',e+':'+x,0,'Here by period '+(x+1))).join('')}</div>`}`]};
const useV=id=>()=>{const d=byId[id],rows=rowsFor(ui.k,P()).filter(r=>r.id);return[`Use ${lead(d.n)}`,`<p>Which part of the ${short(dates()[ui.k])} practice should it replace?</p>${rows.sort((a,b)=>(Math.abs(a.m0-d.m)>2)-(Math.abs(b.m0-d.m)>2)).map(r=>`<div class="opt" style="--c:var(--${byId[r.id].sk})"><i></i><span><b>${X(byId[r.id].n)}</b><br><span class="soft sm">${r.m0} min${Math.abs(r.m0-d.m)>2?`. This drill usually takes ${d.m}`:''}</span></span><button class="go" data-a="pick" data-v="${r.key}:${id}">Replace</button></div>`).join('')}`]};
let bsk='warm';
const bdrillV=w=>()=>['Add a drill',`<div class="chips">${Object.entries(SKILLS).map(([v,t])=>press('bsk',v,bsk===v,t)).join('')}</div>${allDrills().filter(d=>d.sk===bsk).map(d=>optRow(d,check(d,usual()),'bput',w+':'+d.id,'Add')).join('')||'<p>None yet.</p>'}`];
const bownV=w=>()=>['Add your own step',`<label for="on">What is it?</label><input id="on" placeholder="Stretch circle"><label for="om">Minutes</label><input id="om" type="number" min="1" max="30" value="2" inputmode="numeric"><label for="os">What you’ll say, if you want a script</label><textarea id="os" rows="3"></textarea><button class="go wide" data-a="bputown" data-v="${w}">Add it</button>`];
const mineV=id=>()=>{const d=byId[id]||{n:'',sk:'drib',m:5,b:1,h:0,st:[],say:''};return[id?'Edit my drill':'Add my own drill',`<label for="mn">Name</label><input id="mn" value="${H(d.n)}"><div class="row"><div class="grow"><label for="ms">Skill</label><select id="ms">${Object.entries(SKILLS).map(([v,t])=>`<option value="${v}" ${d.sk===v?'selected':''}>${t}</option>`).join('')}</select></div><div style="width:110px"><label for="mm">Minutes</label><input id="mm" type="number" min="1" max="30" value="${d.m}" inputmode="numeric"></div></div><label for="mb">Balls needed</label><select id="mb">${[[0,'None'],[1,'One for the group'],['p','One for every two kids'],['e','One for every kid']].map(([v,t])=>`<option value="${v}" ${String(d.b)===String(v)?'selected':''}>${t}</option>`).join('')}</select><label for="mh">Hoop</label><select id="mh"><option value="0">Doesn’t need a hoop</option><option value="1" ${d.h?'selected':''}>Needs a hoop</option></select><label for="mt">Steps, one per line</label><textarea id="mt" rows="5">${H(d.st.join('\n'))}</textarea><label for="my">What you’ll say to the kids</label><textarea id="my" rows="3">${H(d.say)}</textarea><button class="go wide" data-a="putmine" data-v="${id||''}">Save drill</button>`]};
const restoreV=()=>['Use my backup','<p>Paste the backup you copied from your other device. It starts with LHC1.</p><textarea id="rst" rows="5" aria-label="Paste your backup"></textarea><button class="go wide" data-a="dorestore">Use this backup</button>'];

// ---------- taps ----------
const mid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const edit=(fn,msg)=>change('team',fn,msg);
const setSwap=(p,key,id,auto)=>{const r=rowsFor(ui.k,p).find(x=>x.key===key);if(id===r.orig)delete p.swap[key];else p.swap[key]={id,auto};p.ack[key]=id+check(byId[id],context(p)).fix.join('|')};
function acceptOne(p,x){if(x.kind==='tweak')p.ack[x.key]=x.d.id+x.sig;else if(x.to)setSwap(p,x.key,x.to.id,x.kind==='swap');else{p.trim={...(p.trim||{}),[x.key]:0};const rows=rowsFor(ui.k,p),g=rows.find(r=>r.m&&r.key!==x.key&&r.part==='mid'&&r.id)||rows.find(r=>r.m);if(g)p.trim[g.key]=g.m+x.min}}
function startClock(on){const id=tid(),l=left(id,full());ui.t=on?{id,end:Date.now()+(l||full())*1000,left:l}:{id,end:0,left:l};keep()}
async function clip(text,ok){try{await navigator.clipboard.writeText(text);toast(ok);return true}catch(e){return false}}
const nameAt=i=>T.kids[+i],clampOf={pcount:[1,40],water:[0,4],periods:[2,8],gmin:[2,12],balls:[0,20]};
const sampleTeam=()=>{const s=plus(today,(9-new Date().getDay())%7||7);return{...DEFAULTS(),done:true,sample:true,team:'Comets',coach:'Coach Sam',helpers:'Coach Lee',color:'purple',kids:['Ava','Ben','Cora','Dev','Eli','Finn','Gia','Hugo'],pdays:[2],pstart:s,pcount:8,place:'gymfirst',where:'the YMCA',balls:6,games:Array.from({length:8},(_,i)=>({id:'s'+i,date:plus(s,4+7*i),time:'09:00',opp:['Rockets','Tigers','Sharks','Eagles'][i%4],ha:i%2?'home':'away',loc:'',snack:''}))}};
const wipe=()=>{try{Object.keys(localStorage).filter(k=>k.startsWith(LS)).forEach(k=>localStorage.removeItem(k))}catch(e){}S={};ui={tab:'',k:-1,g:-1,open:'',q:'',sk:'',sit:[],lk:0,lb:0,txt:'welcome',t:null,step:0}};
const A={
 undo(){const u=undo;undo=null;$('#toast').hidden=true;u&&u()},close:hide,
 begin(){wipe();loadTeam();ui.tab='setup';ui.step=0;save('team');keep();render();scrollTo(0,0)},own(){A.begin()},
 sample(){wipe();S.team=sampleTeam();loadTeam();save('team');ui.tab='practice';aim(true);keep();render();scrollTo(0,0)},
 restore(){show(restoreV)},
 snav(v){ui.step+= +v;if(ui.step>=PAGES.length)return A.finish();keep();render();scrollTo(0,0)},
 finish(){S.team.done=true;save('team');ui.tab=ui.step>=PAGES.length?'team':'practice';ui.step=0;ui.open='';aim(true);keep();render();scrollTo(0,0);toast('You’re set up.')},
 setup(v){ui.tab='team';ui.open='mp'+v;keep();render();$(`[data-v="mp${v}"]`)?.scrollIntoView()},
 tab(v){ui.tab=v;ui.open='';keep();render();scrollTo(0,0)},open(v){ui.open=ui.open===v?'':v;keep();render();if(v==='mbk')$('[data-v=mbk][aria-expanded]')?.scrollIntoView()},
 color(v){edit(t=>t.color=v)},
 tset(v){const i=v.indexOf(':'),k=v.slice(0,i),x=v.slice(i+1);edit(t=>t[k]=x==='true'?true:x==='false'?false:/^\d+$/.test(x)?+x:x);refresh();render()},
 tstep(v){const[k,n]=v.split(':'),[a,b]=clampOf[k];edit(t=>t[k]=Math.min(b,Math.max(a,t[k]+ +n)));if(k==='periods')refresh();render()},
 pday(v){edit(t=>t.pdays=t.pdays.includes(+v)?t.pdays.filter(x=>x!==+v):[...t.pdays,+v].sort())},
 addskip(){const v=$('#skip').value;if(v)edit(t=>{if(!t.skip.includes(v))t.skip=[...t.skip,v].sort()})},delskip(v){edit(t=>t.skip.splice(+v,1))},
 addkid(){const add=$('#kid').value.split(/[,\n;]+/).map(x=>x.trim().slice(0,14)).filter(Boolean);let dup='';edit(t=>{for(const n of add){if(t.kids.some(k=>k.toLowerCase()===n.toLowerCase()))dup=n;else if(t.kids.length<15)t.kids.push(n)}});refresh();render();$('#kid')?.focus();if(dup)toast(`${dup} is already on the list. Add a last initial.`)},
 delkid(v){const n=T.kids[+v];edit(t=>{t.kids.splice(+v,1);t.first=t.first.filter(x=>x!==n)},`${n} removed.`);refresh();render()},
 weekly(){const d=$('#g1').value,n=Math.min(20,Math.max(1,+$('#gn').value||8));if(!d){toast('Pick the date of your first game.');return}edit(t=>{const have=new Set(t.games.map(g=>g.date));for(let i=0;i<n;i++){const x=plus(d,7*i);if(!have.has(x))t.games.push({id:mid()+i,date:x,time:'',opp:'',ha:'',loc:'',snack:''})}},'Games added. Change any that are different.')},
 addgame(){edit(t=>{const l=games().at(-1);t.games.push({id:mid(),date:l&&l.date?plus(l.date,7):today,time:'',opp:'',ha:'',loc:'',snack:''})})},
 delgame(v){edit(t=>t.games=t.games.filter(g=>g.id!==v),'Game removed.');aim();render()},
 first(v){edit(t=>t.first=t.first.includes(v)?t.first.filter(x=>x!==v):[...t.first,v]);refresh();render()},
 draw(){const o=[...T.kids];for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}S.caps={};save('caps');edit(t=>t.order=o,'New order drawn.');refresh();render()},
 omove(v){const[i,d]=v.split(':').map(Number);edit(t=>{[t.order[i],t.order[i+d]]=[t.order[i+d],t.order[i]]});refresh();render()},
 badd(v){const[w,t]=v.split(':');edit(x=>x[w].push({t,m:STEPS[t].m}))},bdel(v){const[w,i]=v.split(':');edit(x=>x[w].splice(+i,1),'Step removed.')},
 bmove(v){const[w,i,d]=v.split(':');edit(x=>{const a=x[w],j=+i+ +d;[a[+i],a[j]]=[a[j],a[+i]]})},bmin(v){const[w,i,d]=v.split(':');edit(x=>x[w][+i].m=Math.min(30,Math.max(1,x[w][+i].m+ +d)))},
 bdrill(v){show(bdrillV(v))},bsk(v){bsk=v;show(dv)},bput(v){const[w,id]=v.split(':');hide();edit(x=>x[w].push({t:'drill',id:+id,m:byId[id].m}))},
 bown(v){show(bownV(v))},bputown(w){const n=$('#on').value.trim(),m=Math.min(30,Math.max(1,+$('#om').value||2)),say=$('#os').value.trim();if(!n){toast('Give it a name.');return}hide();edit(x=>x[w].push({t:'own',n,m,say}))},
 addrule(){edit(t=>t.rules.push(''));$('#r'+(T.rules.length-1))?.focus()},delrule(v){edit(t=>t.rules.splice(+v,1))},
 newmine(){show(mineV(0))},editmine(v){show(mineV(+v))},delmine(v){edit(t=>t.mine=t.mine.filter(d=>d.id!==+v),'Drill deleted.')},
 putmine(v){const n=$('#mn').value.trim(),st=$('#mt').value.split('\n').map(x=>x.trim()).filter(Boolean);if(!n||!st.length){toast('Add a name and at least one step.');return}
  const b=$('#mb').value,d={id:v?+v:Math.max(999,...T.mine.map(x=>x.id))+1,n,sk:$('#ms').value,m:Math.min(30,Math.max(1,+$('#mm').value||5)),k:1,kx:15,b:/\d/.test(b)?+b:b,bs:b==='0'?0:1,h:+$('#mh').value,sp:'s',i:1,f:'',mat:'',ex:'',st,say:$('#my').value.trim()};hide();edit(t=>t.mine=t.mine.filter(x=>x.id!==d.id).concat(d),'Drill saved.')},
 week(v){ui.k=+v;ui.open='';keep();render()},gsel(v){ui.g=+v;keep();render()},
 timer(){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}const on=!running(tid())||left(tid(),0)===0;startClock(on);if(ui.tab==='game'&&!G().live)change(gk(),g=>{g.lu=copyOf(luOf(ui.g));g.live=true});else render()},
 go(v){const rows=rowsFor(ui.k,P());let i=at(rows,P())+ +v;while(rows[i]&&!rows[i].m)i+=+v;if(rows[i])A.jump(i,1)},
 jump(i,soft){const was=running(pk()),key=rowsFor(ui.k,P())[i].key;change(pk(),p=>p.cur=+i);ui.t=null;if(was||!soft)startClock(true);ui.open='s'+key;keep();render();if(!soft)scrollTo(0,0)},
 who(){show(whoV)},impacts(){show(impV)},late(){show(lateV)},rules(){show(()=>['YMCA rules',rulesHtml()])},
 abs(v){change(pk(),p=>p.absent=p.absent.includes(v)?p.absent.filter(x=>x!==v):[...p.absent,v])},
 ballset(v){change(pk(),p=>p.balls=+v)},balls(v){change(pk(),p=>p.balls=Math.min(20,Math.max(0,p.balls+ +v)))},extra(v){change(pk(),p=>p.extra=Math.min(8,Math.max(0,p.extra+ +v)))},
 court(v){change(pk(),p=>p.outdoor=v==='1')},parent(){change(pk(),p=>p.parent=p.parent?0:1)},cond(v){change(pk(),p=>p.cond[v]?delete p.cond[v]:p.cond[v]=1)},
 checkplan(){if(context(P()).n<1){toast('Nobody’s here! Add a kid to check the plan.');return}show(impV)},
 accept(v){const x=impacts(ui.k,P(),meta()).find(y=>y.key===v);if(x)change(pk(),p=>acceptOne(p,x),'Fixed.')},
 acceptall(){change(pk(),p=>{for(const x of impacts(ui.k,p,meta()))acceptOne(p,x)},'Your plan is updated.');hide()},
 stay(v){change(pk(),p=>p.swap[v].auto=false)},swap(v){show(swapV(v))},
 pick(v){const[key,id]=v.split(':'),from=dlg.dataset.from==='imp';change(pk(),p=>setSwap(p,key,+id,false),lead(byId[id].n)+' is in.');if(from&&impacts(ui.k,P(),meta()).length)show(impV);else hide();dlg.dataset.from=''},
 unswap(v){change(pk(),p=>{delete p.swap[v];delete p.ack[v]},'Original drill is back.')},usein(v){show(useV(+v))},
 usefix(v){const rows=rowsFor(ui.k,P()),cur=at(rows,P());let i=rows.findIndex((r,j)=>j>=cur&&r.id&&r.m);if(i<0)i=rows.findIndex(r=>r.id);if(i<0)return;const old=lead(byId[rows[i].id].n);change(pk(),p=>setSwap(p,rows[i].key,+v,false),`${lead(byId[v].n)} replaced ${old}.`);ui.tab='practice';ui.open='s'+rows[i].key;keep();render();scrollTo(0,0)},
 trim(v){const p=P(),rows=rowsFor(ui.k,p),cur=p.cur||0,from=cur+(cur||running(pk())?1:0),done=Object.fromEntries(rows.slice(0,from).filter(r=>r.m!==r.m0).map(r=>[r.key,r.m])),cutAlready=sum(rows.slice(from).map(r=>r.m0-r.m)),can=sum(rows.slice(from).map(r=>r.m0));change(pk(),q=>q.trim={...done,...trimPlan(ui.k,q,Math.min(can,Math.max(0,cutAlready)+ +v),from)},'Trimmed. Check what got cut.');hide()},
 untrim(){change(pk(),p=>p.trim=null);hide()},fillp(v){change(pk(),p=>p.fill=v)},
 resetp(){ui.t=null;change(pk(),p=>{const n=p.notes;Object.keys(p).forEach(k=>delete p[k]);Object.assign(p,def('p:'),{notes:n})},'Plan is back to the original.')},
 rate(v){const[id,r]=v.split(':');change('drills',m=>{m[id]={...m[id],r:m[id]?.r===r?'':r}})},
 shout(v){change('shout',s=>{const k=pk();s[k]=(s[k]||[]).includes(v)?s[k].filter(x=>x!==v):[...(s[k]||[]),v]})},gshout(v){change('shout',s=>{const k=gk();s[k]=(s[k]||[]).includes(v)?s[k].filter(x=>x!==v):[...(s[k]||[]),v]})},
 per(v){change(gk(),g=>{g.lu=copyOf(luOf(ui.g));g.cur=Math.min(T.periods-1,Math.max(0,(g.cur||0)+ +v));if(g.cur)g.live=true});ui.t=null;keep();render()},
 kid(v){show(kidV(v))},
 sick(v){const g=G(),cur=g.cur||0;if(!avOf(g)[v].slice(cur).some(Boolean))return A.back(v);if(!T.kids.some(n=>n!==v&&avOf(g)[n][cur]))return;
  change(gk(),x=>{const L=copyOf(luOf(ui.g));x.av[v]=avOf(x)[v].map((y,p)=>p<cur?y:0);x.lu=L;
   if(x.live){const c=tally(L,T.kids),sub=T.kids.filter(n=>avOf(x)[n][cur]&&!L[cur].includes(n)).sort((a,b)=>c[a]-c[b])[0];if(L[cur].includes(v))L[cur]=L[cur].map(n=>n===v?sub:n).filter(Boolean);redo(x,ui.g,cur+1)}else redo(x,ui.g,0)},`${v} is out. New lineups are ready.`);hide()},
 back(v){change(gk(),x=>{const from=x.live?(x.cur||0)+1:0;x.av[v]=avOf(x)[v].map((y,p)=>p<from?y:1);redo(x,ui.g,from)},`${v} is in. New lineups are ready.`);hide()},
 lateto(v){const[e,q]=v.split(':'),n=nameAt(e);change(gk(),x=>{const cur=x.cur||0,L=copyOf(luOf(ui.g));x.av[n]=Array.from({length:T.periods},(_,p)=>p>=+q?1:p<cur?avOf(x)[n][p]:0);x.lu=L;redo(x,ui.g,x.live?cur+1:0)},`${n} starts in period ${+q+1}.`);hide()},
 sub(v){const[a,b]=v.split(':'),o=nameAt(a),i=nameAt(b);change(gk(),x=>{const cur=x.cur||0;x.lu=copyOf(luOf(ui.g));x.lu[cur]=x.lu[cur].map(n=>n===o?i:n);if(cur<T.periods-1)redo(x,ui.g,cur+1)},`${i} in, ${o} out. The rest evened out.`);hide()},
 even(){change(gk(),x=>{x.lu=copyOf(luOf(ui.g));redo(x,ui.g,x.live?Math.min(T.periods,(x.cur||0)+1):0)},'Evened out.')},
 resetg(){ui.t=null;change(gk(),x=>{Object.assign(x,{av:{},lu:null,cur:0,live:false,to:0,guard:{},done:false,fill:''})},'Lineups are back to the original.')},
 to(v){change(gk(),g=>g.to=Math.min(2,Math.max(0,(g.to||0)+ +v)))},poss(v){change(gk(),g=>g.poss=v)},
 fillg(v){change(gk(),g=>{g.fill=v;if(!g.live){g.lu=null}})},
 trade(v){const j0=v.indexOf(':'),i=+v.slice(0,j0),n=v.slice(j0+1),o=orderAt(),j=o.indexOf(n,i+1),was=o[i];if(j<0)return;change('caps',s=>{s[games()[i].id]=n;s[games()[j].id]=was},`${was} is now captain for game ${j+1}.`);refresh();render()},
 done(){change(gk(),g=>{g.lu=copyOf(luOf(ui.g));g.done=!g.done},G().done?'Game reopened.':'Playing time saved.')},
 lk(v){ui.lk=Math.min(15,Math.max(1,ui.lk+ +v));keep();render()},lb(v){ui.lb=Math.min(15,Math.max(0,ui.lb+ +v));keep();render()},
 sk(v){ui.sk=v;keep();render()},fav(){ui.fav=!ui.fav;keep();render()},
 sit(v){ui.sit=ui.sit.includes(v)?ui.sit.filter(x=>x!==v):[...ui.sit,v];if(v==='few'&&ui.sit.includes('few'))ui.lk=Math.min(ui.lk,3);if(v==='extra'&&ui.sit.includes('extra'))ui.lk=Math.max(ui.lk,10);keep();render()},
 txt(v){ui.txt=v;keep();render()},
 async copy(){const m=$('#msg');if(!await clip(m.value,'Copied. Paste it into your group text.')){m.focus();m.select();toast('Press and hold the text, then tap Copy.')}},
 async backup(){const s=pack();ui.bk=Date.now();keep();if(!await clip(s,'Backup copied. Send it to yourself now.')){const r=$('#rst');r.value=s;r.focus();r.select();toast('Press and hold the text, then tap Copy.')}},
 file(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pack()],{type:'text/plain'}));a.download=`${(T.team||'my team').replace(/[^\w ]/g,'')} backup.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);ui.bk=Date.now();keep();render()},
 dorestore(){let o;try{o=unpack(($('#dlg[open] #rst')||$('#rst')).value)}catch(e){toast('That doesn’t look like a full backup. Copy the whole thing and try again.');return}hide();wipe();S=o;loadTeam();for(const k in S)save(k);ui.tab='team';ui.bk=Date.now();aim(true);keep();render();scrollTo(0,0);toast('Your team is back.')},
 erase(){if($('#sure').value.trim().toUpperCase()!=='ERASE'){toast('Type ERASE first.');return}wipe();loadTeam();render();scrollTo(0,0)}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;if(a==='swap')dlg.dataset.from=dv===impV?'imp':'';A[a](b.dataset.v)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='kid'){e.preventDefault();A.addkid()}});
let it;
document.addEventListener('input',e=>{const el=e.target,i=el.dataset?.i;if(!i)return;const[a,b,c]=i.split(':'),v=el.value,put=(k,fn)=>{fn(get(k));save(k)};
 if(a==='q'){ui.q=v;clearTimeout(it);it=setTimeout(()=>{const pos=el.selectionStart;keep();render();const n=$('#q');n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}},200)}
 else if(a==='pnotes')put(pk(),p=>p.notes=v);else if(a==='gnotes')put(gk(),g=>g.notes=v);
 else if(a==='dnote')put('drills',m=>m[b]={...m[b],n:v});
 else if(a==='guard')put(gk(),g=>{const p=g.cur||0;(g.guard[p]??={})[nameAt(b)]=v});
 else if(a==='rule')put('team',t=>t.rules[+b]=v);
 else if(a==='t'){put('team',t=>t[b]=v);setTeam(S.team)}
 else if(a==='g')put('team',t=>{const g=t.games.find(x=>x.id===b);if(g)g[c]=v})});
// Dates change what's on the page, so redraw once the coach is done with the field.
document.addEventListener('change',e=>{const i=e.target.dataset?.i||'';if(/^t:(pstart|ptime|team)$/.test(i)||/^g:.*:date$/.test(i)){loadTeam();save('team');aim();soft=1;try{render()}finally{soft=0}}});
// In-place redraw: the box or button being tapped has to survive, or the keyboard closes and the tap is lost.
let soft=0;
function redraw(el,html){if(!soft){el.innerHTML=html;return}const n=el.cloneNode(false);n.innerHTML=html;morph(el,n)}
function morph(a,b){
 const x=[...a.childNodes],y=[...b.childNodes];
 y.forEach((n,i)=>{const o=x[i];if(!o)a.append(n);
  else if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName||o.id!==n.id||o.dataset?.i!==n.dataset?.i||o.dataset?.a!==n.dataset?.a)o.replaceWith(n);
  else if(o.nodeType!==1){if(o.nodeValue!==n.nodeValue)o.nodeValue=n.nodeValue}
  else{for(const t of[...o.attributes])if(!n.hasAttribute(t.name))o.removeAttribute(t.name);
   for(const t of n.attributes)if(o.getAttribute(t.name)!==t.value)o.setAttribute(t.name,t.value);
   if(/^(INPUT|SELECT|TEXTAREA)$/.test(o.nodeName)){if(o!==document.activeElement&&o.value!==n.value)o.value=n.value;if(o.nodeName!=='SELECT')return}
   morph(o,n)}});
 x.slice(y.length).forEach(o=>o.remove())}

function render(){
 const app=$('#app'),nav=$('#nav');
 if(!T.done){nav.hidden=true;redraw(app,ui.tab==='setup'?setup():hello());if(dv&&dlg.open)show(dv);return}
 aim();ui.lk||=T.kids.length||8;if(!ui.lb&&!ui.lbset){ui.lb=T.balls;ui.lbset=1}
 redraw(app,({practice,game,drills,fix:fixit,team}[ui.tab]||practice)());nav.hidden=false;
 nav.innerHTML=[['practice','Practice'],['game','Game'],['drills','Drills'],['fix','Fix it'],['team','Team']].map(([v,t])=>`<button data-a="tab" data-v="${v}" ${ui.tab===v?'aria-current="page"':''}>${t}</button>`).join('');
 const pr=$('.pills [aria-pressed=true]');if(pr)pr.parentNode.scrollLeft=pr.offsetLeft-pr.parentNode.offsetLeft-60;
 if(dv&&dlg.open)show(dv);
}
loadTeam();render();
if(top&&(location.protocol==='https:'||location.hostname==='localhost')){navigator.storage?.persist?.().catch(()=>{});navigator.serviceWorker?.register('sw.js').catch(()=>{})}
}
