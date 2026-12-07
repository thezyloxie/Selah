import React, { useState } from 'react';
import { CheckCircle2, Download, Shield, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4" />
          <span>Installed in Standalone App Mode</span>
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[#1B2A4A] px-4 py-2 text-xs font-medium text-white hover:bg-[#142038] transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
      >
        <Smartphone className="w-4 h-4" />
        {isIOS ? 'Install on iPhone' : 'Mobile & Store Setup'}
      </button>

      {showGuide && (
        <StoreReadinessModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </>
  );
};

export const StoreReadinessModal: React.FC<{
  isIOS: boolean;
  onClose: () => void;
}> = ({ isIOS, onClose }) => {
  const { isInstallable, install } = usePWAInstall();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-modal-title"
    >
      <div className="w-full max-w-lg bg-[#F9F8F5] border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Close mobile guide"
          className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/60"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs font-medium tracking-wider text-stone-500">
          Mobile App &amp; Store Distribution
        </p>
        <h3 id="store-modal-title" className="mt-1 text-2xl font-serif font-semibold text-stone-900">
          Install Selah on Phone or Store
        </h3>
        <p className="mt-2 text-sm text-stone-600 leading-relaxed">
          Selah is engineered as an installable Progressive Web App with offline Scripture caching and native wrapper readiness for Google Play Store, Apple App Store, and verified APK portals.
        </p>

        <div className="mt-5 space-y-4">
          {isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-[#1B2A4A] px-4 text-sm font-medium text-white hover:bg-[#142038] transition-colors"
            >
              <Download className="w-4 h-4" />
              Install Directly to This Device Now
            </button>
          )}

          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <h4 className="text-sm font-semibold text-stone-900">
              {isIOS ? 'iPhone & iPad (Safari)' : 'iOS / Apple App Store Ready'}
            </h4>
            <p className="mt-1 text-xs text-stone-600 leading-relaxed">
              1. Tap the <strong>Share</strong> icon in Safari.<br />
              2. Choose <strong>Add to Home Screen</strong> for full-screen standalone launch.<br />
              3. Native App Store packaging uses Capacitor (<code className="text-stone-800">org.selah.devotional</code>) with 180px Apple Touch &amp; launch assets included.
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <h4 className="text-sm font-semibold text-stone-900">
              Android, Google Play Store &amp; Verified APK Portals
            </h4>
            <p className="mt-1 text-xs text-stone-600 leading-relaxed">
              • Web App Manifest (<code className="text-stone-800">192px</code>, <code className="text-stone-800">512px</code>, and safe-zone maskable icon) is active.<br />
              • Digital Asset Links (<code className="text-stone-800">/.well-known/assetlinks.json</code>) ready for Play Store Trusted Web Activity (TWA / Bubblewrap) and signed <code className="text-stone-800">.aab</code> / <code className="text-stone-800">.apk</code> distribution via Capacitor.
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-4 flex items-start gap-3">
            <Shield className="w-4 h-4 text-[#1B2A4A] shrink-0 mt-0.5" />
            <p className="text-xs text-stone-600 leading-relaxed">
              <strong>Verified Security Posture:</strong> Strict Firestore owner rules, isolated PII storage, server-side API key protection, rate-limited endpoints, and optional 4-digit private journal PIN lock.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-medium text-amber-50 shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Cached Scriptures &amp; Daily Office ready.</span>
    </div>
  );
};
