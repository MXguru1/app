import React, { useState } from "react";
import { Link } from "react-router-dom";
import api, { formatApiErrorDetail } from "../lib/api";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [state, setState] = useState({ loading: false, sent: false, error: "" });

    const submit = async (e) => {
        e.preventDefault();
        setState({ loading: true, sent: false, error: "" });
        try {
            await api.post("/auth/forgot-password", { email: email.trim() });
            setState({ loading: false, sent: true, error: "" });
        } catch (err) {
            setState({
                loading: false,
                sent: false,
                error: formatApiErrorDetail(err.response?.data?.detail) || err.message,
            });
        }
    };

    return (
        <div
            data-testid="forgot-password-page"
            className="scanlines min-h-screen flex items-center justify-center bg-mc-bg px-6"
        >
            <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="relative w-full max-w-md">
                <Link
                    to="/login"
                    className="block font-mono text-xs tracking-[0.22em] uppercase text-mc-muted hover:text-mc-green mb-6"
                    data-testid="forgot-back"
                >
                    ← // back to sign in
                </Link>
                <div className="terminal p-7 sm:p-9">
                    <p className="section-tag">// RECOVERY</p>
                    <h1 className="mt-2 headline text-3xl text-mc-text">
                        Reset access
                        <span className="mc-cursor" />
                    </h1>
                    <p className="mt-3 text-sm text-mc-muted">
                        We'll email a one-time reset link valid for 60 minutes.
                    </p>

                    {!state.sent ? (
                        <form
                            onSubmit={submit}
                            data-testid="forgot-form"
                            className="mt-7 space-y-4"
                        >
                            <label className="block">
                                <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                                    email
                                </span>
                                <input
                                    type="email"
                                    required
                                    autoFocus
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    data-testid="forgot-email"
                                    placeholder="operator@yourdomain.com"
                                    className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5"
                                />
                            </label>
                            {state.error && (
                                <p
                                    data-testid="forgot-error"
                                    className="font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2"
                                >
                                    ✗ {state.error}
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={state.loading}
                                data-testid="forgot-submit"
                                className="btn-cli amber w-full notched"
                            >
                                {state.loading ? "Sending..." : "$ send_reset_link →"}
                            </button>
                        </form>
                    ) : (
                        <div data-testid="forgot-sent" className="mt-7 space-y-4">
                            <p className="font-mono text-sm text-mc-green border border-mc-green/40 px-4 py-3">
                                ✓ If an account exists for{" "}
                                <strong>{email}</strong>, a reset link is on its way.
                            </p>
                            <p className="font-mono text-[11px] text-mc-muted leading-relaxed">
                                Check your inbox AND spam folder. The link expires in 60
                                minutes. No account found? You'll see no email — that's by
                                design (we don't leak account existence).
                            </p>
                            <Link to="/login" className="btn-cli ghost w-full">
                                ← Back to sign in
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
