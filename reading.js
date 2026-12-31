/* Reading Space: navigation, Home dashboard and data. Items share the planner's collection: kind "book" and "rtask". */
(()=>{
const NAV={"My Reading Space":["Home","My Bookshelf","Reading Now","Reading Calendar","Reading Goals"],"My Journal":["Book Reviews","Monthly Summaries","Reading Notes","Favourite Quotes"],Discover:["Reading Challenges","Reading Statistics","Authors"],Settings:["Preferences","Data & Backups"]};
const LINES=["A few pages today still count.","Let the next chapter be your quiet hour.","Keep a book where your phone usually sits.","Read slowly when a sentence deserves it.","It’s fine to put down a book that isn’t for you.","Write one line about what you read.","Choose your next book before you finish this one."];
const hashOf=n=>n==="Home"?"#reading":"#reading-"+n.toLowerCase().replace(/[^a-z]+/g,"-");
const PAGES=Object.values(NAV).flat();
const node=(tag,text,props)=>Object.assign(el(tag,props||{}),text===undefined?{}:{textContent:text});
const card=(title,cls)=>{const c=node("section",undefined,{className:"card "+(cls||"")});c.append(node("h2",title));return c};
const meter=r=>{const b=node("span",undefined,{className:"bar"}),i=node("i");i.style.width=Math.min(100,r*100)+"%";b.append(i);return b};
/* shell */
const side=node("div",undefined,{id:"rnav"});const back=node("a","← Chief of Staff",{href:"#home"});side.append(back);
for(const [group,list] of Object.entries(NAV)){side.append(node("h2",group),...list.map(n=>node("a",n,{href:hashOf(n)})))}
$("menu").append(side);
const root=node("div",undefined,{id:"rd",hidden:true});$("soon").before(root);
const opener=btn("☰ Reading menu",()=>menu(true));opener.id="rmenu";
const lede=node("p"),view=node("div");root.append(opener,lede,view);
/* forms stay in place between data updates so typing is never lost */
function form(fields,label,submit){const f=node("form",undefined,{className:"bar2"});f.append(...fields,node("button",label,{className:"pill main"}));
f.onsubmit=async e=>{e.preventDefault();if(await submit(Object.fromEntries(new FormData(f))))f.reset()};return f}
const input=(name,placeholder,type="text",required=false)=>node("input",undefined,{name,placeholder,type,required,ariaLabel:placeholder,min:type==="number"?1:""});
const status=node("select",undefined,{name:"status",ariaLabel:"Status"});[["want","Want to read"],["reading","Reading now"],["finished","Completed"],["onhold","On hold"],["abandoned","Abandoned"]].forEach(([v,t])=>status.append(node("option",t,{value:v})));
const addBook=form([input("title","Book title","text",true),input("author","Author"),input("pages","Total pages","number"),status],"Add book",v=>v.title.trim()?write(()=>R(uid()).set({kind:"book",title:v.title.trim(),author:v.author.trim(),pages:+v.pages||0,page:0,status:v.status,finishedAt:v.status==="finished"?iso(new Date()):"",log:[],made:Date.now(),touched:Date.now()})):false);
const addTask=form([input("text","Add a reading task for today","text",true)],"Add",v=>v.text.trim()?write(()=>R(uid()).set({kind:"rtask",text:v.text.trim(),date:iso(new Date()),done:false,made:Date.now()})):false);
const slots={},grid=node("div",undefined,{className:"grid"});
for(const [key,title,cls] of [["now","Continue Reading"],["month","This Month’s Reading"],["tasks","Today’s Reading Tasks"],["goals","My Reading Goals"],["recent","Recently Added Books","wide"],["week","Weekly Reading Activity"],["stats","Reading Statistics"]]){const c=card(title,cls),body=node("div");c.append(body);if(key==="tasks")c.append(addTask);if(key==="recent")c.append(addBook);slots[key]=body;grid.append(c)}
const empty=t=>node("p",t);
const logs=()=>of("book").flatMap(b=>b.log||[]);
const sum=l=>l.reduce((t,x)=>t+x.pages,0);
async function setPage(b,page){page=Math.max(0,b.pages?Math.min(page,b.pages):page);const read=page-(b.page||0);
await write(()=>R(b.id).update({page,pct:b.pages?page/b.pages:b.pct||0,touched:Date.now(),log:read?[...(b.log||[]),{date:iso(new Date()),pages:read}]:b.log||[]}))}
const finish=b=>write(()=>R(b.id).update({status:"finished",finishedAt:iso(new Date()),touched:Date.now()}));
function dashboard(){const today=iso(new Date()),month=today.slice(0,7),books=of("book"),reading=books.filter(b=>b.status==="reading").sort((a,b)=>b.touched-a.touched),done=books.filter(b=>b.status==="finished");
const b=reading[0];if(!slots.now.contains(document.activeElement)){if(b){const page=input("page","Page you’re on","number");page.min=0;page.value=b.page||0;const row=node("div",undefined,{className:"bar2"});row.append(page,btn("Save page",()=>setPage(b,+page.value),undefined,"pill main"),btn("Mark finished",()=>finish(b)));
slots.now.replaceChildren(node("h3",b.title),node("p",b.author||"Author not added"),...(b.pages?[meter(b.pct??(b.page||0)/b.pages),node("small",(b.page||0)+" of "+b.pages+" pages")]:[node("small",(b.page||0)+" pages in")]),row)}else slots.now.replaceChildren(empty("Nothing on the go. Add a book below and choose Reading now."))}
const mDone=done.filter(x=>x.finishedAt?.startsWith(month)),mPages=sum(logs().filter(x=>x.date.startsWith(month)));
slots.month.replaceChildren(node("p",mDone.length+(mDone.length===1?" book":" books")+" finished, "+mPages+" pages logged."),...mDone.map(x=>node("p","✓ "+x.title)),...(mDone.length?[]:[node("small","Finished books will appear here.")]));
const tasks=of("rtask").filter(t=>t.date===today||(!t.done&&t.date<today)),ul=node("ul");
ul.append(...tasks.map(t=>{const li=node("li"),l=node("label"),c=node("input",undefined,{type:"checkbox",checked:t.done});c.onchange=()=>write(()=>R(t.id).update({done:c.checked,date:today}));l.append(c,node("span",t.text));li.append(l);return li}));
slots.tasks.replaceChildren(tasks.length?ul:empty("No reading tasks today."));
const gs=goals().filter(g=>g.cat==="Reading");slots.goals.replaceChildren(...gs.map(g=>{const d=node("div"),a=node("a",g.text,{href:"#goal-"+g.id});a.style.color="inherit";d.append(a,meter(ratio(g)),node("small",(g.current||0)+(g.target?" of "+g.target:"")));return d}));if(!gs.length)slots.goals.append(empty("No reading goals yet. Add one on Yearly Goals."));
const recent=[...books].reverse().slice(0,5),rl=node("ul");rl.append(...recent.map(x=>{const li=node("li"),r=node("div",undefined,{className:"bar2"});r.append(node("span",x.title+(x.author?" by "+x.author:"")+" · "+{want:"Want to read",reading:"Reading",finished:"Completed",onhold:"On hold",abandoned:"Abandoned"}[x.status]));if(x.status==="want")r.append(btn("Start reading",()=>write(()=>R(x.id).update({status:"reading",touched:Date.now()}))));li.append(r);return li}));
slots.recent.replaceChildren(recent.length?rl:empty("Your library is empty. Add your first book."));
const week=node("div",undefined,{className:"week"}),days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return{d,n:Math.max(0,sum(logs().filter(x=>x.date===iso(d))))}}),top=Math.max(1,...days.map(x=>x.n));
week.append(...days.map(({d,n})=>{const col=node("div"),i=node("i");i.style.height=n/top*80+"px";col.append(node("span",n),i,node("span",d.toLocaleDateString("en-GB",{weekday:"short"})));return col}));
slots.week.replaceChildren(week,node("small",days.some(x=>x.n)?"Pages read in the last 7 days.":"No pages logged this week."));
const stats=node("div",undefined,{className:"stats4"});stats.append(...[[books.length,"books in library"],[reading.length,"reading now"],[done.filter(x=>x.finishedAt?.startsWith(today.slice(0,4))).length,"finished this year"],[sum(logs().filter(x=>x.date.startsWith(today.slice(0,4)))),"pages this year"]].map(([n,t])=>{const d=node("div");d.append(node("b",n),node("span",t));return d}));slots.stats.replaceChildren(stats)}
const pageNow=()=>PAGES.find(n=>hashOf(n)===location.hash)||(/^#reading-(book|read)-/.test(location.hash)?"My Bookshelf":undefined);
const RD=window.RD={pages:{},view,node,card,route:()=>route()};
function draw(){const name=pageNow();if(name==="Home")dashboard();else RD.pages[name]?.()}
function route(){const name=pageNow();root.hidden=!name;document.body.classList.toggle("reading",!!name);document.body.classList.toggle("rhome",name==="Home");if(!name)return;
document.body.classList.add("yr");for(const id of["date","photo","home","soon"])$(id).hidden=true;
$("title").textContent=name==="Home"?"Good morning, Reader.":name;
const now=new Date();lede.textContent=name==="Home"?now.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+" · "+LINES[Math.floor(now/864e5)%LINES.length]:"";
side.querySelectorAll("a").forEach(a=>a.getAttribute("href")===location.hash?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
if(name==="Home"){view.replaceChildren(grid);dashboard()}else if(RD.pages[name])RD.pages[name]();else{const c=card(name);c.append(node("p","This page is coming soon."));view.replaceChildren(c)}
document.querySelector("main").scrollTop=0}
const before=render;render=function(){before();draw()};
addEventListener("hashchange",route);route();
})();
