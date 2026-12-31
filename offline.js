/* Offline stand-in for the Claude runtime: data lives on this device (IndexedDB). */
(()=>{
const open=new Promise((ok,no)=>{const r=indexedDB.open("chief-of-staff",1);r.onupgradeneeded=()=>r.result.createObjectStore("docs");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const data=new Map(),subs=[];
const ready=open.then(db=>new Promise((ok,no)=>{const c=db.transaction("docs").objectStore("docs").openCursor();c.onsuccess=()=>{const x=c.result;if(!x)return ok(db);data.set(x.key,x.value);x.continue()};c.onerror=()=>no(c.error)}));
const snap=path=>({docs:[...data].filter(([k])=>k.startsWith(path+"/")&&!k.slice(path.length+1).includes("/")).map(([k,v])=>({id:k.slice(path.length+1),data:()=>structuredClone(v)}))});
let queued=false;const notify=()=>{if(queued)return;queued=true;setTimeout(()=>{queued=false;subs.forEach(s=>s.cb(snap(s.path)))})};
const save=async entries=>{const db=await ready;await new Promise((ok,no)=>{const t=db.transaction("docs","readwrite"),s=t.objectStore("docs");for(const[k,v]of entries)v===undefined?s.delete(k):s.put(v,k);t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});for(const[k,v]of entries)v===undefined?data.delete(k):data.set(k,v);notify()};
const clean=v=>JSON.parse(JSON.stringify(v));
const db={doc:path=>({get:async()=>{await ready;const v=data.get(path);return{exists:v!==undefined,data:()=>v&&structuredClone(v)}},set:v=>save([[path,clean(v)]]),update:async v=>{await ready;if(!data.has(path))throw Error("missing");await save([[path,{...data.get(path),...clean(v)}]])},delete:()=>save([[path,undefined]])}),
collection:path=>({onSnapshot:(cb,err)=>{subs.push({path,cb});ready.then(()=>cb(snap(path))).catch(err)}})};
const download=({filename,data})=>{const a=document.createElement("a");a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return Promise.resolve()};
window.claude={use:async name=>name==="db"?db:name==="user"?{id:async()=>"me"}:name==="downloads"?{save:download}:null};
navigator.storage?.persist?.();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
addEventListener("DOMContentLoaded",()=>{const host=document.getElementById("settings"),box=document.createElement("div"),file=document.createElement("input");file.type="file";file.accept=".json";file.hidden=true;
const button=(t,f)=>{const b=document.createElement("button");b.type="button";b.className="pill";b.textContent=t;b.onclick=f;return b},say=document.createElement("p");
box.append(button("Back up everything",async()=>{await ready;download({filename:"chief-of-staff-backup.json",data:new Blob([JSON.stringify({app:"chief-of-staff",docs:[...data]})],{type:"application/json"})})}),button("Restore a backup",()=>file.click()),file,say);
file.onchange=async()=>{try{const j=JSON.parse(await file.files[0].text());if(j.app!=="chief-of-staff")throw 0;await save(j.docs);location.reload()}catch(e){say.textContent="That isn’t a planner backup."}};host.append(box)});
})();
