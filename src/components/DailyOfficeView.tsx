import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Globe,
  NotebookPen,
  RefreshCw,
} from 'lucide-react';
import type { BibleVersionId } from '../data/bibleBooks';
import type { UILexicon, WorldLanguage } from '../data/languages';
import {
  BCP_EVENING_CANTICLES,
  BCP_MORNING_CANTICLES,
  getChurchOfNigeriaLectionary,
  type DailyOfficeLectionary,
} from '../data/churchOfNigeriaLectionary';
import {
  StreakAndMemoryWidget,
  type DevotionalStatsState,
} from './StreakAndMemoryWidget';
import { apiUrl } from '../lib/api';

interface DailyDevotionalPayload {
  dateKey: string;
  year: number;
  title: string;
  theme: string;
  reflection: string;
  callToAction: string;
  prayer: string;
  memoryVerseQuote: string;
  aiGenerated: boolean;
}

interface DailyOfficeViewProps {
  selectedDate: string;
  onChangeDate: (dateKey: string) => void;
  preferredVersion: BibleVersionId;
  onChangeVersion: (v: BibleVersionId) => void;
  language: WorldLanguage;
  lexicon: UILexicon;
  onOpenLanguageModal: () => void;
  stats: DevotionalStatsState;
  onMarkTodayComplete: () => void;
  onOpenBibleChapter: (bookName: string, chapter: number) => void;
  onSaveToJournal: (entry: {
    title: string;
    reflection: string;
    scriptureRef: string;
    officeType: 'Morning Prayer' | 'Evening Prayer';
  }) => void;
  onAskScholar: (prompt: string) => void;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  const next = new Date(d.getTime() + deltaDays * 86400000);
  return next.toISOString().slice(0, 10);
}

function formatReadableDate(dateKey: string, langCode: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  try {
    return d.toLocaleDateString(langCode || 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
}

export const DailyOfficeView: React.FC<DailyOfficeViewProps> = ({
  selectedDate,
  onChangeDate,
  preferredVersion,
  onChangeVersion,
  language,
  lexicon,
  onOpenLanguageModal,
  stats,
  onMarkTodayComplete,
  onOpenBibleChapter,
  onSaveToJournal,
  onAskScholar,
}) => {
  const [officeTab, setOfficeTab] = useState<'morning' | 'evening'>('morning');
  const [lectionary, setLectionary] = useState<DailyOfficeLectionary>(() =>
    getChurchOfNigeriaLectionary(selectedDate)
  );
  const [devotional, setDevotional] = useState<DailyDevotionalPayload>(() => {
    const seed = getChurchOfNigeriaLectionary(selectedDate);
    return {
      dateKey: seed.dateKey,
      year: seed.calendarYear,
      title: seed.devotionalSeed.title,
      theme: seed.devotionalSeed.theme,
      reflection: seed.devotionalSeed.reflection,
      callToAction: seed.devotionalSeed.callToAction,
      prayer: seed.devotionalSeed.prayer,
      memoryVerseQuote: seed.memoryVerse.theme,
      aiGenerated: false,
    };
  });
  const [loadingDevotion, setLoadingDevotion] = useState(false);
  const [expandedCanticle, setExpandedCanticle] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [altarImgFailed, setAltarImgFailed] = useState(false);

  useEffect(() => {
    const localLec = getChurchOfNigeriaLectionary(selectedDate);
    setLectionary(localLec);
    setDevotional({
      dateKey: localLec.dateKey,
      year: localLec.calendarYear,
      title: localLec.devotionalSeed.title,
      theme: localLec.devotionalSeed.theme,
      reflection: localLec.devotionalSeed.reflection,
      callToAction: localLec.devotionalSeed.callToAction,
      prayer: localLec.devotionalSeed.prayer,
      memoryVerseQuote: localLec.memoryVerse.theme,
      aiGenerated: false,
    });

    let cancelled = false;
    setLoadingDevotion(true);
    fetch(
      apiUrl(
        `/api/devotional/daily?date=${encodeURIComponent(selectedDate)}&lang=${encodeURIComponent(
          language.code
        )}&langName=${encodeURIComponent(language.name)}`
      )
    )
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            lectionary?: DailyOfficeLectionary;
            devotional?: DailyDevotionalPayload;
          } | null
        ) => {
          if (cancelled || !data) return;
          if (data.lectionary) setLectionary(data.lectionary);
          if (data.devotional) setDevotional(data.devotional);
        }
      )
      .catch(() => {
        // Offline / baseline seed already shown immediately
      })
      .finally(() => {
        if (!cancelled) setLoadingDevotion(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDate, language.code, language.name]);

  const seasonColourClass =
    lectionary.liturgicalColour === 'Purple'
      ? 'text-[#5E2D4C]'
      : lectionary.liturgicalColour === 'Crimson'
      ? 'text-[#8B1E24]'
      : lectionary.liturgicalColour === 'White & Gold'
      ? 'text-[#8C6226]'
      : 'text-[#1E5631]';

  const currentLessons =
    officeTab === 'morning'
      ? [
          lectionary.morningReadings.firstLesson,
          lectionary.morningReadings.secondLesson,
          lectionary.morningReadings.gospel,
        ]
      : [
          lectionary.eveningReadings.firstLesson,
          lectionary.eveningReadings.secondLesson,
        ];

  return (
    <div className="space-y-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500">
                <span className={seasonColourClass}>{lectionary.season}</span>
                <span aria-hidden="true">·</span>
                <span>{lectionary.liturgicalYear}</span>
                <span aria-hidden="true">·</span>
                <span>Liturgical {lectionary.liturgicalColour}</span>
                <span aria-hidden="true">·</span>
                <span>Church of Nigeria BCP</span>
              </div>

              <button
                type="button"
                onClick={onOpenLanguageModal}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#F9F8F5] px-3 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-[#1B2A4A]" />
                <span>{language.nativeName}</span>
              </button>
            </div>

            <h1 className="mt-4 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-stone-900 leading-[1.15]">
              {lectionary.sundayOrObservance}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed max-w-2xl">
              {formatReadableDate(lectionary.dateKey, language.code)}. Pause in the sacred rhythm of{' '}
              <strong className="font-semibold text-stone-800">Selah</strong>—the ancient Psalter call to lift the heart in stillness—guided by the Book of Common Prayer of the Church of Nigeria (Anglican Communion).
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeDate(shiftDateKey(selectedDate, -1))}
                aria-label="Previous day"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <label className="relative inline-flex items-center min-h-[44px] px-3.5 rounded-xl border border-stone-200 bg-[#F9F8F5] text-xs font-medium text-stone-800 gap-2 cursor-pointer hover:bg-stone-100 transition-colors">
                <Calendar className="w-4 h-4 text-[#1B2A4A]" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) onChangeDate(e.target.value);
                  }}
                  aria-label="Select devotional date or year"
                  className="bg-transparent text-xs font-medium text-stone-800 focus:outline-none tabular-nums cursor-pointer"
                />
              </label>

              <button
                type="button"
                onClick={() => onChangeDate(shiftDateKey(selectedDate, 1))}
                aria-label="Next day"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenBibleChapter(
                  lectionary.morningReadings.gospel.bookName,
                  lectionary.morningReadings.gospel.chapter
                )
              }
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#1B2A4A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#142038] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              {lexicon.readGospel}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-stone-200/90 bg-stone-200 relative min-h-[260px]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_sanctuary_morning_1796623055498.jpg"
              alt="Open Anglican Book of Common Prayer on an oak lectern bathed in morning cathedral light"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1B2A4A] to-[#2C3E5F] flex items-center justify-center p-8 text-center text-stone-100">
              <p className="font-serif text-xl italic">
                “Thy word is a lamp unto my feet, and a light unto my path.”
              </p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5">
            <p className="text-xs text-stone-200">
              Daily Office · Psalter Day {lectionary.psalterDay} · Annual Cycle {lectionary.calendarYear}
            </p>
          </div>
        </div>
      </section>

      {/* Streaks & Daily Memory Verse Home Widget Row */}
      <StreakAndMemoryWidget
        dateKey={lectionary.dateKey}
        calendarYear={lectionary.calendarYear}
        memoryVerse={lectionary.memoryVerse}
        stats={stats}
        preferredVersion={preferredVersion}
        language={language}
        lexicon={lexicon}
        onChangeVersion={onChangeVersion}
        onMarkTodayComplete={onMarkTodayComplete}
        onOpenBibleChapter={onOpenBibleChapter}
      />

      {/* Daily Office Lectionary & Yearly Devotional */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Devotional & Lectionary Column */}
        <div className="lg:col-span-8 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
            <div>
              <span className="text-xs font-medium tracking-wider text-stone-500">
                Yearly Devotional Reflection · {devotional.year}
              </span>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
                {devotional.title}
              </h2>
            </div>

            <div
              className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl shrink-0"
              role="tablist"
              aria-label="Daily Office service"
            >
              <button
                type="button"
                role="tab"
                aria-selected={officeTab === 'morning'}
                onClick={() => setOfficeTab('morning')}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  officeTab === 'morning'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {lexicon.morningPrayer}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={officeTab === 'evening'}
                onClick={() => setOfficeTab('evening')}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  officeTab === 'evening'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {lexicon.eveningPrayer}
              </button>
            </div>
          </div>

          {/* Opening Sentence & Appointed Psalms */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-stone-500">
              Opening Sentence · {officeTab === 'morning' ? 'Mattins' : 'Evensong'}
            </div>
            <p className="font-serif italic text-lg text-stone-800 leading-relaxed">
              “{officeTab === 'morning' ? lectionary.openingSentenceMorning : lectionary.openingSentenceEvening}”
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-600">
              <span>
                Appointed Psalms:{' '}
                <strong className="text-stone-900 font-semibold">
                  {officeTab === 'morning' ? lectionary.morningPsalms : lectionary.eveningPsalms}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  const firstNumMatch = (
                    officeTab === 'morning' ? lectionary.morningPsalms : lectionary.eveningPsalms
                  ).match(/\d+/);
                  onOpenBibleChapter('Psalms', firstNumMatch ? Number(firstNumMatch[0]) : 1);
                }}
                className="font-medium text-[#1B2A4A] hover:underline"
              >
                Open in Psalter ({preferredVersion}) →
              </button>
            </div>
          </div>

          {/* Lectionary Readings Strip */}
          <div className="border-y border-stone-200 py-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {currentLessons.map((lesson) => (
              <button
                key={lesson.label}
                type="button"
                onClick={() => onOpenBibleChapter(lesson.bookName, lesson.chapter)}
                className="text-left rounded-xl border border-stone-200/80 bg-[#F9F8F5] p-4 hover:border-[#1B2A4A]/40 hover:bg-white transition-colors group"
              >
                <div className="text-[11px] font-medium text-stone-500">
                  {lesson.label}
                </div>
                <div className="mt-1.5 font-serif text-lg font-semibold text-stone-900 group-hover:text-[#1B2A4A] transition-colors">
                  {lesson.reference}
                </div>
                <div className="mt-2 text-xs font-medium text-[#1B2A4A]">
                  Read chapter →
                </div>
              </button>
            ))}
          </div>

          {/* Yearly Devotional Meditation */}
          <article className="space-y-5 max-w-prose">
            <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
              <span>{devotional.theme}</span>
              {loadingDevotion && (
                <span className="inline-flex items-center gap-1.5 text-stone-500">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Refreshing {lectionary.calendarYear} meditation
                </span>
              )}
            </div>

            <p className="font-serif text-base sm:text-[17px] leading-[1.8] text-stone-800 first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#1B2A4A]">
              {devotional.reflection}
            </p>

            <div className="rounded-xl bg-[#F9F8F5] border border-stone-200/90 p-5 space-y-2">
              <div className="text-xs font-semibold text-stone-900">
                Daily Practice
              </div>
              <p className="text-sm text-stone-700 leading-relaxed">
                {devotional.callToAction}
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-xs font-semibold text-stone-900">
                Devotional Prayer
              </div>
              <p className="font-serif italic text-base text-stone-700 leading-relaxed">
                {devotional.prayer}
              </p>
            </div>
          </article>

          {/* Actions */}
          <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onSaveToJournal({
                  title: devotional.title,
                  reflection: `${devotional.reflection}\n\nPrayer: ${devotional.prayer}`,
                  scriptureRef: `${lectionary.morningReadings.gospel.reference} · ${lectionary.memoryVerse.reference}`,
                  officeType: officeTab === 'morning' ? 'Morning Prayer' : 'Evening Prayer',
                })
              }
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 transition-colors"
            >
              <NotebookPen className="w-4 h-4" />
              Save to Private Journal
            </button>

            <button
              type="button"
              onClick={() =>
                onAskScholar(
                  `Provide a theological and historical exposition on today's Church of Nigeria Lectionary readings: ${lectionary.morningReadings.firstLesson.reference}, ${lectionary.morningReadings.secondLesson.reference}, and ${lectionary.morningReadings.gospel.reference} for ${lectionary.sundayOrObservance}.`
                )
              }
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-100 transition-colors"
            >
              Explore with Selah Scholar →
            </button>
          </div>
        </div>

        {/* Margin Column: Collect, Canticles & Heritage */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden">
            {!altarImgFailed && (
              <img
                src="/src/assets/images/lectionary_advent_altar_1796623054444.jpg"
                alt="Liturgical altar cloth, beeswax candle, and scripture folio"
                referrerPolicy="no-referrer"
                onError={() => setAltarImgFailed(true)}
                className="w-full h-44 object-cover"
              />
            )}
            <div className="p-6">
              <div className="text-xs font-medium text-stone-500">
                {lectionary.collectTitle}
              </div>
              <p className="mt-3 font-serif text-base leading-relaxed text-stone-800">
                {lectionary.collectText}
              </p>
            </div>
          </div>

          {/* Book of Common Prayer Liturgy Accordion */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-3">
            <h3 className="font-serif text-lg font-semibold text-stone-900">
              {officeTab === 'morning' ? 'Order for Morning Prayer' : 'Order for Evening Prayer'}
            </h3>
            <p className="text-xs text-stone-500">
              Book of Common Prayer · Church of Nigeria (Anglican Communion)
            </p>

            <div className="divide-y divide-stone-200 pt-2">
              {(officeTab === 'morning'
                ? [
                    { id: 'confession', label: 'General Confession', text: BCP_MORNING_CANTICLES.confession },
                    { id: 'venite', label: 'Venite (Psalm 95)', text: BCP_MORNING_CANTICLES.venite },
                    { id: 'creed', label: "The Apostles' Creed", text: BCP_MORNING_CANTICLES.creed },
                    { id: 'nigeria', label: 'Prayer for Church & Nation', text: BCP_MORNING_CANTICLES.nigeriaPrayer },
                  ]
                : [
                    { id: 'magnificat', label: 'Magnificat (Song of Mary)', text: BCP_EVENING_CANTICLES.magnificat },
                    { id: 'nunc', label: 'Nunc Dimittis (Song of Simeon)', text: BCP_EVENING_CANTICLES.nuncDimittis },
                    { id: 'perils', label: 'Collect for Aid Against Perils', text: BCP_EVENING_CANTICLES.aidAgainstPerils },
                    { id: 'creed', label: "The Apostles' Creed", text: BCP_MORNING_CANTICLES.creed },
                  ]
              ).map((item) => {
                const open = expandedCanticle === item.id;
                return (
                  <div key={item.id} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedCanticle(open ? null : item.id)}
                      className="w-full min-h-[40px] flex items-center justify-between text-left text-sm font-medium text-stone-800 hover:text-[#1B2A4A]"
                    >
                      <span>{item.label}</span>
                      {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                    </button>
                    {open && (
                      <p className="mt-2 pb-2 font-serif text-sm leading-relaxed text-stone-600">
                        {item.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Meaning of the App Name */}
          <div className="bg-[#F2EFE9] border border-stone-200/90 rounded-2xl p-6">
            <div className="text-xs font-medium text-stone-600">
              About the Name
            </div>
            <h3 className="mt-1 font-serif text-lg font-semibold text-stone-900">
              Why “Selah”?
            </h3>
            <p className="mt-2 text-xs text-stone-700 leading-relaxed">
              Appearing 71 times in the Book of Psalms and 3 times in Habakkuk, <em>Selah</em> (סֶלָה) is a sacred Hebrew liturgical pause—calling worshippers to stop, reflect deeply on God’s Word, and lift their voices in praise. It unites Israel’s ancient temple liturgy, the Early Church’s daily hours, and the Anglican Book of Common Prayer heritage.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
};
