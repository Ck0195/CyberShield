import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  Clock,
  FileSearch,
  LayoutDashboard,
  History,
  LogOut,
  ArrowUpRight,
  ArrowRight,
  RefreshCw,
  Landmark,
  BriefcaseBusiness,
  Trash2,
  Smartphone,
  Link,
  GraduationCap,
  Bot,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  LockKeyhole,
  Search,
  ShieldAlert,
  Zap,
} from "lucide-react";

import { supabase } from "./supabase";
import { motion } from "framer-motion";
import App from "./App";
import "./Dashboard.css";

const tools = [
  {
    id: "analyzer",
    number: "01",
    icon: FileSearch,
    title: "Scam Analyzer",
    description: "Inspect suspicious messages and identify possible scam indicators.",
    tag: "MESSAGE INTELLIGENCE",
  },
  {
    id: "url",
    number: "02",
    icon: Link,
    title: "URL Checker",
    description: "Check suspicious links before opening or sharing them.",
    tag: "LINK VERIFICATION",
  },
  {
    id: "simulator",
    number: "03",
    icon: ShieldAlert,
    title: "Scam Simulator",
    description: "Experience realistic scam scenarios and learn how to respond.",
    tag: "INTERACTIVE LEARNING",
  },
  {
    id: "academy",
    number: "04",
    icon: GraduationCap,
    title: "Cyber Academy",
    description: "Learn practical cybersecurity concepts through short lessons.",
    tag: "SECURITY EDUCATION",
  },
  {
    id: "assistant",
    number: "05",
    icon: Bot,
    title: "AI Assistant",
    description: "Get guidance when you are unsure about a suspicious situation.",
    tag: "AI-POWERED SUPPORT",
  },
];

const threats = [
  {
    icon: Landmark,
    title: "Banking Scams",
    text: "Fake bank alerts, KYC updates and messages designed to steal banking details.",
  },
  {
    icon: Smartphone,
    title: "UPI Fraud",
    text: "Fraudulent payment requests, fake QR codes and tricks involving UPI PINs.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Fake Job Offers",
    text: "Fraudulent recruitment messages, fake internships and registration fee scams.",
  },
  {
    icon: AlertTriangle,
    title: "Phishing Attacks",
    text: "Deceptive links and websites that imitate trusted platforms to steal information.",
  },
];

const safetyTips = [
  "Never share your OTP, UPI PIN or banking password with anyone.",
  "Verify job offers through the company's official website.",
  "Avoid paying registration or interview fees for job opportunities.",
  "Check website addresses carefully before entering personal details.",
  "Do not open unexpected links received through messages.",
  "Contact your bank immediately if you notice suspicious transactions.",
];

export default function Dashboard({ user }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [expandedTip, setExpandedTip] = useState(-1);

  const loadDashboard = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const { data: historyData, error } = await supabase
        .from("analysis_history")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      setProfile(profileData);
      setHistory(historyData || []);
    } catch (error) {
      console.error("Dashboard loading error:", error.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();

    const handleHistoryUpdate = () => loadDashboard();

    window.addEventListener(
      "cybershield-history-updated",
      handleHistoryUpdate
    );

    const channel = user
      ? supabase
          .channel("analysis-history-changes")
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "analysis_history",
              filter: `user_id=eq.${user.id}`,
            },
            () => loadDashboard()
          )
          .subscribe()
      : null;

    return () => {
      window.removeEventListener(
        "cybershield-history-updated",
        handleHistoryUpdate
      );

      if (channel) supabase.removeChannel(channel);
    };
  }, [user, loadDashboard]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const deleteAnalysis = async (id) => {
    if (!window.confirm("Are you sure you want to delete this analysis?")) {
      return;
    }

    const { error } = await supabase
      .from("analysis_history")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      window.alert("Unable to delete analysis: " + error.message);
      return;
    }

    setHistory((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  const name =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";

  const bankingCount = history.filter((item) =>
    `${item.analysis_type || ""} ${item.input_text || ""}`
      .toLowerCase()
      .match(/bank|upi|payment|financial/)
  ).length;

  const employmentCount = history.filter((item) =>
    `${item.analysis_type || ""} ${item.input_text || ""}`
      .toLowerCase()
      .match(/job|employment|intern|recruit|career/)
  ).length;

  const openTools = () => {
    setActiveTab("tools");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openHistory = () => {
    setActiveTab("history");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <div className="dashboard-brand-icon">
            <ShieldCheck size={23} />
          </div>
          <span>CyberShield</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <button
          className={`sidebar-link ${
            activeTab === "dashboard" ? "active" : ""
          }`}
          onClick={() => setActiveTab("dashboard")}
        >
          <LayoutDashboard size={18} />
          Dashboard
        </button>

        <button
          className={`sidebar-link ${
            activeTab === "history" ? "active" : ""
          }`}
          onClick={openHistory}
        >
          <History size={18} />
          Analysis History
        </button>

        <button
          className={`sidebar-link ${
            activeTab === "tools" ? "active" : ""
          }`}
          onClick={openTools}
        >
          <ShieldCheck size={18} />
          CyberShield Tools
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="user-details">
              <strong>{name}</strong>
              <span>{user?.email}</span>
            </div>
          </div>

          <button className="sidebar-logout" onClick={signOut}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <span className="dashboard-breadcrumb">
              CYBERSHIELD / WORKSPACE
            </span>

            <h2>
              {activeTab === "dashboard"
                ? "Security Overview"
                : activeTab === "history"
                ? "Analysis History"
                : "CyberShield Tools"}
            </h2>
          </div>

          <button
            className="refresh-button"
            onClick={loadDashboard}
            title="Refresh dashboard"
          >
            <RefreshCw size={17} />
          </button>
        </header>

        {/* DASHBOARD OVERVIEW */}
        {activeTab === "dashboard" && (
          <motion.section
            className="dashboard-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* 01 - HERO / INTRODUCTION */}
            <section className="overview-hero">
              <div className="overview-hero-content">
                <span className="overview-eyebrow">
                  <span className="overview-live-dot" />
                  YOUR DIGITAL SAFETY COMPANION
                </span>

                <h1>
                  Think before you trust.
                  <br />
                  <span>Stay one step ahead.</span>
                </h1>

                <p>
                  Welcome back, {name}. CyberShield helps you identify
                  digital scams, verify suspicious messages and build
                  safer online habits.
                </p>

                <div className="overview-hero-actions">
                  <button
                    className="overview-primary-button"
                    onClick={openTools}
                  >
                    Explore security tools <ArrowRight size={17} />
                  </button>

                  <button
                    className="overview-secondary-button"
                    onClick={openHistory}
                  >
                    View activity <ArrowUpRight size={16} />
                  </button>
                </div>

                <div className="overview-hero-foot">
                  <span><CheckCircle2 size={15} /> Scam awareness</span>
                  <span><CheckCircle2 size={15} /> Link verification</span>
                  <span><CheckCircle2 size={15} /> Security education</span>
                </div>
              </div>

              <div className="overview-hero-visual">
                <div className="overview-orbit orbit-one" />
                <div className="overview-orbit orbit-two" />

                <div className="overview-shield">
                  <ShieldCheck size={104} strokeWidth={1.25} />
                </div>

                <div className="overview-floating-card floating-top">
                  <span className="floating-icon">
                    <LockKeyhole size={17} />
                  </span>
                  <div>
                    <strong>Stay protected</strong>
                    <small>Think. Verify. Act.</small>
                  </div>
                </div>

                <div className="overview-floating-card floating-bottom">
                  <span className="floating-icon">
                    <Zap size={17} />
                  </span>
                  <div>
                    <strong>Smart awareness</strong>
                    <small>Make safer decisions</small>
                  </div>
                </div>
              </div>
            </section>

            {/* ACTIVITY SUMMARY */}
            <div className="overview-stats">
              <article className="overview-stat">
                <div className="overview-stat-icon">
                  <FileSearch size={21} />
                </div>
                <div>
                  <span>Total Analyses</span>
                  <strong>{history.length}</strong>
                  <small>Saved to your account</small>
                </div>
              </article>

              <article className="overview-stat">
                <div className="overview-stat-icon banking">
                  <Landmark size={21} />
                </div>
                <div>
                  <span>Banking & Financial</span>
                  <strong>{bankingCount}</strong>
                  <small>Related saved activity</small>
                </div>
              </article>

              <article className="overview-stat">
                <div className="overview-stat-icon employment">
                  <BriefcaseBusiness size={21} />
                </div>
                <div>
                  <span>Employment & Recruitment</span>
                  <strong>{employmentCount}</strong>
                  <small>Related saved activity</small>
                </div>
              </article>
            </div>

            {/* 02 - THE PROBLEM */}
            <section className="overview-section">
              <div className="overview-section-heading">
                <div>
                  <span className="overview-section-label">02 / THE PROBLEM</span>
                  <h2>Digital threats are getting harder to spot.</h2>
                  <p>
                    A convincing message or familiar-looking link can
                    hide a serious threat.
                  </p>
                </div>
              </div>

              <div className="overview-threat-grid">
                {threats.map((threat, index) => {
                  const Icon = threat.icon;

                  return (
                    <motion.article
                      className="overview-threat-card"
                      key={threat.title}
                      whileHover={{ y: -6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="overview-card-top">
                        <span>0{index + 1}</span>
                        <Icon size={23} />
                      </div>
                      <h3>{threat.title}</h3>
                      <p>{threat.text}</p>
                      <div className="overview-card-line" />
                    </motion.article>
                  );
                })}
              </div>
            </section>

            {/* 03 - OUR SOLUTIONS */}
            <section className="overview-section">
              <div className="overview-section-heading">
                <div>
                  <span className="overview-section-label">03 / OUR SOLUTIONS</span>
                  <h2>Awareness backed by practical tools.</h2>
                  <p>
                    CyberShield combines analysis, verification and
                    interactive learning in one place.
                  </p>
                </div>
              </div>

              <div className="overview-solution-grid">
                <article className="overview-solution-card">
                  <Search size={23} />
                  <h3>Identify suspicious activity</h3>
                  <p>Understand warning signs in messages and online content.</p>
                </article>

                <article className="overview-solution-card">
                  <LockKeyhole size={23} />
                  <h3>Verify before clicking</h3>
                  <p>Check suspicious URLs before trusting unfamiliar websites.</p>
                </article>

                <article className="overview-solution-card">
                  <ShieldAlert size={23} />
                  <h3>Learn through simulation</h3>
                  <p>Practice recognising common digital scam situations.</p>
                </article>

                <article className="overview-solution-card">
                  <Bot size={23} />
                  <h3>Get AI-powered guidance</h3>
                  <p>Explore security questions and understand possible risks.</p>
                </article>
              </div>
            </section>

            {/* 04 - EXPLORE OUR TOOLS */}
            <section className="overview-section">
              <div className="overview-section-heading">
                <div>
                  <span className="overview-section-label">04 / EXPLORE OUR TOOLS</span>
                  <h2>Your security toolkit.</h2>
                  <p>
                    Explore the features available inside CyberShield.
                  </p>
                </div>

                <button
                  className="overview-text-button"
                  onClick={openTools}
                >
                  Open workspace <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="overview-tools-grid">
                {tools.map((tool) => {
                  const Icon = tool.icon;

                  return (
                    <motion.button
                      type="button"
                      className="overview-tool-card"
                      key={tool.id}
                      onClick={openTools}
                      whileHover={{ y: -5 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="overview-tool-top">
                        <div className="overview-tool-icon">
                          <Icon size={23} />
                        </div>
                        <span>{tool.number}</span>
                      </div>

                      <small>{tool.tag}</small>
                      <h3>{tool.title}</h3>
                      <p>{tool.description}</p>

                      <div className="overview-tool-link">
                        Explore tool <ArrowUpRight size={16} />
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* 05 - HOW IT WORKS */}
            <section className="overview-section">
              <div className="overview-section-heading">
                <div>
                  <span className="overview-section-label">05 / HOW IT WORKS</span>
                  <h2>Protection in four simple steps.</h2>
                  <p>
                    A straightforward process to help you make informed decisions.
                  </p>
                </div>
              </div>

              <div className="overview-steps">
                <article className="overview-step">
                  <span>01</span>
                  <Search size={22} />
                  <h3>Identify</h3>
                  <p>Notice a suspicious message, link or opportunity.</p>
                </article>

                <article className="overview-step">
                  <span>02</span>
                  <FileSearch size={22} />
                  <h3>Analyze</h3>
                  <p>Use CyberShield tools to examine possible warning signs.</p>
                </article>

                <article className="overview-step">
                  <span>03</span>
                  <CheckCircle2 size={22} />
                  <h3>Understand</h3>
                  <p>Review the results and learn why something may be risky.</p>
                </article>

                <article className="overview-step">
                  <span>04</span>
                  <ShieldCheck size={22} />
                  <h3>Act safely</h3>
                  <p>Verify through trusted channels before taking action.</p>
                </article>
              </div>
            </section>

            {/* 06 - PROTECTION FOCUS */}
            <section className="overview-section">
              <div className="overview-section-heading">
                <div>
                  <span className="overview-section-label">06 / OUR PROTECTION FOCUS</span>
                  <h2>Focused on two important areas.</h2>
                  <p>
                    CyberShield places special attention on common financial
                    and recruitment-related threats.
                  </p>
                </div>
              </div>

              <div className="overview-focus-grid">
                <article className="overview-focus-card banking-focus">
                  <div className="overview-focus-icon">
                    <Landmark size={27} />
                  </div>
                  <span>PROTECTION AREA 01</span>
                  <h3>Banking & Financial Security</h3>
                  <p>
                    Build awareness of UPI fraud, fake bank alerts,
                    payment requests, OTP theft and financial deception.
                  </p>
                  <div className="overview-focus-tags">
                    <span>UPI fraud</span>
                    <span>OTP theft</span>
                    <span>Fake alerts</span>
                  </div>
                </article>

                <article className="overview-focus-card employment-focus">
                  <div className="overview-focus-icon">
                    <BriefcaseBusiness size={27} />
                  </div>
                  <span>PROTECTION AREA 02</span>
                  <h3>Employment & Recruitment Security</h3>
                  <p>
                    Recognise fake job offers, fraudulent internships,
                    recruitment fees and misleading work-from-home opportunities.
                  </p>
                  <div className="overview-focus-tags">
                    <span>Fake jobs</span>
                    <span>Internship scams</span>
                    <span>Fee fraud</span>
                  </div>
                </article>
              </div>
            </section>

            {/* 07 - SECURITY AWARENESS */}
            <section className="overview-section">
              <div className="overview-section-heading">
                <div>
                  <span className="overview-section-label">07 / SECURITY AWARENESS</span>
                  <h2>Small habits. Stronger protection.</h2>
                  <p>
                    Keep these practical safety reminders in mind every day.
                  </p>
                </div>
              </div>

              <div className="overview-awareness">
                <div className="overview-awareness-intro">
                  <div className="overview-awareness-art">
                    <ShieldCheck size={62} strokeWidth={1.3} />
                  </div>
                  <h3>Pause before you respond.</h3>
                  <p>
                    Scammers often create urgency. Take a moment to verify
                    the information before sharing details or making payments.
                  </p>
                  <button onClick={openTools}>
                    Build your awareness <ArrowRight size={16} />
                  </button>
                </div>

                <div className="overview-checklist">
                  {safetyTips.map((tip, index) => (
                    <button
                      className={`overview-tip ${
                        expandedTip === index ? "expanded" : ""
                      }`}
                      key={index}
                      onClick={() =>
                        setExpandedTip(
                          expandedTip === index ? -1 : index
                        )
                      }
                    >
                      <span className="overview-tip-number">
                        0{index + 1}
                      </span>

                      <span className="overview-tip-text">
                        {tip}
                      </span>

                      <CheckCircle2 size={18} />
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* 08 - EMERGENCY HELP */}
            <section className="overview-emergency">
              <div className="overview-emergency-icon">
                <ShieldAlert size={30} />
              </div>

              <div className="overview-emergency-content">
                <span>08 / EMERGENCY HELP</span>
                <h2>Think you've been scammed?</h2>
                <p>
                  If you have experienced a cyber financial fraud in India,
                  report it immediately. Quick action can help limit further loss.
                </p>

                <div className="overview-emergency-actions">
                  <a href="tel:1930" className="overview-helpline">
                    <Smartphone size={18} />
                    Call 1930
                  </a>

                  <a
                    href="https://cybercrime.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="overview-portal"
                  >
                    Report cybercrime <ExternalLink size={16} />
                  </a>
                </div>
              </div>

              <div className="overview-emergency-number">
                <small>NATIONAL CYBER FRAUD HELPLINE</small>
                <strong>1930</strong>
                <span>India</span>
              </div>
            </section>

            {/* RECENT ACTIVITY */}
            <section className="overview-recent">
              <div className="overview-section-heading">
                <div>
                  <span className="overview-section-label">YOUR WORKSPACE</span>
                  <h2>Recent activity</h2>
                  <p>Your latest saved CyberShield analyses.</p>
                </div>

                <button
                  className="overview-text-button"
                  onClick={openHistory}
                >
                  View all <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="activity-card">
                {loading ? (
                  <div className="dashboard-empty">
                    Loading your activity...
                  </div>
                ) : history.length === 0 ? (
                  <div className="dashboard-empty">
                    <Clock size={30} />
                    <h3>No activity yet</h3>
                    <p>
                      Your completed analyses will appear here.
                    </p>
                    <button
                      onClick={openTools}
                      className="primary-dashboard-button"
                    >
                      Explore CyberShield
                    </button>
                  </div>
                ) : (
                  history.slice(0, 5).map((item) => (
                    <div className="activity-row" key={item.id}>
                      <div className="activity-icon">
                        <ShieldCheck size={19} />
                      </div>

                      <div className="activity-info">
                        <strong>
                          {item.analysis_type || "Security analysis"}
                        </strong>
                        <span>
                          {item.input_text || "Analysis completed"}
                        </span>
                      </div>

                      <time>
                        {new Date(item.created_at).toLocaleDateString()}
                      </time>
                    </div>
                  ))
                )}
              </div>
            </section>
          </motion.section>
        )}

        {/* ANALYSIS HISTORY */}
        {activeTab === "history" && (
          <section className="dashboard-content">
            <div className="history-intro">
              <h1>Your Analysis History</h1>
              <p>
                Review your previously recorded banking and employment
                security analyses.
              </p>
            </div>

            <div className="activity-card history-card">
              {loading ? (
                <div className="dashboard-empty">
                  Loading history...
                </div>
              ) : history.length === 0 ? (
                <div className="dashboard-empty">
                  <History size={32} />
                  <h3>No analysis history</h3>
                  <p>Your completed analyses will appear here.</p>
                  <button
                    onClick={openTools}
                    className="primary-dashboard-button"
                  >
                    Explore CyberShield
                  </button>
                </div>
              ) : (
                history.map((item) => (
                  <div className="activity-row" key={item.id}>
                    <div className="activity-icon">
                      <FileSearch size={19} />
                    </div>

                    <div className="activity-info">
                      <strong>
                        {item.analysis_type || "Security analysis"}
                      </strong>
                      <span>
                        {item.input_text || "Analysis completed"}
                      </span>
                    </div>

                    <time>
                      {new Date(item.created_at).toLocaleString()}
                    </time>

                    <button
                      className="history-delete-button"
                      onClick={() => deleteAnalysis(item.id)}
                      title="Delete analysis"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* EXISTING CYBERSHIELD TOOLS */}
        {activeTab === "tools" && (
          <section className="dashboard-tools">
            <App />
          </section>
        )}
      </main>
    </div>
  );
}