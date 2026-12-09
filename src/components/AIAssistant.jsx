import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, RotateCcw, Copy, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { friendlyError } from '../lib/errors';

const SUGGESTIONS = [
  "What's my current CGPA?",
  'List my latest certificates',
  'Summarize my projects & tech stack',
  'How can I improve my portfolio?',
];

export default function AIAssistant({ isOpen, onClose, userName = 'Student' }) {
  const initialGreeting = {
    id: 1,
    type: 'bot',
    text: `Hi ${userName}! I'm Vestigia AI. Ask me anything about your academic profile, CGPA, certificates, projects, or hackathons.`,
  };

  const [messages, setMessages] = useState([initialGreeting]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleResetChat = () => {
    if (loading) return;
    setMessages([{ ...initialGreeting, id: Date.now() }]);
    setCopiedId(null);
  };

  const handleCopyReply = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch (_) {
      // Ignore clipboard failure
    }
  };

  const handleSend = async (text) => {
    const trimmedText = (typeof text === 'string' ? text : inputValue).trim();
    if (!trimmedText || loading) return;

    const userMsg = { id: Date.now(), type: 'user', text: trimmedText };
    setMessages((prev) => [...prev, userMsg]);
    if (typeof text !== 'string') {
      setInputValue('');
    }
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: { message: trimmedText },
      });

      if (error) {
        if (error.context && typeof error.context.json === 'function') {
          const errBody = await error.context.json().catch(() => null);
          if (errBody?.error) {
            throw new Error(errBody.error);
          }
        }
        throw error;
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      const replyText =
        data?.reply || 'I received your request, but no response was returned.';

      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, type: 'bot', text: replyText },
      ]);
    } catch (err) {
      const friendly = friendlyError(err) || 'Unable to reach Vestigia AI right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          type: 'bot',
          isError: true,
          text: friendly,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop Overlay */}
      <div
        className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Container */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-slate-50/95 backdrop-blur-md shadow-2xl border-l border-slate-200/80 flex flex-col">
        {/* Sticky Drawer Header */}
        <div className="px-5 py-4 bg-white border-b border-slate-200/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">Vestigia AI</h2>
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Online • Portfolio Grounded
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleResetChat}
              disabled={loading}
              title="Clear conversation"
              className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center transition disabled:opacity-40"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close assistant"
              className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Conversational Message Feed */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.map((msg) => {
            if (msg.type === 'user') {
              return (
                <div
                  key={msg.id}
                  className="ml-auto max-w-[85%] bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed shadow-xs whitespace-pre-line"
                >
                  {msg.text}
                </div>
              );
            }

            const isCopied = copiedId === msg.id;

            return (
              <div
                key={msg.id}
                className={`max-w-[88%] rounded-2xl rounded-tl-sm p-4 shadow-2xs border ${
                  msg.isError
                    ? 'bg-rose-50/90 border-rose-200/90'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b border-slate-100">
                  <span
                    className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                      msg.isError ? 'text-rose-600' : 'text-indigo-600'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    Vestigia AI
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyReply(msg.id, msg.text)}
                    className="text-slate-400 hover:text-indigo-600 transition inline-flex items-center gap-1 text-[11px]"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600 font-medium">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p
                  className={`text-sm leading-relaxed whitespace-pre-line ${
                    msg.isError ? 'text-rose-700' : 'text-slate-700'
                  }`}
                >
                  {msg.text}
                </p>
              </div>
            );
          })}

          {loading && (
            <div className="max-w-[88%] bg-white border border-slate-200/80 rounded-2xl rounded-tl-sm p-4 shadow-2xs inline-flex items-center">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
              </div>
              <span className="text-xs text-slate-400 ml-2">Checking your records...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Wrapped Quick-Prompt Chips (Zero Horizontal Scrollbar) */}
        <div className="px-4 py-3 bg-white/90 border-t border-slate-100 flex flex-wrap gap-2 shrink-0">
          {SUGGESTIONS.map((sug, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSend(sug)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50/70 text-xs font-medium text-slate-700 hover:text-indigo-700 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3 text-indigo-500 shrink-0" />
              <span>{sug}</span>
            </button>
          ))}
        </div>

        {/* Sticky Composer Footer */}
        <div className="p-4 bg-white border-t border-slate-200/80 shrink-0">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/90 focus-within:border-indigo-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 rounded-2xl px-3.5 py-2 transition-all">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={loading}
              placeholder="Ask about your CGPA, projects, or certificates..."
              className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={!inputValue.trim() || loading}
              className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:pointer-events-none text-white inline-flex items-center justify-center shrink-0 shadow-2xs transition"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
