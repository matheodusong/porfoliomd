# Portfolio et boutique TCG5

Déployer la branche netlify-tcg5 à la racine avec netlify.toml. Le dossier publié est dist. Les routes /project/tcg5 et /info sont gérées par React. L’API est une fonction Netlify. Les fichiers de la boutique locale, ses secrets et sa base SQLite restent hors dépôt.

Par défaut les modèles sont visibles avec un lien de contact, sans prix ni encaissement. Ne jamais placer les secrets dans le code ou dans les variables VITE_. Dans Netlify, limiter les variables aux fonctions du site et aux déploiements de confiance. Ne pas partager les secrets de production avec les aperçus de contributions externes.

## Configuration

- TCG5_ADMIN_SECRET est un secret aléatoire d’au moins 32 caractères pour /admin/. Conserver dans un gestionnaire de mots de passe.
- TCG5_ORIGIN est l’origine HTTPS exacte du site sans barre finale. La mettre à jour après la bascule du domaine.
- STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET sont associés au même mode et au point de terminaison public /api/webhook. Abonner checkout.session.completed, checkout.session.expired et checkout.session.async_payment_succeeded. Les notifications Stripe déclenchent le mail de confirmation. Une réservation annulée reste bloquée jusqu’à expiration de la session.
- RESEND_API_KEY autorise l’envoi depuis le domaine vérifié. Les tests sont limités à l’adresse du propriétaire.
- TCG5_MODE vaut test ou live. Sans valeur, la vente est fermée. Test et production ont deux stocks séparés. Les prix en centimes de CHF sont définis par modèle dans prices dans netlify/functions/tcg5.mjs. La livraison en Suisse est comprise dans le montant et la quantité limitée à une pièce.
- En mode test, le stock initial est fictif. Chaque nouvel inventaire reprend les quantités par modèle et diamètre de openingStock dans netlify/functions/tcg5.mjs. Les ventes physiques doivent être déduites avant l’ouverture. Un stock déjà enregistré reste prioritaire. La réinitialisation des commandes de test est réservée au mode test, sans réservation en cours. Vérifier les prix, le port, les tailles et les stocks avant ouverture. Vérifier la réception des webhooks, le suivi postal, les deux e-mails et la protection de l’administration. Les remboursements et les retours ne réajustent pas automatiquement le stock.

## Tests

Installer les dépendances à la racine et dans netlify/functions. Exécuter node tests/netlify.mjs depuis la racine. Les services externes sont simulés.

Conserver Vercel jusqu’à vérification de la version Netlify et du certificat de matheo.dusong.ch. Modifier uniquement le CNAME matheo chez le fournisseur DNS une fois le domaine ajouté au bon site Netlify.
