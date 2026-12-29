# Copie les photos Converty dans images/ puis met à jour products.json
import json, urllib.request
P = json.load(open('public/products.json', encoding='utf-8'))
for p in P:
    for n, url in enumerate(p['images']):
        if not url.startswith('http'):
            continue
        path = f"public/images/{p['id']}-{n+1}.webp"
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            data = urllib.request.urlopen(req, timeout=30).read()
            open(path, 'wb').write(data)
            p['images'][n] = path[7:]
            print('OK', path)
        except Exception as e:
            print('ECHEC', p['name'], e)
json.dump(P, open('public/products.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
