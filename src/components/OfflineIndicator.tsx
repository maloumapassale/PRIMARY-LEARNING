import { WifiOff } from 'lucide-react';
import React from 'react';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { lang } = useAppPreferences();
  const isEn = lang === 'en';

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-2xl bg-amber-600 dark:bg-amber-700 px-3.5 py-2 text-xs font-bold text-white shadow-lg border border-amber-400/50"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0 animate-pulse" />
      <span>
        {isEn
          ? 'Offline mode — lessons & cached data ready'
          : 'Mode hors ligne — cours et données enregistrées actifs'}
      </span>
    </div>
  );
};
