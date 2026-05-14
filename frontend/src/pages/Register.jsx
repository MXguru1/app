import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const setF = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        if (form.password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }
        setLoading(true);
        setError("");
        const res = await register(form.email.trim(), form.password, form.name.trim());
        setLoading(false);
        if (res.ok) navigate("/dashboard", { replace: true });
        else setError(res.error || "Registration failed.");
    };

    return (
        <div
            data-testid="register-page"
            className="scanlines min-h-screen flex items-center justify-center bg-mc-bg px-6 py-12"
        >
            <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="relative w-full max-w-md">
                <Link
                    to="/"
                    className="block font-mono text-xs tracking-[0.22em] uppercase text-mc-muted hover:text-mc-green mb-6"
                    data-testid="register-home"
                >
                    ← // back to sovereign/hive
                </Link>
                <div className="terminal p-7 sm:p-9">
                    <p className="section-tag">// DEPLOY OPERATOR</p>
                    <h1 className="mt-2 headline text-3xl text-mc-text">
                        Provision access
                        <span className="mc-cursor" />
                    </h1>
                    <p className="mt-3 text-sm text-mc-muted">
                        Free clearance-0 account. Workspace isolation enabled by default.
                    </p>

                    <form onSubmit={submit} className="mt-7 space-y-4" data-testid="register-form">
                        <label className="block">
                            <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                                callsign / name
                            </span>
                            <input
                                required
                                value={form.name}
                                onChange={setF("name")}
                                data-testid="register-name"
                                placeholder="John Cole"
                                className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5"
                            />
                        </label>
                        <label className="block">
                            <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                                email
                            </span>
                            <input
                                type="email"
                                required
                                value={form.email}
                                onChange={setF("email")}
                                data-testid="register-email"
                                placeholder="operator@yourdomain.com"
                                className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5"
                            />
                        </label>
                        <label className="block">
                            <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                                password — min 8 chars
                            </span>
                            <input
                                type="password"
                                required
                                minLength={8}
                                value={form.password}
                                onChange={setF("password")}
                                data-testid="register-password"
                                placeholder="••••••••"
                                className="mt-2 w-full bg-black/40 border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/40 text-mc-text font-mono text-sm px-3 py-2.5"
                            />
                        </label>

                        {error && (
                            <p
                                data-testid="register-error"
                                className="font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2"
                            >
                                ✗ {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            data-testid="register-submit"
                            className="btn-cli amber w-full notched"
                        >
                            {loading ? "Provisioning..." : "$ deploy operator →"}
                        </button>
                    </form>

                    <p className="mt-6 font-mono text-xs text-mc-muted">
                        Already have access?{" "}
                        <Link to="/login" className="link" data-testid="register-login-link">
                            Sign in →
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
