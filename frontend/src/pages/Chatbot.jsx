import React, { useState, useRef, useEffect } from 'react';
import api from '../api';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, RefreshCw } from 'lucide-react';
import { Button, Card } from '../components/ui';
import { PageContainer } from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import Logo from '../components/Logo';
import { easeOut } from '../components/motion';

const quickQuestions = [
  'Best vegetarian protein sources',
  'How to create a healthy calorie deficit?',
  'Quick 15-minute home workout',
  'Indian snacks under 150 calories',
  'How much water should I drink daily?',
];

const Chatbot = () => {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      type: 'bot',
      text: "Namaste! I'm NutriBot, your nutrition and fitness helper.\n\nI can help you with:\n• Indian meal swaps and macro counts\n• High-protein vegetarian & vegan sources\n• Workout routines & exercise form tips\n• Hydration & metabolic health\n\nHow can I help you today?",
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesRef = useRef(null);
  const inputRef = useRef(null);

  // Scrolls the message list only, so opening the page does not push its heading out of view.
  useEffect(() => {
    const list = messagesRef.current;
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userText = inputMessage.trim();
    const userMessage = {
      id: `user-${Date.now()}`,
      type: 'user',
      text: userText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await api.post('/api/chatbot/chat', {
        message: userText,
      });

      const botMessage = {
        id: `bot-${Date.now()}`,
        type: 'bot',
        text: response.data.message,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: `err-${Date.now()}`,
        type: 'bot',
        text: 'Sorry, I encountered an issue connecting to the AI brain. Please try asking again in a moment.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQuestion = (question) => {
    setInputMessage(question);
    inputRef.current?.focus();
  };

  return (
    <PageContainer maxWidth="max-w-5xl" className="py-8 lg:py-10 space-y-6">
      <PageHeader
        title="NutriBot"
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setMessages([
                {
                  id: 'reset',
                  type: 'bot',
                  text: "Chat cleared! What health or nutrition question would you like to explore?",
                  timestamp: new Date(),
                },
              ])
            }
            leftIcon={RefreshCw}
          >
            Clear chat
          </Button>
        }
      >
        Ask about Indian food, macros, workouts and daily habits.
      </PageHeader>

      {/* Main Chat Container */}
      <Card className="overflow-hidden flex flex-col h-[calc(100dvh-17rem)] min-h-[30rem]">
        {/* Messages Scroll Area */}
        <div ref={messagesRef} className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-5" aria-live="polite">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: easeOut }}
                style={{ transformOrigin: msg.type === 'user' ? '100% 100%' : '0% 100%' }}
                className={`flex gap-3 ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.type === 'bot' && (
                  <div className="shrink-0 mt-1">
                    <Logo />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-2xl text-base leading-relaxed ${
                    msg.type === 'user'
                      ? 'bg-leaf-700 text-white rounded-br-sm'
                      : 'bg-muted text-ink rounded-bl-sm'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  <span
                    className={`text-xs block mt-1.5 ${
                      msg.type === 'user'
                        ? 'text-white/80 text-right'
                        : 'text-ink-soft text-left'
                    }`}
                  >
                    {msg.timestamp?.toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing Indicator */}
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3"
            >
              <Logo />
              <div className="bg-muted px-4 py-4 rounded-2xl rounded-bl-sm flex items-center gap-1.5" role="status" aria-label="NutriBot is typing">
                {['bg-turmeric', 'bg-beetroot-500', 'bg-leaf-500'].map((color, i) => (
                  <motion.span
                    key={color}
                    className={`w-2 h-2 rounded-full ${color}`}
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.12, ease: 'easeInOut' }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* Quick Prompt Chips */}
        <div className="px-6 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-slate-900/50 flex items-center gap-2 overflow-x-auto">
          <span className="text-sm font-semibold text-ink-soft shrink-0">Try</span>
          {quickQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleQuickQuestion(q)}
              className="shrink-0 px-3 py-1.5 text-sm rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 hover:border-cyan-500/40 transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSendMessage}
          className="p-4 sm:p-5 border-t border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 flex items-center gap-3"
        >
          <input
            ref={inputRef}
            type="text"
            aria-label="Your message"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask about a meal, a swap or a workout"
            disabled={loading}
            className="flex-1 min-w-0 px-4 py-3 text-base rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all font-medium"
          />

          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!inputMessage.trim() || loading}
            isLoading={loading}
            rightIcon={Send}
            className="px-5 shadow-sm"
          >
            Send
          </Button>
        </form>
      </Card>
    </PageContainer>
  );
};

export default Chatbot;
