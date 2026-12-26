const $=id=>document.getElementById(id);
let fields=[],cur=0,seq=0,sealed='',tt,done,needKey;
// أسماء التخزين قديمة (haql) حتى تبقى المفاتيح المحفوظة تعمل
try{fields=JSON.parse(localStorage.getItem('haql')||'[]');cur=+localStorage.getItem('haql-cur')||0}catch{}
const save=()=>{try{localStorage.setItem('haql',JSON.stringify(fields));localStorage.setItem('haql-cur',cur)}catch{toast('تعذّر الحفظ على الهاتف')}};
const ic=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
function toast(t){const el=$('toast');el.textContent=t;(document.querySelector('dialog[open]')||document.body).append(el);
  el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2200)}
async function copy(t,msg){try{await navigator.clipboard.writeText(t);navigator.vibrate?.(25);toast(msg)}catch{toast('تعذّر النسخ')}}
async function share(t,msg){if(!navigator.share)return copy(t,msg);try{await navigator.share({text:t})}catch{}}

/* الشاشة الواحدة: فارغة، أو رسالة تُشفَّر، أو رسالة مشفّرة تُقرأ */
let act=()=>{},act2=()=>{};
function actions(a,b){
  const set=(el,x)=>{el.hidden=!x;if(x)el.innerHTML=ic(x[0])+x[1]};
  set($('main'),a);set($('alt'),b);act=a?.[2];act2=b?.[2];
}
async function paste(){try{const t=await navigator.clipboard.readText();if(!t)return toast('الحافظة فارغة');$('text').value=t;update()}catch{toast('الصق يدوياً: اضغط مطوّلاً على مكان الكتابة')}}
function reset(){$('text').value='';update();$('text').focus()}
async function update(){
  const n=++seq,t=$('text').value,isSealed=/HQL1\.[\w-]{30,}/.test(t.replace(/\s/g,''));
  sealed='';$('text').hidden=false;$('result').hidden=true;
  if(!t.trim())return actions(['clipboard-text','لصق',paste]);
  if(!isSealed){
    actions(['paper-plane-tilt','إرسال مشفّرة',()=>sealed&&share(sealed,'نُسخت مشفّرة')],['copy','نسخ مشفّرة',()=>sealed&&copy(sealed,'نُسخت مشفّرة')]);
    const r=await seal(fields[cur].key,t);if(n===seq)sealed=r;return;
  }
  let text,found=-1;
  for(const i of [cur,...fields.keys()]){try{text=await open_(fields[i].key,t);found=i;break}catch{}}
  if(n!==seq)return;
  const ok=found>=0;
  $('text').hidden=true;$('result').hidden=false;$('text').blur();
  $('status').className=ok?'':'bad';
  $('status').innerHTML=ic(ok?'check':'warning-circle')+'<span></span>';
  $('status').lastChild.textContent=ok?'من «'+fields[found].name+'»':'لا يفتحها أي مفتاح عندك. انسخها كاملة، أو أضف مفتاح مرسلها.';
  $('out').textContent=ok?text:'';
  if(ok){if(found!==cur){cur=found;save();header()}
    actions(['copy','نسخ النص',()=>copy(text,'نُسخ النص')],['plus','رسالة جديدة',reset])}
  else actions(['key','إضافة مفتاح',have],['plus','رسالة جديدة',reset]);
}
function header(){$('kname').textContent=fields[cur]?.name||''}
function render(){
  if(!fields[cur])cur=0;
  const has=!!fields.length;$('box').hidden=$('keyBtn').hidden=!has;$('empty').hidden=has;
  header();if(has)update();
}

/* المفاتيح */
function list(){
  $('list').replaceChildren(...fields.map((f,i)=>{const b=document.createElement('button');
    b.textContent=f.name;b.setAttribute('aria-pressed',i===cur);
    if(i===cur)b.insertAdjacentHTML('beforeend',ic('check'));
    b.onclick=()=>{cur=i;save();header();update();$('keys').close()};return b}));
}
const openKeys=()=>{list();$('keys').showModal()};
function ask(o){
  $('keys').close();$('dt').textContent=o.title;$('dp').textContent=o.text;$('ok').textContent=o.ok;
  $('l1').hidden=!o.name;needKey=!!o.key;$('l2').hidden=!needKey;
  $('f1').value=$('f2').value=$('err').textContent='';done=o.done;$('dlg').showModal();
}
function add(name,key){
  const i=fields.findIndex(f=>f.key===key);
  cur=i<0?fields.push({name:name||'مفتاح '+(fields.length+1),key})-1:i;save();render();
}
function create(){ask({title:'مفتاح جديد',text:'سمّه باسم من ستراسله.',ok:'إنشاء المفتاح',name:true,done:n=>{add(n,newKey());openKeys();toast('الآن أرسل المفتاح لصاحبك')}})}
function have(){ask({title:'لديّ مفتاح',text:'الصق المفتاح الذي وصلك.',ok:'إضافة المفتاح',name:true,key:true,done:(n,k)=>{add(n,k);toast('أُضيف المفتاح')}})}
$('form').onsubmit=e=>{e.preventDefault();const k=$('f2').value.replace(/\s/g,'');
  if(needKey&&!validKey(k)){$('err').textContent='المفتاح ناقص. انسخه كاملاً ثم الصقه.';return}
  $('dlg').close();done($('f1').value.trim(),k)};
$('cancel').onclick=()=>$('dlg').close();
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d)d.close()});
$('first').onclick=$('newKey').onclick=create;
$('have').onclick=$('addKey').onclick=have;
$('keyBtn').onclick=openKeys;
$('shareKey').onclick=()=>share(fields[cur].key,'نُسخ المفتاح');
$('del').onclick=()=>ask({title:'حذف مفتاح «'+fields[cur].name+'»؟',text:'لن تُقرأ رسائله على هذا الهاتف بعد الحذف.',ok:'حذف المفتاح',done:()=>{fields.splice(cur,1);cur=0;save();render()}});
$('text').oninput=update;
$('main').onclick=()=>act();$('alt').onclick=()=>act2();
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
