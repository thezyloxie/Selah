import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Pin,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { BIBLE_VERSIONS, type BibleVersionId } from '../data/bibleBooks';
import type { MemoryVerseEntry } from '../data/churchOfNigeriaLectionary';
import type { UILexicon, WorldLanguage } from '../data/languages';
import { apiUrl } from '../lib/api';
import { PWAInstallButton } from './PWAInstallButton';

export interface DevotionalStatsState {
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  lastCompletedDate: string;
  recentDates: string[];
}

interface StreakAndMemoryWidgetProps {
  dateKey: string;
  calendarYear: number;
  memoryVerse: MemoryVerseEntry;
  stats: DevotionalStatsState;
  preferredVersion: BibleVersionId;
  language: WorldLanguage;
  lexicon: UILexicon;
  onChangeVersion: (v: BibleVersionId) => void;
  onMarkTodayComplete: () => void;
  onOpenBibleChapter: (bookName: string, chapter: number) => void;
}

function getWeekDates(anchorDateKey: string): Array<{ key: string; label: string }> {
  const d = new Date(`${anchorDateKey}T12:00:00Z`);
  const day = d.getUTCDay(); // 0=Sun
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(d.getTime() + diffToMon * 86400000);
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return labels.map((label, idx) => {
    const cur = new Date(monday.getTime() + idx * 86400000);
    const key = cur.toISOString().slice(0, 10);
    return { key, label };
  });
}

export const StreakAndMemoryWidget: React.FC<StreakAndMemoryWidgetProps> = ({
  dateKey,
  calendarYear,
  memoryVerse,
  stats,
  preferredVersion,
  language,
  lexicon,
  onChangeVersion,
  onMarkTodayComplete,
  onOpenBibleChapter,
}) => {
  const [verseText, setVerseText] = useState(memoryVerse.kjvText);
  const [practiceMode, setPracticeMode] = useState(false);
  const [revealedWords, setRevealedWords] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);
  const [showWidgetPreview, setShowWidgetPreview] = useState(false);

  const isCompletedToday = stats.recentDates.includes(dateKey) || stats.lastCompletedDate === dateKey;
  const weekDays = getWeekDates(dateKey);

  useEffect(() => {
    setRevealedWords(new Set());
    let cancelled = false;

    const loadVerse = async () => {
      let baseText = memoryVerse.kjvText;
      if (preferredVersion !== 'KJV') {
        try {
          const r = await fetch(
            apiUrl(
              `/api/bible/${preferredVersion}/${encodeURIComponent(memoryVerse.bookName)}/${memoryVerse.chapter}`
            )
          );
          if (r.ok) {
            const data = (await r.json()) as { verses?: Array<{ verse: number; text: string }> };
            const found = data?.verses?.find((v) => v.verse === memoryVerse.verse);
            if (found?.text) baseText = found.text;
          }
        } catch {
          // fallback to KJV
        }
      }

      if (language.code !== 'en') {
        try {
          const tr = await fetch(apiUrl('/api/i18n/translate-batch'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              targetLanguageCode: language.code,
              targetLanguageName: language.name,
              texts: [baseText],
            }),
          });
          if (tr.ok) {
            const tData = (await tr.json()) as { translations?: string[] };
            if (tData.translations?.[0]) baseText = tData.translations[0];
          }
        } catch {
          // keep English verse on offline fallback
        }
      }

      if (!cancelled) setVerseText(baseText);
    };

    void loadVerse();
    return () => {
      cancelled = true;
    };
  }, [memoryVerse, preferredVersion, language.code, language.name]);

  const handleCopy = async () => {
    const content = `"${verseText}" — ${memoryVerse.reference} (${preferredVersion}) · Selah Daily Office`;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const words = verseText.split(/\s+/);

  return (
    <section
      aria-label="Daily Streaks and Memory Verse Widget"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6"
    >
      {/* Streak & Weekly Rhythm Card */}
      <div className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium tracking-wider text-stone-500">
              Daily Office Rhythm · {calendarYear}
            </span>
            <span className="text-xs font-medium text-stone-500 tabular-nums">
              {stats.totalCompleted} total offices
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#1B2A4A]/10 text-[#1B2A4A] flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <div className="text-3xl font-serif font-semibold text-stone-900 tabular-nums leading-none">
                  {stats.currentStreak}
                </div>
                <div className="mt-1 text-xs text-stone-500">
                  {lexicon.dayStreak}
                </div>
              </div>
            </div>

            <div className="h-9 w-px bg-stone-200" aria-hidden="true" />

            <div className="flex items-center gap-2.5">
              <Trophy className="w-4 h-4 text-[#9A6B26]" />
              <div>
                <div className="text-lg font-semibold text-stone-900 tabular-nums leading-none">
                  {stats.longestStreak}
                </div>
                <div className="mt-1 text-xs text-stone-500">
                  {lexicon.bestStreak}
                </div>
              </div>
            </div>
          </div>

          {/* Mon-Sun Weekly Check Strip */}
          <div className="mt-6 grid grid-cols-7 gap-2" aria-label="This week's devotion progress">
            {weekDays.map((wd) => {
              const done = stats.recentDates.includes(wd.key);
              const isToday = wd.key === dateKey;
              return (
                <div key={wd.key} className="flex flex-col items-center gap-1.5">
                  <span className="text-[11px] font-medium text-stone-500">{wd.label}</span>
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-medium tabular-nums transition-colors ${
                      done
                        ? 'bg-[#1B2A4A] text-white'
                        : isToday
                        ? 'border border-[#1B2A4A] text-[#1B2A4A] bg-[#1B2A4A]/5'
                        : 'border border-stone-200 text-stone-400 bg-stone-50'
                    }`}
                    title={wd.key}
                  >
                    {done ? <Check className="w-4 h-4" /> : wd.key.slice(-2)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-stone-200/80 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onMarkTodayComplete}
            disabled={isCompletedToday}
            className={`flex-1 min-h-[44px] px-4 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
              isCompletedToday
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 cursor-default'
                : 'bg-[#1B2A4A] text-white hover:bg-[#142038]'
            }`}
          >
            <Check className="w-4 h-4" />
            {isCompletedToday ? lexicon.officeCompleted : lexicon.completeOffice}
          </button>
        </div>
      </div>

      {/* Daily Memory Verse Widget */}
      <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <span>{lexicon.dailyMemoryVerse}</span>
              <span aria-hidden="true">·</span>
              <span>{memoryVerse.theme}</span>
              <span aria-hidden="true">·</span>
              <span>{memoryVerse.reference}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Memory verse Bible version"
                value={preferredVersion}
                onChange={(e) => onChangeVersion(e.target.value as BibleVersionId)}
                className="min-h-[36px] rounded-lg border border-stone-200 bg-[#F9F8F5] px-2.5 text-xs font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
              >
                {BIBLE_VERSIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.shortLabel}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowWidgetPreview(true)}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#F9F8F5] px-3 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors whitespace-nowrap"
              >
                <Pin className="w-3.5 h-3.5" />
                Widget
              </button>
            </div>
          </div>

          <blockquote className="mt-5 font-serif text-xl sm:text-2xl leading-relaxed text-stone-900">
            {!practiceMode ? (
              <>“{verseText}”</>
            ) : (
              <span className="leading-loose">
                “
                {words.map((word, idx) => {
                  const shouldMask = idx % 3 === 1 && word.length > 3 && !revealedWords.has(idx);
                  if (!shouldMask) {
                    return <span key={idx}>{word} </span>;
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setRevealedWords((prev) => new Set(prev).add(idx))
                      }
                      className="inline-block mx-0.5 px-2 py-0.5 rounded bg-stone-200/90 text-transparent hover:bg-stone-300 transition-colors select-none align-baseline text-base"
                      title="Tap to reveal word"
                    >
                      {word}
                    </button>
                  );
                })}
                ”
              </span>
            )}
          </blockquote>
        </div>

        <div className="mt-6 pt-4 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenBibleChapter(memoryVerse.bookName, memoryVerse.chapter)}
            className="text-xs font-semibold text-[#1B2A4A] hover:underline whitespace-nowrap min-h-[40px] flex items-center"
          >
            {memoryVerse.bookName} {memoryVerse.chapter} ({preferredVersion}) →
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPracticeMode((p) => !p);
                setRevealedWords(new Set());
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors whitespace-nowrap"
            >
              {practiceMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {practiceMode ? lexicon.showFullVerse : lexicon.practiceRecall}
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      {/* Home Screen Widget Preview Modal */}
      {showWidgetPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#F9F8F5] border border-stone-200 rounded-2xl p-6 shadow-xl relative">
            <button
              type="button"
              onClick={() => setShowWidgetPreview(false)}
              aria-label="Close widget preview"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs font-medium text-stone-500">Home Screen Widget Preview</p>
            <h3 className="mt-1 text-xl font-serif font-semibold text-stone-900">
              Selah Daily Verse &amp; Streak Widget
            </h3>

            {/* Compact Native Widget Mockup */}
            <div className="mt-4 rounded-2xl bg-[#1B2A4A] text-[#F9F8F5] p-5 shadow-md">
              <div className="flex items-center justify-between text-xs text-amber-200/90">
                <span className="font-medium flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Selah · {memoryVerse.reference} ({preferredVersion})
                </span>
                <span className="tabular-nums font-semibold">
                  {stats.currentStreak}d streak
                </span>
              </div>
              <p className="mt-3 font-serif text-base leading-relaxed text-white">
                “{verseText}”
              </p>
              <div className="mt-3 text-[11px] text-stone-300">
                Refreshes daily · {calendarYear} Annual Devotional Cycle
              </div>
            </div>

            <p className="mt-4 text-xs text-stone-600 leading-relaxed">
              Install Selah to your phone’s Home Screen to launch directly into your Daily Memory Verse and Streak tracker offline, or bind the Android/iOS native Capacitor widget template (<code className="text-stone-800">org.selah.devotional</code>) during Play Store / App Store packaging.
            </p>

            <div className="mt-5 flex items-center justify-between gap-3">
              <PWAInstallButton variant="card" />
              <button
                type="button"
                onClick={() => setShowWidgetPreview(false)}
                className="min-h-[40px] px-4 rounded-xl bg-stone-200 text-xs font-medium text-stone-800 hover:bg-stone-300 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
