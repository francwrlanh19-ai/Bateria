/* Gerado por scripts/montar.mjs. Guarda o app no aparelho para abrir sem internet. */
const VERSAO='__VERSAO__';
const ARQUIVOS=__ARQUIVOS__;
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSAO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;
  /* "Compartilhar" do Android (share_target do manifest): o arquivo chega por POST, fica no aparelho e o app abre para recebê-lo */
  if(r.method==='POST'&&new URL(r.url).pathname.endsWith('/receber')){e.respondWith(recebe(r));return;}
  if(r.method!=='GET')return;
  const url=new URL(r.url),mesmoSite=url.origin===location.origin,fonte=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if(!mesmoSite&&!fonte)return;
  /* versao.json sempre vem da internet: é por ele que o app descobre que há versão nova */
  if(mesmoSite&&url.pathname.endsWith('/versao.json'))return;
  /* responde com o que está guardado e atualiza em segundo plano */
  e.respondWith(caches.open(VERSAO).then(async c=>{
    const guardado=await c.match(r,{ignoreSearch:mesmoSite});
    const rede=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;}).catch(()=>guardado);
    return guardado||rede;
  }));
});
self.addEventListener('message',e=>{if(e.data==='pular')self.skipWaiting();});
async function recebe(r){
  let n=0;
  try{
    const fs=(await r.formData()).getAll('louvor').filter(f=>f&&f.size);
    const b=await new Promise((ok,er)=>{const q=indexedDB.open('bateria-audios',1);q.onupgradeneeded=()=>q.result.createObjectStore('mp3');q.onsuccess=()=>ok(q.result);q.onerror=()=>er(q.error);});
    const ps=await Promise.all(fs.map(async f=>({nome:f.name||'louvor.mp3',tipo:f.type,dados:await f.arrayBuffer()})));
    await new Promise((ok,er)=>{const t=b.transaction('mp3','readwrite'),o=t.objectStore('mp3');ps.forEach((x,i)=>o.put(x,'recebido:'+Date.now()+'-'+i));t.oncomplete=ok;t.onerror=()=>er(t.error);});
    b.close();n=ps.length;
  }catch(e){}
  return Response.redirect(new URL('./#recebido'+(n?'':'-vazio'),self.registration.scope).href,303);
}
