const $=id=>document.getElementById(id);
let fields=[],cur=0,e=0,d=0,timer,tt;
try{fields=JSON.parse(localStorage.getItem('haql')||'[]')}catch{}
const toast=t=>{$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),1800)};
const save=()=>{try{localStorage.setItem('haql',JSON.stringify(fields))}catch{toast('تعذر الحفظ')}};
const copy=async t=>{if(!t)return toast('لا يوجد شيء للنسخ');try{await navigator.clipboard.writeText(t);navigator.vibrate?.(30);toast('تم النسخ ✓')}catch{toast('تعذر النسخ')}};
const share=async t=>{if(!t)return toast('لا يوجد شيء للإرسال');if(!navigator.share)return copy(t);try{await navigator.share({text:t})}catch{}};
function btn(text,on,click){const b=document.createElement('button');b.textContent=text;if(on)b.setAttribute('aria-current','true');b.onclick=click;return b}
function render(){
  $('box').hidden=!fields.length;$('empty').hidden=!!fields.length;
  $('chips').replaceChildren(...(fields.length?[...fields.map((f,i)=>btn(f.name,i===cur,()=>{cur=i;render()})),btn('＋ حقل جديد',false,create)]:[]));
  clearInterval(timer);e++;d++;
  ['plain','cipher'].forEach(i=>$(i).value='');['enc','out'].forEach(i=>$(i).textContent='');
}
function ask(title,text,ok,show,done){
  $('dt').textContent=title;$('dp').textContent=text;$('ok').textContent=ok;
  $('f1').hidden=!show.includes(1);$('f2').hidden=!show.includes(2);$('f1').value=$('f2').value='';
  $('dlg').returnValue='';$('dlg').onclose=()=>{if($('dlg').returnValue==='ok')done($('f1').value.trim(),$('f2').value.trim())};
  $('dlg').showModal();
}
function add(name,key){
  const i=fields.findIndex(f=>f.key===key);
  cur=i<0?fields.push({name:name||'حقل '+(fields.length+1),key})-1:i;save();render();
}
function create(){ask('حقل جديد','سيُنشأ له مفتاح تلقائياً.','إنشاء',[1],n=>{add(n,newKey());toast('أُنشئ الحقل، انسخ مفتاحه')})}
$('first').onclick=create;
$('join').onclick=()=>ask('انضمام إلى حقل','الصق المفتاح الذي وصلك.','انضمام',[1,2],(n,k)=>validKey(k)?add(n,k):toast('المفتاح غير صحيح'));
$('copyKey').onclick=()=>copy(fields[cur].key);
$('shareKey').onclick=()=>share(fields[cur].key);
$('del').onclick=()=>ask('حذف «'+fields[cur].name+'»؟','سيُحذف مفتاحه ولا يمكن استرجاعه.','حذف',[],()=>{fields.splice(cur,1);cur=0;save();render()});
const tab=n=>[1,2].forEach(i=>{$('p'+i).hidden=i!==n;$('t'+i).setAttribute('aria-selected',i===n)});
$('t1').onclick=()=>tab(1);$('t2').onclick=()=>tab(2);
let sealed='';
$('plain').oninput=async()=>{
  const n=++e,t=$('plain').value;sealed='';clearInterval(timer);
  if(!t)return $('enc').textContent='';
  const r=await seal(fields[cur].key,t);if(n!==e)return;sealed=r;
  let s=0;timer=setInterval(()=>{s++;const k=Math.ceil(r.length*s/8);
    $('enc').textContent=r.slice(0,k)+Array.from(r.slice(k),()=>'#$%&*+=?@'[Math.random()*9|0]).join('');
    if(s>=8)clearInterval(timer)},30);
};
async function decrypt(){
  const n=++d,t=$('cipher').value;let r='';
  if(t)try{r=await open_(fields[cur].key,t)}catch{r='تعذر فك التشفير. تأكد من اختيار الحقل الصحيح ومن نسخ الرسالة كاملة.'}
  if(n===d)$('out').textContent=r;
}
$('cipher').oninput=decrypt;
$('paste').onclick=async()=>{try{$('cipher').value=await navigator.clipboard.readText();decrypt()}catch{toast('اسمح بالوصول للحافظة أو الصق يدوياً')}};
$('copyEnc').onclick=()=>copy(sealed);
$('shareEnc').onclick=()=>share(sealed);
$('copyOut').onclick=()=>copy($('out').textContent);
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
