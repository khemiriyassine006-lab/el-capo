const $=s=>document.querySelector(s),f=$('#f');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const STATUS=['Nouvelle','Confirmée','Expédiée','Livrée','Annulée'];
const LABEL={'Nouvelle':'New','Confirmée':'Confirmed','Expédiée':'Shipped','Livrée':'Delivered','Annulée':'Cancelled'};
const dt=n=>(+n).toFixed(3).replace('.',',')+' DT';
const src=s=>/^(https?:|\/)/.test(s)?s:'/'+s;
let products=[],images=[],id=null;
const say=t=>$('#msg').textContent=t;
async function api(path,opt={}){
  const r=await fetch('/api/'+path,opt),d=await r.json().catch(()=>({}));
  if(!r.ok){if(r.status===401&&path!=='login'){$('#app').hidden=true;$('#login').hidden=false}throw new Error(d.error||'Erreur '+r.status)}
  return d;
}
const send=(path,method,body)=>api(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const run=fn=>async e=>{e?.preventDefault();say('');try{await fn(e)}catch(x){say(x.message)}};
async function load(){
  const orders=await api('admin/orders');products=await api('products');
  $('#login').hidden=true;$('#app').hidden=false;
  $('#list').innerHTML=products.map(p=>`<div class="line"><img src="${esc(src(p.images[0]||'images/a-venir.svg'))}" alt="" width="56" height="70" style="object-fit:cover"><div style="flex:1">${esc(p.name)}<br>${dt(p.salePrice??p.price)} · ${p.category==='Femme'?'Women':'Men'} · ${p.inStock?'In stock':'Out of stock'}</div><div><button class="chip" data-edit="${esc(p.id)}">Edit</button> <button class="chip" data-del="${esc(p.id)}">Delete</button></div></div>`).join('');
  $('#orders').innerHTML=orders.map(o=>`<div class="line"><div><strong>${esc(o.full_name)}</strong> · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${new Date(o.date).toLocaleString('fr-TN')}<br>${esc(o.address)}, ${esc(o.city)}, ${esc(o.governorate)}<br>${o.items.map(i=>`${i.qty} × ${esc(i.name)} ${esc(i.color)} (${dt(i.price)})`).join('<br>')}<br><strong>${dt(o.total)}${o.fee==null?' + delivery':''}</strong><label>Status<select data-order="${esc(o.id)}">${STATUS.map(s=>`<option value="${s}"${s===o.status?' selected':''}>${LABEL[s]}</option>`).join('')}</select></label></div></div>`).join('')||'<p>No orders yet.</p>';
}
const pics=()=>$('#pics').innerHTML=images.map((s,i)=>`<div style="flex:none;width:80px"><img src="${esc(src(s))}" alt="" width="80" height="100" style="object-fit:cover"><button type="button" class="chip" data-first="${i}" aria-label="Make main photo">★</button> <button type="button" class="chip" data-rm="${i}" aria-label="Remove">×</button></div>`).join('');
function edit(p){
  f.reset();f.hidden=false;id=p?.id??null;images=[...(p?.images||[])];
  if(p)for(const k of ['name','description','category','type','collection','price','salePrice'])f.elements[k].value=p[k]??'';
  f.elements.inStock.checked=p?p.inStock:true;f.elements.isNew.checked=!!p?.isNew;f.elements.bestSeller.checked=!!p?.bestSeller;pics();f.scrollIntoView();
}
async function shrink(file){
  const img=await createImageBitmap(file),k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');
  c.width=img.width*k;c.height=img.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.9));
}
$('#login').onsubmit=run(async e=>{await send('login','POST',{password:e.target.password.value});e.target.reset();await load()});
$('#logout').onclick=run(async()=>{await send('logout','POST',{});location.reload()});
$('#new').onclick=()=>edit();$('#cancel').onclick=()=>f.hidden=true;
f.onsubmit=run(async()=>{
  $('#save').disabled=true;say('Saving…');
  try{
    for(const file of f.elements.files.files){const body=await shrink(file);images.push((await api('admin/image',{method:'POST',headers:{'Content-Type':'image/jpeg'},body})).url)}
    f.elements.files.value='';pics();const v=f.elements;
    await send('admin/products','POST',{id,images,name:v.name.value,description:v.description.value,category:v.category.value,price:v.price.value,salePrice:v.salePrice.value,inStock:v.inStock.checked,isNew:v.isNew.checked,bestSeller:v.bestSeller.checked,type:v.type.value,collection:v.collection.value});
    f.hidden=true;await load();say('Saved. Your website is updated.');
  }finally{$('#save').disabled=false}
});
document.addEventListener('click',run0);
function run0(e){
  const d=e.target.dataset;
  if(d.tab){document.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-pressed',t===e.target));f.hidden=true;$('#products').hidden=d.tab!=='products';$('#orders').hidden=d.tab!=='orders';run(load)()}
  if(d.edit)edit(products.find(p=>p.id===d.edit));
  if(d.rm){images.splice(+d.rm,1);pics()}
  if(d.first){images.unshift(...images.splice(+d.first,1));pics()}
  if(d.del){if(!d.sure){d.sure=1;e.target.textContent='Confirm delete';return}run(async()=>{await api('admin/products/'+encodeURIComponent(d.del),{method:'DELETE'});await load()})()}
}
document.addEventListener('change',e=>{const o=e.target.dataset.order;if(o)run(async()=>{await send('admin/orders/'+o,'PATCH',{status:e.target.value});say('Status updated.')})()});
load().catch(()=>{});
