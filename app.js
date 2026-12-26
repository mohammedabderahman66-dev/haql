const $=id=>document.getElementById(id);
let fields=[],cur=0,e=0,d=0;
try{fields=JSON.parse(localStorage.getItem('haql')||'[]')}catch{}
const say=t=>$('msg').textContent=t;
const save=()=>{try{localStorage.setItem('haql',JSON.stringify(fields))}catch{say('تعذر الحفظ في هذا المتصفح')}};
const copy=async t=>{if(!t)return;try{await navigator.clipboard.writeText(t);say('تم النسخ')}catch{say('تعذر النسخ')}};
function render(){
  $('box').hidden=!fields.length;
  $('list').replaceChildren(...fields.map((f,i)=>new Option(f.name,i)));
  $('list').value=cur;$('key').hidden=true;
  ['plain','enc','cipher','out'].forEach(i=>$(i).value='');e++;d++;
}
function add(key){
  const name=prompt('اسم الحقل','حقل '+(fields.length+1));
  if(name===null)return;
  cur=fields.push({name:name.trim()||'حقل',key})-1;save();render();
}
$('new').onclick=()=>add(newKey());
$('join').onclick=()=>{const k=(prompt('الصق المفتاح')||'').trim();if(!k)return;validKey(k)?add(k):say('المفتاح غير صحيح')};
$('list').onchange=()=>{cur=+$('list').value;render()};
$('copyKey').onclick=()=>copy(fields[cur].key);
$('show').onclick=()=>{$('key').textContent=fields[cur].key;$('key').hidden=!$('key').hidden};
$('del').onclick=()=>{if(confirm('حذف الحقل ومفتاحه نهائياً؟')){fields.splice(cur,1);cur=0;save();render()}};
$('plain').oninput=async()=>{const n=++e,t=$('plain').value,r=t?await seal(fields[cur].key,t):'';if(n===e)$('enc').value=r};
$('cipher').oninput=async()=>{const n=++d,t=$('cipher').value;let r='';
  if(t)try{r=await open_(fields[cur].key,t)}catch{r='تعذر فك التشفير: تأكد من الحقل ومن نسخ الرسالة كاملة'}
  if(n===d)$('out').value=r};
$('copyEnc').onclick=()=>copy($('enc').value);
$('backup').onclick=()=>fields.length?copy(JSON.stringify(fields)):say('لا توجد حقول');
$('restore').onclick=()=>{try{
  const t=prompt('الصق النسخة الاحتياطية');if(!t)return;
  for(const f of JSON.parse(t))if(validKey(f.key)&&!fields.some(x=>x.key===f.key))fields.push({name:String(f.name),key:f.key});
  save();render();say('تمت الاستعادة')}catch{say('النسخة غير صحيحة')}};
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
