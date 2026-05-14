import React, { useState, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

/* ─── Form sub-component ─────────────────────────────────────── */

function LoginForm({ onSubmit, loading, error }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const submit = (e) => {
        e.preventDefault();
        onSubmit(email.trim(), password);
    };

    return (
        <form onSubmit={submit} className="mt-7 space-y-4" data-testid="login-form">
            <label className="block">
                <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">operator email</span>
                <input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email" placeholder="admin@sovereignhive.com.au" className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5" />
            </label>
            <label className="block">
                <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">password</span>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} data-testid="login-password" placeholder="••••••••" className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5" />
            </label>
            {error && (
                <p data-testid="login-error" className="font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2">✗ {error}</p>
            )}
            <button type="submit" disabled={loading} data-testid="login-submit" className="btn-cli w-full notched">
                {loading ? "Authenticating..." : "$ login →"}
            </button>
        </form>
    );
}

/* ─── Footer links ───────────────────────────────────────────── */

function LoginLinks() {
    return (
        <div className="mt-5 flex items-center justify-between font-mono text-xs">
            <Link to="/forgot-password" data-testid="login-forgot-link" className="text-mc-muted hover:text-mc-amber">// forgot password?</Link>
            <Link to="/register" className="text-mc-muted hover:text-mc-green" data-testid="login-register-link">no clearance? deploy →</Link>
        </div>
    );
}

/* ─── Page component ─────────────────────────────────────────── */

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from?.pathname || "/dashboard";
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = useCallback(async (email, password) => {
        setLoading(true);
        setError("");
        const res = await login(email, password);
        setLoading(false);
        if (res.ok) navigate(from, { replace: true });
        else setError(res.error || "Login failed.");
    }, [login, navigate, from]);

    return (
        <div data-testid="login-page" className="scanlines min-h-screen flex items-center justify-center bg-mc-bg px-6">
            <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="relative w-full max-w-md">
                <Link to="/" className="block font-mono text-xs tracking-[0.22em] uppercase text-mc-muted hover:text-mc-green mb-6" data-testid="login-home">← // back to sovereign/hive</Link>
                <div className="terminal p-7 sm:p-9">
                    <p className="section-tag">// AUTHENTICATE</p>
                    <h1 className="mt-2 headline text-3xl text-mc-text">Access the console<span className="mc-cursor" /></h1>
                    <p className="mt-3 text-sm text-mc-muted">JWT + httpOnly cookies. Air-gapped by default.</p>
                    <LoginForm onSubmit={submit} loading={loading} error={error} />
                    <LoginLinks />
                </div>
            </div>
        </div>
    );
}
