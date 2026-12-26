const b64=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const newKey=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
const validKey=k=>/^[A-Za-z0-9_-]{43}$/.test(k);
const imp=k=>crypto.subtle.importKey('raw',unb64(k),'AES-GCM',false,['encrypt','decrypt']);
async function seal(k,text){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await imp(k),new TextEncoder().encode(text)));
  const all=new Uint8Array(12+c.length);all.set(iv);all.set(c,12);
  return 'HQL1.'+b64(all);
}
async function open_(k,msg){
  const m=msg.replace(/\s/g,'').match(/HQL1\.([A-Za-z0-9_-]+)/);
  if(!m)throw new Error('format');
  const a=unb64(m[1]);
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},await imp(k),a.slice(12)));
}
