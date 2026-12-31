/* GRATITUDE jar. Notes are kind "h" records with a "gratitude" field (type gratitude or journal). */
(()=>{
const today=()=>iso(new Date());
const root=el("div",{id:"gr",hidden:true});$("soon").before(root);
const N=(t,x,c)=>el(t,{textContent:x??"",className:c||""});
const notes=()=>items.filter(i=>i.kind==="h"&&["gratitude","journal"].includes(i.type)&&i.gratitude).sort((a,b)=>b.date.localeCompare(a.date)||b.made-a.made);
const nice_=d=>new Date(d+"T12:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
const C=["#ded6f5","#d8ecdd","#fbe8b5","#f8d8de","#d6ecf5","#fcdcc4","#f6e8dc"];
let pulled="",open=false;
const box=el("textarea",{rows:3,maxLength:500,placeholder:"Morning coffee, a quiet Sunday…",ariaLabel:"What are you grateful for today?"});
function jar(n){let s='';for(let i=0;i<Math.min(n,72);i++){const x=50+(i%6)*47+(i*13%9),y=455-Math.floor(i/6)*26-(i*7%8),r=(i*37%31)-15;s+='<g transform="translate('+x+' '+y+') rotate('+r+')"><rect width="44" height="29" rx="4" fill="'+C[i%7]+'" stroke="#0002"/><path d="M2 3l20 14L42 3" fill="none" stroke="#0002"/></g>'}
return'<svg viewBox="0 0 380 520" aria-hidden="true"><ellipse cx="190" cy="500" rx="180" ry="12" fill="#0003"/><rect x="35" y="65" width="310" height="430" rx="48" fill="#fff6" stroke="#fff" stroke-width="5"/>'+s+'<rect x="88" y="24" width="204" height="46" rx="10" fill="#cfa062"/><path d="M100 72q90 24 180 0M190 84l-48 26M190 84l48 26" fill="none" stroke="#8aa394" stroke-width="7" stroke-linecap="round"/><path d="M62 130v300" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/><rect x="128" y="206" width="124" height="92" rx="10" fill="#fdf8f0"/><text x="190" y="254" text-anchor="middle" font-family="Great Vibes,cursive" font-size="40" fill="#3f6149">Grateful</text><text x="190" y="282" text-anchor="middle" font-size="15" letter-spacing="2" fill="#555">'+n+(n===1?' NOTE':' NOTES')+'</text></svg>'}
function pull(){const l=notes().filter(x=>x.id!==pulled),all=l.length?l:notes();if(!all.length)return toast("The jar is empty. Add a note first.");pulled=all[Math.random()*all.length|0].id;draw()}
function fly(){const j=root.querySelector(".gjar");if(!j||matchMedia("(prefers-reduced-motion: reduce)").matches)return;const a=box.getBoundingClientRect(),b=j.getBoundingClientRect(),f=N("div","","gfly"),x=a.left+a.width/2-60,y=a.top;
f.style.left=x+"px";f.style.top=y+"px";document.body.append(f);const dx=b.left+b.width/2-60-x,dy=b.top-y;
f.animate([{transform:"none"},{transform:"scaleY(.5)",offset:.2},{transform:"scale(.4,.3)",offset:.35},{transform:"translate("+dx+"px,"+(dy-40)+"px) scale(.35) rotate(12deg)",offset:.7},{transform:"translate("+dx+"px,"+(dy+b.height*.7)+"px) scale(.3) rotate(-8deg)",opacity:.6}],{duration:1400,easing:"ease-in-out"}).onfinish=()=>f.remove()}
async function addNote(){const text=box.value.trim();if(!text)return toast("Write something first.");fly();box.value="";box.blur();const ok=await write(()=>R(uid()).set({kind:"h",type:"gratitude",date:today(),gratitude:text,made:Date.now()}));if(!ok){box.value=text;toast("That didn’t save. Try again.")}draw()}
const remove=r=>write(()=>r.type==="gratitude"?R(r.id).delete():R(r.id).update({gratitude:""}));
function draw(){if(location.hash!=="#gratitude"||document.activeElement===box)return;const l=notes(),top=N("section","","card gtop"),left=N("div"),right=N("div"),j=el("button",{type:"button",className:"gjar",ariaLabel:"Pull a note out of the jar, "+l.length+" inside"});
j.innerHTML=jar(l.length);j.onclick=pull;left.append(j);right.append(N("h2","What are you grateful for today?"),box,btn("Add to the jar",addNote,undefined,"pill main"),btn("Pull one out",pull));
const p=l.find(x=>x.id===pulled);if(p){const c=N("div","","gnote");c.append(N("p",p.gratitude),N("small",nice_(p.date)),el("br"),btn("Pull another",pull,undefined,"pill main"),btn("Put it back",()=>{pulled="";draw()}));right.append(c)}
top.append(left,right);const all=el("details",{className:"card",open});all.ontoggle=()=>open=all.open;all.append(N("summary","All "+l.length+" notes"));
l.forEach(r=>{const row=N("div","","grow"),t=N("span",r.gratitude),d=btn("Delete",()=>{if(!d.dataset.a){d.dataset.a=1;d.textContent="Tap again";return}remove(r)});t.append(N("small",nice_(r.date)));row.append(t,d);all.append(row)});root.replaceChildren(top,all)}
function route(){const on=location.hash==="#gratitude";root.hidden=!on;document.body.classList.toggle("shot",["#health","#cycle","#fitness","#meals","#gratitude"].includes(location.hash));if(!on){pulled="";return}$("soon").hidden=true;$("title").textContent="Gratitude";document.body.classList.add("yr");draw()}
const before=render;render=function(){before();draw()};addEventListener("hashchange",route);route();
})();
