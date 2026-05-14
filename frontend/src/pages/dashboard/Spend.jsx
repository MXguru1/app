import React from "react";
import { PanelHeader, PanelLoading, PanelError } from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";
import { useAuth } from "../../contexts/AuthContext";
import { Link } from "react-router-dom";

const PROVIDER_COLOURS = {
    openai: "#10A37F",
    anthropic: "#D97757",
    gemini: "#4285F4",
    ollama: "#39FF14",
    openrouter: "#FFB000",
    groq: "#F55036",
    mistral: "#FA520F",
    together: "#7C3AED",
};

function tone(provider) {
    return PROVIDER_COLOURS[provider] || "#39FF14";
}

function StatCard({ label, value, sub, accent }) {
    return (
        <div
            data-testid={`spend-stat-${label.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
            className="bg-mc-bg p-6 border border-[rgba(57,255,20,0.16)]"
        >
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                {label}
            </p>
            <p className={`mt-3 headline text-4xl ${accent || "text-mc-green"}`}>
                {value}
            </p>
            <p className="mt-1 font-mono text-[11px] text-mc-muted">{sub}</p>
        </div>
    );
}

function DailyBars({ days }) {
    if (!days || days.length === 0) {
        return (
            <p className="font-mono text-xs text-mc-muted/70">
                no requests in the last 7 days — hit the{" "}
                <Link to="/dashboard/llm-router" className="link">
                    try-it console
                </Link>{" "}
                to generate some.
            </p>
        );
    }
    const max = Math.max(...days.map((d) => d.cost_aud || 0.0001), 0.0001);
    return (
        <div data-testid="spend-daily-chart" className="flex items-end gap-3 h-32">
            {days.map((d) => (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                    <div
                        className="w-full bg-mc-green/70 hover:bg-mc-green transition-colors"
                        style={{
                            height: `${Math.max(4, (d.cost_aud / max) * 100)}%`,
                            minHeight: "4px",
                        }}
                        title={`${d.date} · A$${d.cost_aud.toFixed(4)} · ${d.requests} req`}
                    />
                    <span className="font-mono text-[9px] tracking-wider uppercase text-mc-muted">
                        {d.date.slice(5)}
                    </span>
                </div>
            ))}
        </div>
    );
}

export default function Spend() {
    const { user } = useAuth();
    const { data, error } = usePanelData("/dashboard/spend");

    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-spend">
            <PanelHeader
                tag="LLM SPEND"
                title="Telemetry"
                subtitle="Real cost + usage from your routed requests. Auto-populates the moment the Try-It Console runs."
                actions={
                    <span className="pill info">
                        <span className="dot" /> Operator: {user?.name}
                    </span>
                }
            />
            {error && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="aggregating usage" />}

            {data && (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[rgba(57,255,20,0.16)] border border-[rgba(57,255,20,0.16)]">
                        <StatCard
                            label="Today · spend"
                            value={`A$${data.totals.today.cost_aud.toFixed(4)}`}
                            sub={`${data.totals.today.requests} request${data.totals.today.requests === 1 ? "" : "s"}`}
                        />
                        <StatCard
                            label="7d · spend"
                            value={`A$${data.totals.d7.cost_aud.toFixed(4)}`}
                            sub={`${data.totals.d7.requests} · ${data.totals.d7.tokens.toLocaleString()} tok`}
                            accent="text-mc-amber"
                        />
                        <StatCard
                            label="30d · spend"
                            value={`A$${data.totals.d30.cost_aud.toFixed(2)}`}
                            sub={`${data.totals.d30.requests} · ${data.totals.d30.tokens.toLocaleString()} tok`}
                            accent="text-mc-info"
                        />
                        <StatCard
                            label="Avg / req"
                            value={
                                data.totals.d30.requests > 0
                                    ? `A$${(data.totals.d30.cost_aud / data.totals.d30.requests).toFixed(5)}`
                                    : "A$0.000"
                            }
                            sub="last 30 days"
                            accent="text-mc-text"
                        />
                    </div>

                    <div className="grid lg:grid-cols-5 gap-8">
                        <div
                            className="lg:col-span-3 cyber-card p-6"
                            data-testid="spend-daily"
                        >
                            <p className="section-tag mb-4">// 7-day spend chart</p>
                            <DailyBars days={data.daily_7d} />
                        </div>
                        <div
                            className="lg:col-span-2 cyber-card p-6"
                            data-testid="spend-top-models"
                        >
                            <p className="section-tag mb-4">// top models · 30d</p>
                            {data.top_models.length === 0 ? (
                                <p className="font-mono text-xs text-mc-muted/70">
                                    No model usage yet.
                                </p>
                            ) : (
                                <ul className="space-y-3">
                                    {data.top_models.map((m, i) => (
                                        <li
                                            key={`${m.provider}-${m.model}-${i}`}
                                            data-testid={`spend-model-${i}`}
                                            className="flex items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.04)] pb-2 last:border-b-0"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-mono text-sm text-mc-text truncate">
                                                    {m.model}
                                                </p>
                                                <p
                                                    className="font-mono text-[10px] uppercase tracking-wider"
                                                    style={{ color: tone(m.provider) }}
                                                >
                                                    {m.provider}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-mono text-sm text-mc-green">
                                                    A${m.cost_aud.toFixed(4)}
                                                </p>
                                                <p className="font-mono text-[10px] text-mc-muted">
                                                    {m.requests} req · {m.tokens.toLocaleString()} tok
                                                </p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>

                    <div className="cyber-card overflow-hidden" data-testid="spend-per-provider">
                        <div className="p-6 border-b border-[rgba(57,255,20,0.16)]">
                            <p className="section-tag">// per-provider · 30d</p>
                        </div>
                        {data.per_provider.length === 0 ? (
                            <p className="p-6 font-mono text-xs text-mc-muted/70">
                                Nothing routed yet. Add a key, run a prompt — this table fills
                                in real time.
                            </p>
                        ) : (
                            <table className="w-full text-sm font-mono">
                                <thead>
                                    <tr className="text-left text-mc-muted text-[10px] tracking-[0.22em] uppercase border-b border-[rgba(57,255,20,0.16)]">
                                        <th className="py-3 px-5">Provider</th>
                                        <th className="px-3">Requests</th>
                                        <th className="px-3">Tokens</th>
                                        <th className="px-3 text-right pr-5">Spend (AUD)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.per_provider.map((p) => (
                                        <tr
                                            key={p.provider}
                                            data-testid={`spend-row-${p.provider}`}
                                            className="border-b border-[rgba(255,255,255,0.04)]"
                                        >
                                            <td className="py-3 px-5 text-mc-text">
                                                <span
                                                    className="inline-block w-2 h-2 mr-2"
                                                    style={{ background: tone(p.provider), boxShadow: `0 0 8px ${tone(p.provider)}` }}
                                                />
                                                {p.provider.toUpperCase()}
                                            </td>
                                            <td className="px-3 text-mc-text">{p.requests}</td>
                                            <td className="px-3 text-mc-muted">
                                                {p.tokens.toLocaleString()}
                                            </td>
                                            <td className="px-3 pr-5 text-mc-green text-right">
                                                A${p.cost_aud.toFixed(4)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
