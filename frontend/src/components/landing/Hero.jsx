import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const LINES = [
    { ok: true, text: "Auth: 3-tier RBAC + JWT active" },
    { ok: true, text: "Models: 10 providers connected (Ollama, OpenRouter, Anthropic...)" },
    { ok: true, text: "Audit log: logs/audit/2026-04-18.jsonl" },
    { bolt: true, text: "952 routes ready — clearance enforced" },
];

const STATS = [
    { v: "952", l: "API Routes" },
    { v: "10", l: "LLM Providers" },
    { v: "90", l: "Dashboard Panels" },
    { v: "0", l: "Data Leaks" },
];

const BADGES = [
    "SHA-256 verified every build",
    "3-tier RBAC (clearance 0/5/10)",
    "Append-only JSONL audit logs",
    "Air-gap ready",
    "WAL-mode SQLite (concurrent-safe)",
    "SlowAPI rate limiting",
    "CSP + HSTS headers",
    "SBOM published",
];

export default function Hero() {
    const [shown, setShown] = useState(0);
    useEffect(() => {
        if (shown >= LINES.length + 1) return;
        const t = setTimeout(() => setShown((s) => s + 1), 380);
        return () => clearTimeout(t);
    }, [shown]); // shown is the only dep that drives the animation

    return (
        <section className="relative pt-32 pb-16 lg:pt-40 lg:pb-24 overflow-hidden">
            <div className="absolute inset-0 grid-bg opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
            <div className="relative max-w-7xl mx-auto px-6 lg:px-10">
                <div className="grid lg:grid-cols-12 gap-10 items-start">
                    <div className="lg:col-span-7 reveal">
                        <p className="section-tag mb-6">// LOCAL-FIRST AI OPS PLATFORM</p>
                        <h1
                            data-testid="hero-title"
                            className="headline text-5xl sm:text-6xl lg:text-7xl text-mc-text"
                        >
                            One platform.
                            <br />
                            <span className="text-mc-green">Unlimited</span> operations
                            <span className="mc-cursor" />
                        </h1>
                        <p className="mt-8 max-w-xl text-mc-muted leading-relaxed text-base sm:text-lg">
                            Master Chief gives security teams a unified command center for{" "}
                            <span className="text-mc-text">multi-model LLM orchestration</span>,
                            automated <span className="text-mc-text">pentest pipelines</span>, and{" "}
                            <span className="text-mc-text">agent swarm operations</span> — running
                            entirely on your hardware. No data leaves your infrastructure unless
                            you say so.
                        </p>

                        <div className="mt-10 flex flex-wrap gap-3">
                            <a
                                href="#pricing"
                                data-testid="hero-cta-pricing"
                                className="btn-cli notched"
                            >
                                View Pricing
                            </a>
                            <Link
                                to="/register"
                                data-testid="hero-cta-deploy"
                                className="btn-cli amber notched"
                            >
                                Deploy a hive →
                            </Link>
                        </div>

                        <dl className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-px bg-[rgba(57,255,20,0.16)] border border-[rgba(57,255,20,0.16)]">
                            {STATS.map((s) => (
                                <div
                                    key={s.l}
                                    data-testid={`hero-stat-${s.l.toLowerCase().replace(/\s/g, "-")}`}
                                    className="bg-mc-bg p-5"
                                >
                                    <dd className="headline text-3xl sm:text-4xl text-mc-green">
                                        {s.v}
                                    </dd>
                                    <dt className="mt-1 font-mono text-[11px] tracking-[0.18em] uppercase text-mc-muted">
                                        {s.l}
                                    </dt>
                                </div>
                            ))}
                        </dl>

                        <ul className="mt-10 flex flex-wrap gap-2">
                            {BADGES.map((b) => (
                                <li
                                    key={b}
                                    className="pill"
                                    data-testid={`hero-badge-${b.split(" ")[0].toLowerCase()}`}
                                >
                                    <span className="dot" />
                                    {b}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Terminal */}
                    <div className="lg:col-span-5 lg:pt-4">
                        <div className="terminal notched p-5 sm:p-6 font-mono text-[13px] reveal">
                            <div className="flex items-center justify-between border-b border-[rgba(57,255,20,0.18)] pb-3 mb-4">
                                <div className="flex gap-2">
                                    <span className="w-2 h-2 bg-mc-danger inline-block" />
                                    <span className="w-2 h-2 bg-mc-amber inline-block" />
                                    <span className="w-2 h-2 bg-mc-green inline-block" />
                                </div>
                                <span className="text-[10px] tracking-[0.22em] text-mc-muted uppercase">
                                    master_chief@hive ~ %
                                </span>
                            </div>
                            <p className="text-mc-text">
                                <span className="text-mc-muted">$</span> python
                                master_chief_api.py --port 8090
                            </p>
                            <div className="mt-3 space-y-1.5">
                                {LINES.slice(0, shown).map((l) => (
                                    <p key={l.text} className="text-mc-text">
                                        {l.ok && (
                                            <span className="text-mc-green">✓ </span>
                                        )}
                                        {l.bolt && (
                                            <span className="text-mc-amber">⚡ </span>
                                        )}
                                        {l.text}
                                    </p>
                                ))}
                            </div>
                            <p className="mt-4 text-mc-muted">
                                ──────────────────────────────────────────
                            </p>
                            <p className="mt-2 text-mc-text">
                                <span className="text-mc-muted">$</span>
                                <span className="mc-cursor" />
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
