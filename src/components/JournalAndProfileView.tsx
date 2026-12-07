import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  NotebookPen,
  Plus,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { deleteUser, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  sha256Hex,
} from '../lib/firebase';
import type { BibleVersionId } from '../data/bibleBooks';
import type { UILexicon, WorldLanguage } from '../data/languages';
import { PWAInstallButton } from './PWAInstallButton';

export interface JournalEntryItem {
  id: string;
  userId: string;
  dateKey: string;
  officeType: 'Morning Prayer' | 'Evening Prayer' | 'Personal' | 'Theology Study';
  title: string;
  reflection: string;
  scriptureRef: string;
  createdAt?: Timestamp | null;
}

export interface BookmarkEntryItem {
  id: string;
  userId: string;
  version: BibleVersionId;
  book: string;
  chapter: number;
  verse: number;
  text: string;
  note: string;
  highlightColor: 'gold' | 'lapis' | 'sage' | 'none';
}

interface JournalAndProfileViewProps {
  user: User | null;
  authReady: boolean;
  selectedDate: string;
  language: WorldLanguage;
  lexicon: UILexicon;
  onOpenLanguageModal: () => void;
  onAccountDeleted: () => void;
  onRequestSignIn: () => void;
  onOpenBibleChapter: (book: string, chapter: number, version?: BibleVersionId) => void;
  draftJournal: {
    title: string;
    reflection: string;
    scriptureRef: string;
    officeType: 'Morning Prayer' | 'Evening Prayer' | 'Personal' | 'Theology Study';
  } | null;
  onClearDraftJournal: () => void;
}

export const JournalAndProfileView: React.FC<JournalAndProfileViewProps> = ({
  user,
  authReady,
  selectedDate,
  language,
  lexicon,
  onOpenLanguageModal,
  onAccountDeleted,
  onRequestSignIn,
  onOpenBibleChapter,
  draftJournal,
  onClearDraftJournal,
}) => {
  const [entries, setEntries] = useState<JournalEntryItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkEntryItem[]>([]);
  const [activeTab, setActiveTab] = useState<'journal' | 'bookmarks' | 'security'>('journal');

  // New journal form
  const [title, setTitle] = useState('');
  const [reflection, setReflection] = useState('');
  const [scriptureRef, setScriptureRef] = useState('');
  const [officeType, setOfficeType] =
    useState<JournalEntryItem['officeType']>('Personal');
  const [saving, setSaving] = useState(false);

  // Privacy PIN Lock
  const [storedPinHash, setStoredPinHash] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  // In-app account deletion confirmation state
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (draftJournal) {
      setTitle(draftJournal.title);
      setReflection(draftJournal.reflection);
      setScriptureRef(draftJournal.scriptureRef);
      setOfficeType(draftJournal.officeType);
      setActiveTab('journal');
      onClearDraftJournal();
    }
  }, [draftJournal, onClearDraftJournal]);

  useEffect(() => {
    if (!authReady || !user) {
      setEntries([]);
      setBookmarks([]);
      setStoredPinHash(null);
      setIsLocked(false);
      return;
    }

    const qJournal = query(
      collection(db, 'users', user.uid, 'journal'),
      where('userId', '==', user.uid),
      limit(50)
    );
    const unsubJ = onSnapshot(
      qJournal,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<JournalEntryItem, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setEntries(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/journal`)
    );

    const qBookmarks = query(
      collection(db, 'users', user.uid, 'bookmarks'),
      where('userId', '==', user.uid),
      limit(60)
    );
    const unsubB = onSnapshot(
      qBookmarks,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BookmarkEntryItem, 'id'>),
        }));
        setBookmarks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/bookmarks`)
    );

    getDoc(doc(db, 'users', user.uid, 'private', 'profile'))
      .then((snap) => {
        if (snap.exists()) {
          const pinHash = snap.data().journalPinHash as string | undefined;
          if (pinHash) {
            setStoredPinHash(pinHash);
            setIsLocked(true);
          }
        }
      })
      .catch(() => {
        // handled quietly on first login before profile exists
      });

    return () => {
      unsubJ();
      unsubB();
    };
  }, [authReady, user]);

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestSignIn();
      return;
    }
    if (!title.trim() || !reflection.trim()) return;
    setSaving(true);
    const id = `jr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'journal', id), {
        userId: user.uid,
        dateKey: selectedDate,
        officeType,
        title: title.trim().slice(0, 140),
        reflection: reflection.trim().slice(0, 4000),
        scriptureRef: scriptureRef.trim().slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setReflection('');
      setScriptureRef('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/journal/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storedPinHash) return;
    const hash = await sha256Hex(pinInput.trim());
    if (hash === storedPinHash) {
      setIsLocked(false);
      setPinInput('');
      setPinMsg(null);
    } else {
      setPinMsg('Incorrect 4-digit sanctuary PIN.');
    }
  };

  const handleSetOrClearPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!/^\d{4}$/.test(newPinInput.trim())) {
      setPinMsg('Enter exactly 4 digits (e.g. 2026) to enable the privacy lock.');
      return;
    }
    const hash = await sha256Hex(newPinInput.trim());
    try {
      await updateDoc(doc(db, 'users', user.uid, 'private', 'profile'), {
        journalPinHash: hash,
        updatedAt: serverTimestamp(),
      });
      setStoredPinHash(hash);
      setNewPinInput('');
      setPinMsg('Sanctuary PIN Lock updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/private/profile`);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user || deletingAccount) return;
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      for (const entry of entries) {
        await deleteDoc(doc(db, 'users', user.uid, 'journal', entry.id)).catch(() => {});
      }
      for (const bm of bookmarks) {
        await deleteDoc(doc(db, 'users', user.uid, 'bookmarks', bm.id)).catch(() => {});
      }
      await deleteDoc(doc(db, 'users', user.uid, 'private', 'profile')).catch(() => {});
      await deleteDoc(doc(db, 'users', user.uid, 'private', 'stats')).catch(() => {});
      await deleteDoc(doc(db, 'users', user.uid)).catch(() => {});
      await deleteUser(user);
      try {
        localStorage.removeItem('selah_stats_v1');
      } catch {
        // ignore
      }
      setConfirmDeleteOpen(false);
      onAccountDeleted();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        setDeleteError(
          'For your security, please sign out and sign back in once before permanently deleting your account.'
        );
      } else {
        setDeleteError('Unable to complete account deletion right now. Please try again.');
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-white border border-stone-200/90 rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#1B2A4A]/10 text-[#1B2A4A] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-stone-900">
          Private Journal &amp; Sanctuary Account
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          Sign in easily with Google, Apple, or your mobile phone number to keep private devotional reflections, Scripture highlights, devotional streaks, and enable a 4-digit PIN lock.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRequestSignIn}
            className="min-h-[46px] px-6 rounded-xl bg-[#1B2A4A] text-sm font-medium text-white hover:bg-[#142038] transition-colors"
          >
            {lexicon.signIn}
          </button>
          <button
            type="button"
            onClick={onOpenLanguageModal}
            className="min-h-[46px] inline-flex items-center gap-2 px-4 rounded-xl border border-stone-300 bg-white text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            <Globe className="w-4 h-4 text-[#1B2A4A]" />
            <span>{lexicon.languageLabel}: {language.nativeName}</span>
          </button>
          <PWAInstallButton />
        </div>
        <div className="pt-4 border-t border-stone-200/80 flex items-center justify-center gap-6 text-xs text-stone-500">
          <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-stone-900 underline">
            Privacy Policy
          </a>
          <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-stone-900 underline">
            Terms of Service
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Account Strip */}
      <section className="bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-stone-500">
            Authenticated Sanctuary Account
          </div>
          <h1 className="mt-0.5 font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
            {user.displayName || user.phoneNumber || user.email || 'Anglican Pilgrim'}
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            {entries.length} private reflections · {bookmarks.length} saved Scripture verses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </section>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-stone-200/60 rounded-xl w-fit">
        {(
          [
            { id: 'journal', label: 'Private Journal' },
            { id: 'bookmarks', label: 'Saved Verses' },
            { id: 'security', label: 'Security & App Readiness' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* PIN Lock Gate on Private Journal */}
      {activeTab === 'journal' && isLocked ? (
        <section className="bg-white border border-stone-200/90 rounded-2xl p-8 max-w-md mx-auto text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-[#1B2A4A]/10 text-[#1B2A4A] flex items-center justify-center mx-auto">
            <KeyRound className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Journal Locked
          </h2>
          <p className="text-xs text-stone-600">
            Enter your 4-digit Sanctuary PIN to view private prayer notes.
          </p>
          {pinMsg && <p className="text-xs text-red-700">{pinMsg}</p>}
          <form onSubmit={handleUnlockPin} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="w-full min-h-[46px] rounded-xl border border-stone-300 text-center text-lg tracking-[0.5em] tabular-nums"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#1B2A4A] text-sm font-medium text-white hover:bg-[#142038] inline-flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              Unlock Journal
            </button>
          </form>
        </section>
      ) : activeTab === 'journal' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Journal Composer */}
          <form
            onSubmit={handleSaveEntry}
            className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-[#1B2A4A]" />
              <h2 className="font-serif text-xl font-semibold text-stone-900">
                New Reflection
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Office / Context
              </label>
              <select
                value={officeType}
                onChange={(e) => setOfficeType(e.target.value as JournalEntryItem['officeType'])}
                className="w-full min-h-[42px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-3 text-sm"
              >
                <option value="Morning Prayer">Morning Prayer</option>
                <option value="Evening Prayer">Evening Prayer</option>
                <option value="Personal">Personal</option>
                <option value="Theology Study">Theology Study</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Title
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What is God speaking today?"
                className="w-full min-h-[42px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Scripture Reference
              </label>
              <input
                type="text"
                maxLength={100}
                value={scriptureRef}
                onChange={(e) => setScriptureRef(e.target.value)}
                placeholder="e.g. Isaiah 40:31"
                className="w-full min-h-[42px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Reflection &amp; Prayer
              </label>
              <textarea
                required
                rows={5}
                maxLength={4000}
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Write your private spiritual notes..."
                className="w-full rounded-xl border border-stone-300 bg-[#F9F8F5] p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] rounded-xl bg-[#1B2A4A] text-sm font-medium text-white hover:bg-[#142038] inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Private Reflection'}
            </button>
          </form>

          {/* Saved Entries */}
          <div className="lg:col-span-7 space-y-4">
            {entries.length === 0 ? (
              <div className="bg-white border border-stone-200/90 rounded-2xl p-10 text-center text-sm text-stone-500">
                Your private devotional reflections will appear here. Only you can read them.
              </div>
            ) : (
              entries.map((entry) => (
                <article
                  key={entry.id}
                  className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                    <span>
                      {entry.officeType} · {entry.dateKey}
                      {entry.scriptureRef ? ` · ${entry.scriptureRef}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void deleteDoc(doc(db, 'users', user.uid, 'journal', entry.id)).catch((err) =>
                          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/journal/${entry.id}`)
                        )
                      }
                      aria-label="Delete journal entry"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-400 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-stone-900">
                    {entry.title}
                  </h3>
                  <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">
                    {entry.reflection}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      ) : activeTab === 'bookmarks' ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {bookmarks.length === 0 ? (
            <div className="md:col-span-2 bg-white border border-stone-200/90 rounded-2xl p-10 text-center text-sm text-stone-500">
              Tap any verse in the Bible Reader to highlight and save it here.
            </div>
          ) : (
            bookmarks.map((bm) => (
              <article
                key={bm.id}
                className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B2A4A]">
                    <Bookmark className="w-3.5 h-3.5" />
                    {bm.book} {bm.chapter}:{bm.verse} ({bm.version})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void deleteDoc(doc(db, 'users', user.uid, 'bookmarks', bm.id)).catch((err) =>
                        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/bookmarks/${bm.id}`)
                      )
                    }
                    aria-label="Remove bookmark"
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center text-stone-400 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="font-serif text-base text-stone-800 leading-relaxed">
                  “{bm.text}”
                </p>
                <button
                  type="button"
                  onClick={() => onOpenBibleChapter(bm.book, bm.chapter, bm.version)}
                  className="text-xs font-medium text-[#1B2A4A] hover:underline"
                >
                  Open in {bm.version} Bible →
                </button>
              </article>
            ))
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1B2A4A]" />
              <h2 className="font-serif text-xl font-semibold text-stone-900">
                Sanctuary Privacy PIN Lock
              </h2>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Protect your private devotional journal with a 4-digit PIN (hashed in your browser via SHA-256 before saving).
            </p>
            {pinMsg && <p className="text-xs text-[#1B2A4A] font-medium">{pinMsg}</p>}
            <form onSubmit={handleSetOrClearPin} className="flex gap-2.5">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="4-digit PIN"
                className="flex-1 min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-sm tabular-nums"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#1B2A4A] text-xs font-medium text-white hover:bg-[#142038] whitespace-nowrap"
              >
                {storedPinHash ? 'Update PIN' : 'Enable PIN Lock'}
              </button>
            </form>
            {storedPinHash && (
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                className="text-xs font-medium text-stone-600 hover:text-stone-900 underline"
              >
                Lock Journal Now
              </button>
            )}
          </div>

          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Global Languages &amp; Store Readiness
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              Selah supports all world languages with automatic right-to-left layout, offline Scripture caching, Capacitor bundles (<code className="text-stone-800">org.selah.devotional</code>), and Digital Asset Links for Play Store, App Store, and verified APK distribution.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenLanguageModal}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-xs font-medium text-stone-800 hover:bg-stone-100"
              >
                <Globe className="w-4 h-4 text-[#1B2A4A]" />
                <span>{lexicon.languageLabel}: {language.nativeName} ({language.name})</span>
              </button>
            </div>
            <div className="pt-1">
              <PWAInstallButton variant="card" />
            </div>
            <div className="pt-3 border-t border-stone-200 flex items-center gap-5 text-xs text-stone-600">
              <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-stone-900 underline">
                Privacy Policy
              </a>
              <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-stone-900 underline">
                Terms of Service
              </a>
            </div>
          </div>

          <div className="md:col-span-2 bg-white border border-red-200/80 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="w-5 h-5" />
              <h2 className="font-serif text-xl font-semibold">
                Account &amp; Personal Data Deletion
              </h2>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed max-w-2xl">
              Permanently erase your Selah account, devotional streaks, saved Scripture bookmarks, and private journal entries from Firebase. Community Prayer Wall requests you posted can be deleted individually from the Prayer Wall.
            </p>
            {deleteError && (
              <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl p-3">
                {deleteError}
              </p>
            )}
            {!confirmDeleteOpen ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="min-h-[42px] px-4 rounded-xl border border-red-300 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                Delete My Account &amp; Data
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => void handleDeleteAccount()}
                  className="min-h-[42px] px-4 rounded-xl bg-red-700 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
                >
                  {deletingAccount ? 'Deleting Account...' : 'Yes, Permanently Delete Everything'}
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
