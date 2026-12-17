import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import React from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';

interface PWAInstallModalProps {
  open: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  open,
  isInstallable,
  isIOS,
  onInstall,
  onClose,
}) => {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        isEn ? 'Download the Passale app' : 'Télécharger l’application Passale'
      }
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-slate-700 p-6 shadow-2xl space-y-5 text-center relative">
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close' : 'Fermer'}
          className="absolute top-3.5 right-3.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-pink-50 to-sky-50 dark:from-pink-950/60 dark:to-sky-950/60 border border-pink-200 dark:border-slate-700 flex items-center justify-center shadow-sm">
          <img
            src="/pwa-192x192.png"
            alt="Passale"
            className="w-12 h-12 rounded-xl object-contain"
          />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isEn ? 'Session completed!' : 'Séance terminée avec succès !'}
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {isEn
              ? 'You can now download Passale'
              : 'Vous pouvez télécharger l’application Passale'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isEn
              ? 'Install Passale on your phone or computer to keep learning anytime, even offline!'
              : 'Installez Passale sur votre téléphone ou ordinateur pour continuer les cours et quiz à tout moment, même hors ligne !'}
          </p>
        </div>

        {isInstallable ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={async () => {
                const ok = await onInstall();
                if (ok) onClose();
              }}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 hover:opacity-95 text-white font-bold text-sm shadow-md active:scale-[0.98] transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {isEn
                  ? 'Download & Install Passale'
                  : 'Télécharger et installer l’application'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              {isEn ? 'Maybe later' : 'Plus tard'}
            </button>
          </div>
        ) : isIOS ? (
          <div className="space-y-3 text-left">
            <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
              <div className="font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                <Share className="w-3.5 h-3.5" />
                <span>
                  {isEn ? 'On iPhone / iPad (Safari):' : 'Sur iPhone / iPad (Safari) :'}
                </span>
              </div>
              <p>
                {isEn
                  ? '1. Tap Share in Safari. 2. Tap "Add to Home Screen".'
                  : '1. Touchez Partager dans Safari. 2. Touchez « Sur l’écran d’accueil ».'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
            >
              {isEn ? 'Got it' : 'Compris'}
            </button>
          </div>
        ) : (
          <div className="space-y-3 text-left">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>
                  {isEn ? 'Install from your browser:' : 'Installer depuis votre navigateur :'}
                </span>
              </div>
              <p>
                {isEn
                  ? 'Open your browser menu (⋮) and tap "Install app" or "Add to Home Screen".'
                  : 'Ouvrez le menu du navigateur (⋮) puis appuyez sur « Installer l’application » ou « Ajouter à l’écran d’accueil ».'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-2xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-bold cursor-pointer"
            >
              {isEn ? 'Continue' : 'Continuer'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
