/* CYCLE page. Uses period records (kind "h", type "period") and one settings record "cycset". */
(()=>{
const root=el("div",{id:"cy",hidden:true});$("soon").before(root);
const N=(t,x,c)=>el(t,{textContent:x??"",className:c||""}),iso_=()=>iso(new Date());
const at=d=>new Date(d+"T12:00"),plus=(d,n)=>{const x=at(d);x.setDate(x.getDate()+n);return iso(x)},gap=(a,b)=>Math.round((at(b)-at(a))/864e5),long=d=>at(d).toLocaleDateString("en-GB",{day:"numeric",month:"long"});
const periods=()=>items.filter(i=>i.kind==="h"&&i.type==="period"&&i.date<=iso_()).sort((a,b)=>a.date.localeCompare(b.date));
const conf=()=>items.find(i=>i.id==="cycset")||{},mean=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length);
/* phase: name, season, line, signs, workout, six idea cards in CARDS order */
const CARDS=["Food","Movement","Things to Do","Work & Focus","Social","Wellness"];
const HEADS=["Warm & Easy|Go Gently|Keep It Small|Light Load|Stay Close|Soothe","Fresh & Light|Build Up|Start Something|Plan & Create|Say Yes|Reset","Bright & Crisp|Move It|Get Out There|Speak Up|Show Up|Look After You","Steady & Filling|Ease Down|Finish Things|Wrap Up|Keep It Cosy|Unwind"];
const P=[
["Period","Winter","Go gently. Rest counts.",["Cramps or a heavy feeling","Lower energy","Wanting quiet"],["Gentle stretching or a slow walk","20 minutes, easy"],["Warm soups and stews|Iron-rich foods like beans or greens|Water or warm tea","Walking|Restorative yoga|A full rest day","Tidy one small space|Read in bed|Watch a comfort film","Review your notes|Light admin|Move what can wait","A quiet night in|Text instead of call|Say no kindly","A warm shower or heat pad|An earlier bedtime|Write how you feel"]],
["Follicular","Spring","Fresh energy. A good week to start things.",["Mornings feel easier","A lighter mood","More curiosity and focus"],["Mat pilates core series","30 minutes, moderate"],["Eggs, oats or yogurt|Salads and grain bowls|Try something new","Strength, a little heavier|Pilates|A class you’re curious about","Begin a project you’ve put off|Plan the month|Learn one new thing","Brainstorm|Write the first draft|Deep work in the morning","Make plans|Meet someone new|Call a friend you miss","Get outside early|Keep a steady bedtime|Set one intention"]],
["Ovulatory","Summer","Energy may be at its brightest.",["Feeling more social","Higher energy","Some notice mild one-sided twinges"],["Dance or cardio intervals","30 minutes, lively"],["Colourful plates|Fruit and crunchy vegetables|Plenty of water","Intervals|Dancing|A group class","Host something|Take photos|Visit somewhere new","Presentations|Group study|Ask for what you need","Catch up with friends|Join an event|Have the conversation","Warm up well|Take breaks|Sunscreen and water"]],
["Luteal","Autumn","Wind down and finish things.",["Hungrier than usual","Tender or bloated","Mood or sleep may shift"],["Steady strength or a brisk walk","30 minutes, comfortable"],["Regular filling meals|Sweet potato, nuts or dark chocolate|Less caffeine if it bothers you","Pilates|Walking|Lighter weights","Organise your desk|Meal prep|Finish a craft","Close open tasks|Edit and revise|Make checklists","Small gatherings|A cosy dinner|Protect alone time","Screen-free wind down|Journal|Be kind to yourself"]]];
const form=el("form"),field=(label,type,min,max)=>{const l=N("label",label),i=el("input",{type,ariaLabel:label});if(min){i.min=min;i.max=max}l.append(i);form.append(l);return i};
const fStart=field("First day of your last period","date"),fLen=field("Usual cycle length in days (not sure? leave blank for 28)","number",15,60),fPer=field("Days your period lasts (not sure? leave blank for 5)","number",1,14),err=N("p");
form.append(err,el("button",{className:"pill main",textContent:"Save"}));let editing=false;
const addPeriod=date=>periods().some(x=>x.date===date)?Promise.resolve(true):write(()=>R(uid()).set({kind:"h",type:"period",date,made:Date.now()}));
form.onsubmit=async e=>{e.preventDefault();const start=fStart.value,len=+fLen.value||28,per=+fPer.value||5;
if(!start&&!periods().length){err.textContent="Pick the first day of your last period.";return}if(start>iso_()){err.textContent="That date is in the future.";return}
if(await write(()=>R("cycset").set({kind:"h",type:"cycset",len,per,made:Date.now()}))&&(!start||await addPeriod(start))){editing=false;err.textContent="";document.activeElement?.blur();draw()}else err.textContent="That didn’t save. Try again."};
const card=(title,...k)=>{const c=N("section","","card");c.append(N("h2",title),...k);return c},list=a=>{const u=el("ul");u.append(...a.map(x=>N("li",x)));return u};
const openSettings=()=>{editing=true;const l=periods().at(-1),c=conf();fStart.value=l?.date||"";fLen.value=c.len||"";fPer.value=c.per||"";draw()};
function draw(){if(location.hash!=="#cycle"||root.contains(document.activeElement)&&document.activeElement.tagName==="INPUT")return;
const all=periods();if(!all.length||editing){const c=card(all.length?"Cycle settings":"Let’s set up your cycle",form);root.replaceChildren(c);return}
const c=conf(),last=all.at(-1),today=iso_(),gaps=all.slice(1).map((x,i)=>gap(all[i].date,x.date)).filter(g=>g>=15&&g<=60);
const len=gaps.length?mean(gaps.slice(-3)):c.len||28,ends=all.filter(x=>x.end).map(x=>gap(x.date,x.end)+1),per=Math.min(len-1,ends.length?mean(ends.slice(-3)):c.per||5);
const day=gap(last.date,today)+1,late=day>len,recent=gaps.slice(-6),varies=recent.length&&(Math.max(...recent)-Math.min(...recent)>7||Math.abs(recent.at(-1)-(c.len||28))>7);
const o1=Math.max(per+1,len-17),o2=Math.max(o1,len-13),R_=[[1,per],[per+1,o1-1],[o1,o2],[o2+1,len]];
const n=day<=per?0:day<o1?1:day<=o2?2:3,[name,season,text,signs,work,ideas]=P[n],next=plus(last.date,len);
const hero=N("section","","cyhero"),left=N("div"),mid=N("div"),right=N("div"),bar=N("div","","cybar");
left.append(N("small",season),N("h2",name),N("p",text));
const pt=f=>[90+70*Math.sin(f*2*Math.PI),90-70*Math.cos(f*2*Math.PI)],arcs=R_.map(([a,b],i)=>{if(b<a)return"";const s=pt((a-1)/len+.008),e=pt(b/len-.008);return'<path d="M'+s+'A70 70 0 '+((b-a+1)/len>.5?1:0)+' 1 '+e+'" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" opacity="'+(i===n?1:.3)+'"/>'}).join(""),dot=pt((Math.min(day,len)-.5)/len);
mid.innerHTML='<svg class="cywheel" viewBox="0 0 180 180" role="img" aria-label="Cycle day '+day+'">'+arcs+'<circle cx="'+dot[0]+'" cy="'+dot[1]+'" r="9" stroke="currentColor" stroke-width="3" style="fill:var(--mid)"/><text x="90" y="92" text-anchor="middle" font-size="44">'+day+'</text><text x="90" y="116" text-anchor="middle" font-size="13">Cycle day</text></svg>';
right.append(N("small","Estimated"),N("h2",(late?"Period was expected ":"Next period around ")+long(next)),N("p","Based on a "+len+"-day cycle. This can shift by a few days."));
if(late)right.append(N("p","Your period is "+(day-len)+" day"+(day-len>1?"s":"")+" later than estimated, so the estimate and phase may be off. If pregnancy is possible, consider a test; if it stays late, check with a clinician."));
else if(varies)right.append(N("p","Your cycle length has changed a lot, so this estimate may be off."));
right.append(btn("Period Started Today",async()=>{if(last.date===today)return toast("Today is already logged.");toast(await addPeriod(today)?"Logged.":"That didn’t save.")}));
if(last.date===today)right.append(btn("Undo",()=>write(()=>R(last.id).delete())));
else if(n===0&&!last.end)right.append(btn("Period Ended Today",async()=>{toast(await write(()=>R(last.id).update({end:today}))?"Logged.":"That didn’t save.")}));
right.append(btn("Cycle settings",openSettings));
R_.forEach(([a,b],i)=>{const d=N("div",P[i][0],i===n?"on":"");d.append(el("br"),N("span",b<a?"—":"Days "+a+"–"+b));bar.append(d)});
hero.append(left,mid,right,bar);
const two=N("div","","cygrid"),six=N("div","","cygrid");
two.append(card("Signs to Notice",list(signs)),Object.assign(card("Suggested Today",N("h2",work[0]),N("p",work[1]),N("small","Or swap for a walk or gentle stretching.")),{className:"card cymid"}));
ideas.forEach((s,i)=>{const c=card(HEADS[n].split("|")[i],list(s.split("|")));c.prepend(N("small",CARDS[i]));six.append(c)});
root.replaceChildren(hero,two,N("h2","Ideas for This Week"),N("p","Ideas, not rules. Phase days are estimated and not for contraception or diagnosis."),six)}
function route(){const on=location.hash==="#cycle";root.hidden=!on;if(!on){editing=false;return}$("soon").hidden=true;$("title").textContent="Cycle";$("date").hidden=false;document.body.classList.add("yr");draw()}
window.CYC=()=>{const l=periods().at(-1);if(!l)return null;const c=conf(),len=c.len||28,per=c.per||5,day=gap(l.date,iso_())+1,o1=Math.max(per+1,len-17);return{day,name:P[day<=per?0:day<o1?1:day<=Math.max(o1,len-13)?2:3][0]}};
const before=render;render=function(){before();draw()};addEventListener("hashchange",route);route();
})();
