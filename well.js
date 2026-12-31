/* HOME Wellness card: morning check-in until answered, then sleep, Today's Call and dinner. No cycle or health details. */
(()=>{
const today=()=>iso(new Date());
const box=$("wellbody"),N=(t,x,c)=>el(t,{textContent:x??"",className:c||""});
const form=el("form");const field=(label,type,min,max)=>{const l=N("label",label),i=el("input",{type,required:true});if(type==="number"){i.min=min;i.max=max;i.inputMode="numeric"}l.append(i);form.append(l);return i};
const bed=field("Went to bed","time"),wake=field("Got up","time"),quality=field("Sleep, 0 to 10","number",0,10),energy=field("Energy, 1 to 5","number",1,5);
form.append(el("button",{className:"pill main",textContent:"Save check-in"}));
form.onsubmit=async e=>{e.preventDefault();const date=today();if(await write(()=>R(uid()).set({kind:"h",type:"checkin",date,bed:bed.value,wake:wake.value,quality:+quality.value,energy:+energy.value,made:Date.now()}))){form.reset();document.activeElement?.blur();draw()}else toast("That didn’t save. Try again.")};
function draw(){const ci=items.find(i=>i.kind==="h"&&i.type==="checkin"&&i.date===today());
if(!ci){if(!box.contains(form))box.replaceChildren(form);return}
const mins=t=>+t.slice(0,2)*60+ +t.slice(3),m=(mins(ci.wake)-mins(ci.bed)+1440)%1440;
const row=(label,value,href)=>{const a=el("a",{href,className:"wrow"});a.append(N("span",label),N("b",value));return a};
const call=window.CALL?.();
box.replaceChildren(row("Slept",Math.floor(m/60)+"h "+m%60+"m"+(m<420?", a short night":""),"#health"),
row("Today’s Call",call?call.replace(/ today$/,"").replace("You can go hard","Go hard"):"Open Fitness","#fitness"),
row("Dinner",window.DINNER?.(today())||"Not planned","#meals"));
const note=window.PATTERN?.();if(note)box.append(row("This week",note,"#health"))}
const before=render;render=function(){before();draw()};addEventListener("hashchange",draw);draw();
})();
