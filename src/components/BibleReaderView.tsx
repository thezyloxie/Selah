import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Globe,
  MessageSquareText,
  Search,
  Sparkles,
  Type as TypeIcon,
} from 'lucide-react';
import {
  BIBLE_BOOKS,
  BIBLE_VERSIONS,
  findBibleBook,
  type BibleBook,
  type BibleVersionId,
} from '../data/bibleBooks';
import type { WorldLanguage } from '../data/languages';
import { apiUrl } from '../lib/api';

export interface BibleVerseItem {
  verse: number;
  text: string;
}

export interface BookmarkMapEntry {
  id: string;
  highlightColor: 'gold' | 'lapis' | 'sage' | 'none';
  note: string;
}

interface BibleReaderViewProps {
  version: BibleVersionId;
  onChangeVersion: (v: BibleVersionId) => void;
  bookName: string;
  chapter: number;
  onSelectPassage: (bookName: string, chapter: number) => void;
  language: WorldLanguage;
  onOpenLanguageModal: () => void;
  bookmarksByKey: Record<string, BookmarkMapEntry>;
  onSaveVerseBookmark: (payload: {
    version: BibleVersionId;
    book: string;
    chapter: number;
    verse: number;
    text: string;
    highlightColor: 'gold' | 'lapis' | 'sage' | 'none';
    note: string;
  }) => Promise<void>;
  onAskScholar: (prompt: string, passageContext?: string) => void;
}

export const BibleReaderView: React.FC<BibleReaderViewProps> = ({
  version,
  onChangeVersion,
  bookName,
  chapter,
  onSelectPassage,
  language,
  onOpenLanguageModal,
  bookmarksByKey,
  onSaveVerseBookmark,
  onAskScholar,
}) => {
  const currentBook: BibleBook = useMemo(
    () => findBibleBook(bookName) || BIBLE_BOOKS[42], // Default John
    [bookName]
  );

  const [verses, setVerses] = useState<BibleVerseItem[]>([]);
  const [translatedChapterVerses, setTranslatedChapterVerses] = useState<BibleVerseItem[] | null>(null);
  const [translateActive, setTranslateActive] = useState(false);
  const [translatingChapter, setTranslatingChapter] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareVersion, setCompareVersion] = useState<BibleVersionId>('NLT');
  const [compareVerses, setCompareVerses] = useState<BibleVerseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [selectedVerse, setSelectedVerse] = useState<BibleVerseItem | null>(null);
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null);

  // Search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<
    Array<{ bookName: string; chapter: number; verse: number; text: string }>
  >([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Testament / book filter
  const [testamentTab, setTestamentTab] = useState<'All' | 'Old Testament' | 'New Testament'>('All');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setSelectedVerse(null);
    setTranslatedChapterVerses(null);

    fetch(apiUrl(`/api/bible/${version}/${encodeURIComponent(currentBook.name)}/${chapter}`))
      .then(async (res) => {
        const json = (await res.json()) as { verses?: BibleVerseItem[]; error?: string };
        if (!res.ok) throw new Error(json.error || 'Could not load chapter.');
        return json.verses || [];
      })
      .then((list) => {
        if (!cancelled) setVerses(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load chapter.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [version, currentBook.name, chapter]);

  useEffect(() => {
    if (!translateActive || language.code === 'en' || verses.length === 0) {
      setTranslatedChapterVerses(null);
      return;
    }
    let cancelled = false;
    setTranslatingChapter(true);
    fetch(apiUrl('/api/i18n/translate-batch'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetLanguageCode: language.code,
        targetLanguageName: language.name,
        texts: verses.map((v) => v.text),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { translations?: string[] } | null) => {
        if (cancelled || !data?.translations) return;
        setTranslatedChapterVerses(
          verses.map((v, idx) => ({
            verse: v.verse,
            text: data.translations![idx] || v.text,
          }))
        );
      })
      .catch(() => {
        // fallback to English verses
      })
      .finally(() => {
        if (!cancelled) setTranslatingChapter(false);
      });
    return () => {
      cancelled = true;
    };
  }, [translateActive, language.code, language.name, verses]);

  useEffect(() => {
    if (!compareMode) return;
    let cancelled = false;
    fetch(apiUrl(`/api/bible/${compareVersion}/${encodeURIComponent(currentBook.name)}/${chapter}`))
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { verses?: BibleVerseItem[] } | null) => {
        if (!cancelled && data?.verses) setCompareVerses(data.verses);
      })
      .catch(() => {
        // ignore compare fetch error
      });
    return () => {
      cancelled = true;
    };
  }, [compareMode, compareVersion, currentBook.name, chapter]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    setSearchError(null);
    try {
      const resp = await fetch(
        apiUrl(`/api/bible/search?version=${version}&q=${encodeURIComponent(searchQuery.trim())}`)
      );
      const data = (await resp.json()) as {
        results?: Array<{ bookName: string; chapter: number; verse: number; text: string }>;
        error?: string;
      };
      if (!resp.ok) throw new Error(data.error || 'Search failed.');
      setSearchResults(data.results || []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Unable to search Scripture.');
    } finally {
      setSearching(false);
    }
  };

  const handleCopyVerse = async (v: BibleVerseItem) => {
    const content = `${currentBook.name} ${chapter}:${v.verse} (${version}) — "${v.text}"`;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedVerse(v.verse);
      setTimeout(() => setCopiedVerse(null), 1800);
    } catch {
      // ignore
    }
  };

  const fontSizeClass =
    fontScale === 'sm'
      ? 'text-[15px] leading-relaxed'
      : fontScale === 'md'
      ? 'text-[17px] leading-[1.8]'
      : fontScale === 'lg'
      ? 'text-[19px] leading-[1.85]'
      : 'text-[21px] leading-[1.9]';

  const visibleBooks = useMemo(() => {
    if (testamentTab === 'All') return BIBLE_BOOKS;
    return BIBLE_BOOKS.filter((b) => b.testament === testamentTab);
  }, [testamentTab]);

  const activeVersionMeta = BIBLE_VERSIONS.find((v) => v.id === version);
  const displayedVerses =
    translateActive && translatedChapterVerses ? translatedChapterVerses : verses;

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <section className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-stone-500">
              Holy Scriptures · All 66 Books · {activeVersionMeta?.fullName}
            </div>
            <h1 className="mt-0.5 font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
              {currentBook.name} {chapter}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {language.code !== 'en' && (
              <button
                type="button"
                onClick={() => setTranslateActive((t) => !t)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  translateActive
                    ? 'bg-[#1B2A4A] text-white border-[#1B2A4A]'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                <Globe className="w-4 h-4" />
                {translatingChapter
                  ? `Translating...`
                  : translateActive
                  ? `Showing ${language.nativeName}`
                  : `Translate to ${language.nativeName}`}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenLanguageModal}
              title="Choose reading language"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-[#1B2A4A]" />
              <span>{language.nativeName}</span>
            </button>

            <button
              type="button"
              onClick={() => setCompareMode((m) => !m)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                compareMode
                  ? 'bg-[#1B2A4A] text-white border-[#1B2A4A]'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Columns2 className="w-4 h-4" />
              Parallel Compare
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                searchOpen
                  ? 'bg-[#1B2A4A] text-white border-[#1B2A4A]'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Search className="w-4 h-4" />
              Search Bible
            </button>

            <div className="inline-flex items-center border border-stone-200 rounded-xl p-0.5 bg-[#F9F8F5]">
              <TypeIcon className="w-3.5 h-3.5 text-stone-500 ml-2 mr-1" />
              {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontScale(sz)}
                  className={`min-h-[34px] min-w-[30px] px-2 rounded-lg text-xs font-medium uppercase ${
                    fontScale === sz
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 7 Version Selector Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200/80">
          <span className="text-xs font-medium text-stone-500 mr-1">Translation:</span>
          {BIBLE_VERSIONS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => onChangeVersion(v.id)}
              title={v.fullName}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                version === v.id
                  ? 'bg-[#1B2A4A] text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {v.id === 'CEV' ? "CEV (TEV)" : v.shortLabel}
            </button>
          ))}

          {compareMode && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-stone-500">Compare with:</span>
              <select
                value={compareVersion}
                onChange={(e) => setCompareVersion(e.target.value as BibleVersionId)}
                className="min-h-[38px] rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800"
              >
                {BIBLE_VERSIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Book + Chapter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
          <div className="sm:col-span-3 flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
            {(['All', 'Old Testament', 'New Testament'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTestamentTab(tab)}
                className={`flex-1 min-h-[34px] px-2 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                  testamentTab === tab
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab === 'Old Testament' ? 'OT (39)' : tab === 'New Testament' ? 'NT (27)' : 'All (66)'}
              </button>
            ))}
          </div>

          <div className="sm:col-span-5">
            <select
              aria-label="Select Bible book"
              value={currentBook.name}
              onChange={(e) => onSelectPassage(e.target.value, 1)}
              className="w-full min-h-[42px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
            >
              {visibleBooks.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name} ({b.chapters} ch · {b.category})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4 flex items-center gap-2">
            <button
              type="button"
              disabled={chapter <= 1}
              onClick={() => onSelectPassage(currentBook.name, Math.max(1, chapter - 1))}
              aria-label="Previous chapter"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <select
              aria-label="Select chapter"
              value={chapter}
              onChange={(e) => onSelectPassage(currentBook.name, Number(e.target.value))}
              className="flex-1 min-h-[42px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-stone-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
            >
              {Array.from({ length: currentBook.chapters }, (_, i) => i + 1).map((ch) => (
                <option key={ch} value={ch}>
                  Chapter {ch}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={chapter >= currentBook.chapters}
              onClick={() =>
                onSelectPassage(currentBook.name, Math.min(currentBook.chapters, chapter + 1))
              }
              aria-label="Next chapter"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-100 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Drawer */}
        {searchOpen && (
          <div className="pt-4 border-t border-stone-200 space-y-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                placeholder={`Search across ${version} Scriptures (e.g. "shepherd", "grace", "selah")...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 min-h-[44px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-4 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
              />
              <button
                type="submit"
                disabled={searching}
                className="min-h-[44px] px-5 rounded-xl bg-[#1B2A4A] text-sm font-medium text-white hover:bg-[#142038] disabled:opacity-60 whitespace-nowrap"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </form>

            {searchError && <p className="text-xs text-red-700">{searchError}</p>}

            {searchResults.length > 0 && (
              <div className="max-h-72 overflow-y-auto divide-y divide-stone-200 border border-stone-200 rounded-xl bg-[#F9F8F5]">
                {searchResults.map((res, idx) => (
                  <button
                    key={`${res.bookName}-${res.chapter}-${res.verse}-${idx}`}
                    type="button"
                    onClick={() => {
                      onSelectPassage(res.bookName, res.chapter);
                      setSearchOpen(false);
                    }}
                    className="w-full text-left p-3.5 hover:bg-white transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#1B2A4A]">
                      {res.bookName} {res.chapter}:{res.verse} ({version})
                    </div>
                    <p className="mt-1 text-sm text-stone-700 line-clamp-2">{res.text}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Scripture Reading Canvas */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`${
            selectedVerse ? 'lg:col-span-8' : 'lg:col-span-12'
          } bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-10`}
        >
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#1B2A4A] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-stone-500">
                Opening {currentBook.name} {chapter} in {version}...
              </p>
            </div>
          ) : errorMsg ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-red-700">{errorMsg}</p>
              <button
                type="button"
                onClick={() => onSelectPassage(currentBook.name, chapter)}
                className="min-h-[40px] px-4 rounded-xl bg-[#1B2A4A] text-white text-xs font-medium"
              >
                Retry Chapter
              </button>
            </div>
          ) : compareMode ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-6 pb-3 border-b border-stone-200 text-xs font-semibold text-stone-500">
                <span>{activeVersionMeta?.fullName} ({version})</span>
                <span>{BIBLE_VERSIONS.find((v) => v.id === compareVersion)?.fullName} ({compareVersion})</span>
              </div>
              <div className="divide-y divide-stone-100">
                {displayedVerses.map((v) => {
                  const parallel = compareVerses.find((cv) => cv.verse === v.verse);
                  return (
                    <div
                      key={v.verse}
                      onClick={() => setSelectedVerse(v)}
                      className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 py-4 cursor-pointer hover:bg-[#F9F8F5] rounded-lg px-2 transition-colors"
                    >
                      <p className={`font-serif text-stone-900 ${fontSizeClass}`}>
                        <sup className="text-xs font-sans font-semibold text-[#1B2A4A] mr-1.5 tabular-nums">
                          {v.verse}
                        </sup>
                        {v.text}
                      </p>
                      <p className={`font-serif text-stone-700 ${fontSizeClass}`}>
                        <sup className="text-xs font-sans font-semibold text-stone-500 mr-1.5 tabular-nums">
                          {v.verse}
                        </sup>
                        {parallel?.text || '...'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200/80">
                <p className="text-xs text-stone-500">
                  Tap any verse to highlight, bookmark, copy, or study with Selah Scholar.
                </p>
                {translatingChapter && (
                  <span className="text-xs font-medium text-[#1B2A4A]">
                    Translating chapter into {language.nativeName}...
                  </span>
                )}
              </div>
              <div className="space-y-2 pt-2">
                {displayedVerses.map((v) => {
                  const bmKey = `${version}:${currentBook.name}:${chapter}:${v.verse}`;
                  const bm = bookmarksByKey[bmKey];
                  const isSelected = selectedVerse?.verse === v.verse;
                  const highlightBg =
                    bm?.highlightColor === 'gold'
                      ? 'bg-amber-100/70'
                      : bm?.highlightColor === 'lapis'
                      ? 'bg-sky-100/70'
                      : bm?.highlightColor === 'sage'
                      ? 'bg-emerald-100/70'
                      : '';
                  return (
                    <div
                      key={v.verse}
                      onClick={() => setSelectedVerse(v)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedVerse(v);
                        }
                      }}
                      className={`font-serif text-stone-900 rounded-lg px-2.5 py-1.5 cursor-pointer transition-colors ${fontSizeClass} ${
                        isSelected
                          ? 'bg-[#1B2A4A]/10 ring-1 ring-[#1B2A4A]/30'
                          : highlightBg || 'hover:bg-stone-100/70'
                      }`}
                    >
                      <sup className="text-xs font-sans font-semibold text-[#1B2A4A] mr-2 tabular-nums select-none">
                        {v.verse}
                      </sup>
                      <span>{v.text}</span>
                      {bm && (
                        <Bookmark className="inline-block w-3.5 h-3.5 ml-2 text-[#8C6226] align-baseline" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Verse Study & Bookmark Side Panel */}
        {selectedVerse && (
          <aside className="lg:col-span-4 bg-white border border-stone-200/90 rounded-2xl p-6 space-y-5 sticky top-20">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-[#1B2A4A]">
                {currentBook.name} {chapter}:{selectedVerse.verse} ({version})
              </div>
              <button
                type="button"
                onClick={() => setSelectedVerse(null)}
                className="text-xs text-stone-500 hover:text-stone-900 min-h-[36px] px-2"
              >
                Close
              </button>
            </div>

            <blockquote className="font-serif italic text-base text-stone-800 leading-relaxed">
              “{selectedVerse.text}”
            </blockquote>

            <div className="space-y-2 pt-2 border-t border-stone-200">
              <div className="text-xs font-medium text-stone-600">
                Highlight &amp; Bookmark
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['gold', 'lapis', 'sage', 'none'] as const).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() =>
                      void onSaveVerseBookmark({
                        version,
                        book: currentBook.name,
                        chapter,
                        verse: selectedVerse.verse,
                        text: selectedVerse.text,
                        highlightColor: color,
                        note:
                          bookmarksByKey[
                            `${version}:${currentBook.name}:${chapter}:${selectedVerse.verse}`
                          ]?.note || '',
                      })
                    }
                    className="min-h-[40px] rounded-xl border border-stone-200 text-xs font-medium capitalize hover:bg-stone-100 transition-colors"
                  >
                    {color === 'none' ? 'Plain' : color}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => void handleCopyVerse(selectedVerse)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-xs font-medium text-stone-800 hover:bg-stone-100"
              >
                {copiedVerse === selectedVerse.verse ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copiedVerse === selectedVerse.verse ? 'Verse Copied' : 'Copy Verse'}
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskScholar(
                    `Explain the theological meaning, historical context, and Christian application of ${currentBook.name} ${chapter}:${selectedVerse.verse} ("${selectedVerse.text}").`,
                    `${currentBook.name} ${chapter}:${selectedVerse.verse} (${version})`
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B2A4A] px-4 text-xs font-medium text-white hover:bg-[#142038]"
              >
                <Sparkles className="w-4 h-4" />
                Ask Selah Scholar
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskScholar(
                    `Compare how ${currentBook.name} ${chapter}:${selectedVerse.verse} is rendered across KJV, NIV, NLT, MSG, and RSV and highlight any important nuances.`,
                    `${currentBook.name} ${chapter}:${selectedVerse.verse}`
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-[#F9F8F5] px-4 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <MessageSquareText className="w-4 h-4" />
                Compare Translations
              </button>
            </div>
          </aside>
        )}
      </section>
    </div>
  );
};
