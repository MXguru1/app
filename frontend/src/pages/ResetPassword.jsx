import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api, { formatApiErrorDetail } from "../lib/api";

export default function ResetPassword() {
    const [params] = useSearchParams();
    const token = params.get("token") || "";
    const navigate = useNavigate();

    const [pw, setPw] = useState("");
    const [pw2, setPw2] = useState("");
    const [state, setState] = useState({ loading: false, error: "", done: false });

    const submit = async (e) => {
        e.preventDefault();
        if (pw.length < 8) {
            setState({ loading: false, error: "Password must be at least 8 characters.", done: false });
            return;
        }
        if (pw !== pw2) {
            setState({ loading: false, error: "Passwords don't match.", done: false });
            return;
        }
        if (!token) {
            setState({ loading: false, error: "Missing reset token in URL.", done: false });
            return;
        }
        setState({ loading: true, error: "", done: false });
        try {
            await api.post("/auth/reset-password", { token, password: pw });
            setState({ loading: false, error: "", done: true });
            setTimeout(() => navigate("/login", { replace: true }), 1800);
        } catch (err) {
            setState({
                loading: false,
                error: formatApiErrorDetail(err.response?.data?.detail) || err.message,
                done: false,
            });
        }
    };

    return (
        <div
            data-testid="reset-password-page"
            className="scanlines min-h-screen flex items-center justify-center bg-mc-bg px-6"
        >
            <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="relative w-full max-w-md">
                <Link
                    to="/login"
                    className="block font-mono text-xs tracking-[0.22em] uppercase text-mc-muted hover:text-mc-green mb-6"
                >
                    ← // back to sign in
                </Link>
                <div className="terminal p-7 sm:p-9">
                    <p className="section-tag">// NEW PASSPHRASE</p>
                    <h1 className="mt-2 headline text-3xl text-mc-text">
                        Set new password
                        <span className="mc-cursor" />
                    </h1>
                    <p className="mt-3 text-sm text-mc-muted">
                        Minimum 8 characters. Stored as bcrypt — never logged, never echoed.
                    </p>

                    {!state.done ? (
                        <form
                            onSubmit={submit}
                            data-testid="reset-form"
                            className="mt-7 space-y-4"
                        >
                            <label className="block">
                                <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                                    new password
                                </span>
                                <input
                                    type="password"
                                    required
                                    minLength={8}
                                    autoFocus
                                    value={pw}
                                    onChange={(e) => setPw(e.target.value)}
                                    data-testid="reset-password"
                                    placeholder="••••••••"
                                    className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5"
                                />
                            </label>
                            <label className="block">
                                <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                                    confirm password
                                </span>
                                <input
                                    type="password"
                                    required
                                    minLength={8}
                                    value={pw2}
                                    onChange={(e) => setPw2(e.target.value)}
                                    data-testid="reset-password-confirm"
                                    placeholder="••••••••"
                                    className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5"
                                />
                            </label>
                            {state.error && (
                                <p
                                    data-testid="reset-error"
                                    className="font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2"
                                >
                                    ✗ {state.error}
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={state.loading}
                                data-testid="reset-submit"
                                className="btn-cli w-full notched"
                            >
                                {state.loading ? "Updating..." : "$ commit_password →"}
                            </button>
                        </form>
                    ) : (
                        <p
                            data-testid="reset-done"
                            className="mt-7 font-mono text-sm text-mc-green border border-mc-green/40 px-4 py-3"
                        >
                            ✓ Password updated. Redirecting to sign in…
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
