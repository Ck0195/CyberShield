import { useState } from "react";
import { motion } from "framer-motion";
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

const API_URL = "http://127.0.0.1:8001";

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

function App() {
  const [activeTool, setActiveTool] = useState("home");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [scamText, setScamText] = useState("");
  const [scamResult, setScamResult] = useState(null);
  const [scamLoading, setScamLoading] = useState(false);
  const [scamError, setScamError] = useState("");

  const [url, setUrl] = useState("");
  const [urlResult, setUrlResult] = useState(null);
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState("");

  const [appName, setAppName] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [permissionResult, setPermissionResult] = useState(null);
  const [permissionLoading, setPermissionLoading] = useState(false);
  const [permissionError, setPermissionError] = useState("");

  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);

  const permissions = [
    "Camera",
    "Microphone",
    "Location",
    "Contacts",
    "SMS",
    "Call Logs",
    "Storage",
    "Calendar",
    "Phone",
  ];

  const navigate = (tool) => {
    setActiveTool(tool);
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
        body: JSON.stringify({ message: scamText }),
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

  // ---------------- PERMISSION ANALYZER ----------------

  async function analyzePermissions() {
    if (!appName.trim() || selectedPermissions.length === 0) return;

    setPermissionLoading(true);
    setPermissionError("");
    setPermissionResult(null);

    try {
      const response = await fetch(
        `${API_URL}/api/analyze-permissions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            app_name: appName,
            permissions: selectedPermissions,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Permission analysis failed.");
      }

      setPermissionResult(data);

      await saveAnalysis(
        "Permission Analyzer",
        `${appName} - ${selectedPermissions.join(", ")}`,
        data
      );
    } catch (error) {
      setPermissionError(
        error.message || "Unable to connect to the server."
      );
    } finally {
      setPermissionLoading(false);
    }
  }

  // ---------------- PERMISSIONS ----------------

  function togglePermission(permission) {
    setSelectedPermissions((previous) =>
      previous.includes(permission)
        ? previous.filter((item) => item !== permission)
        : [...previous, permission]
    );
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
    { id: "permissions", label: "App Permissions" },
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

        {/* SCAM ANALYZER */}

        {activeTool === "scam" && (
          <ToolLayout
            eyebrow="AI-POWERED ANALYSIS"
            title="Scam Analyzer"
            description="Understand suspicious messages before you take action."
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

        {/* URL CHECKER */}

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

        {/* PERMISSION ANALYZER */}

        {activeTool === "permissions" && (
          <ToolLayout
            eyebrow="APP PRIVACY"
            title="Permission Analyzer"
            description="Understand what app permissions could mean for your privacy."
            icon={<Smartphone size={25} />}
          >
            <div className="tool-panel">
              <label>Application name</label>

              <input
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="Enter application name"
              />

              <label className="permission-heading">
                Select the permissions requested by this app
              </label>

              <div className="permission-grid">
                {permissions.map((permission) => (
                  <button
                    key={permission}
                    className={`permission-option ${
                      selectedPermissions.includes(permission)
                        ? "selected"
                        : ""
                    }`}
                    onClick={() => togglePermission(permission)}
                  >
                    <span>
                      {selectedPermissions.includes(permission) ? (
                        <CheckCircle2 size={17} />
                      ) : (
                        <Lock size={17} />
                      )}
                    </span>
                    {permission}
                  </button>
                ))}
              </div>

              <button
                className="primary-button"
                onClick={analyzePermissions}
                disabled={
                  permissionLoading ||
                  !appName.trim() ||
                  selectedPermissions.length === 0
                }
              >
                {permissionLoading
                  ? "Analyzing..."
                  : "Analyze Permissions"}
                <ArrowRight size={17} />
              </button>

              {permissionError && (
                <ErrorBox message={permissionError} />
              )}

              {permissionResult && (
                <ResultBox
                  title="Permission Analysis"
                  data={permissionResult}
                />
              )}

              <p className="tool-disclaimer">
                This is an educational permission assessment, not malware detection.
              </p>
            </div>
          </ToolLayout>
        )}

        {/* SCAM SIMULATOR */}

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
                  <div className="complete-icon">
                    <ShieldCheck size={42} />
                  </div>

                  <span className="section-eyebrow">
                    TRAINING COMPLETED
                  </span>

                  <h2>Simulation complete!</h2>

                  <p>
                    You correctly identified {score} out of{" "}
                    {scenarios.length} scam scenarios.
                  </p>

                  <div className="score-display">
                    <strong>
                      {Math.round((score / scenarios.length) * 100)}%
                    </strong>
                    <span>Your awareness score</span>
                  </div>

                  <button
                    className="primary-button"
                    onClick={restartSimulator}
                  >
                    <RefreshCw size={17} />
                    Try Again
                  </button>
                </div>
              ) : (
                <>
                  <div className="simulator-top">
                    <div>
                      <span className="section-eyebrow">
                        SCENARIO {scenarioIndex + 1} OF {scenarios.length}
                      </span>
                      <h3>Can you spot the scam?</h3>
                    </div>

                    <div className="simulator-score">
                      <Zap size={16} />
                      {score} points
                    </div>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${
                          ((scenarioIndex + 1) / scenarios.length) * 100
                        }%`,
                      }}
                    />
                  </div>

                  <div className="scenario-card">
                    <div className="scenario-meta">
                      <span className="scenario-category">
                        {scenarios[scenarioIndex].category}
                      </span>
                      <span>{scenarios[scenarioIndex].difficulty}</span>
                    </div>

                    <h3>{scenarios[scenarioIndex].title}</h3>

                    <div className="message-preview">
                      <div className="message-header">
                        <div className="sender-avatar">
                          <Smartphone size={19} />
                        </div>

                        <div>
                          <strong>
                            {scenarios[scenarioIndex].sender}
                          </strong>
                          <span>
                            <Clock size={12} />{" "}
                            {scenarios[scenarioIndex].time}
                          </span>
                        </div>
                      </div>

                      <p>{scenarios[scenarioIndex].message}</p>

                      {scenarios[scenarioIndex].link && (
                        <div className="fake-link">
                          <LinkIcon size={14} />
                          {scenarios[scenarioIndex].link}
                        </div>
                      )}
                    </div>

                    <h4>{scenarios[scenarioIndex].question}</h4>

                    <div className="scenario-options">
                      {scenarios[scenarioIndex].options.map(
                        (option, index) => {
                          const current = scenarios[scenarioIndex];
                          let stateClass = "";

                          if (selectedAnswer !== null) {
                            if (index === current.correct) {
                              stateClass = "correct";
                            } else if (index === selectedAnswer) {
                              stateClass = "incorrect";
                            }
                          }

                          return (
                            <button
                              key={index}
                              className={`scenario-option ${stateClass}`}
                              onClick={() => answerScenario(index)}
                              disabled={selectedAnswer !== null}
                            >
                              <span className="option-letter">
                                {String.fromCharCode(65 + index)}
                              </span>

                              <span>{option}</span>

                              {selectedAnswer !== null &&
                                index === current.correct && (
                                  <CheckCircle2 size={19} />
                                )}

                              {selectedAnswer !== null &&
                                index === selectedAnswer &&
                                index !== current.correct && (
                                  <XCircle size={19} />
                                )}
                            </button>
                          );
                        }
                      )}
                    </div>

                    {selectedAnswer !== null && (
                      <motion.div
                        className="scenario-explanation"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <div className="explanation-heading">
                          {selectedAnswer ===
                          scenarios[scenarioIndex].correct ? (
                            <>
                              <CheckCircle2 size={20} />
                              Correct answer!
                            </>
                          ) : (
                            <>
                              <AlertTriangle size={20} />
                              Not quite. Learn from this!
                            </>
                          )}
                        </div>

                        <p>{scenarios[scenarioIndex].explanation}</p>

                        <strong>Warning signs:</strong>

                        <ul>
                          {scenarios[scenarioIndex].signs.map(
                            (sign, index) => (
                              <li key={index}>{sign}</li>
                            )
                          )}
                        </ul>

                        <button
                          className="primary-button"
                          onClick={nextScenario}
                        >
                          {scenarioIndex === scenarios.length - 1
                            ? "View My Results"
                            : "Next Scenario"}
                          <ArrowRight size={17} />
                        </button>
                      </motion.div>
                    )}
                  </div>
                </>
              )}
            </div>
          </ToolLayout>
        )}

        {activeTool === "academy" && <AcademyPage />}

        {activeTool === "assistant" && <Assistant />}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="brand footer-brand">
            <span className="brand-icon">
              <ShieldCheck size={21} />
            </span>
            <span>
              Cyber<span>Shield</span>
            </span>
          </div>

          <p>
            Building a safer digital world through awareness and education.
          </p>

          <span>© 2026 CyberShield · Team A-09</span>
        </div>

        <div className="footer-disclaimer">
          Demo system. Not for diagnosis or guaranteed threat detection.
          Never share passwords, OTPs or banking credentials.
        </div>
      </footer>
    </div>
  );
}

// ---------------- PREMIUM SCAM RESULT ----------------

function ScamResult({ data, originalMessage }) {
  const [copied, setCopied] = useState(false);

  const riskLevel = String(data.risk_level || "UNCERTAIN").toUpperCase();

  const riskClass = {
    LOW: "low",
    MEDIUM: "medium",
    HIGH: "high",
    CRITICAL: "critical",
  }[riskLevel] || "uncertain";

  const riskScore = Math.max(
    0,
    Math.min(100, Number(data.risk_score) || 0)
  );

  const phrases = Array.isArray(data.suspicious_phrases)
    ? data.suspicious_phrases
    : [];

  const warnings = Array.isArray(data.warning_signs)
    ? data.warning_signs
    : [];

  const actions = Array.isArray(data.recommended_actions)
    ? data.recommended_actions
    : [];

  function buildReport() {
    return [
      "CYBERSHIELD - SCAM ANALYSIS REPORT",
      "===================================",
      "",
      `Risk Level: ${riskLevel}`,
      `Indicative Risk Index: ${riskScore}/100`,
      `Scam Category: ${data.category || "Uncertain"}`,
      "",
      "ORIGINAL MESSAGE",
      originalMessage,
      "",
      "AI ASSESSMENT",
      data.explanation || "",
      "",
      "SUSPICIOUS PHRASES",
      ...phrases.map((item) => `- ${item}`),
      "",
      "WARNING SIGNS",
      ...warnings.map((item) => `- ${item}`),
      "",
      "RECOMMENDED ACTIONS",
      ...actions.map((item, index) => `${index + 1}. ${item}`),
      "",
      "FINAL VERDICT",
      data.verdict || "",
      "",
      "DISCLAIMER",
      data.disclaimer || "",
      "",
      "Generated by CyberShield | Team A-09",
    ].join("\n");
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(buildReport());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Unable to copy report. Please try again.");
    }
  }

  function downloadPDF() {
    const escapeHTML = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]);

    const listHTML = (items) =>
      items.length
        ? items.map((item) => `<li>${escapeHTML(item)}</li>`).join("")
        : "<li>None identified.</li>";

    const reportWindow = window.open("", "_blank");

    if (!reportWindow) {
      alert("Please allow pop-ups to export the PDF report.");
      return;
    }

    reportWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>CyberShield Scam Analysis Report</title>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #172033;
            padding: 40px;
            line-height: 1.6;
          }
          .header {
            border-bottom: 3px solid #2563eb;
            padding-bottom: 18px;
            margin-bottom: 25px;
          }
          h1 { color: #14213d; margin-bottom: 5px; }
          h2 {
            color: #1d4ed8;
            font-size: 17px;
            margin-top: 28px;
          }
          .badge {
            display: inline-block;
            padding: 7px 14px;
            border-radius: 7px;
            background: #fee2e2;
            color: #991b1b;
            font-weight: bold;
          }
          .score {
            font-size: 26px;
            font-weight: bold;
          }
          .message {
            padding: 15px;
            background: #f1f5f9;
            border-radius: 8px;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
          }
          li { margin-bottom: 8px; }
          .disclaimer {
            margin-top: 30px;
            padding: 15px;
            background: #f1f5f9;
            font-size: 12px;
          }
          .footer {
            margin-top: 35px;
            border-top: 1px solid #ddd;
            padding-top: 12px;
            color: #64748b;
            font-size: 12px;
          }
          @media print {
            body { padding: 10px; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>CyberShield</h1>
          <p>AI-Powered Cybersecurity Awareness Platform</p>
          <span class="badge">${escapeHTML(riskLevel)} RISK</span>
          <p class="score">${riskScore}/100</p>
          <small>Indicative Risk Index — not a probability.</small>
        </div>

        <h2>Scam Category</h2>
        <p>${escapeHTML(data.category)}</p>

        <h2>Original Message</h2>
        <div class="message">${escapeHTML(originalMessage)}</div>

        <h2>AI Assessment</h2>
        <p>${escapeHTML(data.explanation)}</p>

        <h2>Suspicious Phrases</h2>
        <ul>${listHTML(phrases)}</ul>

        <h2>Warning Signs</h2>
        <ul>${listHTML(warnings)}</ul>

        <h2>Recommended Actions</h2>
        <ol>${listHTML(actions)}</ol>

        <h2>Final Verdict</h2>
        <p>${escapeHTML(data.verdict)}</p>

        <div class="disclaimer">
          <strong>Disclaimer:</strong>
          ${escapeHTML(data.disclaimer)}
        </div>

        <div class="footer">
          Generated by CyberShield | Team A-09
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    reportWindow.document.close();
  }

  return (
    <motion.div
      className="scam-results"
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      {/* RESULT HEADER */}

      <div className="scam-results-header">
        <div>
          <span className="section-eyebrow">AI ANALYSIS COMPLETE</span>
          <h2>Your security report</h2>
          <p>Review the findings and recommended safety actions.</p>
        </div>

        <div className="scam-result-actions">
          <button onClick={copyReport}>
            {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy"}
          </button>

          <button onClick={downloadPDF}>
            <Download size={16} />
            Export PDF
          </button>
        </div>
      </div>

      {/* RISK OVERVIEW */}

      <div className={`risk-overview risk-${riskClass}`}>
        <div className="risk-gauge">
          <div
            className="risk-gauge-ring"
            style={{
              "--risk-progress": `${riskScore * 3.6}deg`,
            }}
          >
            <div className="risk-gauge-inner">
              <strong>{riskScore}</strong>
              <span>/ 100</span>
            </div>
          </div>

          <span className="risk-gauge-label">
            INDICATIVE RISK INDEX
          </span>
        </div>

        <div className="risk-overview-content">
          <span className="risk-status-label">ASSESSMENT RESULT</span>

          <div className="risk-level-badge">
            <span />
            {riskLevel} RISK
          </div>

          <h3>
            {riskLevel === "CRITICAL"
              ? "Immediate caution required"
              : riskLevel === "HIGH"
              ? "Strong warning signals detected"
              : riskLevel === "MEDIUM"
              ? "Proceed with caution"
              : riskLevel === "LOW"
              ? "Few suspicious indicators detected"
              : "Assessment is uncertain"}
          </h3>

          <p>{data.explanation}</p>

          <div className="risk-score-note">
            <Activity size={14} />
            Category-based AI assessment, not a fraud probability.
          </div>
        </div>
      </div>

      {/* CATEGORY */}

      <div className="scam-category-card">
        <div className="scam-info-icon">
          <Search size={20} />
        </div>

        <div>
          <span>IDENTIFIED SCAM CATEGORY</span>
          <h3>{data.category || "Uncertain"}</h3>
        </div>
      </div>

      {/* SUSPICIOUS PHRASES */}

      <div className="scam-detail-card">
        <div className="scam-card-heading">
          <div className="scam-card-icon warning-icon">
            <AlertTriangle size={19} />
          </div>

          <div>
            <h3>Suspicious phrases</h3>
            <p>Words and statements identified in the message.</p>
          </div>

          <span className="scam-count">{phrases.length}</span>
        </div>

        {phrases.length > 0 ? (
          <div className="suspicious-phrase-list">
            {phrases.map((phrase, index) => (
              <motion.div
                key={`${phrase}-${index}`}
                className="suspicious-phrase"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.07 }}
              >
                <AlertCircle size={15} />
                <span>"{phrase}"</span>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="empty-result">
            No specific suspicious phrases were identified.
          </p>
        )}
      </div>

      {/* WARNING SIGNS */}

      <div className="scam-detail-card">
        <div className="scam-card-heading">
          <div className="scam-card-icon danger-icon">
            <Eye size={19} />
          </div>

          <div>
            <h3>Warning signs</h3>
            <p>Potential manipulation and security indicators.</p>
          </div>

          <span className="scam-count">{warnings.length}</span>
        </div>

        <div className="scam-warning-list">
          {warnings.map((warning, index) => (
            <div className="scam-warning-item" key={index}>
              <AlertTriangle size={16} />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      </div>

      {/* RECOMMENDED ACTIONS */}

      <div className="scam-detail-card">
        <div className="scam-card-heading">
          <div className="scam-card-icon safe-icon">
            <ShieldCheck size={19} />
          </div>

          <div>
            <h3>Recommended actions</h3>
            <p>Steps you should take to stay protected.</p>
          </div>
        </div>

        <div className="scam-action-list">
          {actions.map((action, index) => (
            <motion.div
              className="scam-action-item"
              key={index}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <span className="scam-action-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <p>{action}</p>

              <CheckCircle2 size={17} />
            </motion.div>
          ))}
        </div>
      </div>

      {/* FINAL VERDICT */}

      <div className={`scam-verdict scam-verdict-${riskClass}`}>
        <div className="verdict-icon">
          <ShieldCheck size={22} />
        </div>

        <div>
          <span>CYBERSHIELD FINAL VERDICT</span>
          <p>{data.verdict}</p>
        </div>
      </div>

      {/* DISCLAIMER */}

      <div className="scam-disclaimer">
        <Lock size={15} />
        <p>{data.disclaimer}</p>
      </div>
    </motion.div>
  );
}

// ---------------- HOME PAGE ----------------

function HomePage({ navigate }) {
  const features = [
    {
      icon: <MessageSquareWarning />,
      title: "AI Scam Analyzer",
      description:
        "Analyze suspicious messages and understand potential scam indicators.",
      action: "scam",
      tag: "AI POWERED",
    },
    {
      icon: <LinkIcon />,
      title: "URL Safety Checker",
      description:
        "Inspect suspicious links for common signs of malicious websites.",
      action: "url",
      tag: "LINK SECURITY",
    },
    {
      icon: <Smartphone />,
      title: "Permission Analyzer",
      description:
        "Understand how application permissions may affect your privacy.",
      action: "permissions",
      tag: "APP PRIVACY",
    },
    {
      icon: <MessageSquareWarning />,
      title: "Scam Simulator",
      description:
        "Practice identifying phishing, UPI and social engineering scams.",
      action: "simulator",
      tag: "INTERACTIVE",
    },
    {
      icon: <GraduationCap />,
      title: "Cyber Academy",
      description:
        "Build practical cybersecurity knowledge through learning modules.",
      action: "academy",
      tag: "LEARN",
    },
    {
      icon: <Bot />,
      title: "CyberShield AI Assistant",
      description:
        "Get AI guidance about suspicious activity and digital safety.",
      action: "assistant",
      tag: "GEMINI AI",
    },
  ];

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="hero-badge">
              <span className="status-dot" />
              YOUR DIGITAL SAFETY COMPANION
            </div>

            <h1>
              Think before
              <br />
              you <span>click.</span>
            </h1>

            <p>
              Recognize digital threats. Understand online risks.
              Make smarter decisions with AI-powered cybersecurity
              awareness.
            </p>

            <div className="hero-actions">
              <button
                className="primary-button"
                onClick={() => navigate("scam")}
              >
                Explore Protection <ArrowRight size={17} />
              </button>

              <button
                className="secondary-button"
                onClick={() => navigate("simulator")}
              >
                Try Scam Simulator <Eye size={17} />
              </button>
            </div>

            <div className="hero-trust">
              <ShieldCheck size={17} />
              Awareness first. Safer decisions always.
            </div>
          </motion.div>

          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
          >
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />

            <div className="hero-shield">
              <Shield size={105} strokeWidth={1.2} />
              <CheckCircle2 size={35} className="shield-check" />
            </div>

            <div className="floating-card floating-card-one">
              <ShieldCheck size={17} />
              <span>Digital Awareness</span>
            </div>

            <div className="floating-card floating-card-two">
              <Lock size={17} />
              <span>Privacy Matters</span>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="features-section">
        <div className="section-heading">
          <span className="section-eyebrow">THE CYBERSHIELD ECOSYSTEM</span>
          <h2>One platform. Smarter protection.</h2>
          <p>
            Practical tools designed to help you recognize and understand
            common digital threats.
          </p>
        </div>

        <div className="feature-grid">
          {features.map((feature, index) => (
            <motion.button
              className="feature-card"
              key={feature.title}
              onClick={() => navigate(feature.action)}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
            >
              <div className="feature-card-top">
                <div className="feature-icon">{feature.icon}</div>
                <span>{feature.tag}</span>
              </div>

              <h3>{feature.title}</h3>
              <p>{feature.description}</p>

              <div className="feature-link">
                Explore tool <ArrowRight size={16} />
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      <section className="bottom-cta">
        <div>
          <span className="section-eyebrow">STAY ONE STEP AHEAD</span>
          <h2>Your awareness is your first line of defense.</h2>
          <p>
            Start learning how to recognize suspicious digital activity.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => navigate("assistant")}
        >
          Ask CyberShield AI <ArrowRight size={17} />
        </button>
      </section>
    </>
  );
}

// ---------------- TOOL LAYOUT ----------------

function ToolLayout({ eyebrow, title, description, icon, children }) {
  return (
    <section className="tool-page">
      <div className="tool-page-heading">
        <div className="tool-main-icon">{icon}</div>
        <span className="section-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {children}
    </section>
  );
}

// ---------------- GENERIC RESULT BOX ----------------

function ResultBox({ title, data }) {
  if (!data || typeof data !== "object") return null;

  return (
    <div className="result-box">
      <div className="result-heading">
        <ShieldCheck size={20} />
        <h3>{title}</h3>
      </div>

      {Object.entries(data).map(([key, value]) => {
        const formattedKey = key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());

        const isAnalysis =
          key.toLowerCase() === "analysis" ||
          key.toLowerCase() === "explanation";

        return (
          <div className="result-row" key={key}>
            <strong>{formattedKey}</strong>

            {isAnalysis && typeof value === "string" ? (
              <div className="result-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {value}
                </ReactMarkdown>
              </div>
            ) : typeof value === "string" &&
              /(\*\*|^#{1,6}\s|^\s*[-*]\s)/m.test(value) ? (
              <div className="result-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {value}
                </ReactMarkdown>
              </div>
            ) : (
              <span>
                {typeof value === "object" && value !== null
                  ? JSON.stringify(value, null, 2)
                  : String(value ?? "—")}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------------- ERROR BOX ----------------

function ErrorBox({ message }) {
  return (
    <div className="error-box">
      <AlertTriangle size={18} />
      <span>{message}</span>
    </div>
  );
}

// ---------------- CYBER ACADEMY ----------------

function AcademyPage() {
  const lessons = [
    {
      number: "01",
      title: "Recognizing Phishing",
      description:
        "Learn how fake emails, messages and websites attempt to steal information.",
      points: [
        "Check the sender's identity.",
        "Watch for urgent or threatening language.",
        "Avoid unexpected links and attachments.",
        "Verify requests through official channels.",
      ],
    },
    {
      number: "02",
      title: "UPI and Payment Safety",
      description:
        "Understand common digital payment tricks and how to avoid them.",
      points: [
        "Never share your UPI PIN.",
        "A PIN is required to send money, not receive it.",
        "Verify payment requests before approving.",
        "Do not trust unexpected prize claims.",
      ],
    },
    {
      number: "03",
      title: "Password and Account Security",
      description: "Build stronger account protection habits.",
      points: [
        "Use unique passwords for important accounts.",
        "Enable multi-factor authentication.",
        "Never share OTPs.",
        "Avoid logging in through unknown links.",
      ],
    },
    {
      number: "04",
      title: "Safe App Permissions",
      description:
        "Understand how apps access information on your device.",
      points: [
        "Review permissions before granting access.",
        "Question permissions unrelated to an app's purpose.",
        "Remove unnecessary permissions.",
        "Install apps from trusted sources.",
      ],
    },
  ];

  const [expanded, setExpanded] = useState(0);

  return (
    <ToolLayout
      eyebrow="CYBERSECURITY KNOWLEDGE HUB"
      title="Cyber Academy"
      description="Small lessons. Smarter digital habits. Safer online experiences."
      icon={<GraduationCap size={25} />}
    >
      <div className="academy-container">
        <div className="academy-intro">
          <div>
            <span className="section-eyebrow">YOUR LEARNING PATH</span>
            <h3>Build your cyber awareness</h3>
            <p>
              Explore these short lessons to strengthen your everyday
              online safety habits.
            </p>
          </div>

          <div className="academy-icon">
            <GraduationCap size={35} />
          </div>
        </div>

        <div className="academy-lessons">
          {lessons.map((lesson, index) => (
            <div className="academy-lesson" key={lesson.number}>
              <button
                className="academy-lesson-header"
                onClick={() =>
                  setExpanded(expanded === index ? -1 : index)
                }
              >
                <span className="lesson-number">{lesson.number}</span>

                <span className="lesson-title">
                  <strong>{lesson.title}</strong>
                  <small>{lesson.description}</small>
                </span>

                <ChevronRight
                  className={expanded === index ? "rotated" : ""}
                  size={20}
                />
              </button>

              {expanded === index && (
                <div className="academy-lesson-content">
                  <ul>
                    {lesson.points.map((point, pointIndex) => (
                      <li key={pointIndex}>
                        <CheckCircle2 size={16} />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </ToolLayout>
  );
}

export default App;