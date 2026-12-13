import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bot,
  Send,
  Sparkles,
  User,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  Zap,
  ArrowUpRight,
  MessageCircle,
} from "lucide-react";
import "./Assistant.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8001").replace(/\/+$/, "");

const suggestions = [
  {
    icon: "🏦",
    title: "Banking message check",
    text: "I received a message claiming to be from my bank. What warning signs should I check?",
  },
  {
    icon: "💸",
    title: "UPI payment safety",
    text: "Someone sent me a UPI collect request. How can I verify whether it is legitimate?",
  },
  {
    icon: "💼",
    title: "Check a job offer",
    text: "I received an internship offer. How can I identify recruitment scam warning signs?",
  },
  {
    icon: "🧾",
    title: "Registration fee request",
    text: "A recruiter is asking me to pay a registration fee. What should I do?",
  },
];

const welcomeMessage = {
  role: "assistant",
  content:
    "Welcome to **CyberShield AI**.\n\nI focus on two areas: **Banking & Financial Security** and **Employment & Recruitment Security**. I can help you examine suspicious messages, understand warning signs and decide what to do next.\n\n**What would you like to check?**",
};

function ChatMessage({ message, index }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className={`assistant-message ${isUser ? "user-message" : "bot-message"}`}
    >
      <div className="chat-avatar">
        {isUser ? <User size={17} /> : <Bot size={19} />}
      </div>

      <div className="chat-message-body">
        <div className="chat-message-meta">
          <span className="chat-role">
            {isUser ? "YOU" : "CYBERSHIELD AI"}
          </span>

          {!isUser && (
            <button
              className="chat-copy"
              onClick={copyMessage}
              title="Copy response"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          )}
        </div>

        <div className="chat-bubble">
          <div className="chat-content">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h2 className="response-heading">{children}</h2>
                ),
                h2: ({ children }) => (
                  <h2 className="response-heading">{children}</h2>
                ),
                h3: ({ children }) => (
                  <h3 className="response-subheading">{children}</h3>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="response-callout">
                    {children}
                  </blockquote>
                ),
                ul: ({ children }) => (
                  <ul className="response-list">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="response-steps">{children}</ol>
                ),
                strong: ({ children }) => (
                  <strong className="response-strong">{children}</strong>
                ),
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noreferrer">
                    {children}
                  </a>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        </div>

        {!isUser && (
          <div className="chat-message-footer">
            <ShieldCheck size={12} />
            AI-generated awareness guidance
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function Assistant() {
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [focused, setFocused] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text = input) {
    const message = text.trim();

    if (!message || loading) return;

    const previousMessages = [...messages];

    setMessages((previous) => [
      ...previous,
      { role: "user", content: message },
    ]);

    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history: previousMessages.slice(-10).map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Assistant request failed.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch (err) {
      setError(err.message || "Unable to connect to CyberShield AI.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function clearChat() {
    setMessages([
      {
        role: "assistant",
        content:
          "Let's start fresh.\n\nI can help with **banking and financial scams** or **employment and recruitment scams**. What would you like to check?",
      },
    ]);
    setError("");
  }

  return (
    <section className="assistant-page">
      <motion.div
        className="assistant-heading"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="assistant-icon">
          <Bot size={29} />
          <span className="assistant-icon-pulse" />
        </div>

        <span className="section-eyebrow">
          BANKING & EMPLOYMENT FRAUD AWARENESS
        </span>

        <h1>
          Meet CyberShield <span>AI.</span>
        </h1>

        <p>
          Get clear guidance on suspicious bank messages, payment requests,
          job offers and recruitment scams.
        </p>

        <div className="assistant-heading-badges">
          <span>
            <Zap size={13} /> Banking security
          </span>
          <span>
            <ShieldCheck size={13} /> Employment safety
          </span>
          <span>
            <MessageCircle size={13} /> Practical next steps
          </span>
        </div>
      </motion.div>

      <motion.div
        className="assistant-container"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.1 }}
      >
        <div className="assistant-topbar">
          <div className="assistant-identity">
            <div className="assistant-avatar">
              <ShieldCheck size={21} />
              <span />
            </div>

            <div>
              <strong>CyberShield AI</strong>
              <span>
                <i /> Online · Ready to help
              </span>
            </div>
          </div>

          <div className="assistant-topbar-right">
            <span className="assistant-secure-label">
              <ShieldCheck size={13} /> Secure session
            </span>

            <button
              className="assistant-clear"
              onClick={clearChat}
              title="Start new conversation"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        <div className="assistant-messages">
          <AnimatePresence initial={false}>
            {messages.map((message, index) => (
              <ChatMessage
                key={`${index}-${message.role}`}
                message={message}
                index={index}
              />
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div
              className="assistant-message bot-message"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="chat-avatar">
                <Bot size={19} />
              </div>

              <div className="chat-message-body">
                <div className="chat-message-meta">
                  <span className="chat-role">CYBERSHIELD AI</span>
                  <span className="thinking-label">Thinking...</span>
                </div>

                <div className="chat-bubble thinking-bubble">
                  <div className="thinking-animation">
                    <span />
                    <span />
                    <span />
                    <Sparkles size={14} />
                  </div>
                  <span className="thinking-text">
                    Analyzing your question...
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>

        {messages.length <= 1 && (
          <motion.div
            className="assistant-suggestions"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="suggestion-heading">
              <div>
                <Sparkles size={16} />
                <span>EXPLORE WHAT I CAN DO</span>
              </div>
              <span className="suggestion-caption">Pick a topic to begin</span>
            </div>

            <div className="suggestion-grid">
              {suggestions.map((suggestion, index) => (
                <motion.button
                  key={suggestion.title}
                  className="suggestion-card"
                  onClick={() => sendMessage(suggestion.text)}
                  disabled={loading}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  style={{ "--card-index": index }}
                >
                  <span className="suggestion-emoji">
                    {suggestion.icon}
                  </span>

                  <span className="suggestion-card-text">
                    <strong>{suggestion.title}</strong>
                    <small>{suggestion.text}</small>
                  </span>

                  <ArrowUpRight size={16} className="suggestion-arrow" />
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            className="assistant-error"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AlertCircle size={17} />
            {error}
          </motion.div>
        )}

        <div className={`assistant-composer ${focused ? "composer-focused" : ""}`}>
          <form
            className="assistant-input-area"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <div className="composer-leading-icon">
              <Sparkles size={19} />
            </div>

            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Ask about a bank message, payment request or job offer..."
              disabled={loading}
            />

            <span className="composer-shortcut">↵</span>

            <motion.button
              type="submit"
              disabled={!input.trim() || loading}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              title="Send message"
            >
              <Send size={18} />
            </motion.button>
          </form>

          <div className="composer-bottom">
            <span>
              <Sparkles size={12} />
              Powered by CyberShield Intelligence
            </span>
            <span>ENTER TO SEND</span>
          </div>
        </div>

        <div className="assistant-warning">
          <ShieldCheck size={14} />
          Never share passwords, OTPs, UPI PINs or banking credentials.
        </div>
      </motion.div>

      <div className="assistant-disclaimer">
        CyberShield AI provides cybersecurity awareness guidance, not
        guaranteed threat detection or professional incident response.
      </div>
    </section>
  );
} 