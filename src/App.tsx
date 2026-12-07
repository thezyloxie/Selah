import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  BookOpen,
  Globe,
  HandHeart,
  NotebookPen,
  Sparkles,
  Sun,
  UserCircle2,
} from 'lucide-react';
import type { BibleVersionId } from './data/bibleBooks';
import { getChurchOfNigeriaLectionary } from './data/churchOfNigeriaLectionary';
import {
  BUILTIN_LEXICONS,
  DEFAULT_ENGLISH_LEXICON,
  getLanguageMeta,
  type UILexicon,
  type WorldLanguage,
} from './data/languages';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './lib/firebase';
import { apiUrl } from './lib/api';
import { AuthModal } from './components/AuthModal';
import {
  BibleReaderView,
  type BookmarkMapEntry,
} from './components/BibleReaderView';
import { DailyOfficeView } from './components/DailyOfficeView';
import { JournalAndProfileView } from './components/JournalAndProfileView';
import { LanguageSelectorModal } from './components/LanguageSelectorModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PrayerWallView } from './components/PrayerWallView';
import type { DevotionalStatsState } from './components/StreakAndMemoryWidget';
import { TheologyAssistantView } from './components/TheologyAssistantView';

type ActiveSection = 'office' | 'bible' | 'prayers' | 'scholar' | 'journal';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return new Date(d.getTime() - 86400000).toISOString().slice(0, 10);
}

const DEFAULT_STATS: DevotionalStatsState = {
  currentStreak: 0,
  longestStreak: 0,
  totalCompleted: 0,
  lastCompletedDate: '',
  recentDates: [],
};

function readLocalStats(): DevotionalStatsState {
  try {
    const raw = localStorage.getItem('selah_stats_v1');
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<DevotionalStatsState>;
    return {
      currentStreak: Number(parsed.currentStreak) || 0,
      longestStreak: Number(parsed.longestStreak) || 0,
      totalCompleted: Number(parsed.totalCompleted) || 0,
      lastCompletedDate: String(parsed.lastCompletedDate || ''),
      recentDates: Array.isArray(parsed.recentDates)
        ? parsed.recentDates.slice(-14).map(String)
        : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export default function App() {
  const [section, setSection] = useState<ActiveSection>('office');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateKey());
  const [bibleVersion, setBibleVersion] = useState<BibleVersionId>(() => {
    try {
      const saved = localStorage.getItem('selah_bible_version') as BibleVersionId | null;
      return saved || 'NIV';
    } catch {
      return 'NIV';
    }
  });
  const [bibleBook, setBibleBook] = useState<string>('John');
  const [bibleChapter, setBibleChapter] = useState<number>(1);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [language, setLanguage] = useState<WorldLanguage>(() => {
    try {
      const saved = localStorage.getItem('selah_language_v1');
      if (saved) return getLanguageMeta(saved);
    } catch {
      // ignore
    }
    return getLanguageMeta('en');
  });
  const [lexicon, setLexicon] = useState<UILexicon>(() => {
    return BUILTIN_LEXICONS[language.code] || DEFAULT_ENGLISH_LEXICON;
  });
  const [languageModalOpen, setLanguageModalOpen] = useState(false);

  const [stats, setStats] = useState<DevotionalStatsState>(() => readLocalStats());
  const [bookmarksByKey, setBookmarksByKey] = useState<Record<string, BookmarkMapEntry>>({});
  const [scholarInitialPrompt, setScholarInitialPrompt] = useState<string | null>(null);
  const [scholarContextPassage, setScholarContextPassage] = useState<string>('John 1');
  const [draftJournal, setDraftJournal] = useState<{
    title: string;
    reflection: string;
    scriptureRef: string;
    officeType: 'Morning Prayer' | 'Evening Prayer' | 'Personal' | 'Theology Study';
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language.code;
    document.documentElement.dir = language.dir;
    try {
      localStorage.setItem('selah_language_v1', language.code);
    } catch {
      // ignore
    }

    const builtin = BUILTIN_LEXICONS[language.code];
    if (builtin) {
      setLexicon(builtin);
      return;
    }

    try {
      const cachedRaw = localStorage.getItem(`selah_i18n_${language.code}`);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as UILexicon;
        if (parsed.navOffice) {
          setLexicon(parsed);
          return;
        }
      }
    } catch {
      // ignore cache parse errors
    }

    let cancelled = false;
    fetch(apiUrl('/api/i18n/ui'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetLanguageCode: language.code,
        targetLanguageName: language.name,
        englishLexicon: DEFAULT_ENGLISH_LEXICON,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { lexicon?: UILexicon } | null) => {
        if (cancelled || !data?.lexicon) return;
        setLexicon(data.lexicon);
        try {
          localStorage.setItem(`selah_i18n_${language.code}`, JSON.stringify(data.lexicon));
        } catch {
          // ignore
        }
      })
      .catch(() => {
        if (!cancelled) setLexicon(DEFAULT_ENGLISH_LEXICON);
      });

    return () => {
      cancelled = true;
    };
  }, [language]);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Persist Bible translation preference
  const handleChangeVersion = useCallback(
    (next: BibleVersionId) => {
      setBibleVersion(next);
      try {
        localStorage.setItem('selah_bible_version', next);
      } catch {
        // ignore storage restrictions
      }
      if (user) {
        void setDoc(
          doc(db, 'users', user.uid),
          {
            preferredBibleVersion: next,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {
          // ignore if public profile has not been initialized yet
        });
      }
    },
    [user]
  );

  // Sync devotional streaks & bookmarks when authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setBookmarksByKey({});
      return;
    }

    getDoc(doc(db, 'users', user.uid, 'private', 'stats'))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<DevotionalStatsState>;
          const merged: DevotionalStatsState = {
            currentStreak: Number(data.currentStreak) || 0,
            longestStreak: Number(data.longestStreak) || 0,
            totalCompleted: Number(data.totalCompleted) || 0,
            lastCompletedDate: String(data.lastCompletedDate || ''),
            recentDates: Array.isArray(data.recentDates)
              ? data.recentDates.slice(-14).map(String)
              : [],
          };
          setStats(merged);
          try {
            localStorage.setItem('selah_stats_v1', JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // user hasn't completed first synced devotion yet
      });

    const qBookmarks = query(
      collection(db, 'users', user.uid, 'bookmarks'),
      where('userId', '==', user.uid),
      limit(100)
    );
    const unsubBm = onSnapshot(
      qBookmarks,
      (snap) => {
        const map: Record<string, BookmarkMapEntry> = {};
        snap.docs.forEach((d) => {
          const b = d.data() as {
            version: string;
            book: string;
            chapter: number;
            verse: number;
            highlightColor: 'gold' | 'lapis' | 'sage' | 'none';
            note: string;
          };
          map[`${b.version}:${b.book}:${b.chapter}:${b.verse}`] = {
            id: d.id,
            highlightColor: b.highlightColor,
            note: b.note || '',
          };
        });
        setBookmarksByKey(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/bookmarks`)
    );

    return unsubBm;
  }, [authReady, user]);

  const handleMarkTodayComplete = async () => {
    if (stats.recentDates.includes(selectedDate) || stats.lastCompletedDate === selectedDate) {
      return;
    }
    const yesterday = getYesterdayDateKey(selectedDate);
    const nextStreak =
      stats.lastCompletedDate === yesterday ? stats.currentStreak + 1 : 1;
    const nextLongest = Math.max(stats.longestStreak, nextStreak);
    const nextTotal = stats.totalCompleted + 1;
    const nextRecent = Array.from(new Set([...stats.recentDates, selectedDate])).slice(-14);

    const updated: DevotionalStatsState = {
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      totalCompleted: nextTotal,
      lastCompletedDate: selectedDate,
      recentDates: nextRecent,
    };
    setStats(updated);
    try {
      localStorage.setItem('selah_stats_v1', JSON.stringify(updated));
    } catch {
      // ignore
    }

    showToast(`Daily Office completed — ${nextStreak}-day streak.`);

    if (user) {
      const statsRef = doc(db, 'users', user.uid, 'private', 'stats');
      try {
        const snap = await getDoc(statsRef);
        await setDoc(
          statsRef,
          {
            uid: user.uid,
            ...updated,
            ...(snap.exists() ? {} : { createdAt: serverTimestamp() }),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/stats`);
      }
    }
  };

  const handleOpenBibleChapter = (
    bookName: string,
    chapter: number,
    versionOverride?: BibleVersionId
  ) => {
    if (versionOverride) handleChangeVersion(versionOverride);
    setBibleBook(bookName);
    setBibleChapter(chapter);
    setSection('bible');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveVerseBookmark = async (payload: {
    version: BibleVersionId;
    book: string;
    chapter: number;
    verse: number;
    text: string;
    highlightColor: 'gold' | 'lapis' | 'sage' | 'none';
    note: string;
  }) => {
    if (!user) {
      setAuthModalOpen(true);
      showToast('Sign in to save verse highlights and bookmarks.');
      return;
    }
    const safeBook = payload.book.replace(/[^a-zA-Z0-9]/g, '');
    const bookmarkId = `${payload.version}_${safeBook}_${payload.chapter}_${payload.verse}`;
    const bmRef = doc(db, 'users', user.uid, 'bookmarks', bookmarkId);
    try {
      const snap = await getDoc(bmRef);
      await setDoc(
        bmRef,
        {
          userId: user.uid,
          version: payload.version,
          book: payload.book,
          chapter: payload.chapter,
          verse: payload.verse,
          text: payload.text.slice(0, 1200),
          note: payload.note.slice(0, 600),
          highlightColor: payload.highlightColor,
          ...(snap.exists() ? {} : { createdAt: serverTimestamp() }),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      showToast(`Saved ${payload.book} ${payload.chapter}:${payload.verse} (${payload.version}).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/bookmarks/${bookmarkId}`);
    }
  };

  const handleAskScholar = (prompt: string, passageContext?: string) => {
    if (passageContext) setScholarContextPassage(passageContext);
    setScholarInitialPrompt(prompt);
    setSection('scholar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveToJournal = (entry: {
    title: string;
    reflection: string;
    scriptureRef: string;
    officeType: 'Morning Prayer' | 'Evening Prayer' | 'Personal' | 'Theology Study';
  }) => {
    setDraftJournal(entry);
    setSection('journal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!user) {
      showToast('Sign in to save this reflection to your Private Journal.');
    }
  };

  const currentLectionary = useMemo(
    () => getChurchOfNigeriaLectionary(selectedDate),
    [selectedDate]
  );

  const navItems: Array<{ id: ActiveSection; label: string; mobileLabel: string; icon: typeof Sun }> = [
    { id: 'office', label: lexicon.navOffice, mobileLabel: lexicon.navOffice.split(' ')[0] || 'Office', icon: Sun },
    { id: 'bible', label: lexicon.navBible, mobileLabel: lexicon.navBible.split(' ').slice(-1)[0] || 'Bible', icon: BookOpen },
    { id: 'prayers', label: lexicon.navPrayers, mobileLabel: lexicon.navPrayers.split(' ')[0] || 'Prayers', icon: HandHeart },
    { id: 'scholar', label: lexicon.navScholar, mobileLabel: lexicon.navScholar.split(' ')[0] || 'Scholar', icon: Sparkles },
    { id: 'journal', label: lexicon.navJournal, mobileLabel: lexicon.navJournal.split(' ')[0] || 'Journal', icon: NotebookPen },
  ];

  const userActionLabel = user
    ? (user.displayName?.split(' ')[0] ||
        (user.phoneNumber ? `···${user.phoneNumber.slice(-4)}` : 'Account'))
    : lexicon.signIn;

  return (
    <div className="min-h-screen bg-[#F9F8F5] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Navigation Contract */}
      <header className="sticky top-0 z-30 h-12 md:h-16 bg-[#F9F8F5]/95 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Wordmark */}
          <button
            type="button"
            onClick={() => setSection('office')}
            className="font-serif text-2xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2A4A] rounded"
          >
            Selah
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`min-h-[40px] px-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-[#1B2A4A] text-stone-900'
                      : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (user) {
                  setSection('journal');
                } else {
                  setAuthModalOpen(true);
                }
              }}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-[#1B2A4A] px-4 py-2 text-xs font-medium text-white hover:bg-[#142038] transition-colors whitespace-nowrap shrink-0"
            >
              <UserCircle2 className="w-4 h-4 shrink-0" />
              <span className="max-w-[110px] truncate">{userActionLabel}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 md:pb-12">
        {section === 'office' && (
          <DailyOfficeView
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            preferredVersion={bibleVersion}
            onChangeVersion={handleChangeVersion}
            language={language}
            lexicon={lexicon}
            onOpenLanguageModal={() => setLanguageModalOpen(true)}
            stats={stats}
            onMarkTodayComplete={() => void handleMarkTodayComplete()}
            onOpenBibleChapter={(book, ch) => handleOpenBibleChapter(book, ch)}
            onSaveToJournal={handleSaveToJournal}
            onAskScholar={(prompt) => handleAskScholar(prompt, currentLectionary.morningReadings.gospel.reference)}
          />
        )}

        {section === 'bible' && (
          <BibleReaderView
            version={bibleVersion}
            onChangeVersion={handleChangeVersion}
            bookName={bibleBook}
            chapter={bibleChapter}
            onSelectPassage={(b, ch) => {
              setBibleBook(b);
              setBibleChapter(ch);
              setScholarContextPassage(`${b} ${ch}`);
            }}
            language={language}
            onOpenLanguageModal={() => setLanguageModalOpen(true)}
            bookmarksByKey={bookmarksByKey}
            onSaveVerseBookmark={handleSaveVerseBookmark}
            onAskScholar={handleAskScholar}
          />
        )}

        {section === 'prayers' && (
          <PrayerWallView
            user={user}
            authReady={authReady}
            lexicon={lexicon}
            onRequestSignIn={() => setAuthModalOpen(true)}
          />
        )}

        {section === 'scholar' && (
          <TheologyAssistantView
            initialPrompt={scholarInitialPrompt}
            onConsumeInitialPrompt={() => setScholarInitialPrompt(null)}
            language={language}
            lexicon={lexicon}
            studyContext={{
              dateKey: currentLectionary.dateKey,
              season: `${currentLectionary.season} (${currentLectionary.liturgicalYear})`,
              readings: `${currentLectionary.morningReadings.firstLesson.reference}, ${currentLectionary.morningReadings.secondLesson.reference}, ${currentLectionary.morningReadings.gospel.reference}`,
              biblePassage: scholarContextPassage,
            }}
            onSaveToJournal={handleSaveToJournal}
          />
        )}

        {section === 'journal' && (
          <JournalAndProfileView
            user={user}
            authReady={authReady}
            selectedDate={selectedDate}
            language={language}
            lexicon={lexicon}
            onOpenLanguageModal={() => setLanguageModalOpen(true)}
            onAccountDeleted={() => {
              setStats(DEFAULT_STATS);
              showToast('Your Selah account and personal data have been permanently deleted.');
            }}
            onRequestSignIn={() => setAuthModalOpen(true)}
            onOpenBibleChapter={handleOpenBibleChapter}
            draftJournal={draftJournal}
            onClearDraftJournal={() => setDraftJournal(null)}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden md:block border-t border-stone-200/80 bg-[#F9F8F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
          <div>
            Selah — Anglican Daily Office (Church of Nigeria BCP Lectionary) · Complete 7-Translation Holy Bible
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setLanguageModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-stone-700 hover:text-stone-900 font-medium"
            >
              <Globe className="w-3.5 h-3.5 text-[#1B2A4A]" />
              <span>{lexicon.languageLabel}: {language.nativeName}</span>
            </button>
            <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-stone-900">
              Privacy Policy
            </a>
            <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-stone-900">
              Terms
            </a>
            <PWAInstallButton />
            <span>© {new Date().getFullYear()} Selah Sanctuary</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Navigation Bar (h-14 + top h-12 = 104px <= 15% cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#F9F8F5]/95 backdrop-blur-md border-t border-stone-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-full items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#1B2A4A]' : 'text-stone-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight leading-none">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-xl bg-stone-900 text-white px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          {toastMsg}
        </div>
      )}

      <OfflineIndicator />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        preferredVersion={bibleVersion}
        onSuccess={() => showToast('Signed in to Selah Sanctuary.')}
      />

      <LanguageSelectorModal
        isOpen={languageModalOpen}
        onClose={() => setLanguageModalOpen(false)}
        currentCode={language.code}
        onSelectLanguage={(nextLang) => {
          setLanguage(nextLang);
          showToast(`Language switched to ${nextLang.nativeName}`);
        }}
      />
    </div>
  );
}
