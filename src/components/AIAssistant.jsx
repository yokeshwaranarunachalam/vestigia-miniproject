import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, User, Sparkles, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { friendlyError } from '../lib/errors';

const SUGGESTIONS = [
  "What's my current CGPA?",
  "List my latest certificates",
  "Show my best hackathon outcome",
  "Summarize my projects"
];

export default function AIAssistant({ isOpen, onClose, userName = "Student" }) {
  const [messages, setMessages] = useState([
    { id: 1, type: 'bot', text: `Hi ${userName}! I'm Vestigia AI. Ask me anything about your academic profile.` }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isLoading, isOpen]);

  const handleSend = async (text) => {
    const userMessage = (typeof text === 'string' ? text : inputValue).trim();
    if (!userMessage || isLoading) return;

    const newMsg = { id: Date.now(), type: 'user', text: userMessage };
    setMessages((prev) => [...prev, newMsg]);
    if (typeof text !== 'string') {
      setInputValue('');
    }
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: { message: userMessage },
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
      const message = friendlyError(err) || 'Unable to reach Vestigia AI right now.';
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, type: 'bot', isError: true, text: message },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop overlay */}
      <div
        className="absolute inset-0 bg-gray-900/20 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="w-[320px] sm:w-[400px] h-full bg-white shadow-2xl relative flex flex-col animate-slide-left">
        {/* Header */}
        <div className="h-16 border-b border-gray-100 flex items-center justify-between px-5 bg-gradient-to-r from-purple-50 to-indigo-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center shadow-inner">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 leading-none">Vestigia AI</h2>
              <span className="text-[10px] uppercase font-bold tracking-wider text-purple-600">
                {isLoading ? 'Thinking...' : 'Online'}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:bg-white hover:text-gray-700 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 bg-gray-50/50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${msg.type === 'user' ? 'self-end flex-row-reverse' : 'self-start'}`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
                  msg.type === 'user'
                    ? 'bg-blue-100 text-blue-600'
                    : msg.isError
                    ? 'bg-red-100 text-red-600'
                    : 'bg-purple-100 text-purple-600'
                }`}
              >
                {msg.type === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div
                className={`p-3 rounded-2xl text-sm shadow-sm whitespace-pre-wrap ${
                  msg.type === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-sm'
                    : msg.isError
                    ? 'bg-red-50 border border-red-200 text-red-700 rounded-tl-sm'
                    : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 max-w-[85%] self-start">
              <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1 bg-purple-100 text-purple-600">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3 rounded-2xl rounded-tl-sm text-sm shadow-sm bg-white border border-gray-100 text-gray-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                <span>Analyzing your records...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        <div className="p-3 border-t border-gray-100 bg-white">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {SUGGESTIONS.map((sug, i) => (
              <button
                key={i}
                onClick={() => handleSend(sug)}
                disabled={isLoading}
                className="whitespace-nowrap px-3 py-1.5 bg-gray-50 hover:bg-purple-50 disabled:opacity-50 border border-gray-200 hover:border-purple-200 text-gray-600 hover:text-purple-700 text-xs rounded-full font-medium transition-colors flex items-center gap-1.5"
              >
                <Sparkles className="w-3 h-3" /> {sug}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <div className="p-4 border-t border-gray-100 bg-white">
          <div className="relative flex items-center">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              disabled={isLoading}
              placeholder="Ask anything..."
              className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 disabled:opacity-60"
            />
            <button
              onClick={() => handleSend()}
              disabled={!inputValue.trim() || isLoading}
              className="absolute right-2 p-1.5 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
