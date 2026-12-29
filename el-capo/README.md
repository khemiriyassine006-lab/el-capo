# EL CAPO — boutique + administration

## Mise en ligne (ordinateur, une fois)
Le glisser-déposer ne publie pas les fonctions : utilisez la ligne de commande.
1. Installez Node.js (version LTS, nodejs.org).
2. Netlify > projet > Project configuration > Environment variables :
   - `ADMIN_PASSWORD` : votre mot de passe admin (12 caractères minimum, unique)
   - `SESSION_SECRET` : 40 caractères aléatoires ou plus
3. Dans un terminal, dans le dossier `el-capo` :
       npm install
       npx netlify-cli login
       npx netlify-cli link        (choisissez votre site existant)
       npx netlify-cli deploy --prod
4. Ouvrez https://elcapofashion.netlify.app/admin
5. Forms > Form detection activée, et notification e-mail vers votre adresse.

Changer le mot de passe : modifiez la variable puis redéployez.

## Données
Produits, photos ajoutées et commandes : Netlify Blobs (créé automatiquement, conservé entre les déploiements).
`public/products.json` ne sert qu'au tout premier affichage ; ensuite utilisez /admin.
Frais de livraison : `public/settings.json` puis redéploiement.
Exportez ou notez vos commandes régulièrement : il n'y a pas de sauvegarde automatique.

## Nouvelle vitrine
- Bannière : `public/images/hero.jpg` (horizontale, 2000 × 900 px conseillé). Sans ce fichier, une bannière de remplacement s'affiche.
- Instagram : mettez l'adresse complète dans `public/settings.json` (`instagram`).
- /admin : sous-catégorie, collection, meilleure vente, prix réduit (badge % automatique).
