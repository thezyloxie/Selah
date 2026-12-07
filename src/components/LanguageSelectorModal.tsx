import React, { useMemo, useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import { getAllWorldLanguages, type WorldLanguage } from '../data/languages';

interface LanguageSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCode: string;
  onSelectLanguage: (lang: WorldLanguage) => void;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({
  isOpen,
  onClose,
  currentCode,
  onSelectLanguage,
}) => {
  const [search, setSearch] = useState('');
  const allLanguages = useMemo(() => getAllWorldLanguages(), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allLanguages;
    return allLanguages.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [allLanguages, search]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-modal-title"
    >
      <div className="w-full max-w-lg bg-[#F9F8F5] border border-stone-200 rounded-2xl p-6 shadow-xl relative flex flex-col max-h-[85vh]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close language selector"
          className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
          <Globe className="w-4 h-4 text-[#1B2A4A]" />
          <span>Global Languages ({allLanguages.length} languages)</span>
        </div>
        <h2 id="lang-modal-title" className="mt-1 font-serif text-2xl font-semibold text-stone-900">
          Choose Your Language
        </h2>
        <p className="mt-1 text-xs text-stone-600">
          Interface labels, Daily Office devotionals, Bible chapters, and Selah Scholar adapt to any world language.
        </p>

        <div className="mt-4 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search any world language (e.g. Yoruba, Igbo, Hausa, French, Arabic, Chinese)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white pl-10 pr-4 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
          />
        </div>

        <div className="mt-4 flex-1 overflow-y-auto divide-y divide-stone-200/70 border border-stone-200 rounded-xl bg-white">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-stone-500">
              No matching language found.
            </div>
          ) : (
            filtered.map((lang) => {
              const selected = lang.code === currentCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    onSelectLanguage(lang);
                    onClose();
                  }}
                  className={`w-full min-h-[48px] px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#F9F8F5] transition-colors ${
                    selected ? 'bg-[#1B2A4A]/5' : ''
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-stone-900">
                      {lang.nativeName}
                    </div>
                    <div className="text-xs text-stone-500">
                      {lang.name} · {lang.code.toUpperCase()}
                      {lang.dir === 'rtl' ? ' · RTL' : ''}
                    </div>
                  </div>
                  {selected && <Check className="w-4 h-4 text-[#1B2A4A] shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
