import { getStore } from '@netlify/blobs';
import { createHmac, createHash, timingSafeEqual, randomUUID } from 'node:crypto';
import seed from '../../public/products.json' with { type: 'json' };
import settings from '../../public/settings.json' with { type: 'json' };

export const config = { path: '/api/*' };
const STATUS = ['Nouvelle', 'Confirmée', 'Expédiée', 'Livrée', 'Annulée'];
const db = () => getStore({ name: 'elcapo', consistency: 'strong' });
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const sign = v => createHmac('sha256', process.env.SESSION_SECRET + process.env.ADMIN_PASSWORD).update(v).digest('hex');
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const configured = () => (process.env.ADMIN_PASSWORD || '').length >= 12 && (process.env.SESSION_SECRET || '').length >= 32;
const logged = req => {
  const [exp, sig] = (/(?:^|; )s=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1] || '').split('.');
  return configured() && !!sig && +exp > Date.now() && same(sig, sign(exp));
};
const products = async () => (await db().get('products', { type: 'json' })) ?? seed;
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const money = v => Number.isFinite(+v) && +v > 0 ? Math.round(+v * 1000) / 1000 : null;

export default async (req, context) => {
  const url = new URL(req.url), [, , a, b, c] = url.pathname.split('/'), m = req.method;
  if (m === 'GET' && a === 'products') return json(await products());
  if (m === 'GET' && a === 'img') {
    const r = await db().getWithMetadata('img/' + b, { type: 'arrayBuffer' });
    return r ? new Response(r.data, { headers: { 'Content-Type': r.metadata.type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable' } }) : json({}, 404);
  }
  if (m !== 'GET' && req.headers.get('origin') !== url.origin) return json({ error: 'Origine refusée' }, 403);

  if (m === 'POST' && a === 'order') {
    const o = await req.json().catch(() => null);
    if (!o || o['bot-field'] || !/^[\w-]{10,50}$/.test(o.id)) return json({ error: 'Commande invalide' }, 400);
    const customer = { full_name: str(o.full_name, 80), phone: str(o.phone, 20), governorate: str(o.governorate, 40), city: str(o.city, 60), address: str(o.address, 300) };
    if (Object.values(customer).some(v => !v) || !/^(\+216)?\d{8}$/.test(customer.phone.replace(/\s/g, ''))) return json({ error: 'Vérifiez vos coordonnées' }, 400);
    const list = await products(), items = [];
    for (const l of Array.isArray(o.items) ? o.items.slice(0, 50) : []) {
      const p = list.find(x => x.id === l.id), qty = Math.floor(+l.qty);
      if (!p || !p.inStock || !(qty >= 1 && qty <= 20)) return json({ error: 'Un article n’est plus disponible' }, 409);
      items.push({ name: p.name, color: str(l.color, 40), qty, price: p.salePrice ?? p.price });
    }
    if (!items.length) return json({ error: 'Panier vide' }, 400);
    const subtotal = items.reduce((s, i) => s + Math.round(i.price * 1000) * i.qty, 0) / 1000;
    if (subtotal !== o.subtotal) return json({ error: 'Les prix ont changé, actualisez la page' }, 409);
    const fee = typeof settings.deliveryFee === 'number' ? settings.deliveryFee : null;
    const order = { id: o.id, date: new Date().toISOString(), status: STATUS[0], ...customer, items, subtotal, fee, total: subtotal + (fee ?? 0) };
    await db().setJSON('order/' + o.id, order, { onlyIfNew: true });
    return json({ ok: true });
  }

  if (m === 'POST' && a === 'login') {
    if (!configured()) return json({ error: 'Set ADMIN_PASSWORD (12+ characters) and SESSION_SECRET (32+) in Netlify' }, 500);
    const key = 'fail/' + createHash('sha256').update(context.ip || '').digest('hex');
    let f = (await db().get(key, { type: 'json' })) || { n: 0, at: 0 };
    if (Date.now() - f.at > 9e5) f = { n: 0, at: 0 };
    if (f.n >= 5) return json({ error: 'Too many attempts, wait 15 minutes' }, 429);
    const { password } = await req.json().catch(() => ({}));
    if (!same(String(password), process.env.ADMIN_PASSWORD)) {
      await db().setJSON(key, { n: f.n + 1, at: Date.now() });
      return json({ error: 'Wrong password' }, 401);
    }
    await db().delete(key);
    const exp = String(Date.now() + 288e5);
    return json({ ok: true }, 200, { 'Set-Cookie': `s=${exp}.${sign(exp)}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800` });
  }
  if (m === 'POST' && a === 'logout') return json({ ok: true }, 200, { 'Set-Cookie': 's=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0' });

  if (a !== 'admin' || !logged(req)) return json({ error: 'Connexion requise' }, 401);
  if (b === 'orders' && m === 'GET') {
    const { blobs } = await db().list({ prefix: 'order/' });
    const all = await Promise.all(blobs.map(x => db().get(x.key, { type: 'json' })));
    return json(all.sort((x, y) => y.date.localeCompare(x.date)));
  }
  if (b === 'orders' && m === 'PATCH') {
    const order = await db().get('order/' + c, { type: 'json' }), { status } = await req.json();
    if (!order || !STATUS.includes(status)) return json({ error: 'Commande ou statut inconnu' }, 400);
    await db().setJSON('order/' + c, { ...order, status });
    return json({ ok: true });
  }
  if (b === 'image' && m === 'POST') {
    const type = req.headers.get('content-type'), data = await req.arrayBuffer();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(type) || data.byteLength > 4e6) return json({ error: 'Image refused (JPEG, PNG or WebP, 4 MB max)' }, 400);
    const id = randomUUID();
    await db().set('img/' + id, data, { metadata: { type } });
    return json({ url: '/api/img/' + id });
  }
  if (b === 'products') {
    const list = await products();
    if (m === 'DELETE') { await db().setJSON('products', list.filter(p => p.id !== c)); return json({ ok: true }); }
    if (m === 'POST') {
      const p = await req.json(), price = money(p.price), salePrice = p.salePrice ? money(p.salePrice) : null;
      const i = list.findIndex(x => x.id === p.id);
      if (!str(p.name, 100) || !price || (p.salePrice && !(salePrice && salePrice < price))) return json({ error: 'Check the name and prices (discount must be lower than price)' }, 400);
      const next = { colors: [], type: '', ...list[i], id: i < 0 ? randomUUID() : p.id, name: str(p.name, 100), description: str(p.description, 3000), category: p.category === 'Femme' ? 'Femme' : 'Homme', price, salePrice, images: (p.images || []).map(s => str(s, 500)).filter(Boolean).slice(0, 12), inStock: !!p.inStock, isNew: !!p.isNew, bestSeller: !!p.bestSeller, type: str(p.type, 30), collection: str(p.collection, 40) };
      i < 0 ? list.push(next) : list[i] = next;
      await db().setJSON('products', list);
      return json(next);
    }
  }
  return json({ error: 'Introuvable' }, 404);
};
