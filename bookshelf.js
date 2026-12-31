/* My Bookshelf. Book details live in the planner database (kind "book"); the PDF/EPUB files live in this browser's IndexedDB under the book id. */
(()=>{
const {view,node,card}=window.RD;
const STATUS={reading:"Currently reading",finished:"Completed",want:"Want to read",onhold:"On hold",abandoned:"Abandoned"};
/* ---- file storage ---- */
let idb;const open_=()=>idb||(idb=new Promise((ok,no)=>{const r=indexedDB.open("reading-library",1);r.onupgradeneeded=()=>r.result.createObjectStore("files");r.onsuccess=()=>ok(r.result);r.onerror=()=>{idb=null;no(r.error)}}));
const tx=async(mode,fn)=>{const d=await open_();return new Promise((ok,no)=>{const t=d.transaction("files",mode),q=fn(t.objectStore("files"));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
const files={get:id=>tx("readonly",s=>s.get(id)),put:(id,f)=>tx("readwrite",s=>s.put({blob:f,name:f.name},id)),remove:id=>tx("readwrite",s=>s.delete(id))};
/* ---- metadata ---- */
const CDN="https://cdnjs.cloudflare.com/ajax/libs/",loaded={};
const script=u=>loaded[u]||(loaded[u]=new Promise((ok,no)=>{const s=document.createElement("script");s.src=CDN+u;s.onload=ok;s.onerror=()=>{delete loaded[u];no()};document.head.append(s)}));
function shrink(src){return new Promise(ok=>{const i=new Image();i.onload=()=>{const w=Math.min(300,i.width),c=document.createElement("canvas");c.width=w;c.height=i.height*w/i.width;c.getContext("2d").drawImage(i,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.75))};i.onerror=()=>ok("");i.src=src})}
const fromBlob=async b=>{const u=URL.createObjectURL(b),d=await shrink(u);URL.revokeObjectURL(u);return d};
const plain=h=>(new DOMParser().parseFromString(h||"","text/html").body.textContent||"").trim().slice(0,2000);
async function epubMeta(file){await script("jszip/3.10.1/jszip.min.js");const zip=await JSZip.loadAsync(file),xml=async p=>new DOMParser().parseFromString(await zip.file(p).async("string"),"application/xml");
const path=(await xml("META-INF/container.xml")).querySelector("rootfile").getAttribute("full-path"),opf=await xml(path),all=n=>[...opf.getElementsByTagNameNS("*",n)],one=n=>all(n)[0]?.textContent.trim()||"";
const items_=all("item"),cid=all("meta").find(m=>m.getAttribute("name")==="cover")?.getAttribute("content"),img=items_.find(i=>(i.getAttribute("properties")||"").includes("cover-image"))||items_.find(i=>i.getAttribute("id")===cid);
let cover="";if(img){const href=decodeURIComponent(new URL(img.getAttribute("href"),"http://x/"+path).pathname.slice(1)),f=zip.file(href);if(f)cover=await fromBlob(new Blob([await f.async("arraybuffer")],{type:img.getAttribute("media-type")}))}
return{title:one("title"),author:one("creator"),description:plain(one("description")),genre:one("subject"),year:(one("date").match(/\d{4}/)||[""])[0],cover}}
async function pdfMeta(file){await script("pdf.js/3.11.174/pdf.min.js");await script("pdf.js/3.11.174/pdf.worker.min.js");const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise,info=(await doc.getMetadata()).info||{},page=await doc.getPage(1),v=page.getViewport({scale:1}),vp=page.getViewport({scale:300/v.width}),c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
return{title:info.Title||"",author:info.Author||"",pages:doc.numPages,cover:c.toDataURL("image/jpeg",.75)}}
const typeOf=f=>/\.pdf$/i.test(f.name)?"pdf":/\.epub$/i.test(f.name)?"epub":"";
/* ---- add / edit dialog ---- */
const dlg=node("dialog",undefined,{id:"bkdlg"});document.body.append(dlg);
const FIELDS=[["title","Book title"],["author","Author"],["genre","Genre"],["year","Publication year"],["pages","Total pages"],["tags","Personal tags, separated by commas"]];
function openForm(book){let cover=book?.cover||"",busy=false;const f=node("form"),msg=node("p",""),inputs={};
const field=(label,control)=>{const l=node("label",label);l.append(control);f.append(l);return control};f.append(node("h2",book?"Edit book":"Add a Book"));
const file=book?null:field("PDF or EPUB file",node("input",undefined,{type:"file",accept:".pdf,.epub,application/pdf,application/epub+zip"}));f.append(msg);
for(const [k,l] of FIELDS)inputs[k]=field(l,node("input",undefined,{type:k==="pages"?"number":"text",value:k==="tags"?(book?.tags||[]).join(", "):book?.[k]||""}));
inputs.description=field("Description",node("textarea",undefined,{rows:3,value:book?.description||""}));
const status=node("select");Object.entries(STATUS).forEach(([v,t])=>status.append(node("option",t,{value:v})));status.value=book?.status||"want";field("Reading status",status);
const img=field("Book cover (image)",node("input",undefined,{type:"file",accept:"image/*"}));img.onchange=async()=>{if(img.files[0])cover=await fromBlob(img.files[0])};
const row=node("div",undefined,{className:"bar2"}),save=node("button","Save",{className:"pill main"});row.append(save,btn("Cancel",()=>dlg.close()));f.append(row);
if(file)file.onchange=async()=>{const x=file.files[0];if(!x)return;if(!typeOf(x)){msg.textContent="Choose a PDF or EPUB file.";file.value="";return}busy=save.disabled=true;msg.textContent="Reading file details…";
try{const m=await(typeOf(x)==="pdf"?pdfMeta(x):epubMeta(x));for(const k in inputs)if(m[k]&&!inputs[k].value)inputs[k].value=m[k];if(m.cover&&!cover)cover=m.cover;msg.textContent="Details filled in where the file had them. Check and edit them."}catch(e){msg.textContent="Couldn’t read details from this file. Type them in; the file will still be saved."}
if(!inputs.title.value)inputs.title.value=x.name.replace(/\.(pdf|epub)$/i,"");busy=save.disabled=false};
f.onsubmit=async e=>{e.preventDefault();if(busy)return;const title=inputs.title.value.trim();if(!title){msg.textContent="Add a title.";return}if(!store){msg.textContent="Saving isn’t available in this view.";return}
busy=save.disabled=true;const x=file?.files[0],id=book?.id||uid();const d={title,cover,status:status.value,pages:+inputs.pages.value||0,description:inputs.description.value.trim(),tags:inputs.tags.value.split(",").map(t=>t.trim()).filter(Boolean),touched:Date.now()};
for(const k of["author","genre","year"])d[k]=inputs[k].value.trim();if(d.status==="finished"&&!book?.finishedAt)d.finishedAt=iso(new Date());if(d.status!=="finished")d.finishedAt="";
try{if(x){await files.put(id,x);navigator.storage?.persist?.();Object.assign(d,{fileType:typeOf(x),fileName:x.name,fileSize:x.size})}
if(book)await R(id).update(d);else await R(id).set({...d,kind:"book",page:0,log:[],collections:[],made:Date.now()});dlg.close()}
catch(err){if(x&&!book)files.remove(id).catch(()=>{});msg.textContent=err?.name==="QuotaExceededError"?"This browser is out of storage for that file.":"That didn’t save. Try again.";busy=save.disabled=false}};
dlg.replaceChildren(f);dlg.showModal()}
/* ---- shelf ---- */
const coverOf=b=>b.cover?node("img",undefined,{className:"cover",src:b.cover,alt:""}):node("div",b.title,{className:"cover"});
const progress=b=>b.status==="finished"?1:b.pct??(b.pages?(b.page||0)/b.pages:0);
let shelfStatus="all",mode="grid";try{mode=localStorage.getItem("rd-view")||"grid"}catch(e){}
const shelf=node("div"),add=btn("+ Add a Book",()=>openForm(),undefined,"pill main"),tabs=node("div",undefined,{className:"shelfbar"}),tools=node("div",undefined,{className:"shelfbar"}),results=node("div"),manage=node("details");
const select=(label,opts)=>{const s=node("select",undefined,{ariaLabel:label});const set=o=>{const v=s.value;s.replaceChildren(...o.map(([a,t])=>node("option",t,{value:a})));s.value=o.some(x=>x[0]===v)?v:o[0][0]};set(opts);s.set=set;s.onchange=draw;return s};
const q=node("input",undefined,{type:"search",placeholder:"Search title, author, genre or tag",ariaLabel:"Search books"});q.oninput=()=>draw();
const genre=select("Genre",[["","All genres"]]),author=select("Author",[["","All authors"]]),coll=select("Collection",[["","All collections"]]),when=select("Upload date",[["","Added any time"],["7","Last 7 days"],["30","Last 30 days"],["year","This year"]]),sort=select("Sort by",[["added","Date added"],["title","Title"],["author","Author"],["progress","Reading progress"]]);
tools.append(q,genre,author,coll,when,sort);const views=node("div",undefined,{className:"shelfbar"});
const newColl=node("form",undefined,{className:"shelfbar"}),cn=node("input",undefined,{placeholder:"New collection name",required:true,ariaLabel:"New collection name"}),collList=node("div");newColl.append(cn,node("button","Create",{className:"pill"}));
newColl.onsubmit=async e=>{e.preventDefault();const name=cn.value.trim();if(name&&await write(()=>R(uid()).set({kind:"collection",name,made:Date.now()})))cn.value=""};manage.append(node("summary","Manage collections"),newColl,collList);
const body=card("My Bookshelf");body.querySelector("h2").remove();body.append(results);shelf.append(add,tabs,tools,views,body,manage);
function draw(){const books=of("book"),colls=of("collection"),uniq=k=>[...new Set(books.map(b=>b[k]).filter(Boolean))].sort().map(v=>[v,v]);
genre.set([["","All genres"],...uniq("genre")]);author.set([["","All authors"],...uniq("author")]);coll.set([["","All collections"],...colls.map(c=>[c.id,c.name])]);
tabs.replaceChildren(...[["all","All books"],...Object.entries(STATUS)].map(([k,t])=>btn(t,()=>{shelfStatus=k;draw()},shelfStatus===k)));
views.replaceChildren(...[["grid","Grid"],["list","List"],["shelf","Bookshelf"]].map(([k,t])=>btn(t,()=>{mode=k;try{localStorage.setItem("rd-view",k)}catch(e){}draw()},mode===k)));
const since=when.value==="year"?new Date(new Date().getFullYear(),0,1):when.value?Date.now()-when.value*864e5:0,term=q.value.toLowerCase();
const list=books.filter(b=>(shelfStatus==="all"||b.status===shelfStatus)&&(!genre.value||b.genre===genre.value)&&(!author.value||b.author===author.value)&&(!coll.value||(b.collections||[]).includes(coll.value))&&b.made>=since&&[b.title,b.author,b.genre,...(b.tags||[])].join(" ").toLowerCase().includes(term))
.sort((a,b)=>sort.value==="added"?b.made-a.made:sort.value==="progress"?progress(b)-progress(a):(a[sort.value]||"").localeCompare(b[sort.value]||""));
const grid=node("div",undefined,{className:"books m-"+mode});grid.append(...list.map(b=>{const x=node("button",undefined,{type:"button",className:"bk",ariaLabel:b.title}),t=node("span");t.append(node("b",b.title),node("small",b.author||"Author not added"),node("small",STATUS[b.status]+(b.status!=="finished"&&progress(b)?" · "+Math.round(progress(b)*100)+"%":"")));x.append(coverOf(b),t);x.onclick=()=>location.hash="#reading-book-"+b.id;return x}));
results.replaceChildren(list.length?grid:node("p",books.length?"No books match.":"Your shelf is empty. Add your first book."));
if(!collList.contains(document.activeElement))collList.replaceChildren(...colls.map(c=>{const r=node("div",undefined,{className:"shelfbar"}),i=node("input",undefined,{value:c.name,ariaLabel:"Collection name"}),del=btn("Delete",async()=>{if(!del.dataset.armed){del.dataset.armed=1;del.textContent="Tap again";return}for(const b of of("book").filter(b=>b.collections?.includes(c.id)))await write(()=>R(b.id).update({collections:b.collections.filter(x=>x!==c.id)}));await write(()=>R(c.id).delete())});i.onchange=()=>i.value.trim()&&write(()=>R(c.id).update({name:i.value.trim()}));r.append(i,del);return r}))}
/* ---- one book ---- */
let note="",noteFor="";
async function detail(id){const b=of("book").find(x=>x.id===id),c=card(b?b.title:"Book not found");c.prepend(node("a","← Back to My Bookshelf",{href:"#reading-my-bookshelf"}));if(noteFor!==id){note="";noteFor=id}
if(!b){view.replaceChildren(c);return}let saved=null,broken=false;try{saved=await files.get(id)}catch(e){broken=true}
if(location.hash!=="#reading-book-"+id||view.contains(document.activeElement)&&document.activeElement.matches("input[type=number],input:not([type])"))return;
const wrap=node("div",undefined,{className:"detail"}),info=node("div"),say=t=>{note=t;detail(id)};wrap.append(coverOf(b),info);
info.append(node("p",[b.author||"Author not added",b.genre,b.year,b.pages&&b.pages+" pages"].filter(Boolean).join(" · ")),node("p",b.description||"No description yet."),node("small",(b.tags||[]).map(t=>"#"+t).join(" ")));
const st=node("select",undefined,{ariaLabel:"Reading status"});Object.entries(STATUS).forEach(([v,t])=>st.append(node("option",t,{value:v})));st.value=b.status;st.onchange=()=>write(()=>R(id).update({status:st.value,finishedAt:st.value==="finished"?iso(new Date()):"",touched:Date.now()}));
const page=node("input",undefined,{type:"number",min:0,value:b.page||0,ariaLabel:"Page you’re on"}),r1=node("div",undefined,{className:"shelfbar"});r1.append(st,page,btn("Save page",()=>{const p=Math.max(0,b.pages?Math.min(+page.value,b.pages):+page.value),n=p-(b.page||0);page.blur();write(()=>R(id).update({page:p,pct:b.pages?p/b.pages:b.pct||0,touched:Date.now(),log:n?[...(b.log||[]),{date:iso(new Date()),pages:n}]:b.log||[]}))}));info.append(r1);
const r2=node("div",undefined,{className:"shelfbar"});if(saved)r2.append(btn("Download "+(b.fileType||"").toUpperCase()+" file",async()=>{try{const d=await window.claude.use("downloads");if(!d)throw 0;await d.save({filename:saved.name,data:saved.blob})}catch(e){say(e?.code==="declined"?"Download cancelled.":"Downloading isn’t available in this view.")}},undefined,"pill main"),node("small",saved.name+" is stored on this device."));
else{const pick_=node("input",undefined,{type:"file",accept:".pdf,.epub",ariaLabel:"Attach a file"});pick_.onchange=async()=>{const x=pick_.files[0];if(!x||!typeOf(x))return say("Choose a PDF or EPUB file.");try{await files.put(id,x);await R(id).update({fileType:typeOf(x),fileName:x.name,fileSize:x.size});say("File saved.")}catch(e){say("The file didn’t save.")}};r2.append(node("p",broken?"This browser isn’t allowing file storage.":b.fileName?"“"+b.fileName+"” isn’t on this device. Attach it again:":"No file attached. Attach a PDF or EPUB:"),pick_)}
const cs=node("div",undefined,{className:"shelfbar"});of("collection").forEach(k=>{const on=b.collections?.includes(k.id);cs.append(btn((on?"✓ ":"+ ")+k.name,()=>write(()=>R(id).update({collections:on?b.collections.filter(x=>x!==k.id):[...(b.collections||[]),k.id]})),!!on))});
const del=btn("Delete book",async()=>{if(!del.dataset.armed){del.dataset.armed=1;del.textContent="Tap again: removes the book, its file and page history";return}try{await files.remove(id)}catch(e){}if(of("review").some(r=>r.bookId===id))await write(()=>R("rev_"+id).delete());for(const m of of("mark").filter(m=>m.bookId===id))await write(()=>R(m.id).delete());if(await write(()=>R(id).delete()))location.hash="#reading-my-bookshelf"}),r3=node("div",undefined,{className:"shelfbar"});r3.append(btn("Edit details",()=>openForm(b)),del);
info.append(window.RD.reviewBlock?.(id)||"",r2,node("h3","Collections"),cs.childElementCount?cs:node("small","Create collections on My Bookshelf."),r3,node("p",note));c.append(wrap);view.replaceChildren(c)}
Object.assign(window.RD,{files,script});
window.RD.pages["My Bookshelf"]=()=>{const id=location.hash.startsWith("#reading-book-")&&location.hash.slice(14);if(id){$("title").textContent="Book details";detail(id)}else{$("title").textContent="My Bookshelf";if(shelf.parentNode!==view)view.replaceChildren(shelf);draw()}};
addEventListener("hashchange",()=>dlg.open&&dlg.close());window.RD.route();
})();
