import React, { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import api, { formatApiErrorDetail } from "../../lib/api";

/* ─── Tier data ──────────────────────────────────────────────── */

const TIERS = [
    { id: "free", name: "Free", audience: "Individual researchers", price: "$0", period: "/mo", tagline: "Tour before you commit, no card, one click to upgrade.", cta: "Get Started", free: true },
    { id: "solo", name: "Solo", audience: "Solo practitioners", price: "$49", period: "/mo AUD", tagline: "Enterprise tooling, solo budget — your hardware, nothing leaves your perimeter.", cta: "Deploy Solo", highlighted: true },
    { id: "tactical", name: "Tactical", audience: "Small teams (2–5)", price: "$149", period: "/mo AUD", tagline: "Five operators, one shared ops environment — kills the 12-app stack.", cta: "Deploy Tactical" },
    { id: "command", name: "Command", audience: "Mid-size teams (5–25)", price: "$499", period: "/mo AUD", tagline: "Offensive and defensive under one roof — all contained, all audited.", cta: "Deploy Command" },
    { id: "strategic", name: "Strategic", audience: "Enterprise / Gov", price: "$1,999", period: "/mo AUD", tagline: "No cloud, no callbacks, air-gap ready — built for firms that can't trust a SaaS.", cta: "Deploy Strategic" },
];

/* ─── Tier Card sub-component ────────────────────────────────── */

function TierCard({ tier, loadingTier, onCheckout }) {
    return (
        <article
            key={tier.id}
            data-testid={`pricing-${tier.id}`}
            className={`relative bg-mc-bg p-7 flex flex-col ${tier.highlighted ? "lg:scale-[1.02] lg:z-10 bg-[#080a08]" : ""}`}
        >
            {tier.highlighted && (
                <span className="absolute -top-px left-0 right-0 mx-auto w-fit px-3 py-1 bg-mc-green text-black font-mono text-[10px] tracking-[0.22em] uppercase">Most Popular</span>
            )}
            <h3 className="font-mono uppercase tracking-wider text-sm text-mc-muted">{tier.name}</h3>
            <p className="mt-1 font-mono text-[10px] tracking-[0.18em] uppercase text-mc-muted/70">{tier.audience}</p>
            <div className="mt-4 flex items-baseline gap-1">
                <span className="headline text-4xl text-mc-text">{tier.price}</span>
                <span className="font-mono text-xs text-mc-muted">{tier.period}</span>
            </div>
            <p className="mt-6 text-sm text-mc-text leading-relaxed flex-1">{tier.tagline}</p>
            <div className="mt-7">
                {tier.free ? (
                    <Link to="/register" data-testid={`pricing-cta-${tier.id}`} className="btn-cli ghost w-full">{tier.cta}</Link>
                ) : (
                    <button onClick={() => onCheckout(tier.id)} disabled={loadingTier !== null} data-testid={`pricing-cta-${tier.id}`} className={`btn-cli w-full ${tier.highlighted ? "" : "ghost"}`}>
                        {loadingTier === tier.id ? "Redirecting..." : tier.cta + " →"}
                    </button>
                )}
            </div>
        </article>
    );
}

/* ─── Main component ────────────────────────────────────────── */

export default function Pricing() {
    const [loadingTier, setLoadingTier] = useState(null);
    const [error, setError] = useState("");

    const startCheckout = useCallback(async (tierId) => {
        setError("");
        setLoadingTier(tierId);
        try {
            const { data } = await api.post("/checkout/session", { tier: tierId, origin_url: window.location.origin });
            if (data?.url) { window.location.href = data.url; return; }
            throw new Error("No checkout URL returned.");
        } catch (e) {
            setError(formatApiErrorDetail(e.response?.data?.detail) || e.message);
            setLoadingTier(null);
        }
    }, []);

    return (
        <section id="pricing" className="relative py-20 lg:py-28">
            <div className="max-w-7xl mx-auto px-6 lg:px-10">
                <div className="max-w-3xl">
                    <p className="section-tag">// PRICING</p>
                    <h2 className="mt-4 headline text-3xl sm:text-4xl lg:text-5xl text-mc-text">
                        No VC money,<br /><span className="text-mc-green">no price gouging.</span>
                    </h2>
                    <p className="mt-5 text-mc-muted max-w-xl">
                        All prices in AUD. GST-inclusive where applicable. Cancel any time — no lock-in. 14-day refund on paid tiers.
                    </p>
                </div>

                {error && (
                    <div data-testid="pricing-error" className="mt-8 inline-block font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2">✗ {error}</div>
                )}

                <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-px bg-[rgba(57,255,20,0.14)] border border-[rgba(57,255,20,0.14)]">
                    {TIERS.map((t) => (
                        <TierCard key={t.id} tier={t} loadingTier={loadingTier} onCheckout={startCheckout} />
                    ))}
                </div>

                <p className="mt-8 font-mono text-xs text-mc-muted">
                    Volume / multi-year / non-profit pricing?{" "}
                    <a href="mailto:contact@sovereignhive.com.au" className="link" data-testid="pricing-contact">Reach out →</a>
                </p>
                <p className="mt-2 font-mono text-[10px] tracking-wider uppercase text-mc-muted/70">
                    Secure checkout via Stripe · AUD · cancel any time
                </p>
            </div>
        </section>
    );
}
