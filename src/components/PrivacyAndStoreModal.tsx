import {
  Check,
  Copy,
  Globe2,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';

interface PrivacyAndStoreModalProps {
  open: boolean;
  initialTab?: 'privacy' | 'stores';
  onClose: () => void;
}

export const PrivacyAndStoreModal: React.FC<PrivacyAndStoreModalProps> = ({
  open,
  initialTab = 'privacy',
  onClose,
}) => {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState<'privacy' | 'stores'>(initialTab);
  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);
  const [gateUnlocked, setGateUnlocked] = useState(false);
  const [gateAnswer, setGateAnswer] = useState('');
  const [gateError, setGateError] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [vercelOrigin, setVercelOrigin] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://passale.vercel.app'
  );

  // Simple deterministic math gate for Apple Kids Category compliance
  const mathChallenge = useMemo(() => ({ a: 8, b: 7, sum: 15 }), []);

  if (!open) return null;

  const cleanOrigin = vercelOrigin.trim().replace(/\/+$/, '');
  const privacyUrl = `${cleanOrigin}/privacy-policy.html`;
  const manifestUrl = `${cleanOrigin}/manifest.webmanifest`;
  const assetLinksUrl = `${cleanOrigin}/.well-known/assetlinks.json`;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  const handleVerifyGate = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(gateAnswer.trim()) === mathChallenge.sum) {
      setGateUnlocked(true);
      setGateError(false);
    } else {
      setGateError(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        isEn
          ? 'Privacy Policy and App Store Readiness'
          : 'Confidentialité et publication sur les stores'
      }
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white">
              {isEn
                ? 'Child Safety, Privacy & Store Publishing'
                : 'Confidentialité Enfants & Publication Stores'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isEn
                ? 'Built to meet Google Play Families and Apple App Store Kids requirements.'
                : 'Préparé pour les critères Famille de Google Play Store et Apple App Store.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Fermer'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer ${
              activeTab === 'privacy'
                ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isEn ? 'Privacy Policy' : 'Confidentialité'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stores')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer ${
              activeTab === 'stores'
                ? 'bg-white dark:bg-slate-900 text-pink-700 dark:text-pink-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>
              {isEn ? 'App Store & Google Play' : 'App Store & Google Play'}
            </span>
          </button>
        </div>

        {activeTab === 'privacy' && (
          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 space-y-1.5">
              <p className="font-bold text-emerald-900 dark:text-emerald-200">
                {isEn
                  ? '100% Ad-Free for Children'
                  : '100 % sans publicité pour les enfants'}
              </p>
              <p>
                {isEn
                  ? 'Passale shows zero third-party ads, performs no ad tracking, and never sells student or family data.'
                  : 'Passale n’affiche aucune publicité, n’utilise aucun traceur commercial et ne vend jamais les données des élèves ou des parents.'}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-white">
                {isEn
                  ? 'Offline & Classroom Data'
                  : 'Données hors ligne et suivi scolaire'}
              </h3>
              <p>
                {isEn
                  ? 'Children’s lessons, language/theme preferences, and local progress stay on the device for offline learning. When Parents or Teachers sign in with Google, classroom rosters, homework, and scores sync via Firebase solely for school-to-home follow-up.'
                  : 'Les leçons, préférences (langue, thème) et la progression hors ligne restent sur l’appareil. Lorsqu’un parent ou un enseignant se connecte avec Google, les devoirs et notes sont synchronisés via Firebase uniquement pour le suivi entre la classe et la maison.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {isEn
                  ? 'Official Privacy URL (ready for Google Play & App Store forms)'
                  : 'Lien officiel à coller dans Google Play & App Store'}
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 truncate">
                  {privacyUrl}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopy('privacy', privacyUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  {copiedKey === 'privacy' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'privacy' ? 'OK' : isEn ? 'Copy' : 'Copier'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stores' && !gateUnlocked && (
          <form
            onSubmit={handleVerifyGate}
            className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-4"
          >
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold">
              <Lock className="w-4 h-4 text-pink-600 dark:text-pink-400" />
              <span>
                {isEn
                  ? 'Parental Gate (Adults & Creator Only)'
                  : 'Barrière parentale (Réservé aux adultes et à la créatrice)'}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isEn
                ? `To protect children and comply with App Store rules, please solve: ${mathChallenge.a} + ${mathChallenge.b} = ?`
                : `Pour protéger les enfants et respecter les règles Apple/Google, répondez : ${mathChallenge.a} + ${mathChallenge.b} = ?`}
            </p>
            <div className="flex items-center gap-3">
              <input
                type="number"
                inputMode="numeric"
                value={gateAnswer}
                onChange={(e) => setGateAnswer(e.target.value)}
                placeholder="?"
                className="w-28 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-center"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-sm font-bold cursor-pointer"
              >
                {isEn ? 'Unlock' : 'Déverrouiller'}
              </button>
            </div>
            {gateError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {isEn
                  ? 'Incorrect answer, try again.'
                  : 'Réponse incorrecte, réessayez.'}
              </p>
            )}
          </form>
        )}

        {activeTab === 'stores' && gateUnlocked && (
          <div className="space-y-5 text-sm text-slate-700 dark:text-slate-300">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                {isEn
                  ? 'Your deployed Vercel URL'
                  : 'Votre adresse Vercel en ligne'}
              </label>
              <input
                type="url"
                value={vercelOrigin}
                onChange={(e) => setVercelOrigin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                  <Smartphone className="w-4 h-4" />
                  <span>Google Play (Android)</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? '1. Open pwabuilder.com and paste your Vercel URL. 2. Download the .aab Android package (ID: com.passale.learning). 3. Upload to Google Play Console ($25 one-time).'
                    : '1. Allez sur pwabuilder.com et collez votre lien Vercel. 2. Téléchargez le fichier .aab (ID : com.passale.learning). 3. Déposez-le sur Google Play Console (25 $ une fois).'}
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sky-700 dark:text-sky-300">
                  <Globe2 className="w-4 h-4" />
                  <span>Apple App Store (iOS)</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {isEn
                    ? 'Use the included capacitor.config.json with Codemagic or Xcode to generate the .ipa build for App Store Connect ($99/year).'
                    : 'Utilisez le fichier capacitor.config.json déjà prêt avec Codemagic (sans Mac) ou Xcode (sur Mac) pour créer le fichier .ipa sur App Store Connect (99 $/an).'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-pink-200 dark:border-pink-900 bg-pink-50/60 dark:bg-pink-950/30 space-y-2">
              <div className="flex items-center gap-2 font-bold text-pink-800 dark:text-pink-300">
                <Sparkles className="w-4 h-4" />
                <span>
                  {isEn
                    ? 'Ready URLs & Monetization'
                    : 'Liens prêts & Encaissement mondial'}
                </span>
              </div>
              <ul className="text-xs space-y-1.5 list-disc list-inside">
                <li>
                  <strong>Manifest PWA :</strong> <code>{manifestUrl}</code>
                </li>
                <li>
                  <strong>Confidentialité :</strong> <code>{privacyUrl}</code>
                </li>
                <li>
                  <strong>Android Asset Links :</strong> <code>{assetLinksUrl}</code>
                </li>
                <li>
                  {isEn
                    ? 'Connect RevenueCat (in-app subscriptions for Google/Apple) and Stripe or Mobile Money on the web version.'
                    : 'Pour encaisser mondialement : utilisez RevenueCat (abonnements Apple/Google dans l’app) et Stripe / Mobile Money sur votre site Vercel.'}
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
