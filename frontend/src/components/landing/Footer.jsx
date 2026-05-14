import React, { useState } from "react";
import { Link } from "react-router-dom";
import api, { formatApiErrorDetail } from "../../lib/api";

export default function Footer() {
    const [email, setEmail] = useState("");
    const [cadence, setCadence] = useState("monthly");
    const [state, setState] = useState({ loading: false, ok: null, error: "" });

    const submit = async (e) => {
        e.preventDefault();
        setState({ loading: true, ok: null, error: "" });
        try {
            await api.post("/waitlist", { email, cadence });
            setState({ loading: false, ok: true, error: "" });
            setEmail("");
        } catch (err) {
            setState({
                loading: false,
                ok: false,
                error: formatApiErrorDetail(err.response?.data?.detail) || err.message,
            });
        }
    };

    return (
        <footer className="relative border-t border-[rgba(57,255,20,0.16)]">
            <div className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-28 grid lg:grid-cols-12 gap-12">
                <div className="lg:col-span-7">
                    <p className="section-tag">// CTA</p>
                    <h2 className="mt-4 headline text-3xl sm:text-4xl lg:text-5xl text-mc-text">
                        Ready to consolidate
                        <br />
                        your <span className="text-mc-green">security stack?</span>
                    </h2>
                    <p className="mt-5 text-mc-muted max-w-lg">
                        Start with the free self-hosted version, or go straight to Solo for
                        $29/mo.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <a
                            href="https://github.com/MXguru1/Master-Chief"
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="footer-cta-github"
                            className="btn-cli notched"
                        >
                            Star on GitHub
                        </a>
                        <a
                            href="#pricing"
                            data-testid="footer-cta-pricing"
                            className="btn-cli amber notched"
                        >
                            View Pricing
                        </a>
                    </div>
                </div>

                <div className="lg:col-span-5">
                    <p className="section-tag">// SUBSCRIBE</p>
                    <form
                        onSubmit={submit}
                        data-testid="waitlist-form"
                        className="mt-4 terminal p-5 sm:p-6 space-y-4"
                    >
                        <label className="block">
                            <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                                Email address
                            </span>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                data-testid="waitlist-email"
                                placeholder="operator@yourdomain.com"
                                className="mt-2 w-full bg-transparent border border-[rgba(57,255,20,0.3)] focus:border-mc-green focus:outline-none focus:ring-1 focus:ring-mc-green/50 text-mc-text font-mono text-sm px-3 py-2"
                            />
                        </label>

                        <div className="flex items-center gap-2 font-mono text-xs">
                            {["monthly", "annual"].map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setCadence(c)}
                                    data-testid={`waitlist-cadence-${c}`}
                                    className={`px-3 py-1 border ${
                                        cadence === c
                                            ? "border-mc-green text-mc-green"
                                            : "border-[rgba(224,224,224,0.18)] text-mc-muted"
                                    }`}
                                >
                                    {c === "annual" ? "Annual (2 months free)" : "Monthly"}
                                </button>
                            ))}
                        </div>

                        <button
                            type="submit"
                            disabled={state.loading}
                            data-testid="waitlist-submit"
                            className="btn-cli w-full notched"
                        >
                            {state.loading ? "Submitting..." : "Join Waitlist →"}
                        </button>

                        {state.ok && (
                            <p
                                data-testid="waitlist-success"
                                className="font-mono text-xs text-mc-green"
                            >
                                ✓ You're on the list. We'll email when your tier is ready.
                            </p>
                        )}
                        {state.error && (
                            <p
                                data-testid="waitlist-error"
                                className="font-mono text-xs text-mc-danger"
                            >
                                ✗ {state.error}
                            </p>
                        )}
                        <p className="font-mono text-[10px] tracking-wider text-mc-muted">
                            Billing opens soon. No spam — cancel any time.
                        </p>
                    </form>
                </div>
            </div>

            <div className="border-t border-[rgba(57,255,20,0.12)]">
                <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <p className="font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                        © {new Date().getFullYear()} Sovereign Hive · Master Chief
                    </p>
                    <div className="flex gap-5 font-mono text-[11px] tracking-[0.22em] uppercase text-mc-muted">
                        <Link to="/login" className="hover:text-mc-green" data-testid="footer-login">
                            // sign in
                        </Link>
                        <Link to="/register" className="hover:text-mc-green" data-testid="footer-register">
                            // deploy
                        </Link>
                        <a
                            href="mailto:yorhealthduayne@gmail.com"
                            className="hover:text-mc-green"
                            data-testid="footer-contact"
                        >
                            // contact
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
