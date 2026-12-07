import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  HandHeart,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { UILexicon } from '../data/languages';

export type PrayerCategory =
  | 'Thanksgiving'
  | 'Healing'
  | 'Family'
  | 'Guidance'
  | 'Church & Nation'
  | 'Intercession';

export interface PrayerItem {
  id: string;
  authorId: string;
  authorName: string;
  isAnonymous: boolean;
  category: PrayerCategory;
  title: string;
  body: string;
  scriptureRef: string;
  amenCount: number;
  status: 'active' | 'answered';
  createdAt?: Timestamp | null;
}

const CATEGORIES: Array<'All' | PrayerCategory> = [
  'All',
  'Thanksgiving',
  'Healing',
  'Family',
  'Guidance',
  'Church & Nation',
  'Intercession',
];

interface PrayerWallViewProps {
  user: User | null;
  authReady: boolean;
  lexicon: UILexicon;
  onRequestSignIn: () => void;
}

export const PrayerWallView: React.FC<PrayerWallViewProps> = ({
  user,
  authReady,
  lexicon,
  onRequestSignIn,
}) => {
  const [prayers, setPrayers] = useState<PrayerItem[]>([]);
  const [userAmenIds, setUserAmenIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'All' | PrayerCategory>('All');
  const [showAnsweredOnly, setShowAnsweredOnly] = useState(false);

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<PrayerCategory>('Intercession');
  const [scriptureRef, setScriptureRef] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [chapelImgFailed, setChapelImgFailed] = useState(false);

  // Live listener for community prayers (bounded + status-filtered to match firestore.rules)
  useEffect(() => {
    const q = query(
      collection(db, 'prayers'),
      where('status', 'in', ['active', 'answered']),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: PrayerItem[] = snap.docs.map((d) => {
          const data = d.data() as Omit<PrayerItem, 'id'>;
          return {
            id: d.id,
            ...data,
          };
        });
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setPrayers(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'prayers');
      }
    );
    return unsubscribe;
  }, []);

  // Load current user's confirmed Amens in 1 scoped listener
  useEffect(() => {
    if (!authReady || !user) {
      setUserAmenIds(new Set());
      return;
    }
    const q = query(
      collection(db, 'users', user.uid, 'amens'),
      where('userId', '==', user.uid),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const ids = new Set<string>();
        snap.docs.forEach((d) => ids.add(d.id));
        setUserAmenIds(ids);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/amens`);
      }
    );
    return unsubscribe;
  }, [authReady, user]);

  const handleSubmitPrayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestSignIn();
      return;
    }
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < 3 || cleanTitle.length > 120) {
      setFormError('Title must be between 3 and 120 characters.');
      return;
    }
    if (cleanBody.length < 10 || cleanBody.length > 1200) {
      setFormError('Prayer request must be between 10 and 1,200 characters.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const newPrayerId = `pr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const authorName = isAnonymous
      ? 'Anonymous Believer'
      : (user.displayName || (user.phoneNumber ? `Pilgrim ${user.phoneNumber.slice(-4)}` : 'Fellow Believer')).slice(0, 80);

    try {
      const batch = writeBatch(db);
      const prayerRef = doc(db, 'prayers', newPrayerId);
      batch.set(prayerRef, {
        authorId: user.uid,
        authorName,
        isAnonymous,
        category,
        title: cleanTitle,
        body: cleanBody,
        scriptureRef: scriptureRef.trim().slice(0, 80),
        amenCount: 0,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setTitle('');
      setBody('');
      setScriptureRef('');
      setIsAnonymous(false);
      setComposerOpen(false);
    } catch (err) {
      setFormError('Unable to publish prayer request. Please check your connection and sign-in status.');
      handleFirestoreError(err, OperationType.CREATE, `prayers/${newPrayerId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrayAmen = async (prayer: PrayerItem) => {
    if (!user) {
      onRequestSignIn();
      return;
    }
    if (userAmenIds.has(prayer.id)) return;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'prayers', prayer.id, 'amens', user.uid), {
        userId: user.uid,
        prayerId: prayer.id,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.uid, 'amens', prayer.id), {
        userId: user.uid,
        prayerId: prayer.id,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'prayers', prayer.id), {
        amenCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `prayers/${prayer.id}/amens/${user.uid}`);
    }
  };

  const handleMarkAnswered = async (prayer: PrayerItem) => {
    if (!user || user.uid !== prayer.authorId) return;
    try {
      await updateDoc(doc(db, 'prayers', prayer.id), {
        status: 'answered',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `prayers/${prayer.id}`);
    }
  };

  const handleDeletePrayer = async (prayer: PrayerItem) => {
    if (!user || user.uid !== prayer.authorId) return;
    try {
      await deleteDoc(doc(db, 'prayers', prayer.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `prayers/${prayer.id}`);
    }
  };

  const filteredPrayers = useMemo(() => {
    return prayers.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (showAnsweredOnly && p.status !== 'answered') return false;
      return true;
    });
  }, [prayers, categoryFilter, showAnsweredOnly]);

  const formatTimeAgo = (ts?: Timestamp | null): string => {
    if (!ts || !ts.toDate) return 'Just now';
    const diffMs = Date.now() - ts.toDate().getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="space-y-8">
      {/* Chapel Banner Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium tracking-wider text-stone-500">
              Digital Prayer Wall · Bear One Another’s Burdens
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-stone-900">
              Fellowship of Intercession &amp; Thanksgiving
            </h1>
            <p className="mt-3 text-sm sm:text-base text-stone-600 leading-relaxed">
              Lift petitions, healing needs, family prayers, and testimonies of thanksgiving before the Christian community. Tap <strong>Amen</strong> to stand in faithful agreement with fellow believers.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-stone-500 tabular-nums">
              {prayers.length} shared petitions · {prayers.filter((p) => p.status === 'answered').length} testimonies of praise
            </span>

            <button
              type="button"
              onClick={() => {
                if (!user) {
                  onRequestSignIn();
                } else {
                  setComposerOpen((o) => !o);
                }
              }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#1B2A4A] px-5 text-sm font-medium text-white hover:bg-[#142038] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {composerOpen ? 'Hide Form' : lexicon.sharePrayerRequest}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-stone-200/90 bg-stone-900 relative min-h-[220px]">
          {!chapelImgFailed ? (
            <img
              src="/src/assets/images/prayer_chapel_candles_1796623055431.jpg"
              alt="Stone chapel prayer alcove illuminated by warm beeswax candles"
              referrerPolicy="no-referrer"
              onError={() => setChapelImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-stone-900 to-[#1B2A4A] flex items-center justify-center p-8 text-center text-stone-200">
              <p className="font-serif italic text-lg">
                “The effectual fervent prayer of a righteous man availeth much.”
              </p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5">
            <p className="text-xs text-stone-200">
              James 5:16 · Morning &amp; Evening Litany Intercessions
            </p>
          </div>
        </div>
      </section>

      {/* Prayer Composer */}
      {composerOpen && (
        <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Post to the Prayer Wall
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Requests are visible to the Selah fellowship. You may post anonymously at any time.
          </p>

          {formError && (
            <p className="mt-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
              {formError}
            </p>
          )}

          <form onSubmit={handleSubmitPrayer} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Prayer Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g. Peace and healing for my mother"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-3.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PrayerCategory)}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-3.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1.5">
                Prayer Details
              </label>
              <textarea
                required
                rows={4}
                maxLength={1200}
                placeholder="Share what you would like the church to pray with you about..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-[#F9F8F5] p-3.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Scripture Anchor (Optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. Psalm 121:1-2"
                  value={scriptureRef}
                  onChange={(e) => setScriptureRef(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-3.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-4 sm:pt-6 text-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-[#1B2A4A]"
                />
                <span>Post anonymously as “Anonymous Believer”</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="min-h-[44px] px-4 rounded-xl border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-xl bg-[#1B2A4A] text-xs font-medium text-white hover:bg-[#142038] disabled:opacity-60"
              >
                {submitting ? 'Publishing...' : 'Publish Prayer'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-200/60 rounded-xl">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAnsweredOnly((a) => !a)}
          className={`min-h-[40px] px-4 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
            showAnsweredOnly
              ? 'bg-emerald-900 text-white border-emerald-900'
              : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          Answered Prayers Only
        </button>
      </div>

      {/* Prayer Wall Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-stone-500">
          Loading prayer wall fellowship...
        </div>
      ) : filteredPrayers.length === 0 ? (
        <div className="bg-white border border-stone-200/90 rounded-2xl p-12 text-center space-y-3">
          <h3 className="font-serif text-xl font-semibold text-stone-900">
            No prayer requests in this filter yet
          </h3>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Be the first to lift a petition or thanksgiving offering in this category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPrayers.map((prayer) => {
            const hasPrayed = userAmenIds.has(prayer.id);
            const isOwner = user?.uid === prayer.authorId;

            return (
              <article
                key={prayer.id}
                className="bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-col justify-between space-y-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    <span className="font-medium text-stone-700">{prayer.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prayer.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTimeAgo(prayer.createdAt)}</span>
                    {prayer.status === 'answered' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-800">
                          Answered Praise
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-serif text-xl font-semibold text-stone-900">
                    {prayer.title}
                  </h3>

                  <p className="mt-2.5 text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                    {prayer.body}
                  </p>

                  {prayer.scriptureRef && (
                    <p className="mt-3 text-xs font-serif italic text-[#1B2A4A]">
                      Scripture Anchor: {prayer.scriptureRef}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void handlePrayAmen(prayer)}
                    disabled={hasPrayed}
                    className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                      hasPrayed
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                        : 'bg-[#1B2A4A]/10 text-[#1B2A4A] hover:bg-[#1B2A4A] hover:text-white'
                    }`}
                  >
                    {hasPrayed ? (
                      <UserCheck className="w-4 h-4" />
                    ) : (
                      <HandHeart className="w-4 h-4" />
                    )}
                    <span>{hasPrayed ? lexicon.prayedAmen : lexicon.prayAmen}</span>
                    <span className="tabular-nums font-semibold">({prayer.amenCount})</span>
                  </button>

                  {isOwner && (
                    <div className="flex items-center gap-2">
                      {prayer.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => void handleMarkAnswered(prayer)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 text-xs font-medium text-stone-700 hover:bg-stone-100"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                          Mark Answered
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeletePrayer(prayer)}
                        aria-label="Delete prayer request"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:text-red-700 hover:border-red-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
