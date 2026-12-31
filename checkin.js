/* HEALTH page: check-in, How I'm doing, Appointments, Lab results, Supplements and medications. */
(()=>{
const N=(t,x,c)=>{const e=el(t,c?{className:c}:{});if(x!==undefined)e.textContent=x;return e};
const root=N("div");root.id="ci";root.hidden=true;$("soon").before(root);
const today=()=>iso(new Date()),mine=()=>items.filter(i=>i.kind==="h"&&i.type==="checkin").sort((a,b)=>b.date.localeCompare(a.date));
const inBed=(bed,wake)=>{const t=s=>+s.slice(0,2)*60+ +s.slice(3),m=(t(wake)-t(bed)+1440)%1440;return Math.floor(m/60)+" h "+m%60+" m"};
let d={},editing=false,busy=false;
const chips=(values,obj,key)=>{const r=N("div",undefined,"bar2");r.append(...values.map(v=>btn(String(v),()=>{obj[key]=v;draw()},obj[key]===v,"pill")));return r};
const time=(label,key)=>{const l=N("label",label+" "),i=N("input");i.type="time";i.value=d[key]||"";i.oninput=()=>{d[key]=i.value;const o=$("cibed");o.textContent=d.bed&&d.wake?"Time in bed: "+inBed(d.bed,d.wake):""};i.onblur=()=>setTimeout(draw);l.append(i);return l};
async function once(fn,ok){if(busy)return;busy=true;const done=await write(fn);busy=false;toast(done?ok:"That didn’t save. Try again.");return done}
function checkin(){const c=N("section",undefined,"card"),now=mine().find(x=>x.date===today()),last=mine().find(x=>x.date!==today());
if(now&&!editing){c.append(N("h2","Today’s check-in ✓"),N("p","Time in bed: "+inBed(now.bed,now.wake)+" ("+now.bed+" to "+now.wake+")"),N("p","Sleep quality "+now.quality+"/10 · Energy "+now.energy+"/5"),btn("Change",()=>{d={...now};editing=true;draw()},undefined,"pill"));return c}
const total=N("p",d.bed&&d.wake?"Time in bed: "+inBed(d.bed,d.wake):"");total.id="cibed";
c.append(N("h2","Morning check-in"),time("Went to bed","bed"),time("Got up","wake"));if(last)c.append(btn("Same times as last time",()=>{d.bed=last.bed;d.wake=last.wake;draw()},undefined,"pill"));
c.append(total,N("h3","How well did you sleep? 0 to 10"),chips([0,1,2,3,4,5,6,7,8,9,10],d,"quality"),N("h3","Energy, 1 to 5"),chips([1,2,3,4,5],d,"energy"),btn("Save check-in",async()=>{if(!d.bed||!d.wake||d.quality===undefined||!d.energy)return toast("Fill in both times, sleep and energy.");const rec={kind:"h",type:"checkin",date:now?.date||today(),bed:d.bed,wake:d.wake,quality:d.quality,energy:d.energy,made:now?.made||Date.now()};if(await once(()=>R(now?now.id:uid()).set(rec),"Checked in.")){d={};editing=false;draw()}},undefined,"pill main"));return c}
const recs=t=>items.filter(i=>i.kind==="h"&&i.type===t).sort((a,b)=>b.made-a.made);
const card=(title,...k)=>{const c=N("section",undefined,"card");c.append(N("h2",title),...k);return c};
const p=t=>N("p",t),day=n=>iso(new Date(Date.now()-n*864e5));
const hours=(b,w)=>{const t=s=>+s.slice(0,2)*60+ +s.slice(3);return(t(w)-t(b)+1440)%1440/60};
const show=(v,u)=>v===null?"—":+v.toFixed(1)+u;

/* How I'm doing: only tracked metrics; missing days stay as gaps */
function doing(){
const ci=date=>mine().find(x=>x.date===date),sum=a=>a.reduce((x,y)=>x+y,0);
const total=(list,key)=>date=>{const l=list.filter(x=>x.date===date);return l.length?sum(l.map(x=>+x[key])):null};
const M=[["Time in bed"," h",date=>{const x=ci(date)||recs("sleep").find(r=>r.date===date);return x?.bed&&x.wake?hours(x.bed,x.wake):null},0],
["Sleep quality","/10",date=>ci(date)?+ci(date).quality:null,0],["Energy","/5",date=>ci(date)?+ci(date).energy:null,0],
["Water"," ml",total(recs("water"),"ml"),1],["Workouts"," min",total(items.filter(i=>i.kind==="fit"&&i.type==="workout"&&i.status==="done"),"duration"),1]];
const tiles=N("div",undefined,"htiles");
for(const[name,unit,get,back]of M){const vals=Array.from({length:14},(_,i)=>get(day(13-i+back)));if(vals.every(v=>v===null))continue;
const week=vals.slice(7).filter(v=>v!==null),t=N("div",undefined,"htile");
t.append(N("b",show(vals[13],unit)),N("span",name),N("small",(back?"yesterday":"last night")+" · 7-day avg "+show(week.length?sum(week)/week.length:null,unit)));tiles.append(t)}
if(!tiles.childElementCount)return card("How I’m doing",p("Nothing tracked yet. Save a morning check-in to start."));
const days=Array.from({length:14},(_,i)=>day(13-i)),X=i=>20+i*43;
const line=(get,color)=>{const pts=days.map((d,i)=>{const v=get(d);return v===null?null:[X(i),130-v*12]});let path="",prev=null,dots="";
for(const q of pts){if(q){path+=prev?"C"+(prev[0]+21)+" "+prev[1]+" "+(q[0]-21)+" "+q[1]+" "+q[0]+" "+q[1]:"M"+q[0]+" "+q[1];dots+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="3.5" fill="'+color+'"/>'}prev=q}
const xs=pts.filter(Boolean);return(color==="#1b98a3"&&xs.length>1&&xs.length===14?'<path d="'+path+'L'+xs.at(-1)[0]+' 130L'+xs[0][0]+' 130Z" fill="#1b98a3" opacity=".18"/>':"")+'<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2.5"/>'+dots};
const chart=N("div");chart.innerHTML='<svg viewBox="0 0 600 160" role="img" aria-label="Sleep quality and energy, last two weeks" style="width:100%;font-size:11px;fill:currentColor"><text x="0" y="12">10</text><text x="0" y="134">0</text>'+line(d=>ci(d)?+ci(d).quality:null,"#1b98a3")+line(d=>ci(d)?ci(d).energy*2:null,"#8a4fa3")+days.map((d,i)=>i%2?'<text x="'+X(i)+'" y="155" text-anchor="middle">'+ +d.slice(8)+'</text>':"").join("")+'</svg>';
const key=N("small");key.innerHTML='<span style="color:#1b98a3">●</span> Sleep quality &nbsp; <span style="color:#8a4fa3">●</span> Energy (scaled to 10)';
return card("How I’m doing",tiles,N("h3","Last Two Weeks"),chart,key)}

const head=(title,label,fn)=>{const c=card(title),h=N("div",undefined,"hhead");h.append(c.firstChild,btn(label,fn,undefined,"hlink"));c.append(h);return c};

/* Appointments from Google Calendar, next three months */
const HEALTHY=/dentist|dental|orthodont|eye (doctor|exam|test|appointment)|optician|optometr|ophthalm|physical|check-?up|doctor|\bdr\.? |clinic|hospital|dermatolog|gyn[ae]|therap|physio|vaccin|blood (test|work)|medical|pharmacy/i;
let appts=null,apptMsg="Loading Google Calendar…",loading=false,tries=0;
async function loadAppts(){if(loading)return;if(!mcp||!cals.length){if(tries++<10)setTimeout(()=>location.hash==="#health"&&loadAppts(),1500);else{apptMsg="Google Calendar isn’t connected.";draw()}return}
loading=true;try{const a=day0(new Date()),b=new Date(a);b.setMonth(b.getMonth()+3);appts=(await fetchRange(a,b)).filter(e=>HEALTHY.test(e.title)&&e.s>=a)}catch(e){apptMsg="Couldn’t load Google Calendar."}loading=false;draw()}
function appointments(){const c=head("Appointments","Add",()=>openDlg(null));(appts||[]).forEach(e=>{const n=Math.round((day0(e.s)-day0(new Date()))/864e5),r=N("div",undefined,"happt"),w=N("div"),t=N("div");
w.append(N("b",e.s.toLocaleDateString("en-GB",{day:"numeric",month:"short"})),N("small",e.all?"All day":hm(e.s)));t.append(N("span",e.title),N("small",e.raw.location||""));r.append(w,t,N("small",n===0?"Today":n===1?"Tomorrow":"In "+n+" days"));c.append(r)});
if(!appts?.length)c.append(p(appts?"No health appointments in the next three months.":apptMsg));return c}
$("dlg").addEventListener("close",()=>setTimeout(()=>location.hash==="#health"&&loadAppts(),1500));

/* shrink any image (or PDF page) before use */
const shrink=(src,width,max)=>{const k=Math.min(1,max/width.w),c=N("canvas");c.width=width.w*k;c.height=width.h*k;c.getContext("2d").drawImage(src,0,0,c.width,c.height);return c};
const picture=(file,max)=>createImageBitmap(file).then(b=>shrink(b,{w:b.width,h:b.height},max));
const toBlob=c=>new Promise(ok=>c.toBlob(ok,"image/jpeg",.9));

/* Lab results */
let labMsg="";
const labFile=N("input");labFile.type="file";labFile.accept="application/pdf,image/*";labFile.ariaLabel="Upload lab results";
labFile.onchange=async()=>{const f=labFile.files[0];if(!f||busy)return;busy=true;labMsg="Reading your results…";labFile.blur();draw();
try{const sample=await window.claude?.use("sample");if(!sample)throw 0;const lim=await sample.limits();if(!lim.images)throw 0;
let images=[],text="",skipped=0;
if(f.type==="application/pdf"){pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";const doc=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,n=Math.min(doc.numPages,lim.images.maxCount);skipped=doc.numPages-n;
for(let i=1;i<=n;i++){const pg=await doc.getPage(i),vp=pg.getViewport({scale:2}),c=N("canvas");c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;images.push(await toBlob(c));text+=(await pg.getTextContent()).items.map(x=>x.str).join(" ")+"\n"}}
else images=[await toBlob(await picture(f,1600))];
const r=await sample.json('These are lab results. Copy every test value and its normal range exactly as printed, character for character, with units. Never convert, round or guess; if unreadable write "unreadable"; if no range is printed use "". "outside" is true only if the value is clearly outside the printed range or the report flags it. "summary" is 2-3 plain sentences about the outside values (or that none were found). "questions" are 2-4 questions to ask a doctor. Do not diagnose, name likely conditions or recommend treatment. Reply with only JSON: {"results":[{"name":"","value":"","range":"","outside":false}],"summary":"","questions":[""]}\n'+(text?"Text layer of the PDF:\n"+text.slice(0,20000):""),{images,cache:false});
if(!r.results?.length)throw 0;
const ok=await write(()=>R(uid()).set({kind:"h",type:"lab",date:today(),made:Date.now(),file:f.name,results:r.results,summary:r.summary||"",questions:r.questions||[],skipped}));labMsg=ok?"":"That didn’t save. Try again."}
catch(e){labMsg="Couldn’t read that file here. Try a clearer photo, or open the published planner and allow Claude."}
busy=false;labFile.value="";draw()};
function labs(){labFile.hidden=true;const c=head("Lab Results","Upload",()=>labFile.click());c.append(labFile);if(labMsg)c.append(p(labMsg));
recs("lab").forEach(l=>{const d=N("details",undefined,"hlab"),sm=N("summary"),out=l.results.filter(x=>x.outside).length;d.dataset.id=l.id;d.open=opened.has(l.id);d.ontoggle=()=>d.open?opened.add(l.id):opened.delete(l.id);
sm.append(N("span",l.file),N("small",nice(l.date)),N("em",out?out+" out of range":"All in range"));d.append(sm);
l.results.forEach(x=>d.append(N("p",x.name+": "+x.value+(x.range?" (normal "+x.range+")":" (no range printed)")+(x.outside?" ⚠ Outside range":""),x.outside?"hout":undefined)));
d.append(p(l.summary),N("h3","Ask your doctor"),...l.questions.map(q=>p("• "+q)),N("small","Check these against your original. This isn’t a diagnosis."+(l.skipped?" "+l.skipped+" page(s) were not read.":"")),del(l));c.append(d)});
if(!recs("lab").length&&!labMsg)c.append(p("Upload a PDF or a photo."));return c}
const opened=new Set();
const del=r=>{const b=btn("Delete",()=>{if(!b.dataset.a){b.dataset.a=1;b.textContent="Tap again";return}once(()=>R(r.id).delete(),"Deleted.")});return b};

/* Supplements and medications */
const ICON={Capsule:'<rect x="8" y="17" width="32" height="14" rx="7" fill="#fff" stroke="#555"/><path d="M24 17h9a7 7 0 0 1 0 14h-9z" fill="C"/>',Tablet:'<circle cx="24" cy="24" r="13" fill="C" stroke="#555"/><path d="M15 33l18-18" stroke="#555"/>',Softgel:'<ellipse cx="24" cy="24" rx="15" ry="10" fill="C" opacity=".8"/><ellipse cx="19" cy="21" rx="4" ry="2" fill="#fff"/>',Liquid:'<path d="M18 8h12v8l5 6v18H13V22l5-6z" fill="C" stroke="#555"/>',Powder:'<rect x="12" y="14" width="24" height="27" rx="3" fill="C" stroke="#555"/><rect x="10" y="8" width="28" height="7" fill="#777"/>'};
const COLORS={White:"#f4f1ea",Yellow:"#e9c23c",Orange:"#e08a3c",Pink:"#e59aa8",Red:"#b8454a",Green:"#7ba366",Blue:"#6f9ac8",Brown:"#8a5a3b"};
const mf=N("form");const field=(tag,label,opts)=>{const e=N(tag);e.ariaLabel=e.placeholder=label;opts?.forEach(o=>e.append(N("option",o)));return e};
const mName=field("input","Name"),mDose=field("input","Dose, e.g. 500 mg"),mForm=field("select","Form",Object.keys(ICON)),mColor=field("select","Colour",Object.keys(COLORS)),mPhoto=field("input","Photo of the real one");
mPhoto.type="file";mPhoto.accept="image/*";mName.required=mDose.required=true;const add=N("button","Add","pill main");
mf.append(mName,mDose,mForm,mColor,N("small","Optional: a photo of your actual bottle or pill"),mPhoto,add);
mf.onsubmit=async e=>{e.preventDefault();let photo="";try{if(mPhoto.files[0])photo=(await picture(mPhoto.files[0],200)).toDataURL("image/jpeg",.8)}catch(err){toast("That photo couldn’t be read.")}
if(await once(()=>R(uid()).set({kind:"h",type:"med",made:Date.now(),name:mName.value.trim(),dose:mDose.value.trim(),form:mForm.value,color:mColor.value,photo}),"Added.")){mf.reset();document.activeElement?.blur();draw()}};
function reorder(m){const t=new Date();t.setDate(t.getDate()+1);const v=iso(t);once(()=>R(uid()).set({kind:"task",text:"Reorder "+m.name+" ("+m.dose+")",due:v,anchor:v,dom:+v.slice(8),priority:"Medium",repeat:"none",done:false,made:Date.now()}),"Added to tomorrow’s tasks.")}
let adding=false;
const ciBox=N("details",undefined,"card"),ciSum=N("summary","Morning check-in");
function meds(){const c=head("Supplements & Medications",adding?"Close":"Add",()=>{adding=!adding;draw()}),g=N("div",undefined,"hmeds");recs("med").forEach(m=>{const row=N("div",undefined,"hmed"),pic=N(m.photo?"img":"span"),t=N("div");
if(m.photo){pic.src=m.photo;pic.alt=m.name}else pic.innerHTML='<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">'+(ICON[m.form]||ICON.Tablet).replaceAll('"C"','"'+(COLORS[m.color]||"#ccc")+'"')+'</svg>';
t.append(N("b",m.name),N("small",m.dose));const cart=btn("🛒",()=>reorder(m));cart.ariaLabel=cart.title="Reorder "+m.name;row.append(pic,t,cart,del(m));g.append(row)});c.append(g);if(adding)c.append(mf);return c}

function draw(){if(location.hash!=="#health"||root.contains(document.activeElement)&&["INPUT","SELECT"].includes(document.activeElement.tagName))return;const a=N("a","Back up or delete health data");a.href="#health-health-settings";const two=N("div",undefined,"htwo");two.append(appointments(),labs());root.replaceChildren(doing(),two,meds(),ciBox,a);ciBox.replaceChildren(ciSum,checkin())}
function route(){const on=location.hash==="#health";root.hidden=!on;document.body.classList.toggle("shot",["#health","#cycle","#fitness","#meals","#gratitude"].includes(location.hash));if(!on){editing=false;d={};return}$("soon").hidden=true;$("title").textContent="Health";document.body.classList.add("yr");tries=0;draw();loadAppts()}
const before=render;render=function(){before();draw()};addEventListener("hashchange",route);route();
})();
