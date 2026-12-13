import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  Clock,
  FileSearch,
  LayoutDashboard,
  History,
  LogOut,
  ArrowUpRight,
  RefreshCw,
  Landmark,
  BriefcaseBusiness,
  Trash2,
  Smartphone,
  LockKeyhole,
  Lightbulb,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";
import { supabase } from "./supabase";
import { motion } from "framer-motion";
import App from "./App";
import "./Dashboard.css";

const awarenessCards = [
  {
    category: "BANKING SECURITY",
    title: "Your OTP is yours. Never share it.",
    description:
      "Scammers impersonate bank officials and create urgency to steal OTPs, PINs and account details.",
    image:
      "https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1000&q=85",
    icon: LockKeyhole,
    tips: [
      "Banks never ask you to reveal your OTP.",
      "Never install remote-access apps suggested by callers.",
      "Contact your bank through its official channels.",
    ],
  },
  {
    category: "UPI & PAYMENT SAFETY",
    title: "You don't need a PIN to receive money.",
    description:
      "Fake collect requests and QR codes can trick you into authorising payments to fraudsters.",
    image:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=85",
    icon: Smartphone,
    tips: [
      "Your UPI PIN authorises money leaving your account.",
      "Check the recipient and amount before approving.",
      "Never scan an unknown QR code to receive money.",
    ],
  },
  {
    category: "JOB & INTERNSHIP SAFETY",
    title: "A genuine job shouldn't demand a fee.",
    description:
      "Fake recruiters promise instant selection and attractive salaries to collect registration or training fees.",
    image:
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=85",
    icon: BriefcaseBusiness,
    tips: [
      "Verify recruiters through the company's official website.",
      "Be suspicious of upfront registration fees.",
      "Don't share sensitive documents with unverified contacts.",
    ],
  },
];

const safetyChecklist = [
  "Verify the sender before clicking a link.",
  "Never share OTPs, passwords or UPI PINs.",
  "Check website addresses carefully.",
  "Verify job offers through official company channels.",
  "Avoid upfront fees for job opportunities.",
  "Report suspicious financial activity immediately.",
];

export default function Dashboard({ user }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [expandedTip, setExpandedTip] = useState(null);
  const [checkedTips, setCheckedTips] = useState([]);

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

  const toggleChecklist = (index) => {
    setCheckedTips((previous) =>
      previous.includes(index)
        ? previous.filter((item) => item !== index)
        : [...previous, index]
    );
  };

  const openTools = () => setActiveTab("tools");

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
          onClick={() => setActiveTab("history")}
        >
          <History size={18} />
          Analysis History
        </button>

        <button
          className={`sidebar-link ${
            activeTab === "tools" ? "active" : ""
          }`}
          onClick={() => setActiveTab("tools")}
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
                ? "Overview"
                : activeTab === "history"
                ? "Analysis History"
                : "Banking & Employment Security"}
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

        {activeTab === "dashboard" && (
          <motion.section
            className="dashboard-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* AWARENESS FIRST */}

            <div className="awareness-hero">
              <div className="awareness-hero-content">
                <span className="dashboard-eyebrow">
                  CYBERSHIELD DAILY AWARENESS
                </span>

                <h1>
                  Think before you <span>trust.</span>
                </h1>

                <p>
                  Scams are evolving. Your awareness should too.
                  Learn to recognise the warning signs before they
                  become costly mistakes.
                </p>

                <div className="awareness-hero-tag">
                  <ShieldCheck size={15} />
                  Awareness is your first line of defence
                </div>
              </div>

              <div className="awareness-hero-art">
                <div className="awareness-hero-orbit"></div>
                <ShieldCheck size={95} strokeWidth={1.1} />
              </div>
            </div>

            <div className="awareness-heading">
              <div>
                <span className="section-kicker">
                  KNOW THE WARNING SIGNS
                </span>
                <h2>Scams you should recognise.</h2>
                <p>
                  Three important areas of everyday digital safety.
                </p>
              </div>

              <div className="awareness-heading-icon">
                <Lightbulb size={24} />
              </div>
            </div>

            <div className="awareness-grid">
              {awarenessCards.map((card, index) => {
                const Icon = card.icon;

                return (
                  <motion.article
                    className="awareness-card"
                    key={card.title}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="awareness-image-wrap">
                      <img
                        src={card.image}
                        alt={card.category}
                        loading="eager"
                      />

                      <span className="awareness-image-label">
                        <Icon size={14} />
                        {card.category}
                      </span>
                    </div>

                    <div className="awareness-card-body">
                      <h3>{card.title}</h3>
                      <p>{card.description}</p>

                      <button
                        className="awareness-read-button"
                        onClick={() =>
                          setExpandedTip(
                            expandedTip === index ? null : index
                          )
                        }
                      >
                        {expandedTip === index
                          ? "Hide safety tips"
                          : "Learn safety tips"}

                        <ArrowRight
                          size={16}
                          className={
                            expandedTip === index ? "arrow-turned" : ""
                          }
                        />
                      </button>

                      {expandedTip === index && (
                        <motion.div
                          className="awareness-expanded"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                        >
                          {card.tips.map((tip) => (
                            <div className="awareness-tip" key={tip}>
                              <CheckCircle2 size={15} />
                              <span>{tip}</span>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {/* WELCOME */}

            <div className="dashboard-welcome">
              <div>
                <span className="dashboard-eyebrow">
                  YOUR DIGITAL SAFETY WORKSPACE
                </span>

                <h1>
                  Welcome back, <span>{name}</span>.
                </h1>

                <p>
                  Understand the warning signs. Verify before you trust.
                  Stay protected.
                </p>

                <button className="welcome-action" onClick={openTools}>
                  Explore security tools
                  <ArrowRight size={16} />
                </button>
              </div>

              <div className="welcome-shield">
                <ShieldCheck size={75} strokeWidth={1.2} />
              </div>
            </div>

            {/* STATISTICS */}

            <div className="dashboard-stats">
              <div className="stat-card">
                <div className="stat-icon blue">
                  <FileSearch size={21} />
                </div>
                <span>Total Analyses</span>
                <h2>{history.length}</h2>
                <small>Analyses saved to your account</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">
                  <Landmark size={21} />
                </div>
                <span>Banking & Financial</span>
                <h2>{bankingCount}</h2>
                <small>Related saved activity</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon purple">
                  <BriefcaseBusiness size={21} />
                </div>
                <span>Employment & Recruitment</span>
                <h2>{employmentCount}</h2>
                <small>Related saved activity</small>
              </div>
            </div>

            {/* SECURITY DOMAINS */}

            <div className="dashboard-section-heading">
              <div>
                <span className="section-kicker">
                  OUR PROTECTION FOCUS
                </span>
                <h2>Two critical areas. One safer you.</h2>
                <p>
                  CyberShield focuses on scams people encounter in
                  everyday life.
                </p>
              </div>
            </div>

            <div className="dashboard-domain-grid">
              <article className="dashboard-domain-card">
                <div className="domain-card-icon">
                  <Landmark size={22} />
                </div>

                <div>
                  <span>DOMAIN 01</span>
                  <h3>Banking & Financial Security</h3>
                  <p>
                    Recognise UPI fraud, fake bank alerts, OTP theft
                    and payment scams.
                  </p>

                  <button onClick={openTools}>
                    Analyse suspicious messages
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>

              <article className="dashboard-domain-card">
                <div className="domain-card-icon employment">
                  <BriefcaseBusiness size={22} />
                </div>

                <div>
                  <span>DOMAIN 02</span>
                  <h3>Employment & Recruitment Security</h3>
                  <p>
                    Identify fake internships, job offers,
                    recruitment messages and fee fraud.
                  </p>

                  <button onClick={openTools}>
                    Verify suspicious offers
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>
            </div>

            {/* CHECKLIST */}

            <div className="checklist-section">
              <div className="checklist-header">
                <div>
                  <span className="section-kicker">
                    YOUR DAILY SECURITY HABITS
                  </span>

                  <h2>The 6-point safety check.</h2>

                  <p>
                    Build safer habits with these simple actions.
                  </p>
                </div>

                <div className="checklist-progress">
                  <strong>{checkedTips.length}/6</strong>
                  <span>completed</span>
                </div>
              </div>

              <div className="checklist-progress-track">
                <div
                  style={{
                    width: `${(checkedTips.length / 6) * 100}%`,
                  }}
                />
              </div>

              <div className="checklist-items">
                {safetyChecklist.map((tip, index) => (
                  <button
                    key={tip}
                    className={`checklist-item ${
                      checkedTips.includes(index) ? "checked" : ""
                    }`}
                    onClick={() => toggleChecklist(index)}
                  >
                    <span className="checklist-checkbox">
                      {checkedTips.includes(index) && (
                        <CheckCircle2 size={17} />
                      )}
                    </span>
                    <span>{tip}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* EMERGENCY INFORMATION */}

            <div className="emergency-banner">
              <div className="emergency-icon">
                <ShieldAlert size={26} />
              </div>

              <div>
                <span>INDIA / CYBER FRAUD RESPONSE</span>
                <h3>Suspect financial cyber fraud?</h3>
                <p>
                  Report financial cyber fraud through helpline 1930
                  or the National Cyber Crime Reporting Portal.
                </p>
              </div>

              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noreferrer"
              >
                Report fraud
                <ExternalLink size={15} />
              </a>
            </div>

            {/* RECENT ACTIVITY */}

            <div className="dashboard-section-heading recent-heading">
              <div>
                <span className="section-kicker">YOUR WORKSPACE</span>
                <h2>Recent Activity</h2>
                <p>Your latest CyberShield analyses.</p>
              </div>

              <button
                onClick={() => setActiveTab("history")}
                className="view-all-button"
              >
                View all
                <ArrowUpRight size={16} />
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
                    Your completed banking and employment security
                    analyses will appear here.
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
          </motion.section>
        )}

        {/* HISTORY */}

        {activeTab === "history" && (
          <section className="dashboard-content">
            <div className="history-intro">
              <span className="section-kicker">
                YOUR SECURITY RECORD
              </span>

              <h1>Your Analysis History</h1>

              <p>
                Review your previously recorded banking and
                employment security analyses.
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

        {/* TOOLS */}

        {activeTab === "tools" && (
          <section className="dashboard-tools">
            <App />
          </section>
        )}
      </main>
    </div>
  );
}