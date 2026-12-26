// Little Hoops Coach: planning rules. No page code here, so it can be tested alone.
const SKILLS={warm:'Warm-up',drib:'Dribbling',pass:'Passing',shot:'Shooting',def:'Defense',reb:'Rebounding',game:'Game play',fun:'Fun'};
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
// Ready-made practices: five drills each, [drill id, minutes]. middle() stretches or trims them to fit.
const PLANS=[
 {t:'Meet the team',f:'Learn names and get everyone dribbling.',s:[[30,6],[3,7],[42,8],[15,9],[84,5]]},
 {t:'Ready for game one',f:'Inbound passes, guarding after half court, and a real scrimmage.',s:[[75,8],[63,7],[45,7],[81,8],[82,5]]},
 {t:'Share the ball',f:'Good passes, ready hands, and no hogging.',s:[[28,5],[33,7],[47,7],[79,8],[48,8]]},
 {t:'Stay with your buddy',f:'Guard your own player and stay an arm away.',s:[[57,4],[61,8],[65,8],[81,9],[50,6]]},
 {t:'Get the rebound',f:'Two hands on rebounds, then run to the hoop.',s:[[66,6],[73,8],[70,6],[78,9],[49,6]]},
 {t:'Spread out',f:'No more bunching up around the ball.',s:[[71,7],[74,7],[72,8],[77,8],[82,5]]},
 {t:'Handle it',f:'Dribble with eyes up when somebody is guarding you.',s:[[16,6],[14,7],[52,8],[76,8],[19,6]]},
 {t:'Shoot and share',f:'Close shots, quick passes, and a big scrimmage.',s:[[31,5],[53,8],[43,6],[81,9],[20,7]]},
 {t:'Team Olympics',f:'Their favorites, all in one night. Celebrate the season.',s:[[85,8],[38,5],[48,8],[81,9],[84,5]]}
];
// Extra drills to add when there's more time, ordered so skills stay mixed.
const MORE=[12,29,43,57,69,26,34,47,59,67,25,37,52,64,70,13,39,45,58,66,21,32,53,61,74,24,38,73,62,71];
// Building blocks for the warm-up and the ending. Words in {braces} are filled in by the page.
const STEPS={
 free:{n:'Free play',m:3,st:['Set out the balls before practice starts.','Kids grab a ball, dribble, and shoot around.','Say hi to every kid by name.'],say:'“Grab a ball and start shooting around!”'},
 huddle:{n:'Opening huddle',m:1,st:['Blow the whistle twice.','Everyone brings their ball in and sits on it.','Tell them the one thing you’re working on. Then balls go down on the sideline.'],say:'“Bring it in and sit on your ball! {intro}When I say go, put your ball on the sideline and make sure it stops rolling. Then line up on the baseline. Ready? Go!”'},
 lines:{n:'Line runs',m:2,st:['Spread out along the baseline.','Go to half court and back 3 times: jog, skip, side shuffle.'],say:'“Stay in your own lane. {follow}First we jog. Then we skip. Then we shuffle sideways.”'},
 rules:{n:'Team rules',m:1,st:['Say each team rule and have the kids say it back.'],say:'{rules}'},
 water:{n:'Water break',m:2,st:['Blow three short whistles.','Kids walk to their water bottles.','Set up the next drill while they drink.'],say:'“Water break! Walk, don’t run. Come back when I blow my whistle twice.”'},
 talk:{n:'What we learned',m:1,st:['Ask what they learned. Take two answers.','Give them one thing to practice at home.'],say:'“Who can tell me one thing we learned today? This week, try 50 dribbles with each hand at home.”'},
 shout:{n:'Shout-outs',m:3,st:['Two whistles. Everyone brings their ball in and sits on it.','Say one good thing about each kid.'],say:'“Bring it in and sit on your ball! I saw a lot of good things today. {askcap}”'},
 cheer:{n:'Team cheer',m:1,st:['Hands in the middle.','Count it down and yell it together.'],say:'“Hands in the middle! {count}” Everyone: “{cheer}”'},
 five:{n:'High-five line',m:1,st:['Line up and high-five every kid on the way out.'],say:'“High-five line! {goes}Great job today!”'}
};
const DEFAULTS=()=>({v:1,done:false,team:'',coach:'',helpers:'',color:'blue',cheer:'',kids:[],
 pdays:[],ptime:'18:00',plen:60,pstart:'',pcount:8,skip:[],place:'gym',where:'',
 games:[],periods:8,gmin:4,court:5,first:[],caps:true,order:[],
 balls:8,own:false,parent:false,bring:'water and court shoes',
 warm:[{t:'free',m:3},{t:'huddle',m:1},{t:'lines',m:2},{t:'drill',id:56,m:2},{t:'drill',id:17,m:3},{t:'drill',id:46,m:5}],
 close:[{t:'shout',m:3},{t:'cheer',m:1},{t:'five',m:1}],water:2,
 link:'',rules:['When the whistle blows, freeze and look at Coach.','Be a good teammate.','Try your best and have fun.'],notes:'',mine:[]});
let T=DEFAULTS(),cache={};const setTeam=t=>{T=t;cache={}};
const byId={};
function useDrills(list){for(const k in byId)if(+k>=1000)delete byId[k];for(const d of list)byId[d.id]=d;cache={}}
const sum=a=>a.reduce((x,y)=>x+y,0);
const isoOf=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dayOf=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const plus=(s,n)=>{const d=dayOf(s);d.setDate(d.getDate()+n);return isoOf(d)};
// Practice dates from the start date, the days they meet, and any dates off.
function practiceDates(t=T){
 if(!t.pstart||!t.pdays.length)return[];
 const out=[];let d=t.pstart;
 for(let i=0;i<400&&out.length<t.pcount;i++,d=plus(d,1))if(t.pdays.includes(dayOf(d).getDay())&&!t.skip.includes(d))out.push(d);
 return out;
}
const isOutside=k=>T.place==='out'||(T.place==='gymfirst'&&k%2===1)||(T.place==='outfirst'&&k%2===0);
const usual=()=>({n:Math.max(1,T.kids.length||8),balls:T.balls,parent:T.parent?1:0,out:false});
const drillTime=()=>T.plen-sum(T.warm.map(x=>x.m))-sum(T.close.map(x=>x.m))-T.water*STEPS.water.m;
// The middle of practice k: drills that work for this team's size and balls, stretched or trimmed to fit.
function middle(k){
 if(cache[k])return cache[k];
 const c=usual(),M=drillTime(),used=T.warm.concat(T.close).filter(x=>x.t==='drill').map(x=>x.id),plan=PLANS[k%PLANS.length].s;let s=[];
 const total=()=>sum(s.map(x=>x.m)),inner=()=>s.map((x,i)=>i).sort((a,b)=>Math.abs(a-(s.length-1)/2)-Math.abs(b-(s.length-1)/2));
 if(M>=4){
  for(const[id,m]of plan){
   let d=byId[id];
   if(used.includes(id)||check(d,c).lvl>1){const o=options(d,m,c,used.concat(plan.map(x=>x[0])))[0];if(!o)continue;d=o.d}
   used.push(d.id);s.push({id:d.id,m});
  }
  for(let i=0;i<MORE.length&&M-total()>=4;i++){
   const d=byId[MORE[(i+k*4)%MORE.length]],room=M-total()-d.m;
   if(used.includes(d.id)||check(d,c).lvl>1||room<0)continue;
   used.push(d.id);s.splice(Math.max(0,s.length-2),0,{id:d.id,m:d.m});
  }
  if(total()>M)for(const i of inner()){const x=Math.min(s[i].m-Math.max(4,Math.ceil(s[i].m*.75)),total()-M);if(x>0)s[i].m-=x}
  while(total()>M&&s.length>1){const i=inner()[0],over=total()-M;if(s[i].m-over<4)s.splice(i,1);else s[i].m-=over}
  if(s.length===1&&total()>M)s[0].m=M;
  const big=s.map((x,i)=>i).sort((a,b)=>s[b].m-s[a].m);
  for(let left=M-total(),j=0;left>0&&s.length;j++,left--)s[big[j%big.length]].m++;
 }
 // Spread the water breaks out by the clock.
 const out=[];let t=0,w=0;const all=total();
 s.forEach((x,i)=>{while(w<T.water&&i&&t>=all*(w+1)/(T.water+1)-2)out.push({key:'h'+w++,t:'water',m:STEPS.water.m});out.push({key:'d'+i,t:'drill',...x});t+=x.m});
 while(s.length&&w<T.water)out.push({key:'h'+w++,t:'water',m:STEPS.water.m});
 return cache[k]=out;
}
function rowsFor(k,p){
 return[...T.warm.map((x,i)=>({...x,key:'w'+i,part:'warm'})),...middle(k).map(x=>({...x,part:'mid'})),...T.close.map((x,i)=>({...x,key:'c'+i,part:'close'}))].map(x=>{
  const m=(p.trim&&p.trim[x.key])??x.m,o=p.swap&&p.swap[x.key],good=o&&byId[o.id];
  if(x.t!=='drill'||(!byId[x.id]&&!good))return{key:x.key,part:x.part,fix:1,t:x.t==='drill'?'own':x.t,n:x.t==='drill'?'Pick a new drill':x.t==='own'?x.n:STEPS[x.t].n,say:x.say||'',m,m0:x.m};
  return{key:x.key,part:x.part,id:good?o.id:x.id,orig:x.id,m,m0:x.m,swapped:!!good,auto:good&&o.auto};
 });
}
function context(p){
 return{n:T.kids.length-(p.absent||[]).filter(n=>T.kids.includes(n)).length+(p.extra||0),balls:p.balls??T.balls,parent:p.parent??(T.parent?1:0),out:!!p.outdoor,...(p.cond||{})};
}
const need=(b,n)=>b==='e'?n:b==='p'||b==='h'?Math.ceil(n/2):b==='g'?Math.ceil(n/4):b;
function teams(n){
 const s=Math.min(5,Math.floor(n/2));
 return`Play ${s}-on-${s}${n>s*2?' and trade the extra kids in every minute':''}.`;
}
// How a drill holds up tonight. lvl 0 fine, 1 works with a change, 2 won't work.
function check(d,c){
 const why=[],fix=[];let lvl=0;
 const stop=w=>{lvl=2;why.push(w)},tweak=(w,f)=>{if(lvl<2)lvl=1;why.push(w);fix.push(f)};
 const f=d.f||'',s=c.n===1?'':'s';
 if(c.n<d.k)stop(`Needs at least ${d.k} kids and you have ${c.n}.`);
 else if(c.n>d.kx)tweak(`${c.n} kids is a lot for this one.`,'Split into two groups and trade every minute or two.');
 const nb=need(d.b,c.n);
 if(c.balls<nb){
  if(c.balls>=need(d.bs,c.n)&&c.balls>0)tweak(`Best with ${nb} balls and you have ${c.balls}.`,d.sh||(d.id===35||d.id===60?'Send one pair at a time.':d.id===38?'Make one circle with one ball and count together.':/^[pg]$/.test(d.b)?'Make groups of 3 or 4 that share one ball.':d.b==='e'?'Share. Half go while the other half copies with a pretend ball. Then trade.':f.includes('T')?'Make one line and race the clock as a team.':'Make one line with one ball and keep turns quick.'));
  else stop(c.balls?`Not enough balls. You have ${c.balls}.`:'You need a ball for this one.');
 }
 if(c.nohoop&&d.h)stop('Needs a hoop.');
 if(c.tiny&&d.sp==='m')stop('Needs more room.');
 if(c.wet&&d.i>1)stop('Too slippery to run or slide.');
 if(c.hot&&d.i>2)stop('Too much running in the heat.');
 if(c.dark&&(f.includes('A')||d.i>2))stop('Too hard to see the ball or each other.');
 if(c.windy&&f.includes('A'))tweak('The wind will move the ball.',d.sk==='shot'?'Move in close and shoot off the backboard.':'Stand closer and use bounce passes.');
 if(c.out&&f.includes('G'))tweak('Rough on hands outside.','Do the frog jumps and skip the crawling.');
 if(f.includes('H')&&!c.parent)tweak('Made for a parent helper.',d.nh||'Run one line by yourself.');
 if(f.includes('S')&&c.n!==8&&c.n>=d.k)tweak(`Teams for ${c.n} kid${s}.`,teams(c.n));
 if(f.includes('P')&&c.n%2&&c.n>=d.k)tweak('One kid won’t have a partner.','You be the extra kid’s partner, or make one group of 3.');
 if(f.includes('T')&&c.n%2&&c.n>=d.k)tweak('Teams won’t be even.','One kid on the smaller team goes twice.');
 if(f.includes('C')&&c.n<6&&c.n>=d.k)tweak('Fewer kids than spots.','Use one cone per kid.');
 return{lvl,why,fix:lvl===2?[]:fix};
}
const RELATED={warm:['drib','fun'],drib:['warm','fun'],pass:['game','drib'],shot:['reb','fun'],def:['warm','game'],reb:['shot','def'],game:['fun','pass','def'],fun:['game','shot','drib']};
function wanted(c){
 const t=[];
 if(c.n<=4)t.push('few');if(c.n>8)t.push('extra');if(c.balls===0)t.push('balls');else if(c.balls<=2)t.push('balls1');
 for(const x of['nohoop','tiny','hot','cold','windy','wet','dark'])if(c[x])t.push(x);
 return t;
}
// Replacement choices within 2 minutes of the planned drill, best first.
function options(from,min,c,used,meta={},reach=2){
 const tags=wanted(c),out=[];
 for(const d of Object.values(byId)){
  if(used.includes(d.id)||Math.abs(d.m-min)>reach)continue;
  const r=check(d,c);if(r.lvl>1)continue;
  const same=d.sk===from.sk,hit=(d.t||[]).filter(x=>tags.includes(x)).length,rate=(meta[d.id]||{}).r;
  let s=same?0:RELATED[from.sk].includes(d.sk)?100+RELATED[from.sk].indexOf(d.sk)*5:150;
  s+=r.lvl*12-hit*10+(Math.abs(d.m-min)>2?40:0)+(d.bk&&!hit?8:0)+Math.abs(d.m-min)*2+(rate==='love'?-9:rate==='flop'?60:0);
  if(c.cold)s-=d.i*3;if(c.hot)s+=d.i*3;
  out.push({d,r,same,s});
 }
 // Nothing within 2 minutes: look a little wider and say so in the app.
 if(!out.length&&reach<6)return options(from,min,c,used,meta,6);
 return out.sort((a,b)=>a.s-b.s||a.d.id-b.d.id);
}
// Everything in today's plan that needs a decision. Changes that are normal for this team aren't flagged.
function impacts(k,p,meta){
 const c=context(p),rows=rowsFor(k,p),out=[],used=rows.filter(r=>r.id).flatMap(r=>[r.id,r.orig]),sigOf=r=>r.fix.join('|');
 for(const r of rows){
  if(r.fix||r.m===0)continue;
  const d=byId[r.id],res=check(d,c),o0=byId[r.orig]||d,sig=sigOf(res),oc=check(o0,c);
  if(r.auto&&byId[r.orig]&&oc.lvl<2&&sigOf(oc)===sigOf(check(o0,usual()))){out.push({key:r.key,kind:'back',d,to:o0,min:r.m0});continue}
  if(!res.lvl||(res.lvl===1&&(sigOf(check(d,usual()))===sig||(p.ack&&p.ack[r.key]===r.id+sig))))continue;
  const opts=options(o0,r.m0,c,used,meta);
  if(res.lvl===2&&opts[0])used.push(opts[0].d.id);
  out.push({key:r.key,kind:res.lvl===1?'tweak':'swap',d,res,to:res.lvl===2?opts[0]&&opts[0].d:null,sig,min:r.m0});
 }
 return out;
}
// Cut minutes so practice still ends on time. Water and the ending are the last things to go.
function trimPlan(k,p,late,from=0){
 const rows=rowsFor(k,{...p,trim:null}).map((r,i)=>({...r,i})),live=rows.filter(r=>r.i>=from),t={};let left=late,last=null;
 const cur=r=>t[r.key]??r.m,cut=(r,to)=>{const x=Math.min(left,cur(r)-to);if(left>0&&x>0){t[r.key]=cur(r)-x;left-=x}};
 const drop=r=>{if(left<=0||!cur(r))return;const x=cur(r);last=r;if(x-left>=3){t[r.key]=x-left;left=0}else{t[r.key]=0;left-=x}};
 const mid=live.filter(r=>r.part==='mid'&&r.id),main=[...mid].sort((a,b)=>b.m-a.m)[0],rest=mid.filter(r=>r!==main);
 live.filter(r=>r.t==='free').forEach(r=>cut(r,0));
 [...rest,...(main?[main]:[])].forEach(r=>cut(r,Math.max(4,Math.ceil(r.m*.75))));
 rest.forEach(drop);live.filter(r=>r.part==='warm').reverse().forEach(drop);if(main)drop(main);
 live.filter(r=>r.t==='water').forEach(drop);live.filter(r=>r.part==='close').forEach(drop);
 if(left<0){const g=main&&cur(main)>0?main:last;t[g.key]=cur(g)-left}
 return t;
}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Next kid in the captain order who's here.
function backupFor(caps,i,isOut){for(let j=1;j<caps.length;j++){const n=caps[(i+j)%caps.length];if(!isOut(n))return n}return''}
const tally=(L,names)=>Object.fromEntries(names.map(n=>[n,L.filter(x=>x.includes(n)).length]));
// av[name][period] is 1 when that kid can play. Periods before start stay as played.
// first is the captain, who always starts period 1 when they're there.
function lineups(names,av,played,start,seed,season={},first=''){
 const N=T.periods,C=T.court,half=Math.ceil(N/2);
 const R=rng(seed),pool=p=>names.filter(n=>av[n][p]);let best=null,bs=Infinity;
 const full=names.filter(n=>av[n].slice(start).every(Boolean)),crowd=start<N&&pool(start).length>C;
 for(let t=0;t<500;t++){
  const L=played.slice(0,start).map(x=>[...x]),c=tally(L,names);let s=0;
  for(let p=start;p<N;p++){
   const w=pool(p).map(n=>({n,v:c[n]*10+(p&&L[p-1].includes(n)?1:0)+R()*2+(T.first.includes(n)?-.4:0)-(p===0&&n===first?100:0)})).sort((a,b)=>a.v-b.v).slice(0,C).map(x=>x.n);
   L.push(w);w.forEach(n=>c[n]++);
   if(p)for(const n of pool(p))if(!w.includes(n)&&!L[p-1].includes(n)&&av[n][p-1])s+=8;
  }
  for(const n of names){if(c[n]===N&&crowd)s+=1000;if(c[n]<half&&av[n].filter(Boolean).length>=half)s+=500*(half-c[n])}
  const v=full.map(n=>c[n]);if(v.length)s+=50*(Math.max(...v)-Math.min(...v));
  for(const a of full)for(const b of full){if(c[b]>c[a]){if(T.first.includes(a)&&!T.first.includes(b))s+=30;else if((season[b]||0)>(season[a]||0))s+=2}}
  const seen={};L.forEach(x=>{const y=[...x].sort().join();s+=(seen[y]=(seen[y]||0)+1)>1?6:0});
  if(s<bs){bs=s;best=L}
 }
 return best;
}
if(typeof module!=='undefined')module.exports={SKILLS,STEPS,PLANS,DEFAULTS,setTeam,byId,useDrills,practiceDates,middle,rowsFor,context,check,options,impacts,trimPlan,lineups,tally,backupFor,usual,drillTime};
