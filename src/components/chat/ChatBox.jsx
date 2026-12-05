import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiRequest } from '../../context/AuthContext';
import clsx from 'clsx';

const QUICK_CHIPS = {
  en: ['Consumer complaint', 'File an RTI', 'Free legal aid', 'Report online financial fraud'],
  hi: ['उपभोक्ता शिकायत', 'आरटीआई आवेदन', 'मुफ्त कानूनी सहायता', 'ऑनलाइन वित्तीय धोखाधड़ी'],
};

export default function ChatBox() {
  const { lang, t } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const requestRef = useRef(null);
  const nextId = useRef(1);

  useEffect(() => () => requestRef.current?.abort(), []);

  async function sendMessage(text) {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const userMessage = { id: nextId.current++, role: 'user', text };
    setMessages((previous) => [...previous, userMessage]);
    setInput('');
    setTyping(true);

    try {
      const answer = await apiRequest('/chat', {
        body: { question: text, language: lang },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const reply = { ...answer, id: nextId.current++, role: 'bot' };
      setMessages((previous) => [...previous, reply]);
    } catch {
      if (controller.signal.aborted) return;
      const reply = {
        id: nextId.current++,
        role: 'bot',
        text: lang === 'hi' ? 'कानूनी जानकारी लोड नहीं हो सकी। फिर से कोशिश करें।' : 'Could not load legal guidance. Try again.',
      };
      setMessages((previous) => [...previous, reply]);
      setInput((previous) => previous || text);
    } finally {
      requestRef.current = null;
      if (!controller.signal.aborted) setTyping(false);
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(input.trim());
  };

  const chips = QUICK_CHIPS[lang];

  return (
    <div className="flex flex-col h-full max-h-[520px] bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-navy-700 px-5 py-3.5 flex items-center gap-3">
        <div className="w-9 h-9 bg-saffron-400 rounded-full flex items-center justify-center flex-shrink-0">
          <Bot className="w-5 h-5 text-navy-700" />
        </div>
        <div>
          <p className="text-white font-semibold text-sm">Nyay Saathi Legal Guide</p>
          <p className="text-saffron-300 text-xs font-hindi">न्याय साथी</p>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="bg-amber-50 border-b border-amber-100 px-4 py-2 flex items-start gap-2">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="text-[11px] text-amber-700 leading-relaxed">
          {t('disclaimer')}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scrollbar-thin">
        {messages.length === 0 && (
          <p className="rounded-xl bg-navy-50 px-4 py-3 text-sm text-gray-700">
            {lang === 'hi'
              ? 'नमस्ते! नीचे दिए गए विषयों में से कोई चुनें या अपना सवाल लिखें।'
              : 'Namaste! Choose a topic below or ask a question to find guidance from official sources.'}
          </p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={clsx('chat-bubble flex gap-2', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}
          >
            <div className={clsx(
              'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
              msg.role === 'bot' ? 'bg-navy-100' : 'bg-saffron-100'
            )}>
              {msg.role === 'bot'
                ? <Bot className="w-4 h-4 text-navy-600" />
                : <User className="w-4 h-4 text-saffron-600" />}
            </div>
            <div className={clsx(
              'max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
              msg.role === 'bot'
                ? 'bg-navy-50 text-gray-800 rounded-tl-sm'
                : 'bg-navy-700 text-white rounded-tr-sm'
            )}>
              <p className="whitespace-pre-wrap break-words">{msg.text}</p>
              {msg.sources?.length > 0 && (
                <ul className="mt-2 space-y-1 border-t border-navy-100 pt-2 text-xs">
                  {msg.sources.map(({ title, url }) => (
                    <li key={url}>
                      <a className="font-medium text-navy-700 underline" href={url} target="_blank" rel="noopener noreferrer">
                        {title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {typing && (
          <div className="chat-bubble flex gap-2">
            <div className="w-7 h-7 rounded-full bg-navy-100 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-navy-600" />
            </div>
            <div className="bg-navy-50 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1">
              <span className="typing-dot w-2 h-2 bg-navy-400 rounded-full" />
              <span className="typing-dot w-2 h-2 bg-navy-400 rounded-full" />
              <span className="typing-dot w-2 h-2 bg-navy-400 rounded-full" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick chips */}
      <div className="px-4 py-2 border-t border-gray-100 flex gap-2 overflow-x-auto scrollbar-thin">
        {chips.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={typing}
            onClick={() => sendMessage(chip)}
            className="flex-shrink-0 text-xs bg-navy-50 hover:bg-navy-100 text-navy-700 border border-navy-100 px-3 py-1.5 rounded-full transition-colors font-medium font-hindi"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="px-4 py-3 border-t border-gray-100 flex gap-2">
        <input
          type="text"
          value={input}
          maxLength={1000}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('askQuestion')}
          className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500 focus:border-transparent transition-all font-hindi"
          aria-label="Legal question input"
        />
        <button
          type="submit"
          disabled={!input.trim() || typing}
          className="bg-navy-700 hover:bg-navy-600 disabled:opacity-40 text-white p-2.5 rounded-xl transition-colors flex-shrink-0"
          aria-label="Send message"
        >
          {typing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </form>
    </div>
  );
}
