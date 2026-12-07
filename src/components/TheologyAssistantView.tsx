import React, { useEffect, useRef, useState } from 'react';
import { BookMarked, NotebookPen, Send, Sparkles } from 'lucide-react';
import type { UILexicon, WorldLanguage } from '../data/languages';
import { apiUrl } from '../lib/api';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface TheologyAssistantViewProps {
  initialPrompt: string | null;
  onConsumeInitialPrompt: () => void;
  language: WorldLanguage;
  lexicon: UILexicon;
  studyContext: {
    dateKey: string;
    season: string;
    readings: string;
    biblePassage: string;
  };
  onSaveToJournal: (entry: {
    title: string;
    reflection: string;
    scriptureRef: string;
    officeType: 'Theology Study';
  }) => void;
}

const STARTER_QUESTIONS = [
  'Explain the theology of the Incarnation in John 1 and the Nicene Creed.',
  'How does the Church of Nigeria Book of Common Prayer structure Morning Prayer?',
  'What does "Selah" mean across the Psalms and Habakkuk?',
  'Compare Christian grace with works and law across Romans and James.',
  'How do Christianity, Judaism, and Islam differ on covenant and revelation?',
];

export const TheologyAssistantView: React.FC<TheologyAssistantViewProps> = ({
  initialPrompt,
  onConsumeInitialPrompt,
  language,
  lexicon,
  studyContext,
  onSaveToJournal,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Peace be with you. I am Selah Scholar—your theological companion versed in Holy Scripture, Anglican liturgy (Church of Nigeria Book of Common Prayer), Church history, systematic theology, and comparative religion. What passage or theological question would you like to explore?',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deskImgFailed, setDeskImgFailed] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const sendMessageText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    setErrorMsg(null);

    try {
      const apiHistory = nextHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const resp = await fetch(apiUrl('/api/theology/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiHistory,
          languageName: language.name,
          studyContext,
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Unable to reach Selah Scholar.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data.reply!,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection interrupted.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (initialPrompt) {
      const prompt = initialPrompt;
      onConsumeInitialPrompt();
      void sendMessageText(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Scholar Context Sidebar */}
      <aside className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden">
          {!deskImgFailed && (
            <img
              src="/src/assets/images/scripture_study_desk_1796623055365.jpg"
              alt="Open study Bible with fountain pen and theological notes"
              referrerPolicy="no-referrer"
              onError={() => setDeskImgFailed(true)}
              className="w-full h-44 object-cover"
            />
          )}
          <div className="p-6">
            <div className="text-xs font-medium text-stone-500">
              AI Theological Companion
            </div>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-stone-900">
              Selah Scholar
            </h1>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Grounded in the Holy Scriptures, Early Church Fathers, Ecumenical Creeds, comparative world religions, and Anglican BCP tradition.
            </p>
            <div className="mt-4 pt-4 border-t border-stone-200/80 text-xs text-stone-500 space-y-1">
              <div>Season: <strong className="text-stone-800">{studyContext.season}</strong></div>
              <div>Active Passage: <strong className="text-stone-800">{studyContext.biblePassage}</strong></div>
              <div>{lexicon.languageLabel}: <strong className="text-stone-800">{language.nativeName}</strong></div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
            <BookMarked className="w-4 h-4 text-[#1B2A4A]" />
            <span>Guided Inquiries</span>
          </div>
          <div className="space-y-2">
            {STARTER_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void sendMessageText(q)}
                className="w-full text-left rounded-xl border border-stone-200/80 bg-[#F9F8F5] p-3 text-xs text-stone-700 hover:bg-white hover:border-[#1B2A4A]/40 transition-colors leading-relaxed"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Conversation Pane */}
      <section className="lg:col-span-8 bg-white border border-stone-200/90 rounded-2xl flex flex-col min-h-[560px] max-h-[75vh]">
        <div className="px-6 py-4 border-b border-stone-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1B2A4A]" />
            <span className="text-sm font-semibold text-stone-900">
              Theology, Scripture &amp; Religion Dialogue
            </span>
          </div>
          <span className="text-xs text-stone-500">Contextualized to {studyContext.dateKey}</span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-5 py-4 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#1B2A4A] text-white'
                    : 'bg-[#F9F8F5] border border-stone-200/90 text-stone-800'
                }`}
              >
                {msg.content}
              </div>

              {msg.role === 'assistant' && msg.id !== 'welcome' && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveToJournal({
                      title: 'Theological Study Note',
                      reflection: msg.content,
                      scriptureRef: studyContext.biblePassage,
                      officeType: 'Theology Study',
                    })
                  }
                  className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-500 hover:text-[#1B2A4A] min-h-[32px] px-2"
                >
                  <NotebookPen className="w-3.5 h-3.5" />
                  Save note to Private Journal
                </button>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-start">
              <div className="rounded-2xl bg-[#F9F8F5] border border-stone-200 px-5 py-3.5 text-xs text-stone-500">
                Consulting Scripture and historic Christian theology...
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
              {errorMsg}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessageText(input);
          }}
          className="p-4 border-t border-stone-200/80 flex gap-2.5"
        >
          <input
            type="text"
            placeholder={lexicon.askScholarPlaceholder}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2500}
            className="flex-1 min-h-[46px] rounded-xl border border-stone-300 bg-[#F9F8F5] px-4 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="min-h-[46px] px-5 rounded-xl bg-[#1B2A4A] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#142038] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            {lexicon.askButton}
          </button>
        </form>
      </section>
    </div>
  );
};
