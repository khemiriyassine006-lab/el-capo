const SOON='images/a-venir.svg';
const $=s=>document.querySelector(s);
const esc=v=>String(v).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const unit=p=>p.salePrice??p.price;
const tnd=n=>n==null?'Prix à confirmer':n.toFixed(3).replace('.',',')+' DT';
const price=p=>p.salePrice!=null&&p.price!=null?`<s>${tnd(p.price)}</s>${tnd(p.salePrice)}`:tnd(unit(p));
let products=[],settings={},cart=[],cat={},sending=false;
const find=id=>products.find(p=>p.id===id);
function save(){try{localStorage.setItem('elcapo',JSON.stringify(cart))}catch{}}
function total(){if(cart.some(l=>unit(find(l.id))==null))return 'à confirmer';return tnd(cart.reduce((s,l)=>s+Math.round(unit(find(l.id))*1000)*l.qty,0)/1000)}
const fee=()=>typeof settings.deliveryFee==='number'?settings.deliveryFee:null;
const feeText=()=>fee()==null?'à confirmer par téléphone':tnd(fee());
const recap=()=>`<p>Articles : ${total()}<br>Livraison : ${feeText()}<br><strong>Total : ${fee()==null?total()+' + livraison':tnd(cart.reduce((s,l)=>s+unit(find(l.id))*l.qty,0)+fee())}</strong></p>`;
const text=l=>{const p=find(l.id);return `${p.name} | Couleur : ${l.color||'-'} | Qté : ${l.qty} | Prix unitaire : ${tnd(unit(p))}`};
const typeOf=p=>p.type||(/\bset\b/i.test(p.name)?'Sets':'');
const off=p=>p.salePrice!=null?Math.round((1-p.salePrice/p.price)*100):0;
const img=(p,i=0)=>p?.images?.[i]||SOON;
const card=p=>`<article class="card"><a href="#produit-${esc(p.id)}"><figure>${off(p)?`<span class="badge sale">-${off(p)}%</span>`:p.isNew?'<span class="badge">Nouveau</span>':''}${(p.images?.length?p.images:[SOON]).slice(0,2).map((s,i)=>`<img src="${esc(s)}" alt="${i?'':esc(p.name)}" loading="lazy">`).join('')}</figure><h3>${esc(p.name)}</h3><p>${price(p)}</p></a><button type="button" class="quick" data-quick="${esc(p.id)}" ${p.inStock?'':'disabled'}>${p.inStock?'Ajouter au panier':'Épuisé'}</button></article>`;
const row=(t,l,href)=>l.length?`<section class="w"><div class="head"><h2>${t}</h2>${href?`<a href="${href}">Tout voir</a>`:''}</div><div class="grid products">${l.slice(0,8).map(card).join('')}</div></section>`:'';
const tile=(t,sub,p,href)=>`<a class="tile" href="${href}"><img src="${esc(img(p))}" alt="" loading="lazy"><span><strong>${t}</strong>${sub}</span></a>`;
let sort='new',max='',only='';
function home(){
  const men=products.filter(p=>p.category==='Homme'),women=products.filter(p=>p.category==='Femme'),sale=products.filter(off),cols=[...new Set(products.map(p=>p.collection).filter(Boolean))];
  return `<a class="hero-full" href="#c/Homme"><img class="banner" src="images/hero.jpg" alt="Collection El Capo"><div class="fallback"><div><p>El Capo Fashion</p><h1>L’élégance comme style de vie.</h1><span class="btn">Découvrir la collection</span></div><img src="${esc(img(men[0]||products[0]))}" alt=""></div></a>
  <div class="w tiles">${tile('Homme','Voir la sélection',men[1]||men[0],'#c/Homme')}${tile('Femme','Voir la sélection',women[0],'#c/Femme')}</div>
  ${row('Nouveautés',products.filter(p=>p.isNew),'#c/new')}${row('Meilleures ventes',products.filter(p=>p.bestSeller))}
  <a class="strip" href="#c/collection"><h2>Des ensembles pensés pour s’accorder</h2><span>Voir la collection</span></a>
  ${cols.length?`<section class="w"><div class="head"><h2>Collections</h2></div><div class="tiles">${cols.map(c=>tile(esc(c),'Découvrir',products.find(p=>p.collection===c),'#c/collection/'+encodeURIComponent(c))).join('')}</div></section>`:''}
  ${row('Offres',sale,'#c/sale')}${row('La collection',products,'#c/collection')}
  ${settings.instagram?`<section class="w" style="text-align:center"><h2>Suivez El Capo</h2><a class="btn" href="${esc(settings.instagram)}" target="_blank" rel="noopener">Instagram</a></section>`:''}`;
}
function listing(kind,sub){
  const names={Homme:'Homme',Femme:'Femme',new:'Nouveautés',collection:'Collection',acc:'Accessoires',sale:'Soldes',q:'Recherche'};
  let l=products.filter(p=>kind==='new'?p.isNew:kind==='sale'?off(p):kind==='acc'?typeOf(p)==='Accessories':kind==='q'?`${p.name} ${p.description}`.toLowerCase().includes(sub.toLowerCase()):kind==='collection'?!sub||p.collection===sub:p.category===kind&&(!sub||typeOf(p)===sub));
  const banner=l[0],types=[...new Set(l.map(typeOf).filter(Boolean))];
  l=l.filter(p=>(!max||unit(p)<=+max)&&(!only||p.category===only||typeOf(p)===only));
  l=sort==='new'?[...l].sort((a,b)=>b.isNew-a.isNew):[...l].sort((a,b)=>sort==='up'?unit(a)-unit(b):unit(b)-unit(a));
  const label=sub?(kind==='q'?`« ${esc(sub)} »`:esc(document.querySelector(`.mega a[href="${location.hash}"]`)?.textContent||sub)):names[kind]||'Boutique';
  const opt=(v,t,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(t)}</option>`;
  return `<div class="catbanner"><img src="${esc(img(banner))}" alt=""><h1>${label}</h1></div><section class="w"><div class="filters">
  <label>Trier<select data-f="sort">${opt('new','Nouveautés d’abord',sort)}${opt('up','Prix croissant',sort)}${opt('down','Prix décroissant',sort)}</select></label>
  <label>Catégorie<select data-f="only">${opt('','Toutes',only)}${['Homme','Femme',...types].map(t=>opt(t,document.querySelector(`.mega a[href$="/${t}"]`)?.textContent||t,only)).join('')}</select></label>
  <label>Prix max (DT)<select data-f="max">${['',100,150,200,250].map(v=>opt(String(v),v||'Tous',max)).join('')}</select></label></div>
  <p>${l.length} article(s)</p><div class="grid products">${l.map(card).join('')||'<p>Aucun article pour le moment.</p>'}</div></section>`;
}
let last='';
function grid(){
  const h=location.hash;if(h.startsWith('#produit-'))return $('#view').children.length>1||($('#view').innerHTML=home());
  if(h!==last){max='';only='';last=h}
  const [root,kind,sub]=h.split('/');
  $('#view').innerHTML=root==='#c'?listing(kind,sub&&decodeURIComponent(sub)):home();
}
function detail(p){
  const pics=p.images?.length?p.images:[SOON];
  const select=(n,label,a=[])=>a.length?`<label>${label}<select name="${n}" required><option value="">Choisir</option>${a.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>`:'';
  $('#product').innerHTML=`<button type="button" class="x" data-close aria-label="Fermer">×</button><div class="two"><div><img id="main" src="${esc(pics[0])}" alt="${esc(p.name)}"><div class="thumbs">${pics.map((s,i)=>`<button type="button" data-img="${esc(s)}" aria-label="Photo ${i+1}"><img src="${esc(s)}" alt=""></button>`).join('')}</div></div>
  <form id="add" data-id="${esc(p.id)}"><h2>${esc(p.name)}</h2><p>${price(p)}</p><p dir="auto">${esc(p.description)}</p>${select('color','Couleur',p.colors)}<label>Quantité<input name="qty" type="number" min="1" max="20" value="1" required></label><button class="btn full" ${p.inStock?'':'disabled'}>${p.inStock?'Ajouter au panier':'Épuisé'}</button></form></div><h3>Vous aimerez aussi</h3><div class="grid products">${products.filter(x=>x.id!==p.id&&x.category===p.category).slice(0,4).map(card).join('')}</div>`;
  $('#product').scrollTop=0;
  if(!$('#product').open)$('#product').showModal();
}
function renderCart(){
  $('#count').textContent=cart.reduce((s,l)=>s+l.qty,0);
  $('#lines').innerHTML=cart.map((l,i)=>`<div class="line"><img class="mini" src="${esc(img(find(l.id)))}" alt=""><div>${esc(text(l))}<br><button type="button" class="chip" data-remove="${i}">Retirer</button></div><input type="number" min="1" max="20" value="${l.qty}" data-qty="${i}" aria-label="Quantité"></div>`).join('')||'<p>Votre panier est vide.</p>';
  $('#total').innerHTML=cart.length?recap():'';
  $('#checkout').disabled=!cart.length;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if('close' in d)t.closest('dialog').close();
  if('cart' in d){renderCart();$('#cart').showModal()}
  if(d.quick){const p=find(d.quick);if(p.colors?.length)location.hash='produit-'+p.id;else{add({id:p.id,color:'',qty:1});$('#cart').showModal()}}
  if(t.id==='burger')t.setAttribute('aria-expanded',$('#menu').classList.toggle('open'));
  if(t.classList.contains('more'))t.parentElement.classList.toggle('open');
  if(t.id==='account'){fill($('#meform'));$('#me').showModal()}
  
  if(d.img)$('#main').src=d.img;
  if(d.remove){cart.splice(+d.remove,1);save();renderCart()}
  if(t.id==='checkout'){
    $('#cart').close();const f=$('#order form');f.hidden=false;$('#done').hidden=true;$('#error').hidden=true;
    $('#summary').innerHTML=cart.map(l=>`<div class="line">${esc(text(l))}</div>`).join('')+recap();
    fill(f);$('#order').showModal();
  }
});
document.addEventListener('change',e=>{const i=e.target.dataset.qty;if(i!=null){cart[i].qty=Math.min(20,Math.max(1,parseInt(e.target.value)||1));save();renderCart()}});
document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='add'){
    const v=new FormData(f),l={id:f.dataset.id,color:v.get('color')||'',qty:+v.get('qty')};
    add(l);$('#product').close();$('#cart').showModal();return;
  }
  if(f.id==='search'){const q=new FormData(f).get('q').trim();if(q)location.hash='c/q/'+encodeURIComponent(q);return}
  if(f.id==='meform'){keep(f);$('#me').close();return}
  if(sending||!cart.length)return;
  sending=true;const b=$('#send');b.disabled=true;b.textContent='Envoi en cours…';$('#error').hidden=true;
  f.order_details.value=cart.map(text).join('\n');f.order_total.value=fee()==null?total()+' + livraison':tnd(cart.reduce((s,l)=>s+unit(find(l.id))*l.qty,0)+fee());f.delivery_fee.value=feeText();
  try{
    const data=Object.fromEntries(new FormData(f));
    f.dataset.id||=crypto.randomUUID();
    const r=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id:f.dataset.id,items:cart,subtotal:cart.reduce((s,l)=>s+Math.round(unit(find(l.id))*1000)*l.qty,0)/1000})});
    if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||`Erreur ${r.status}`);
    fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(f)).toString()}).catch(()=>{});
    keep(f);cart=[];save();renderCart();f.reset();delete f.dataset.id;f.hidden=true;$('#done').hidden=false;
  }catch(x){$('#error').textContent=x instanceof TypeError?'Connexion impossible. Vérifiez votre connexion puis réessayez.':`Commande non enregistrée : ${x.message}.`;$('#error').hidden=false}
  sending=false;b.disabled=false;b.textContent='Confirmer la commande';
});
fetch('settings.json',{cache:'no-cache'}).then(r=>r.json()).then(s=>settings=s).catch(()=>{}).then(()=>fetch('/api/products')).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
  products=d;
  try{cart=JSON.parse(localStorage.getItem('elcapo')||'[]').map(({size,...l})=>l).filter(l=>find(l.id)?.inStock)}catch{cart=[]}
  grid();renderCart();route();
}).catch(()=>$('#view').innerHTML='<p class="w">Le catalogue ne peut pas être chargé. Actualisez la page.</p>');
function add(l){const same=cart.find(x=>x.id===l.id&&x.color===l.color);same?same.qty=Math.min(20,same.qty+l.qty):cart.push(l);save();renderCart()}
const ME=['full_name','phone','city','address'];
function keep(f){try{localStorage.setItem('elcapo-me',JSON.stringify(Object.fromEntries(ME.map(k=>[k,f.elements[k].value]))))}catch{}}
function fill(f){try{const d=JSON.parse(localStorage.getItem('elcapo-me')||'{}');ME.forEach(k=>{if(d[k]&&!f.elements[k].value)f.elements[k].value=d[k]})}catch{}}
function route(){const p=location.hash.startsWith('#produit-')&&find(decodeURIComponent(location.hash.slice(9)));if(p)detail(p);else if($('#product').open)$('#product').close()}
addEventListener('hashchange',()=>{if(!location.hash.startsWith('#produit-')){grid();scrollTo(0,0)}$('#menu').classList.remove('open');document.querySelectorAll('.item.open').forEach(x=>x.classList.remove('open'));route()});
document.addEventListener('change',e=>{const k=e.target.dataset.f;if(!k)return;const v=e.target.value;if(k==='sort')sort=v;if(k==='max')max=v;if(k==='only')only=v;grid()});
$('#product').addEventListener('close',()=>{if(location.hash.startsWith('#produit-'))history.replaceState(null,'',location.pathname+(last.startsWith('#c')?last:''))});
document.addEventListener('error',e=>{const i=e.target;if(i.classList?.contains('banner')){i.parentElement.classList.add('nobanner');return i.remove()}if(i.tagName==='IMG'&&!i.src.endsWith(SOON))i.src=SOON},true);
