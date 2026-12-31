const listSync = (() => {
const SUPABASE_URL='https://gbdtasehhuhdlpyvsxzj.supabase.co';
const SUPABASE_KEY='sb_publishable_CjjqswWEA-V_XlT5mGLuZQ_jKnKe_OG';
  const key='rezeptbuch.shopping.v1', sessionKey=key+'.device', baseKey=key+'.base';
  const el=id=>document.getElementById(id);
  const token=()=>localStorage.getItem(sessionKey);
  const uid=()=>crypto.randomUUID();
  const index=rows=>new Map(rows.map(i=>[i.uid,i]));
  // Only replay local changes made since the last acknowledged snapshot.
  function merge(base, local, remote) {
    const before=index(base), here=index(local), there=index(remote);
    const out=[];
    for(const i of local) {
      const old=before.get(i.uid), other=there.get(i.uid);
      if(!old) out.push(other||i);
      else if(other) {
        const updated={...other};
        for(const k of Object.keys(i)) if(i[k]!==old[k]) updated[k]=i[k];
        out.push(updated);
      }
    }
    for(const i of remote) if(!before.has(i.uid)&&!here.has(i.uid)) out.push(i);
    return out;
  }
  let read,render,running=false,queued=false,devices=0,retry=false;
  function status(msg){if(render) el('syncState').textContent=msg;}
  async function rpc(t,action,params={}) {
    const res=await fetch(SUPABASE_URL+'/rest/v1/rpc/shopping_exchange',{
      method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({p_token:t,p_action:action,...params}),
      keepalive:action==='write' && JSON.stringify(params).length<12000,
      signal:AbortSignal.timeout(15000)
    });
    if(!res.ok) throw Error('network');
    const value=await res.json();
    if(value.error) throw Error('denied');
    return value;
  }
  function current(){
    const items=read();
    if(!items) throw Error('storage');
    if(items.some(i=>!i.uid)){
      for(const i of items) if(!i.uid) i.uid=uid();
      localStorage.setItem(key,JSON.stringify(items));
    }
    return items;
  }
  function connected(){
    if(!render) return;
    el('joinForm').hidden=true;
    el('inviteDevice').textContent='Neuen Code erstellen';
    el('pairIntro').textContent='Beide Listen und der Verlauf werden automatisch abgeglichen. Für jedes weitere Gerät einen neuen Einmalcode erstellen. Ein neuer Code ersetzt den vorherigen.';
  }
  async function exchange(){
    const t=token();
    if(!t) return;
    connected();
    let base=JSON.parse(localStorage.getItem(baseKey)||'{"rev":-1,"items":[]}');
    for(let n=0;n<6;n++){
      const local=current();
      const dirty=base.rev>=0 && JSON.stringify(local)!==JSON.stringify(base.items);
      if(dirty) status('Wird gespeichert …');
      const result=await rpc(t,dirty?'write':'read',{p_rev:base.rev,...(dirty?{p_items:local}:{})});
      if(t!==token()) return;
      if(result.saved!=null){
        base={rev:result.saved,items:local};
        localStorage.setItem(baseKey,JSON.stringify(base));
        if(JSON.stringify(current())===JSON.stringify(local)) break;
        continue;
      }
      devices=result.devices;
      if(render && !result.pending) el('inviteBox').hidden=true;
      if(!result.items) break;
      const latest=current();
      const combined=merge(base.items,latest,result.items);
      base={rev:result.rev,items:result.items};
      if(JSON.stringify(combined)!==JSON.stringify(latest)){
        localStorage.setItem(key,JSON.stringify(combined));
        if(render) render();
      }
      localStorage.setItem(baseKey,JSON.stringify(base));
      // Retain the local display order without generating writes on order alone.
      const remoteIndex=index(result.items);
      if(combined.length===result.items.length && combined.every(i=>JSON.stringify(i)===JSON.stringify(remoteIndex.get(i.uid)))){
        base.items=combined;
        localStorage.setItem(baseKey,JSON.stringify(base));
        break;
      }
    }
    if(JSON.stringify(current())!==JSON.stringify(base.items)) throw Error('retry');
    status('Synchronisiert · '+devices+(devices===1?' Gerät':' Geräte'));
  }
  async function sync(){
    if(!token()) return;
    if(running){queued=true;return;}
    running=true;
    try{
      if(navigator.locks) await navigator.locks.request('rezeptbuch-shopping',exchange);
      else await exchange();
      retry=false;
    }catch(e){
      retry=true;
      status(e.message==='denied'?'Gerätezugriff abgelehnt':'Lokal gespeichert · Abgleich ausstehend');
    }finally{
      running=false;
      if(queued){queued=false;sync();}
    }
  }
  function changed(){if(token()) sync();}
  async function pair(code){
    const info=el('pairInfo'), invite=el('inviteDevice'), join=el('joinForm').querySelector('button');
    if(code && token()) return;
    if(code && !/^[a-f0-9]{16}$/.test(code)){
      info.textContent='Bitte alle 16 Zeichen des Codes eingeben.';return;
    }
    if(!token() && current().length && !confirm('Beide lokalen Listen und den Kaufverlauf mit der gemeinsamen Liste zusammenführen? Alle verbundenen Geräte können die Einträge sehen und bearbeiten.')) return;
    invite.disabled=join.disabled=true;
    info.textContent='Verbindung wird hergestellt …';
    try{
      if(!token()){
        const t=(uid()+uid()).replaceAll('-','');
        const result=await rpc(t,code?'join':'start',code?{p_code:code}:{});
        devices=result.devices;
        localStorage.removeItem(baseKey);
        localStorage.setItem(sessionKey,t);
        el('joinCode').value='';
        connected();
      }
      await sync();
      if(!code){
        const result=await rpc(token(),'invite');
        el('pairCode').textContent=result.code.match(/.{4}/g).join('-').toUpperCase();
        el('inviteBox').hidden=false;
        info.textContent='Auf dem anderen Gerät „Geräte verbinden“ öffnen und den Code eingeben.';
      }else info.textContent='Gerät verbunden.';
    }catch(e){
      info.textContent=e.message==='denied'?'Code ungültig oder abgelaufen. Bitte einen neuen Code erstellen.':'Verbindung fehlgeschlagen. Bitte erneut versuchen.';
    }finally{invite.disabled=join.disabled=false;}
  }
  function init(reader,paint){
    read=reader;render=paint;
    if(render){
      el('inviteDevice').onclick=()=>pair('');
      el('joinForm').onsubmit=e=>{
        e.preventDefault();
        const code=el('joinCode').value.toLowerCase().replace(/[-\s]/g,'');
        if(code) pair(code);
      };
      el('copyCode').onclick=async()=>{
        try{await navigator.clipboard.writeText(el('pairCode').textContent);el('pairInfo').textContent='Code kopiert.';}
        catch{el('pairInfo').textContent='Bitte den Code markieren und kopieren.';}
      };
      if(token()) connected();
    }
    window.addEventListener('pageshow',sync);
    window.addEventListener('online',sync);
    window.addEventListener('storage',e=>{if(e.key===sessionKey) sync();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
    setInterval(()=>{if(!document.hidden && (render||retry))sync();},6000);
  }
  return {init,changed};
})();
