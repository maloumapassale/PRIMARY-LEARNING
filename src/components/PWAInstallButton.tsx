import { Download, Smartphone, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={isEn ? 'Install app offline' : 'Installer l’application hors ligne'}
        title={isEn ? 'Install Passale app' : 'Installer Passale hors ligne'}
        className="min-h-[34px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-2 sm:px-3 py-1 text-[11px] font-bold shadow-sm active:scale-95 transition-all shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden lg:inline">
          {isEn ? 'Install' : 'Installer'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={isEn ? 'Install on iPhone or iPad' : 'Installer sur iPhone ou iPad'}
          title={isEn ? 'Install on iOS' : 'Installer sur iOS'}
          className="min-h-[34px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 sm:px-3 py-1 text-[11px] font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden lg:inline">
            {isEn ? 'Install' : 'Installer'}
          </span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  {isEn
                    ? 'Install Passale on iPhone / iPad'
                    : 'Installer Passale sur iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={isEn ? 'Close' : 'Fermer'}
                  className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
                <li>
                  {isEn ? (
                    <>
                      Tap the <strong>Share</strong> button in the Safari toolbar.
                    </>
                  ) : (
                    <>
                      Appuyez sur le bouton <strong>Partager</strong> dans la barre Safari.
                    </>
                  )}
                </li>
                <li>
                  {isEn ? (
                    <>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </>
                  ) : (
                    <>
                      Faites défiler et touchez <strong>Sur l’écran d’accueil</strong>.
                    </>
                  )}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-2xl bg-sky-600 hover:bg-sky-700 text-white py-2.5 text-sm font-bold transition-colors cursor-pointer"
              >
                {isEn ? 'Got it' : 'Compris'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
