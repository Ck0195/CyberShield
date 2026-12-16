import { useState } from "react";
import {
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Assistant from "./Assistant";

import {
  Shield,
  ShieldCheck,
  Link as LinkIcon,
  Smartphone,
  GraduationCap,
  MessageSquareWarning,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Lock,
  Menu,
  X,
  RefreshCw,
  ChevronRight,
  Zap,
  Eye,
  Clock,
  Bot,
  Copy,
  Download,
  Activity,
  Search,
  ClipboardCheck,
  AlertCircle,
} from "lucide-react";

import { supabase } from "./supabase";
import "./App.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8001").replace(/\/+$/, "");

// ---------------- HISTORY ----------------

async function saveAnalysis(analysisType, inputText, result) {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("No authenticated user found.");

    const { error } = await supabase.from("analysis_history").insert([
      {
        user_id: user.id,
        analysis_type: analysisType,
        input_text: inputText,
        result,
      },
    ]);

    if (error) throw error;

    window.dispatchEvent(new Event("cybershield-history-updated"));
  } catch (error) {
    console.error("Unable to save analysis:", error.message);
  }
}

// ---------------- SCAM SIMULATOR DATA ----------------

const scenarios = [
  {
    category: "Phishing",
    difficulty: "Easy",
    title: "The Bank Alert",
    sender: "BANK SECURITY",
    time: "Just now",
    message:
      "URGENT: Your bank account will be blocked today! Verify your identity immediately using the link below.",
    link: "https://secure-bank-verify.example.com",
    question: "What should you do?",
    options: [
      "Click the link and verify my account",
      "Ignore the message and contact my bank through its official channel",
      "Reply with my account details",
      "Forward it to friends",
    ],
    correct: 1,
    explanation:
      "Banks generally don't ask you to verify sensitive information through unexpected links. Contact your bank using its official app or phone number.",
    signs: [
      "Creates urgency and fear",
      "Uses an unexpected verification link",
      "Threatens account suspension",
    ],
  },
  {
    category: "UPI Scam",
    difficulty: "Medium",
    title: "The Payment Request",
    sender: "UNKNOWN CONTACT",
    time: "2 min ago",
    message:
      "Congratulations! You have won ₹5,000. Accept this UPI payment request and enter your UPI PIN to receive your reward.",
    link: null,
    question: "Which action is safest?",
    options: [
      "Enter my UPI PIN to receive the money",
      "Accept the request immediately",
      "Reject the request and report the suspicious contact",
      "Share my OTP with the sender",
    ],
    correct: 2,
    explanation:
      "A UPI PIN is used to authorize payments, not receive money. Never enter your PIN to claim a reward.",
    signs: [
      "Unsolicited prize announcement",
      "Asks for a UPI PIN",
      "Promises free money",
    ],
  },
  {
    category: "Job Scam",
    difficulty: "Medium",
    title: "The Work-From-Home Offer",
    sender: "HR RECRUITMENT",
    time: "5 min ago",
    message:
      "You are selected for a part-time online job! Earn ₹8,000 daily by completing simple tasks. Pay a refundable registration fee of ₹499 to activate your account.",
    link: null,
    question: "What is the biggest warning sign?",
    options: [
      "The job is online",
      "The unusually high promised income and upfront fee",
      "The message mentions recruitment",
      "The job is part-time",
    ],
    correct: 1,
    explanation:
      "Legitimate employers generally do not require candidates to pay registration fees to receive a job. Verify the employer independently.",
    signs: [
      "Unrealistic income promises",
      "Requests upfront payment",
      "No verifiable company details",
    ],
  },
  {
    category: "OTP Scam",
    difficulty: "Hard",
    title: "The Fake Support Call",
    sender: "CUSTOMER SUPPORT",
    time: "1 min ago",
    message:
      "Hello, we detected suspicious activity on your account. I am from technical support. Please share the OTP you just received so I can secure your account.",
    link: null,
    question: "What should you do?",
    options: [
      "Share the OTP with the caller",
      "Ask the caller for their employee ID and share it",
      "End the call and contact the company through official channels",
      "Send a screenshot of the OTP",
    ],
    correct: 2,
    explanation:
      "Never share OTPs with anyone, including people claiming to be customer support. End the call and independently contact the organization.",
    signs: [
      "Unexpected security-related call",
      "Requests a confidential OTP",
      "Uses fear to pressure you",
    ],
  },
];

// ---------------- MAIN APP ----------------

const TOOL_IDS = ["home", "scam", "url", "simulator", "academy", "assistant"];

function App({ activeTool: controlledTool, onToolChange } = {}) {
  const [localTool, setLocalTool] = useState("home");
  const requestedTool = controlledTool ?? localTool;
  const activeTool = TOOL_IDS.includes(requestedTool) ? requestedTool : "home";
  const [mobileMenu, setMobileMenu] = useState(false);

  const [scamText, setScamText] = useState("");
  const [scamDomain, setScamDomain] = useState("banking");
  const [scamResult, setScamResult] = useState(null);
  const [scamLoading, setScamLoading] = useState(false);
  const [scamError, setScamError] = useState("");

  const [url, setUrl] = useState("");
  const [urlResult, setUrlResult] = useState(null);
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState("");

  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);

  const navigate = (tool) => {
    if (onToolChange) {
      onToolChange(tool);
    } else {
      setLocalTool(tool);
    }
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------------- SCAM ANALYZER ----------------

  async function analyzeScam() {
    if (!scamText.trim()) return;

    setScamLoading(true);
    setScamError("");
    setScamResult(null);

    try {
      const response = await fetch(`${API_URL}/api/analyze-scam`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: scamText, domain: scamDomain }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed.");
      }

      if (!data.risk_level || !data.category) {
        throw new Error("The analysis response is incomplete.");
      }

      setScamResult(data);
      await saveAnalysis("Scam Analyzer", scamText, data);
    } catch (error) {
      setScamError(error.message || "Unable to connect to the server.");
    } finally {
      setScamLoading(false);
    }
  }

  // ---------------- URL CHECKER ----------------

  async function checkUrl() {
    if (!url.trim()) return;

    setUrlLoading(true);
    setUrlError("");
    setUrlResult(null);

    try {
      const response = await fetch(`${API_URL}/api/check-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "URL check failed.");
      }

      setUrlResult(data);
      await saveAnalysis("URL Safety Checker", url, data);
    } catch (error) {
      setUrlError(error.message || "Unable to connect to the server.");
    } finally {
      setUrlLoading(false);
    }
  }

  // ---------------- SIMULATOR ----------------

  function answerScenario(index) {
    if (selectedAnswer !== null) return;

    setSelectedAnswer(index);

    if (index === scenarios[scenarioIndex].correct) {
      setScore((previous) => previous + 1);
    }
  }

  function nextScenario() {
    setSelectedAnswer(null);
    setScenarioIndex((previous) => previous + 1);
  }

  function restartSimulator() {
    setScenarioIndex(0);
    setSelectedAnswer(null);
    setScore(0);
  }

  const navItems = [
    { id: "home", label: "Home" },
    { id: "scam", label: "Scam Analyzer" },
    { id: "url", label: "URL Checker" },
    { id: "simulator", label: "Scam Simulator" },
    { id: "academy", label: "Cyber Academy" },
    { id: "assistant", label: "AI Assistant" },
  ];

  return (
    <div className="app">
      <nav className="navbar">
        <div className="nav-inner">
          <button className="brand" onClick={() => navigate("home")}>
            <span className="brand-icon">
              <ShieldCheck size={23} />
            </span>
            <span>
              Cyber<span>Shield</span>
            </span>
          </button>

          <div className={`nav-links ${mobileMenu ? "mobile-open" : ""}`}>
            {navItems.map((item) => (
              <button
                key={item.id}
                className={activeTool === item.id ? "active" : ""}
                onClick={() => navigate(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>

          <button className="nav-cta" onClick={() => navigate("assistant")}>
            Ask AI <ArrowRight size={15} />
          </button>
        </div>
      </nav>

      <main>
        {activeTool === "home" && <HomePage navigate={navigate} />}

        {activeTool === "scam" && (
          <ToolLayout
            eyebrow="AI-POWERED ANALYSIS"
            title="Scam Analyzer"
            description="Specialized AI awareness analysis for banking and recruitment-related scams."
            icon={<MessageSquareWarning size={25} />}
          >
            <div className="tool-panel scam-tool-panel">
              <div className="scam-input-heading">
                <div>
                  <label>Paste your suspicious message</label>
                  <p>
                    Analyze suspicious SMS, emails, WhatsApp messages or text.
                  </p>
                </div>

                <span className="input-security-badge">
                  <Lock size={13} /> Private analysis
                </span>
              </div>

              <div
                className="domain-selector"
                role="group"
                aria-label="Choose analysis domain"
              >
                <button
                  type="button"
                  className={
                    scamDomain === "banking"
                      ? "domain-option selected"
                      : "domain-option"
                  }
                  onClick={() => {
                    setScamDomain("banking");
                    setScamResult(null);
                  }}
                >
                  <span className="domain-option-icon">₹</span>
                  <span>
                    <strong>Banking & Finance</strong>
                    <small>UPI, OTP, bank alerts and payment fraud</small>
                  </span>
                  {scamDomain === "banking" && <CheckCircle2 size={18} />}
                </button>

                <button
                  type="button"
                  className={
                    scamDomain === "employment"
                      ? "domain-option selected"
                      : "domain-option"
                  }
                  onClick={() => {
                    setScamDomain("employment");
                    setScamResult(null);
                  }}
                >
                  <span className="domain-option-icon">
                    <GraduationCap size={20} />
                  </span>
                  <span>
                    <strong>Employment & Recruitment</strong>
                    <small>Fake jobs, internships and registration fees</small>
                  </span>
                  {scamDomain === "employment" && (
                    <CheckCircle2 size={18} />
                  )}
                </button>
              </div>

              <textarea
                value={scamText}
                onChange={(e) => setScamText(e.target.value)}
                placeholder="Paste a suspicious message here..."
                rows={7}
                maxLength={5000}
              />

              <div className="scam-input-footer">
                <span>{scamText.length}/5000 characters</span>

                <button
                  className="text-button"
                  onClick={() => {
                    setScamText("");
                    setScamResult(null);
                    setScamError("");
                  }}
                >
                  Clear text
                </button>
              </div>

              <button
                className="primary-button"
                onClick={analyzeScam}
                disabled={scamLoading || !scamText.trim()}
              >
                {scamLoading ? (
                  <>
                    <RefreshCw className="assistant-spinning" size={17} />
                    Analyzing message...
                  </>
                ) : (
                  <>
                    Analyze Message <ArrowRight size={17} />
                  </>
                )}
              </button>

              {scamError && <ErrorBox message={scamError} />}

              {scamResult && (
                <ScamResult
                  data={scamResult}
                  originalMessage={scamText}
                  domain={scamDomain}
                />
              )}

              {!scamResult && !scamLoading && (
                <div className="scam-privacy-note">
                  <ShieldCheck size={17} />
                  <span>
                    Never share passwords, OTPs, UPI PINs or banking
                    credentials.
                  </span>
                </div>
              )}
            </div>
          </ToolLayout>
        )}

        {activeTool === "url" && (
          <ToolLayout
            eyebrow="LINK INTELLIGENCE"
            title="URL Safety Checker"
            description="Check suspicious links for common signs of online threats."
            icon={<LinkIcon size={25} />}
          >
            <div className="tool-panel">
              <label>Enter a website URL</label>

              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
              />

              <button
                className="primary-button"
                onClick={checkUrl}
                disabled={urlLoading || !url.trim()}
              >
                {urlLoading ? "Checking..." : "Check URL"}
                <ArrowRight size={17} />
              </button>

              {urlError && <ErrorBox message={urlError} />}

              {urlResult && (
                <ResultBox title="URL Analysis" data={urlResult} />
              )}

              <p className="tool-disclaimer">
                A low-risk result does not guarantee that a website is safe.
              </p>
            </div>
          </ToolLayout>
        )}

        {activeTool === "simulator" && (
          <ToolLayout
            eyebrow="INTERACTIVE CYBER TRAINING"
            title="Scam Simulator"
            description="Test your ability to identify scams in realistic situations."
            icon={<MessageSquareWarning size={25} />}
          >
            <div className="simulator-container">
              {scenarioIndex >= scenarios.length ? (
                <div className="simulator-complete">
                  <div className="simulator-complete-icon">
                    <ShieldCheck size={42} />
                  </div>

                  <span className="section-eyebrow">SIMULATION COMPLETE</span>
                  <h2>Well done!</h2>
                  <p>
                    You identified {score} out of {scenarios.length} scenarios
                    correctly.
                  </p>

                  <div className="simulator-final-score">
                    <strong>{Math.round((score / scenarios.length) * 100)}%</strong>
                    <span>Awareness score</span>
                  </div>

                  <button
                    className="primary-button"
                    onClick={restartSimulator}
                  >
                    <RefreshCw size={17} /> Try Again
                  </button>
                </div>
              ) : (
                <>
                  <div className="simulator-topbar">
                    <div>
                      <span className="section-eyebrow">
                        SCENARIO {scenarioIndex + 1} OF {scenarios.length}
                      </span>
                      <h3>{scenarios[scenarioIndex].title}</h3>
                    </div>

                    <span className="simulator-difficulty">
                      {scenarios[scenarioIndex].difficulty}
                    </span>
                  </div>

                  <div className="simulator-progress">
                    <div
                      style={{
                        width: `${
                          ((scenarioIndex + 1) / scenarios.length) * 100
                        }%`,
                      }}
                    />
                  </div>

                  <div className="simulator-message">
                    <div className="simulator-message-header">
                      <div className="simulator-avatar">
                        <MessageSquareWarning size={21} />
                      </div>

                      <div>
                        <strong>{scenarios[scenarioIndex].sender}</strong>
                        <span>{scenarios[scenarioIndex].time}</span>
                      </div>

                      <AlertTriangle size={19} />
                    </div>

                    <p>{scenarios[scenarioIndex].message}</p>

                    {scenarios[scenarioIndex].link && (
                      <div className="simulator-fake-link">
                        <LinkIcon size={15} />
                        {scenarios[scenarioIndex].link}
                      </div>
                    )}
                  </div>

                  <div className="simulator-question">
                    <span className="section-eyebrow">YOUR DECISION</span>
                    <h3>{scenarios[scenarioIndex].question}</h3>

                    <div className="simulator-options">
                      {scenarios[scenarioIndex].options.map(
                        (option, index) => {
                          let optionClass = "";

                          if (selectedAnswer !== null) {
                            if (index === scenarios[scenarioIndex].correct) {
                              optionClass = "correct";
                            } else if (index === selectedAnswer) {
                              optionClass = "incorrect";
                            }
                          }

                          return (
                            <button
                              key={index}
                              className={`simulator-option ${optionClass}`}
                              onClick={() => answerScenario(index)}
                              disabled={selectedAnswer !== null}
                            >
                              <span className="option-letter">
                                {String.fromCharCode(65 + index)}
                              </span>
                              <span>{option}</span>

                              {selectedAnswer !== null &&
                                index === scenarios[scenarioIndex].correct && (
                                  <CheckCircle2 size={19} />
                                )}

                              {selectedAnswer === index &&
                                index !== scenarios[scenarioIndex].correct && (
                                  <XCircle size={19} />
                                )}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {selectedAnswer !== null && (
                    <motion.div
                      className="simulator-feedback"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <div className="feedback-heading">
                        {selectedAnswer === scenarios[scenarioIndex].correct ? (
                          <>
                            <CheckCircle2 size={20} />
                            Correct decision!
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={20} />
                            Not quite. Here's what to notice.
                          </>
                        )}
                      </div>

                      <p>{scenarios[scenarioIndex].explanation}</p>

                      <div className="warning-signs">
                        <strong>Warning signs</strong>
                        {scenarios[scenarioIndex].signs.map((sign, index) => (
                          <span key={index}>
                            <AlertCircle size={14} />
                            {sign}
                          </span>
                        ))}
                      </div>

                      <button
                        className="primary-button"
                        onClick={nextScenario}
                      >
                        {scenarioIndex === scenarios.length - 1
                          ? "View Results"
                          : "Next Scenario"}
                        <ArrowRight size={17} />
                      </button>
                    </motion.div>
                  )}
                </>
              )}
            </div>
          </ToolLayout>
        )}

        {activeTool === "academy" && <AcademyPage />}

        {activeTool === "assistant" && (
          <div className="assistant-route">
            <Assistant />
          </div>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <button className="brand" onClick={() => navigate("home")}>
            <span className="brand-icon">
              <ShieldCheck size={20} />
            </span>
            <span>
              Cyber<span>Shield</span>
            </span>
          </button>

          <p>
            Building awareness. Preventing scams. Protecting digital lives.
          </p>

          <span className="footer-disclaimer">
            Demo system. Always verify suspicious activity independently.
          </span>
        </div>
      </footer>
    </div>
  );
}

// ---------------- HOME PAGE ----------------

function HomePage({ navigate }) {
  const features = [
    {
      number: "01",
      icon: <MessageSquareWarning size={23} />,
      title: "AI Scam Analyzer",
      description:
        "Analyze suspicious messages and identify warning signs in banking and recruitment scams.",
      action: "Analyze a message",
      target: "scam",
    },
    {
      number: "02",
      icon: <LinkIcon size={23} />,
      title: "URL Safety Checker",
      description:
        "Examine suspicious website links and understand potential security risks.",
      action: "Check a link",
      target: "url",
    },
    {
      number: "03",
      icon: <Bot size={23} />,
      title: "AI Cyber Assistant",
      description:
        "Get clear answers to cybersecurity questions and practical safety guidance.",
      action: "Ask the assistant",
      target: "assistant",
    },
    {
      number: "04",
      icon: <Eye size={23} />,
      title: "Scam Simulator",
      description:
        "Experience realistic scam situations and test your ability to recognize them.",
      action: "Test your awareness",
      target: "simulator",
    },
    {
      number: "05",
      icon: <GraduationCap size={23} />,
      title: "Cyber Academy",
      description:
        "Learn essential cybersecurity concepts through simple, practical lessons.",
      action: "Start learning",
      target: "academy",
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Submit",
      description: "Share a suspicious message or website link.",
    },
    {
      number: "02",
      title: "Analyze",
      description: "AI examines the content for suspicious indicators.",
    },
    {
      number: "03",
      title: "Understand",
      description: "Get risk insights and practical safety guidance.",
    },
  ];

  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const spring = { stiffness: 150, damping: 18 };
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [8, -8]), spring);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-10, 10]), spring);

  function tiltTitle(event) {
    if (reduceMotion || event.pointerType !== "mouse") return;

    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - box.left) / box.width - 0.5);
    pointerY.set((event.clientY - box.top) / box.height - 0.5);
  }

  function resetTilt() {
    pointerX.set(0);
    pointerY.set(0);
  }

  const underline = {
    initial: reduceMotion ? false : { "--underline": 0 },
    whileInView: { "--underline": 1 },
    viewport: { once: true, amount: 0.8 },
    transition: { duration: 0.9, delay: 0.15, ease: "easeOut" },
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="home-page">
        <section className="home-hero">
          <div className="hero-glow hero-glow-one" />
          <div className="hero-glow hero-glow-two" />

          <div className="hero-content">
            <motion.div
              className="hero-badge"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <span className="status-dot" />
              AI-POWERED DIGITAL PROTECTION
            </motion.div>

            <div
              className="hero-title-stage"
              onPointerMove={tiltTitle}
              onPointerLeave={resetTilt}
            >
              <motion.h1
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                style={{ rotateX, rotateY, transformPerspective: 900 }}
              >
                Think before
                <br />
                you <span>trust.</span>
              </motion.h1>
            </div>

            <motion.p
              className="hero-description"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              Scams are becoming smarter. Your awareness should be too.
              CyberShield uses AI-powered analysis to help you recognize digital
              threats, understand risks and make safer decisions.
            </motion.p>

            <motion.div
              className="hero-actions"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <button
                className="primary-button hero-primary"
                onClick={() => navigate("scam")}
              >
                Analyze a Message <ArrowRight size={18} />
              </button>

              <button
                className="secondary-button"
                onClick={() => navigate("simulator")}
              >
                Test Your Awareness <ChevronRight size={17} />
              </button>
            </motion.div>

            <div className="hero-trust">
              <span>
                <ShieldCheck size={16} /> AI-assisted awareness
              </span>
              <span>
                <Lock size={15} /> Security-first approach
              </span>
              <span>
                <Activity size={15} /> Practical risk insights
              </span>
            </div>
          </div>

          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, scale: 0.88, x: 25 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />

            <div className="hero-shield">
              <ShieldCheck size={100} strokeWidth={1.1} />
              <div className="shield-inner-glow" />
            </div>

            <div className="floating-card floating-card-top">
              <span className="floating-icon danger-icon">
                <AlertTriangle size={17} />
              </span>
              <span>
                <strong>Threat detected</strong>
                <small>Suspicious activity</small>
              </span>
            </div>

            <div className="floating-card floating-card-bottom">
              <span className="floating-icon safe-icon">
                <CheckCircle2 size={17} />
              </span>
              <span>
                <strong>Stay protected</strong>
                <small>Make informed decisions</small>
              </span>
            </div>
          </motion.div>

          <div className="hero-bottom-label">
            <span>01 / DIGITAL AWARENESS</span>
            <span>BUILT FOR A SAFER INTERNET</span>
          </div>
        </section>

        <section className="home-intro section-container">
          <div className="intro-heading">
            <span className="section-eyebrow">THE PROBLEM</span>
            <motion.h2 {...underline}>
              Digital scams are evolving.
              <br />
              <span>Awareness is your first defence.</span>
            </motion.h2>
          </div>

          <div className="intro-description">
            <p>
              From fake banking alerts to fraudulent job offers, online scams
              exploit trust, urgency and lack of awareness. CyberShield helps
              people understand suspicious activity before it becomes a threat.
            </p>
          </div>
        </section>

        <section className="cs-domain-section section-container">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">OUR FOCUS</span>
              <motion.h2 {...underline}>Protection where it matters.</motion.h2>
            </div>

            <p>
              Focused analysis for two important areas where digital scams
              frequently target everyday users.
            </p>
          </div>

          <div className="cs-domain-grid">
            <motion.div className="cs-domain-card" whileHover={{ y: -5 }}>
              <div className="cs-domain-icon">
                <Lock size={25} />
              </div>

              <span className="domain-index">DOMAIN 01</span>
              <h3>Banking & Finance</h3>
              <p>
                Identify suspicious UPI requests, fake bank alerts, OTP scams,
                payment fraud and financial phishing attempts.
              </p>

              <div className="domain-tags">
                <span>UPI fraud</span>
                <span>OTP scams</span>
                <span>Phishing</span>
              </div>
            </motion.div>

            <motion.div className="cs-domain-card" whileHover={{ y: -5 }}>
              <div className="cs-domain-icon">
                <GraduationCap size={25} />
              </div>

              <span className="domain-index">DOMAIN 02</span>
              <h3>Employment & Recruitment</h3>
              <p>
                Recognize fake job offers, fraudulent internships, registration
                fee requests and recruitment impersonation.
              </p>

              <div className="domain-tags">
                <span>Fake jobs</span>
                <span>Internship fraud</span>
                <span>Payment scams</span>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="how-section section-container">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">HOW IT WORKS</span>
              <motion.h2 {...underline}>Clarity in three steps.</motion.h2>
            </div>
          </div>

          <div className="steps-grid">
            {steps.map((step, index) => (
              <motion.div
                className="step-card"
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.12 }}
              >
                <span className="step-number">{step.number}</span>
                <div className="step-line" />
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="features-section section-container">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">THE CYBERSHIELD TOOLKIT</span>
              <motion.h2 {...underline}>Everything starts with awareness.</motion.h2>
            </div>

            <p>
              Explore tools designed to make digital safety easier to understand
              and practice.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, index) => (
              <motion.button
                className="feature-card"
                key={feature.number}
                onClick={() => navigate(feature.target)}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -6 }}
              >
                <div className="feature-card-top">
                  <span className="feature-icon">{feature.icon}</span>
                  <span className="feature-number">{feature.number}</span>
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>

                <span className="feature-action">
                  {feature.action} <ArrowRight size={16} />
                </span>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="home-cta section-container">
          <div className="cta-inner">
            <div className="cta-icon">
              <ShieldCheck size={35} />
            </div>

            <span className="section-eyebrow">YOUR DIGITAL SAFETY STARTS HERE</span>

            <h2>
              Don't just browse.
              <br />
              Browse <span>aware.</span>
            </h2>

            <p>
              Make your next digital decision a smarter one. Start by checking
              something suspicious.
            </p>

            <button
              className="primary-button"
              onClick={() => navigate("scam")}
            >
              Try CyberShield <ArrowRight size={18} />
            </button>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}

// ---------------- SCAM RESULT ----------------

function getTextList(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          return item.description || item.action || item.name || "";
        }
        return "";
      })
      .filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }

  return [];
}

function ScamResult({ data, originalMessage, domain = "banking" }) {
  const risk = String(data.risk_level || "UNKNOWN").toUpperCase();

  const isHighRisk = risk.includes("HIGH") || risk.includes("CRITICAL");
  const isMediumRisk = risk.includes("MEDIUM") || risk.includes("MODERATE");
  const isInconclusive =
    risk.includes("INCONCLUSIVE") ||
    risk.includes("UNKNOWN") ||
    risk.includes("UNCERTAIN");

  const riskClass = isHighRisk
    ? "risk-high"
    : isMediumRisk
      ? "risk-medium"
      : isInconclusive
        ? "risk-medium"
        : "risk-low";

  const indicators = getTextList(
    data.warning_signs || data.indicators
  );

  const oldRecommendations = getTextList(
    data.recommendations || data.safety_tips
  );

  // Read the new practical-action fields from the backend.
  const backendActions = getTextList(data.recommended_actions);
  const saferAlternatives = getTextList(data.safer_alternatives);
  const alreadyActedActions = getTextList(data.if_already_acted);

  // Fallback instructions ensure the user still receives useful guidance
  // if the AI response does not include the new fields.
  const immediateActions =
    backendActions.length > 0
      ? backendActions
      : oldRecommendations.length > 0
        ? oldRecommendations
        : isHighRisk
          ? [
              "Do not reply to this message or follow its instructions.",
              "Do not click links, download attachments or make payments.",
              "Never share OTPs, passwords, UPI PINs or banking details.",
              "Block and report the suspicious sender.",
            ]
          : isMediumRisk
            ? [
                "Pause before responding or taking any action.",
                "Do not share sensitive information or make unexpected payments.",
                "Verify the sender independently before proceeding.",
              ]
            : isInconclusive
              ? [
                  "Do not take action based only on this message.",
                  "Verify the sender and any claims using an official channel.",
                  "Never share OTPs, passwords or payment credentials.",
                ]
              : [
                  "No clear scam indicator was identified in the message.",
                  "Continue to protect your OTPs, passwords and PINs.",
                  "Verify unexpected payment or account requests independently.",
                ];

  const safeAlternatives =
    saferAlternatives.length > 0
      ? saferAlternatives
      : domain === "employment"
        ? [
            "Find the job on the company's official careers website.",
            "Contact the company using contact details published on its official website.",
            "Do not pay registration, interview, training or job activation fees.",
            "Check the recruiter's identity and company email independently.",
          ]
        : [
            "Open your bank's official mobile app instead of using message links.",
            "Call the bank using the number printed on your card or official website.",
            "Check transactions and account alerts directly in your banking app.",
            "Never enter your UPI PIN to receive money.",
          ];

  const recoveryActions =
    alreadyActedActions.length > 0
      ? alreadyActedActions
      : [
          "If you shared an OTP, password or PIN, contact the relevant bank or service immediately and secure your account.",
          "If you transferred money, contact your bank immediately and request that the transaction be reported or stopped.",
          "In India, report financial cyber fraud immediately by calling 1930 or visiting the official National Cyber Crime Reporting Portal.",
          "Change compromised passwords, enable two-factor authentication and check for unauthorized activity.",
          "Keep screenshots, transaction IDs, phone numbers and messages as evidence.",
        ];

  const confidence =
    typeof data.confidence === "number"
      ? `${Math.round(
          data.confidence <= 1
            ? data.confidence * 100
            : data.confidence
        )}%`
      : data.confidence;

  return (
    <motion.div
      className="analysis-result"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="result-heading">
        <div>
          <span className="section-eyebrow">ANALYSIS COMPLETE</span>
          <h3>Threat assessment</h3>
        </div>

        <span className={`risk-badge ${riskClass}`}>
          {risk} {isInconclusive ? "" : "RISK"}
        </span>
      </div>

      <div className={`risk-summary ${riskClass}`}>
        <div className="risk-summary-icon">
          {isHighRisk || isMediumRisk || isInconclusive ? (
            <AlertTriangle size={25} />
          ) : (
            <CheckCircle2 size={25} />
          )}
        </div>

        <div>
          <strong>{data.category || "Message Analysis"}</strong>
          <p>
            {data.summary ||
              data.explanation ||
              data.analysis ||
              "The message has been analyzed. Review the findings and recommended actions below."}
          </p>
        </div>
      </div>

      {/* WARNING SIGNS */}

      <div className="result-section">
        <h4>
          <AlertTriangle size={17} /> Warning signs detected
        </h4>

        {indicators.length > 0 ? (
          <div className="result-list">
            {indicators.map((item, index) => (
              <div className="result-list-item" key={index}>
                <span className="result-bullet" />
                {item}
              </div>
            ))}
          </div>
        ) : (
          <p className="result-empty">
            {isInconclusive
              ? "There is not enough information to identify specific warning signs."
              : "No specific warning signs were identified. Stay cautious with unexpected requests."}
          </p>
        )}
      </div>

      {/* IMMEDIATE ACTIONS */}

      <div className="result-section action-section">
        <h4>
          <ShieldCheck size={18} /> What should you do now?
        </h4>

        <p className="action-intro">
          {isHighRisk
            ? "This message contains serious warning signs. Take these steps immediately:"
            : isMediumRisk
              ? "Be careful before responding. Follow these safety steps:"
              : isInconclusive
                ? "The message could not be confidently classified. Stay cautious and verify it:"
                : "No clear scam indicators were found. Follow these basic safety steps:"}
        </p>

        <div className="result-list action-list">
          {immediateActions.map((item, index) => (
            <div className="result-list-item" key={index}>
              <span className="action-number">{index + 1}</span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* SAFER ALTERNATIVES */}

      <div className="result-section action-section">
        <h4>
          <CheckCircle2 size={18} /> Safer alternatives
        </h4>

        <p className="action-intro">
          Instead of following the message, use these trusted alternatives:
        </p>

        <div className="result-list action-list">
          {safeAlternatives.map((item, index) => (
            <div className="result-list-item" key={index}>
              <CheckCircle2 size={16} />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* IF ALREADY ACTED */}

      <div className="result-section recovery-section">
        <h4>
          <AlertCircle size={18} /> Already clicked, paid or shared details?
        </h4>

        <p className="action-intro">
          Don't panic. Take the relevant steps as soon as possible:
        </p>

        <div className="result-list action-list">
          {recoveryActions.map((item, index) => (
            <div className="result-list-item" key={index}>
              <span className="action-number recovery-number">
                {index + 1}
              </span>
              <span>{item}</span>
            </div>
          ))}
        </div>

        <a
          className="cyber-report-link"
          href="https://cybercrime.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Report cybercrime in India <ArrowRight size={16} />
        </a>
      </div>

      {confidence !== undefined && (
        <div className="confidence-row">
          <span>Analysis confidence</span>
          <strong>{confidence}</strong>
        </div>
      )}

      <div className="result-disclaimer">
        <ShieldCheck size={16} />
        AI-generated assessment. Always verify suspicious messages through
        official channels. If money is lost, contact your bank immediately.
      </div>
    </motion.div>
  );
}

// ---------------- TOOL LAYOUT ----------------

function ToolLayout({ eyebrow, title, description, icon, children }) {
  return (
    <section className="tool-page">
      <div className="tool-page-heading">
        <div className="tool-page-icon">{icon}</div>
        <span className="section-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {children}
    </section>
  );
}

// ---------------- GENERIC RESULT ----------------

function ResultBox({ title, data }) {
  const result = data.result || data.verdict || data.risk_level || "Analysis complete";

  return (
    <motion.div
      className="analysis-result generic-result"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <span className="section-eyebrow">CHECK COMPLETE</span>
      <h3>{title}</h3>

      <div className="generic-result-value">{String(result)}</div>

      {data.summary && <p>{data.summary}</p>}
      {data.explanation && <p>{data.explanation}</p>}

      {Array.isArray(data.warning_signs) &&
        data.warning_signs.map((item, index) => (
          <div className="result-list-item" key={index}>
            <AlertTriangle size={15} />
            {typeof item === "string" ? item : JSON.stringify(item)}
          </div>
        ))}
    </motion.div>
  );
}

// ---------------- ERROR BOX ----------------

function ErrorBox({ message }) {
  return (
    <div className="error-box" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  );
}

// ---------------- CYBER ACADEMY ----------------

function AcademyPage() {
  const lessons = [
    {
      category: "BANKING SAFETY",
      title: "Recognizing UPI Scams",
      description:
        "Understand how fraudulent payment requests and fake UPI messages work.",
      points: [
        "Never enter your UPI PIN to receive money.",
        "Verify unexpected payment requests before approving them.",
        "Never share OTPs or UPI credentials.",
      ],
    },
    {
      category: "BANKING SAFETY",
      title: "Identifying Phishing Messages",
      description:
        "Learn to recognize fake bank alerts and suspicious verification links.",
      points: [
        "Check the sender and website address carefully.",
        "Be cautious of urgent account-blocking warnings.",
        "Use your bank's official app or website.",
      ],
    },
    {
      category: "RECRUITMENT SAFETY",
      title: "Spotting Fake Job Offers",
      description:
        "Learn how fraudulent recruiters use unrealistic offers to target job seekers.",
      points: [
        "Be suspicious of guaranteed high salaries.",
        "Avoid paying registration or interview fees.",
        "Verify the company and recruiter independently.",
      ],
    },
    {
      category: "RECRUITMENT SAFETY",
      title: "Protecting Your Personal Information",
      description:
        "Understand how fake recruitment processes can collect sensitive information.",
      points: [
        "Avoid sharing identity documents with unverified recruiters.",
        "Check whether the job listing exists on official channels.",
        "Never share banking credentials during recruitment.",
      ],
    },
  ];

  const [expandedLesson, setExpandedLesson] = useState(null);

  return (
    <section className="academy-page">
      <div className="academy-heading">
        <div className="tool-page-icon">
          <GraduationCap size={25} />
        </div>

        <span className="section-eyebrow">LEARN. RECOGNIZE. PROTECT.</span>
        <h1>Cyber Academy</h1>

        <p>
          Simple, practical lessons to help you recognize digital scams and
          protect yourself online.
        </p>
      </div>

      <div className="academy-intro">
        <div>
          <span className="section-eyebrow">YOUR LEARNING SPACE</span>
          <h2>Knowledge is your strongest defence.</h2>
          <p>
            Explore essential safety concepts across banking and recruitment.
            Each lesson gives you practical steps you can use in everyday
            digital situations.
          </p>
        </div>

        <div className="academy-intro-icon">
          <ShieldCheck size={54} />
        </div>
      </div>

      <div className="academy-lessons">
        {lessons.map((lesson, index) => (
          <motion.article
            className={`academy-lesson ${
              expandedLesson === index ? "lesson-expanded" : ""
            }`}
            key={lesson.title}
            whileHover={{ y: -3 }}
          >
            <button
              className="academy-lesson-toggle"
              onClick={() =>
                setExpandedLesson(
                  expandedLesson === index ? null : index
                )
              }
              aria-expanded={expandedLesson === index}
            >
              <div className="academy-lesson-number">
                {String(index + 1).padStart(2, "0")}
              </div>

              <div className="academy-lesson-info">
                <span>{lesson.category}</span>
                <h3>{lesson.title}</h3>
                <p>{lesson.description}</p>
              </div>

              <ChevronRight
                className={
                  expandedLesson === index
                    ? "lesson-chevron rotated"
                    : "lesson-chevron"
                }
                size={21}
              />
            </button>

            {expandedLesson === index && (
              <motion.div
                className="academy-lesson-content"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
              >
                <h4>Key takeaways</h4>

                {lesson.points.map((point, pointIndex) => (
                  <div className="academy-point" key={pointIndex}>
                    <CheckCircle2 size={16} />
                    <span>{point}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </motion.article>
        ))}
      </div>

      <div className="academy-reminder">
        <ShieldCheck size={21} />
        <div>
          <strong>Remember</strong>
          <p>
            When something feels suspicious, pause. Verify independently
            before clicking, paying or sharing information.
          </p>
        </div>
      </div>
    </section>
  );
}

export default App;