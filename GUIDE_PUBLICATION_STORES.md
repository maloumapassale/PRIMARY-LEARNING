# Guide débutante : Publier Passale sur Google Play Store et Apple App Store

Oui, c’est **100 % possible** à partir de votre site déjà en ligne sur **Vercel**. Tout le projet Passale est maintenant pré-configuré pour les deux stores (`capacitor.config.json`, `vercel.json`, icônes PWA, page `/privacy-policy.html` obligatoire et barrière parentale).

---

## Avant de commencer : ce qu’il vous faut
1. Votre lien **Vercel** en ligne (exemple : `https://primary-learning.vercel.app`).
2. Votre lien de **politique de confidentialité** déjà prêt sur votre site :
   `https://VOTRE-SITE.vercel.app/privacy-policy.html`
   *(Obligatoire sur Google Play et App Store pour toute application destinée aux enfants).*
3. **Les comptes développeurs officiels** :
   - **Google Play Console** : **25 $** (paiement unique à vie) sur `play.google.com/console`.
   - **Apple Developer Program** : **99 $/an** sur `developer.apple.com` (nécessaire pour publier sur iPhone et iPad).

---

## Étape 1 — Publier sur Google Play Store (Android, le plus facile)
Vous n’avez pas besoin d’installer Android Studio grâce à **PWABuilder** (outil officiel gratuit de Microsoft) :

1. Allez sur **[pwabuilder.com](https://www.pwabuilder.com)**.
2. Collez l’adresse de votre site **Vercel** et cliquez sur **Start**.
3. Cliquez sur **Package for stores** → choisissez **Android (Google Play)**.
4. Vérifiez l’identifiant : `com.passale.learning` et cliquez sur **Download Package**.
5. Vous téléchargez un dossier `.zip` contenant :
   - Un fichier **`.aab`** (c’est votre application Android prête pour le Play Store).
   - Un fichier **`assetlinks.json`** (ou l’empreinte `SHA-256`).
6. Remplacez l’empreinte dans `public/.well-known/assetlinks.json` de votre projet GitHub/Vercel par celle fournie par Google Play / PWABuilder, puis redéployez sur Vercel (ainsi la barre d’adresse du navigateur disparaît complètement sur Android).
7. Dans **Google Play Console** :
   - Créez l’application **Passale**.
   - Remplissez la fiche (captures d’écran, description, email `malenaaimode@gmail.com`).
   - Collez votre lien `https://VOTRE-SITE.vercel.app/privacy-policy.html`.
   - Cochez la section **Famille / Enfants** (zéro publicité, barrière parentale présente).
   - Importez le fichier **`.aab`** et soumettez pour validation (3 à 7 jours).

---

## Étape 2 — Publier sur Apple App Store (iPhone & iPad)
Apple n’accepte pas les sites web empaquetés sans coque native : il faut utiliser **Capacitor** (déjà configuré dans `capacitor.config.json`).

**Si vous avez un ordinateur Mac :**
```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap add ios
npm run build
npx cap sync ios
npx cap open ios
```
Puis dans **Xcode** : choisissez votre compte Apple Developer → **Product → Archive → Distribute App**.

**Si vous êtes sur Windows (sans Mac) :**
1. Connectez votre dépôt GitHub à un service gratuit/freemium de compilation iOS dans le cloud comme **[Codemagic](https://codemagic.io)** ou **[Ionic Appflow](https://ionic.io/appflow)**.
2. Ces plateformes utilisent automatiquement `capacitor.config.json` pour fabriquer le fichier **`.ipa`** iPhone/iPad et l’envoyer directement dans **App Store Connect**.
3. Dans **App Store Connect** :
   - Ajoutez l’URL de confidentialité : `https://VOTRE-SITE.vercel.app/privacy-policy.html`.
   - Précisez que l’app inclut une **barrière parentale** (déjà présente dans Passale) et aucune publicité.
   - Soumettez à l’équipe Apple (validation en 2 à 5 jours).

---

## Étape 3 — Encaisser l’argent dans le monde entier
- **Sur Android & iPhone (dans l’app)** : Apple et Google exigent d’utiliser leurs paiements intégrés (*In-App Purchases*) pour les abonnements numériques. L’outil gratuit pour débutants **[RevenueCat](https://www.revenuecat.com)** relie facilement Google Play Billing et Apple StoreKit sans code complexe.
- **Sur le Web / Écoles (Vercel)** : utilisez **Stripe** ou **Lemon Squeezy** (ou PayDunya / CinetPay / Wave / Orange Money si vos clients paient par Mobile Money) pour vendre des abonnements Parents et des licences annuelles Écoles.
