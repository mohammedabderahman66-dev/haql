const $=id=>document.getElementById(id);
let fields=[],cur=0,e=0,d=0,timer,tt,sealed='';
try{fields=JSON.parse(localStorage.getItem('haql')||'[]')}catch{}
function toast(t){const el=$('toast');el.textContent=t;
  // يظهر الإشعار فوق النافذة المفتوحة إن وجدت
  (document.querySelector('dialog[open]')||document.body).append(el);
  el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2000)}
const save=()=>{try{localStorage.setItem('haql',JSON.stringify(fields))}catch{toast('تعذّر الحفظ على الهاتف')}};
async function copy(t,msg='نُسخ'){if(!t)return;try{await navigator.clipboard.writeText(t);navigator.vibrate?.(25);toast(msg)}catch{toast('تعذّر النسخ')}}
async function share(t){if(!navigator.share)return copy(t);try{await navigator.share({text:t})}catch{}}

/* رسم الحقل: يُشتق من بصمة المفتاح، فيتطابق على كل هاتف يملك المفتاح نفسه */
const digest=async k=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k)));
function drawPlot(h){
  const sky=['#123d28','#1d3c5c','#4a2c52','#5a3320'][h[0]%4];
  const soil=['#2f8a52','#9a6a2f','#2b7a78','#7d8a2c'][h[1]%4];
  const crop=['#a8d86e','#f3cf6a','#8fd6c4','#f0a066'][h[2]%4];
  const hz=62+h[3]%28, vx=60+h[4]%240, sx=40+h[5]%280, n=4+h[6]%5;
  const w=720/n;let rows='';
  for(let i=0;i<n;i++){const x=-180+i*w+h[7+i]%14, t=w*(.3+(h[16+i]%35)/100);
    rows+=`<path d="M${vx} ${hz}L${x} 160H${x+t}Z"/>`}
  return `<svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="360" height="150" fill="${sky}"/><circle cx="${sx}" cy="${hz-12}" r="${24+h[25]%12}" fill="#f6c445"/><path d="M0 ${hz}H360V150H0Z" fill="${soil}"/><g fill="${crop}">${rows}</g></svg>`;
}
async function paintField(f){
  const h=await digest(f.key);if(fields[cur]!==f)return;
  $('plot').innerHTML=drawPlot(h);
  $('code').textContent=[...h.slice(26,30)].map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase().replace(/(.{4})/,'$1 ');
}
function chip(text,on,click){const b=document.createElement('button');b.textContent=text;if(on)b.setAttribute('aria-current','true');b.onclick=click;return b}
function render(){
  if(cur>=fields.length)cur=0;
  $('box').hidden=!fields.length;$('empty').hidden=!!fields.length;
  const add=chip('حقل جديد',false,create);
  add.insertAdjacentHTML('afterbegin','<svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg>');
  $('chips').replaceChildren(...fields.map((f,i)=>chip(f.name,i===cur,()=>{if(i!==cur){cur=i;render()}})),add);
  clear('plain');clear('cipher');
  if(fields.length){$('fname').textContent=fields[cur].name;paintField(fields[cur]);
    $('chips').children[cur].scrollIntoView({block:'nearest',inline:'nearest'})}
}

/* تشفير */
function setSealed(v){sealed=v;$('shareEnc').disabled=$('copyEnc').disabled=!v;
  $('sealHint').textContent=v?'مشفّرة وجاهزة للإرسال':'ستظهر الرسالة المشفّرة هنا وأنت تكتب'}
async function encrypt(){
  const n=++e,t=$('plain').value;clearInterval(timer);setSealed('');
  document.querySelector('[data-clear=plain]').hidden=!t;
  if(!t){$('enc').textContent='';return}
  const r=await seal(fields[cur].key,t);if(n!==e)return;setSealed(r);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){$('enc').textContent=r;return}
  let s=0;timer=setInterval(()=>{s++;const k=Math.ceil(r.length*s/8);
    $('enc').textContent=r.slice(0,k)+Array.from(r.slice(k),()=>'#$%&*+=?@'[Math.random()*9|0]).join('');
    if(s>=8)clearInterval(timer)},30);
}

/* قراءة: يُجرَّب الحقل الحالي أولاً ثم بقية الحقول */
async function decrypt(){
  const n=++d,t=$('cipher').value.trim();
  document.querySelector('[data-clear=cipher]').hidden=!t;
  if(!t){$('openBox').hidden=true;return}
  let text=null,found=-1;
  for(const i of [cur,...fields.keys()]){try{text=await open_(fields[i].key,t);found=i;break}catch{}}
  if(n!==d)return;
  const ok=found>=0;
  if(ok&&found!==cur){cur=found;[...$('chips').children].forEach((c,i)=>c.toggleAttribute('aria-current',i===cur));
    $('fname').textContent=fields[cur].name;paintField(fields[cur])}
  $('openBox').hidden=false;$('openBox').classList.toggle('fail',!ok);
  $('openHint').innerHTML=`<svg class="ic" aria-hidden="true"><use href="#i-${ok?'check-circle':'warning-circle'}"/></svg><span></span>`;
  $('openHint').lastChild.textContent=ok?'فُتحت بمفتاح «'+fields[found].name+'»':'لم تُفتح. انسخ الرسالة كاملة، أو انضم إلى حقلها بمفتاحه.';
  $('out').textContent=ok?text:'';$('out').hidden=$('copyOut').hidden=!ok;
}
function clear(id){$(id).value='';id==='plain'?encrypt():decrypt()}

/* النوافذ */
let done,needKey;
function ask(o){
  $('dt').textContent=o.title;$('dp').textContent=o.text;$('ok').textContent=o.ok;
  $('l1').hidden=!o.name;needKey=!!o.key;$('l2').hidden=!needKey;
  $('f1').value=$('f2').value=$('err').textContent='';done=o.done;$('dlg').showModal();
}
$('form').onsubmit=ev=>{ev.preventDefault();const k=$('f2').value.replace(/\s/g,'');
  if(needKey&&!validKey(k)){$('err').textContent='المفتاح ناقص أو غير صحيح. انسخه كاملاً (٤٣ حرفاً).';return}
  $('dlg').close();done($('f1').value.trim(),k)};
$('pasteKey').onclick=async()=>{try{$('f2').value=(await navigator.clipboard.readText()).trim()}catch{$('err').textContent='اسمح بالوصول إلى الحافظة، أو الصق يدوياً.'}};
function add(name,key){
  const i=fields.findIndex(f=>f.key===key);
  cur=i<0?fields.push({name:name||'حقل '+(fields.length+1),key})-1:i;save();render();return i<0;
}
function create(){ask({title:'حقل جديد',text:'سيُنشأ له مفتاح سري على هاتفك.',ok:'إنشاء الحقل',name:true,done:n=>{add(n,newKey());$('menu').showModal();toast('أُنشئ الحقل. سلّم مفتاحه لصاحبك')}})}
$('first').onclick=create;
$('join').onclick=()=>ask({title:'انضمام إلى حقل',text:'الصق المفتاح الذي وصلك.',ok:'انضمام',name:true,key:true,done:(n,k)=>toast(add(n,k)?'انضممت إلى الحقل':'هذا الحقل عندك من قبل')});
$('more').onclick=()=>$('menu').showModal();
$('copyKey').onclick=()=>copy(fields[cur].key,'نُسخ المفتاح');
$('shareKey').onclick=()=>share(fields[cur].key);
$('del').onclick=()=>{$('menu').close();ask({title:'حذف «'+fields[cur].name+'»؟',text:'يُحذف المفتاح من هذا الهاتف. إن لم يكن محفوظاً عند أحد فلن تُقرأ رسائله أبداً.',ok:'حذف الحقل',done:()=>{fields.splice(cur,1);cur=0;save();render()}})};
document.querySelectorAll('dialog').forEach(g=>g.addEventListener('click',ev=>{if(ev.target===g||ev.target.closest('[data-close]'))g.close()}));
const tab=n=>{[1,2].forEach(i=>{$('p'+i).hidden=i!==n;$('t'+i).setAttribute('aria-selected',i===n)});document.querySelector('.tabs').classList.toggle('two',n===2)};
$('t1').onclick=()=>tab(1);$('t2').onclick=()=>tab(2);
$('plain').oninput=encrypt;$('cipher').oninput=decrypt;
document.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>{clear(b.dataset.clear);$(b.dataset.clear).focus()});
$('paste').onclick=async()=>{try{$('cipher').value=await navigator.clipboard.readText();decrypt()}catch{toast('اسمح بالوصول للحافظة أو الصق يدوياً')}};
$('copyEnc').onclick=()=>copy(sealed,'نُسخت الرسالة المشفّرة');
$('shareEnc').onclick=()=>share(sealed);
$('copyOut').onclick=()=>copy($('out').textContent);
digest('حقل').then(h=>$('demoPlot').innerHTML=drawPlot(h));
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
