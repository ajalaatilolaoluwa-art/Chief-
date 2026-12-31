/* MORNING CHECK: reads last night's check-in and Today's Call first, then suggests one lighter change in Needs You. Nothing changes until Yes. */
(()=>{
const today=()=>iso(new Date());
let busy=false;
const checkins=()=>items.filter(i=>i.kind==="h"&&i.type==="checkin");
const mins=t=>+t.slice(0,2)*60+ +t.slice(3),bedMins=c=>(mins(c.wake)-mins(c.bed)+1440)%1440;
const weekday=d=>new Date(d+"T12:00").toLocaleDateString("en-GB",{weekday:"long"});
/* Sundays: one pattern from the last 7 days */
window.PATTERN=()=>{const t=today();if(weekday(t)!=="Sunday")return"";const from=new Date();from.setDate(from.getDate()-6);
const l=checkins().filter(c=>c.date>=iso(from)&&c.date<=t);if(l.length<4)return"Not enough check-ins for a pattern yet";
const avg=a=>a.reduce((s,c)=>s+ +c.quality,0)/a.length,early=c=>{const m=mins(c.bed);return m>=18*60&&m<23*60},a=l.filter(early),b=l.filter(c=>!early(c));
if(a.length>1&&b.length>1&&Math.abs(avg(a)-avg(b))>=1)return"You slept "+(avg(a)>avg(b)?"better":"worse")+" when in bed before 11 PM";
const best=l.reduce((x,c)=>+c.quality>+x.quality?c:x);return"Your best night ended "+weekday(best.date)+" ("+best.quality+"/10)"};
async function apply(n){const a=n.action;
if(a.type==="task"){if(items.some(i=>i.id===a.id&&!i.done))await R(a.id).update({due:a.due,anchor:a.due,dom:+a.due.slice(8)})}
else{await R(a.id).update({skip:a.date});await R("mcw_"+a.date).set({kind:"fit",type:"plan",day:weekday(a.date),once:a.date,name:a.name,duration:a.duration,effort:"Easy",rest:a.rest,made:Date.now()})}
await R(n.id).update({applied:true})}
async function check(){if(busy||!store||!items.length)return;const t=today();
const yes=items.find(i=>i.kind==="need"&&i.action&&i.answer==="Yes"&&!i.applied&&i.action.date===t);
const old=items.find(i=>i.kind==="need"&&i.action&&!i.done&&i.action.date<t);
if(yes||old){busy=true;if(!await write(()=>yes?apply(yes):R(old.id).update({done:true})))toast("That change didn’t save.");busy=false;return}
/* 1: last night, energy and Today's Call. No check-in means no guess. */
const ci=checkins().find(c=>c.date===t);if(!ci||items.some(i=>i.id==="mcflag"&&i.date===t))return;
const poor=ci.quality<=4||bedMins(ci)<360,low=ci.energy<=2;if(!poor&&!low)return;
const call=window.CALL?.(),injury=items.find(i=>i.id==="fitme")?.injury,none=/^(no|none|nope|nothing|n\/a)\.?$/i.test(injury||"");
/* 2: only now look at the plan and tasks */
const plan=items.find(i=>i.kind==="fit"&&i.type==="plan"&&!i.archived&&!i.rest&&!i.once&&(i.day===weekday(t)||i.day==="Every day")&&i.effort!=="Easy"&&i.skip!==t);
const trained=items.some(i=>i.kind==="fit"&&i.date===t&&(i.type==="activity"||i.type==="workout"&&i.status==="done"));
const rank={Low:0,Medium:1},task=items.filter(i=>i.kind==="task"&&!i.done&&i.due===t&&i.priority!=="High"&&(!i.repeat||i.repeat==="none")).sort((a,b)=>(rank[a.priority]??1)-(rank[b.priority]??1))[0];
let ask,action;
if(plan&&!trained){const rest=none?"":"1",name=rest?"Rest":"Easy walk";ask="Swap “"+plan.name+"” for "+(rest?"a rest day":"an easy 25-minute walk")+" today?";action={type:"workout",id:plan.id,name,duration:rest?0:25,rest,date:t}}
else if(task){const x=new Date();x.setDate(x.getDate()+1);const due=iso(x);ask="Move “"+task.text+"” to "+weekday(due)+"?";action={type:"task",id:task.id,due,date:t}}
else return;
busy=true;const why=poor?"You slept less well last night.":"Your energy is low.";
await write(async()=>{await R("mc_"+t).set({kind:"need",text:why+" "+ask+(call?" (Today’s Call: "+call.toLowerCase()+")":""),action,done:false,made:Date.now()});await R("mcflag").set({kind:"fitset",date:t,made:Date.now()})});busy=false}
const before=render;render=function(){before();check()};
})();
