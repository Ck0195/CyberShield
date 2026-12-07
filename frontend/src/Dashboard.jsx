import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  Activity,
  Clock,
  FileSearch,
  LayoutDashboard,
  History,
  LogOut,
  ArrowUpRight,
  RefreshCw,
  Shield,
  Trash2,
} from "lucide-react";

import { supabase } from "./supabase";
import { motion } from "framer-motion";
import App from "./App";
import "./Dashboard.css";

export default function Dashboard({ user }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;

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

    const handleHistoryUpdate = () => {
      loadDashboard();
    };

    window.addEventListener(
      "cybershield-history-updated",
      handleHistoryUpdate
    );

    const channel = supabase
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
      .subscribe();

    return () => {
      window.removeEventListener(
        "cybershield-history-updated",
        handleHistoryUpdate
      );

      supabase.removeChannel(channel);
    };
  }, [user, loadDashboard]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const deleteAnalysis = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this analysis?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("analysis_history")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      alert("Unable to delete analysis: " + error.message);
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

  const score = Math.min(100, 60 + history.length * 2);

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
          className={`sidebar-link ${activeTab === "dashboard" ? "active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
        >
          <LayoutDashboard size={18} />
          Dashboard
        </button>

        <button
          className={`sidebar-link ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          <History size={18} />
          Analysis History
        </button>

        <button
          className={`sidebar-link ${activeTab === "tools" ? "active" : ""}`}
          onClick={() => setActiveTab("tools")}
        >
          <Shield size={18} />
          Security Tools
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
                : "Security Tools"}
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
            <div className="dashboard-welcome">
              <div>
                <span className="dashboard-eyebrow">
                  YOUR SECURITY WORKSPACE
                </span>

                <h1>
                  Welcome back, <span>{name}</span>.
                </h1>

                <p>
                  Stay aware. Stay informed. Stay protected.
                </p>
              </div>

              <div className="welcome-shield">
                <ShieldCheck size={75} strokeWidth={1.2} />
              </div>
            </div>

            <div className="dashboard-stats">
              <div className="stat-card">
                <div className="stat-icon blue">
                  <FileSearch size={21} />
                </div>
                <span>Total Analyses</span>
                <h2>{history.length}</h2>
                <small>Recorded analyses</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">
                  <ShieldCheck size={21} />
                </div>
                <span>Awareness Score</span>
                <h2>
                  {score}<small>/100</small>
                </h2>
                <small>Demo engagement score</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon purple">
                  <Activity size={21} />
                </div>
                <span>Recent Activity</span>
                <h2>{Math.min(history.length, 5)}</h2>
                <small>Latest recorded activities</small>
              </div>
            </div>

            <div className="dashboard-section-heading">
              <div>
                <h2>Recent Activity</h2>
                <p>Your latest cybersecurity analyses.</p>
              </div>

              <button
                onClick={() => setActiveTab("history")}
                className="view-all-button"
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
                    Start using CyberShield tools to build your activity
                    history.
                  </p>
                  <button
                    onClick={() => setActiveTab("tools")}
                    className="primary-dashboard-button"
                  >
                    Explore Security Tools
                  </button>
                </div>
              ) : (
                history.slice(0, 5).map((item) => (
                  <div className="activity-row" key={item.id}>
                    <div className="activity-icon">
                      <ShieldCheck size={19} />
                    </div>

                    <div className="activity-info">
                      <strong>{item.analysis_type}</strong>
                      <span>{item.input_text || "Analysis completed"}</span>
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

        {activeTab === "history" && (
          <section className="dashboard-content">
            <div className="history-intro">
              <h1>Your Analysis History</h1>
              <p>Review your previously recorded security analyses.</p>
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
                      <strong>{item.analysis_type}</strong>
                      <span>{item.input_text || "Analysis completed"}</span>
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

        {activeTab === "tools" && (
          <section className="dashboard-tools">
            <App />
          </section>
        )}
      </main>
    </div>
  );
}