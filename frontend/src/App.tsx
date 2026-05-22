import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  friendlyFromNetworkError,
  friendlyFromResponse,
  logError,
} from './utils/errors';
import './App.css';

type Status = 'idle' | 'loading' | 'success' | 'error';

function App() {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [userMessage, setUserMessage] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [loading, setLoading] = useState(false);

  const askAI = async () => {
    if (!prompt.trim()) {
      setStatus('error');
      setUserMessage('Please type a question before sending.');
      setResponse('');
      return;
    }

    setLoading(true);
    setStatus('loading');
    setUserMessage('');
    setResponse('');

    try {
      const res = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();

      if (!res.ok) {
        logError('API response error', { status: res.status, body: data });
        setStatus('error');
        setUserMessage(friendlyFromResponse(res.status, data.error));
        return;
      }

      setResponse(data.reply);
      setStatus('success');
    } catch (err) {
      logError('Network error', err);
      setStatus('error');
      setUserMessage(friendlyFromNetworkError());
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      askAI();
    }
  };

  return (
    <div className="app-shell">
      <div className="bg-grid" aria-hidden />
      <div className="bg-glow bg-glow--left" aria-hidden />
      <div className="bg-glow bg-glow--right" aria-hidden />

      <motion.header
        className="app-header"
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="brand">
          <span className="brand-icon" aria-hidden>
            {'</>'}
          </span>
          <div>
            <h1>Algorithmic Architect</h1>
          </div>
        </div>
        <p className="brand-tagline">
          Your competitive programming mentor — algorithms, complexity, and clean code.
        </p>
      </motion.header>

      <motion.main
        className="workspace"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
      >
        <section className="panel panel--input">
          <label htmlFor="prompt" className="panel-label">
            Your question
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. How do I approach two-sum with a hash map? What's the time complexity?"
            rows={5}
            disabled={loading}
          />
          <div className="panel-actions">
            <motion.button
              type="button"
              onClick={askAI}
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.03 }}
              whileTap={{ scale: loading ? 1 : 0.97 }}
              className="ask-btn"
            >
              {loading ? (
                <span className="ask-btn__loading">
                  <span className="spinner" />
                  Thinking…
                </span>
              ) : (
                'Ask mentor'
              )}
            </motion.button>
          </div>
        </section>

        <section className="panel panel--output">
          <div className="panel-label-row">
            <span className="panel-label">Mentor response</span>
            <AnimatePresence mode="wait">
              {status === 'loading' && (
                <motion.span
                  className="status-pill status-pill--loading"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  Processing
                </motion.span>
              )}
              {status === 'success' && (
                <motion.span
                  className="status-pill status-pill--success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  Ready
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="output-area">
            <AnimatePresence mode="wait">
              {status === 'error' && userMessage && (
                <motion.div
                  key="error"
                  className="notice notice--error"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                >
                  <span className="notice-icon" aria-hidden>
                    !
                  </span>
                  <p>{userMessage}</p>
                </motion.div>
              )}

              {status === 'loading' && (
                <motion.div
                  key="loading"
                  className="output-placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="skeleton-lines">
                    <span />
                    <span />
                    <span className="short" />
                  </div>
                </motion.div>
              )}

              {status === 'success' && response && (
                <motion.div
                  key="response"
                  className="response-content"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <p>{response}</p>
                </motion.div>
              )}

              {status === 'idle' && (
                <motion.div
                  key="idle"
                  className="output-placeholder output-placeholder--idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <p>Ask anything about algorithms, data structures, or interview prep.</p>
                  <p className="muted">Your answer will appear here.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </motion.main>
    </div>
  );
}

export default App;
