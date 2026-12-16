import React, { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./supabase";
import Dashboard from "./Dashboard";
import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import "./Auth.css";

export default function AuthGate() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
            },
          },
        });

        if (error) throw error;

        if (!data.session) {
          setSuccess(
            "Account created! Please confirm your email before logging in."
          );
        } else {
          setSuccess("Account created successfully!");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setIsSignup(!isSignup);
    setShowPassword(false);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-spinner" />
        <p>Securing your workspace...</p>
      </div>
    );
  }

  if (session?.user) {
    return <Dashboard user={session.user} />;
  }

  return (
    <main className="auth-page">
      <div className="auth-background-glow auth-glow-one" />
      <div className="auth-background-glow auth-glow-two" />

      <div className="auth-grid-pattern" />

      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <ShieldCheck size={23} />
          </div>

          <div className="auth-brand-name">
            <span>CyberShield</span>
            <small>DIGITAL SAFETY PLATFORM</small>
          </div>

          <div className="auth-brand-status">
            <span />
            SECURE
          </div>
        </div>

        <div className="auth-heading">
          <div className="auth-heading-badge">
            <Sparkles size={13} />
            YOUR DIGITAL SAFETY SPACE
          </div>

          <h1>
            {isSignup ? (
              <>
                Create your <span>account.</span>
              </>
            ) : (
              <>
                Welcome <span>back.</span>
              </>
            )}
          </h1>

          <p>
            {isSignup
              ? "Start building smarter cybersecurity habits and take control of your digital safety."
              : "Sign in to access your security workspace and stay one step ahead of digital threats."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {isSignup && (
            <div className="auth-field">
              <label>FULL NAME</label>

              <div className="auth-input-wrap">
                <UserRound size={17} />

                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            </div>
          )}

          <div className="auth-field">
            <label>EMAIL ADDRESS</label>

            <div className="auth-input-wrap">
              <Mail size={17} />

              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label>PASSWORD</label>

            <div className="auth-input-wrap">
              <LockKeyhole size={17} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isSignup ? "new-password" : "current-password"}
                required
                minLength={6}
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="auth-message auth-error">
              {error}
            </div>
          )}

          {success && (
            <div className="auth-message auth-success">
              {success}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={submitting}
          >
            <span>
              {submitting
                ? "Please wait..."
                : isSignup
                ? "Create Account"
                : "Access Workspace"}
            </span>

            {!submitting && <ArrowRight size={18} />}
          </button>
        </form>

        <div className="auth-switch">
          <span>
            {isSignup
              ? "Already have an account?"
              : "New to CyberShield?"}
          </span>

          <button type="button" onClick={switchMode}>
            {isSignup ? "Log In" : "Create Account"}
          </button>
        </div>

        <div className="auth-security">
          <ShieldCheck size={16} />

          <span>Your digital safety starts here.</span>

          <span className="auth-security-dot">•</span>

          <span>Secure access</span>
        </div>

        <p className="auth-disclaimer">
          CyberShield is an educational cybersecurity awareness platform.
        </p>
      </div>

      <div className="auth-bottom-note">
        <span>CYBERSHIELD</span>
        <span>·</span>
        <span>STAY AWARE. STAY SECURE.</span>
      </div>
    </main>
  );
}