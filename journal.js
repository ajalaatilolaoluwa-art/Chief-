/* Reading journal: reviews (kind "review", id rev_<book>), notes and quotes (kind "mark", shared with the Reading Room),
   monthly reflections (kind "month") and the calendar. All figures come from book logs, sessions and reading tasks. */
(()=>{
const {node,card,view}=window.RD,N=(t,x,c)=>node(t,x,c?{className:c}:{});
const books=()=>of("book"),bookOf=id=>books().find(b=>b.id===id),name=id=>bookOf(id)?.title||"No book";
const day=ms=>iso(new Date(ms)),nice_=d=>d?new Date(d+"T12:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}):"";
const ok=async(fn,msg)=>{const r=await write(fn);toast(r?msg:"That didn’t save. Check your connection and try again.");return r};
const confirmDel=(id,what)=>{const b=btn("Delete",async()=>{if(!b.dataset.armed){b.dataset.armed=1;b.textContent="Tap again to delete";return}await ok(()=>R(id).delete(),what+" deleted.")});return b};
const bar=(...k)=>{const d=N("div",undefined,"shelfbar");d.append(...k);return d};
const stars=n=>n?"★".repeat(n)+"☆".repeat(5-n):"Not rated";
/* one dialog form for everything */
const dlg=node("dialog",undefined,{id:"jdlg"});document.body.append(dlg);
function form(title,fields,value,actions){const f=N("form"),err=N("p");f.append(N("h2",title));const get={};
for(const [k,label,type,opts] of fields){const c=node(type==="area"?"textarea":type==="select"?"select":"input");if(type==="area")c.rows=3;else if(type!=="select")c.type=type||"text";if(opts)opts.forEach(([v,t])=>c.append(node("option",t,{value:v})));c.value=value[k]??"";c.name=k;const l=N("label",label);l.append(c);f.append(l);get[k]=c}
const row=bar(...actions.map(([label,extra,msg],i)=>{const b=node("button",label,{className:"pill"+(i?"":" main")});b.onclick=async e=>{e.preventDefault();const v=Object.fromEntries(Object.entries(get).map(([k,c])=>[k,c.value.trim()]));const bad=msg(v);if(typeof bad==="string"){err.textContent=bad;return}if(await bad())dlg.close()};return b}),btn("Cancel",()=>dlg.close()));
f.append(err,row);dlg.replaceChildren(f);dlg.showModal()}
const bookOpts=()=>[["","No book"],...books().map(b=>[b.id,b.title])];
/* ---- reviews ---- */
const REV=[["completed","Date completed","date"],["rating","Star rating","select",[["0","Not rated"],["1","★"],["2","★★"],["3","★★★"],["4","★★★★"],["5","★★★★★"]]],["character","Favourite character"],["quote","Favourite quote","area"],["liked","What I liked","area"],["disliked","What I disliked","area"],["lessons","Main lessons","area"],["overall","Overall thoughts","area"],["recommend","Would I recommend this book?","select",[["","Not decided"],["Yes","Yes"],["Maybe","Maybe"],["No","No"]]],["body","Personal review","area"]];
const reviewOf=id=>items.find(i=>i.id==="rev_"+id);
function editReview(id){const b=bookOf(id);if(!b)return;const r=reviewOf(id),save=status=>v=>()=>ok(()=>R("rev_"+id).set({...v,rating:+v.rating,kind:"review",bookId:id,status,made:r?.made||Date.now(),updated:Date.now()}),status==="complete"?"Review marked complete.":"Draft saved.");
form("Review: "+b.title,REV,r||{completed:b.finishedAt||"",rating:"0"},[["Mark complete",0,save("complete")],["Save draft",0,save("draft")]])}
function reviewCard(r){const b=bookOf(r.bookId),c=card(b?.title||"Removed book","review");if(b?.cover)c.prepend(node("img",undefined,{className:"cover mini",src:b.cover,alt:""}));
c.append(N("p",(b?.author||"Author not added")+(r.completed?" · finished "+nice_(r.completed):"")),N("p",stars(r.rating)+" · "+(r.status==="complete"?"Complete":"Draft")));
for(const [k,l] of REV.slice(2))if(r[k]){c.append(N("h3",l),N("p",r[k]))}c.append(bar(btn("Edit",()=>editReview(r.bookId)),confirmDel(r.id,"Review")));return c}
window.RD.form=form;window.RD.review=editReview;window.RD.reviewBlock=id=>{const r=reviewOf(id),d=N("div");d.append(N("h3","My review"),N("p",r?stars(r.rating)+" · "+(r.status==="complete"?"Complete":"Draft")+(r.body?" · "+r.body:""):"Not written yet."),btn(r?"Edit review":"Write review",()=>editReview(id)));return d};
/* list pages share a static toolbar so typing is never interrupted */
function listPage(addLabel,onAdd,filters,draw){const q=node("input",undefined,{type:"search",placeholder:"Search",ariaLabel:"Search"}),out=N("div",undefined,"journal"),sel=filters.map(([label,opts])=>{const s=node("select",undefined,{ariaLabel:label});s.opts=opts;return s}),root=N("div");
const run=()=>{sel.forEach(s=>{const v=s.value,o=s.opts();s.replaceChildren(...o.map(([a,t])=>node("option",t,{value:a})));s.value=o.some(x=>String(x[0])===v)?v:o[0][0]});const list=draw(q.value.toLowerCase(),sel.map(s=>s.value));out.replaceChildren(...list)};
q.oninput=run;sel.forEach(s=>s.onchange=run);root.append(btn(addLabel,onAdd,undefined,"pill main"),bar(q,...sel),out);return()=>{if(root.parentNode!==view)view.replaceChildren(root);run()}}
const uniq=a=>[...new Set(a.filter(Boolean))].sort().map(v=>[v,v]);
const has=(o,q)=>Object.values(o).join(" ").toLowerCase().includes(q);
const empty=t=>{const c=card("Nothing here yet");c.append(N("p",t));return[c]};
window.RD.pages["Book Reviews"]=listPage("+ Write a review",()=>{if(!books().length)return toast("Add a book to your shelf first.");form("Which book?",[["book","Book","select",books().map(b=>[b.id,b.title])]],{book:books()[0].id},[["Continue",0,v=>async()=>{setTimeout(()=>editReview(v.book));return true}]])},
[["Book",()=>[["","All books"],...of("review").map(r=>[r.bookId,name(r.bookId)])]],["Rating",()=>[["","Any rating"],...[5,4,3,2,1].map(n=>[String(n),n+" stars"])]],["Author",()=>[["","All authors"],...uniq(books().map(b=>b.author))]],["Genre",()=>[["","All genres"],...uniq(books().map(b=>b.genre))]],["Date",()=>[["","Any date"],...uniq(of("review").map(r=>r.completed?.slice(0,7)))]]],
(q,[bk,rt,au,ge,mo])=>{const l=of("review").filter(r=>{const b=bookOf(r.bookId)||{};return(!bk||r.bookId===bk)&&(!rt||r.rating===+rt)&&(!au||b.author===au)&&(!ge||b.genre===ge)&&(!mo||r.completed?.startsWith(mo))&&has({...r,t:b.title,a:b.author},q)}).sort((a,b)=>b.updated-a.updated);return l.length?l.map(reviewCard):empty("Write your first review, or change the filters.")});
/* ---- notes and quotes ---- */
const ref=m=>m.ref||(m.ch?"Page/chapter "+m.ch:""),when=m=>m.date||day(m.made);
function editMark(type,m){const q=type==="quote";form((m?"Edit ":"New ")+(q?"quotation":"note"),[...(q?[["text","Quote","area"]]:[["title","Note title"]]),["bookId","Book","select",bookOpts()],["ref",q?"Page number":"Chapter or page"],["date","Date","date"],["note",q?"Personal reflection":"Note","area"],["tags","Tags, separated by commas"],["folder","Folder"]],
m?{...m,ref:m.ref||m.ch||"",date:when(m),tags:(m.tags||[]).join(", ")}:{date:day(Date.now())},[["Save",0,v=>{if(q&&!v.text)return"Add the quote.";if(!q&&!v.title&&!v.note)return"Add a title or some text.";const d={...v,tags:v.tags.split(",").map(t=>t.trim()).filter(Boolean)};return()=>ok(()=>m?R(m.id).update(d):R(uid()).set({...d,kind:"mark",type,made:Date.now()}),"Saved.")}]])}
function markCard(m){const b=bookOf(m.bookId),q=m.type==="quote",c=card(q?"“"+(m.text||"")+"”":m.title||(m.type==="highlight"?"Highlight":"Note"),q?"quote":"");
c.append(N("small",[b?.title,q&&b?.author,ref(m),nice_(when(m)),m.folder&&"Folder: "+m.folder].filter(Boolean).join(" · ")));if(!q&&m.text)c.append(N("blockquote",m.text));if(m.note)c.append(N("p",m.note));if(m.tags?.length)c.append(N("small",m.tags.map(t=>"#"+t).join(" ")));
const row=bar(btn("Edit",()=>editMark(q?"quote":"note",m)),confirmDel(m.id,q?"Quotation":"Note"));if(m.type==="highlight")row.append(btn("Make a quote",()=>ok(()=>R(m.id).update({type:"quote"}),"Moved to Favourite Quotes.")),btn("Make a note",()=>ok(()=>R(m.id).update({type:"note"}),"Saved as a note.")));c.append(row);return c}
function markPage(types,type){return listPage(type==="quote"?"+ Add a quote":"+ New note",()=>editMark(type),
[["Book",()=>[["","All books"],...books().map(b=>[b.id,b.title])]],["Folder",()=>[["","All folders"],...uniq(of("mark").filter(m=>types.includes(m.type)).map(m=>m.folder))]],["Sort",()=>[["new","Newest first"],["old","Oldest first"],["book","By book"]]]],
(q,[bk,fo,so])=>{const l=of("mark").filter(m=>types.includes(m.type)&&(!bk||m.bookId===bk)&&(!fo||m.folder===fo)&&has({...m,b:name(m.bookId),a:bookOf(m.bookId)?.author},q)).sort((a,b)=>so==="book"?name(a.bookId).localeCompare(name(b.bookId)):so==="old"?a.made-b.made:b.made-a.made);return l.length?l.map(markCard):empty(type==="quote"?"Save a quote here or while reading.":"Write a note here or while reading.")})}
window.RD.pages["Reading Notes"]=markPage(["note","highlight"],"note");window.RD.pages["Favourite Quotes"]=markPage(["quote"],"quote");
/* ---- shared activity ---- */
const logs=()=>books().flatMap(b=>(b.log||[]).map(x=>({...x,b}))),sessions=()=>books().flatMap(b=>(b.sessions||[]).map(x=>({...x,b}))),doneTasks=()=>of("rtask").filter(t=>t.done);
const firstDay=b=>[...(b.log||[]),...(b.sessions||[])].map(x=>x.date).sort()[0];
const sum=(a,k)=>a.reduce((t,x)=>t+x[k],0);
let month=iso(new Date()).slice(0,7),picked="";
const shift=n=>{const d=new Date(month+"-01T12:00");d.setMonth(d.getMonth()+n);month=iso(d).slice(0,7);picked="";};
const monthBar=redraw=>{const jump=node("input",undefined,{type:"date",value:month+"-01",ariaLabel:"Jump to month"});jump.onchange=()=>{if(jump.value){month=jump.value.slice(0,7);picked="";redraw()}};return bar(btn("‹",()=>{shift(-1);redraw()}),N("h2",new Date(month+"-01T12:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"})),btn("›",()=>{shift(1);redraw()}),jump)};
function figures(){const inM=d=>d?.startsWith(month),done=books().filter(b=>inM(b.finishedAt)),l=logs().filter(x=>inM(x.date)),s=sessions().filter(x=>inM(x.date)),pages=Math.max(0,sum(l,"pages"));
const now=iso(new Date()),days=month===now.slice(0,7)?+now.slice(8):month<now?new Date(+month.slice(0,4),+month.slice(5),0).getDate():0;
const read=[...new Set([...done,...l.map(x=>x.b),...s.map(x=>x.b)])],genres=[...new Set(read.map(b=>b.genre).filter(Boolean))],gp={};l.forEach(x=>x.b.genre&&(gp[x.b.genre]=(gp[x.b.genre]||0)+x.pages));done.forEach(b=>b.genre&&(gp[b.genre]=gp[b.genre]||0));
const rated=done.map(b=>({b,r:reviewOf(b.id)})).filter(x=>x.r?.rating).sort((a,b)=>b.r.rating-a.r.rating),quote=of("mark").filter(m=>m.type==="quote"&&inM(when(m))).sort((a,b)=>b.made-a.made)[0];
return{done,pages,days,stats:[["Books completed",done.length],["Books started",books().filter(b=>inM(firstDay(b))).length],["Pages read",pages],["Reading time",Math.round(sum(s,"sec")/60)+" min"],["Average pages a day",days?(pages/days).toFixed(1):"–"],["Genres explored",genres.length?genres.join(", "):"None recorded"],["Average rating",rated.length?(sum(rated.map(x=>x.r),"rating")/rated.length).toFixed(1)+" / 5":"No ratings"]],
top:rated[0]?rated[0].b.title+" ("+stars(rated[0].r.rating)+")":"No rated books finished",genre:Object.entries(gp).sort((a,b)=>b[1]-a[1])[0]?.[0]||"Not enough recorded",quote:quote?"“"+quote.text+"” · "+name(quote.bookId):"No quotes saved this month"}}
const ASK=["What did I read this month?","Which book was my favourite?","Which book disappointed me?","What was the most interesting thing I learned?","Which quote stayed with me?","Did I achieve my reading goal?","What reading habits do I want to improve?","What do I want to read next month?"];
const mRoot=N("div"),mTop=N("div"),mForm=N("form"),mRep=N("div");let formFor="",dirty=false;mRoot.append(mTop,mForm,mRep);
function summaries(){if(mRoot.parentNode!==view)view.replaceChildren(mRoot);const f=figures(),doc=items.find(i=>i.id==="month_"+month);
const st=card("Monthly statistics"),g=N("div",undefined,"stats4");f.stats.forEach(([t,v])=>{const d=N("div");d.append(N("b",String(v)),N("span",t));g.append(d)});st.append(g);
const cv=card("Finished this month"),row=N("div",undefined,"books");f.done.forEach(b=>{const x=btn("",()=>location.hash="#reading-book-"+b.id,undefined,"bk");x.append(b.cover?node("img",undefined,{className:"cover",src:b.cover,alt:b.title}):N("div",b.title,"cover"));row.append(x)});cv.append(f.done.length?row:N("p","No books finished this month."));
const hl=card("Highlights");[["Favourite book",doc?.answers?.[1]||"Answer question 2 below"],["Highest rated",f.top],["Most-read genre",f.genre],["Reading progress",f.pages+" pages, "+f.done.length+" finished"],["Favourite quotation",doc?.answers?.[4]||(f.quote.startsWith("“")?"Latest saved: "+f.quote:f.quote)]].forEach(([a,b])=>hl.append(N("h3",a),N("p",b)));
mTop.replaceChildren(monthBar(()=>{dirty=false;summaries()}),st,cv,hl);
if(formFor!==month||!dirty){formFor=month;mForm.className="card";mForm.replaceChildren(N("h2","Monthly reflection"),...ASK.map((q,i)=>{const l=N("label",(i+1)+". "+q),t=node("textarea",undefined,{rows:2,value:doc?.answers?.[i]||""});t.oninput=()=>dirty=true;l.append(t);return l}),node("button","Save reflection",{className:"pill main"}))}
mForm.onsubmit=async e=>{e.preventDefault();const answers=[...mForm.querySelectorAll("textarea")].map(t=>t.value.trim()),m=month;if(await ok(()=>R("month_"+m).set({...items.find(i=>i.id==="month_"+m),id:null,kind:"month",answers}),"Reflection saved.")){dirty=false;summaries()}};
const rep=card("Monthly report");rep.append(btn(doc?.report?"Update report":"Create report",()=>{if(dirty)return toast("Save your reflection first.");const lines=[...f.stats.map(([a,b])=>a+": "+b),"Highest rated: "+f.top,"Most-read genre: "+f.genre,...ASK.map((q,i)=>doc?.answers?.[i]?q+" "+doc.answers[i]:"").filter(Boolean)];const {id,...old}=doc||{};ok(()=>R("month_"+month).set({...old,kind:"month",report:{at:iso(new Date()),lines}}),"Report saved.")},undefined,"pill main"));
if(doc?.report)rep.append(N("small","Saved "+nice_(doc.report.at)),...doc.report.lines.map(t=>N("p",t)));mRep.replaceChildren(rep)}
window.RD.pages["Monthly Summaries"]=summaries;
function calendar(){const root=N("div"),c=card("Reading activity"),g=N("div",undefined,"rcal"),first=new Date(month+"-01T12:00"),n=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),L=logs(),S_=sessions(),T=doneTasks(),B=books();
["Mo","Tu","We","Th","Fr","Sa","Su"].forEach(d=>g.append(N("small",d)));for(let i=0;i<(first.getDay()+6)%7;i++)g.append(N("span"));
const on=d=>({l:L.filter(x=>x.date===d),s:S_.filter(x=>x.date===d),t:T.filter(x=>x.date===d),f:B.filter(x=>x.finishedAt===d)});
for(let i=1;i<=n;i++){const d=month+"-"+String(i).padStart(2,"0"),a=on(d),p=sum(a.l,"pages"),marks_=[p>0&&p+"p",a.s.length&&Math.max(1,Math.round(sum(a.s,"sec")/60))+"m",a.t.length&&"✓"+a.t.length,a.f.length&&"★"].filter(Boolean),b=btn(String(i),()=>{picked=d;calendar()},picked===d,marks_.length?"on":"");b.append(N("small",marks_.join(" ")));g.append(b)}
c.append(g);const det=card(picked?nice_(picked):"Choose a day");if(picked){const a=on(picked),lines=[...a.s.map(x=>x.b.title+": read "+Math.max(1,Math.round(x.sec/60))+" min from "+new Date(x.start).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})),...a.l.map(x=>x.b.title+": "+x.pages+" pages"),...a.t.map(x=>"Task done: "+x.text),...a.f.map(x=>"Finished "+x.title)];det.append(...(lines.length?lines:["No reading recorded on this day."]).map(t=>N("p",t)))}
root.append(monthBar(calendar),c,det);view.replaceChildren(root)}
window.RD.pages["Reading Calendar"]=calendar;
window.RD.route();
})();
