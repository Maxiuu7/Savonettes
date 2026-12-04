# 🧼 Lâche pas la Savonnette — Jeu en ligne

Adaptation multijoueur en ligne du jeu d'ambiance **Lâche pas la savonnette** (jeu de base + extension *Couloir de la mort* + carte promo *Le Directeur*), jouable par **code de session à 4 caractères** entre amis sur PC et mobile, avec illustrations cartoon 100 % originales.

## 🚀 Lancer en local

```bash
npm install
npm start
```

Ouvre ensuite `http://localhost:3000` dans ton navigateur.

## 🌐 Jouer en ligne avec tes amis via Render (gratuit)

Le projet contient déjà un fichier [`render.yaml`](./render.yaml) prêt à l'emploi :

1. Pousse ce dossier sur un dépôt **GitHub**.
2. Sur [Render](https://render.com), clique sur **New +** → **Web Service** et connecte ton dépôt GitHub.
3. Vérifie les réglages automatiques :
   - **Environment** : `Node`
   - **Build Command** : `npm install`
   - **Start Command** : `npm start`
4. Une fois déployé, ouvre ton lien `https://ton-jeu.onrender.com`, clique sur **Créer une session**, et envoie le **code à 4 lettres** (ou clique sur *Copier le lien d'invit'*) à tes amis !
