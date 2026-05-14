import React, { useState } from "react";
import { PanelHeader, StatusPill, PanelLoading, PanelError } from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";
import api, { formatApiErrorDetail } from "../../lib/api";
import { Link } from "react-router-dom";

const PROVIDERS_FOR_TRY = [
    { id: "openai", label: "OpenAI" },
    { id: "anthropic", label: "Anthropic" },
    { id: "gemini", label: "Gemini" },
    { id: "ollama", label: "Ollama Cloud" },
    { id: "openrouter", label: "OpenRouter" },
    { id: "groq", label: "Groq" },
    { id: "mistral", label: "Mistral" },
    { id: "together", label: "Together.ai" },
];

function TryConsole() {
    const [provider, setProvider] = useState("openai");
    const [prompt, setPrompt] = useState("");
    const [model, setModel] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [response, setResponse] = useState(null);

    const submit = async (e) => {
        e.preventDefault();
        if (prompt.trim().length === 0) return;
        setLoading(true);
        setError("");
        setResponse(null);
        try {
            const { data } = await api.post("/llm/route", {
                provider,
                prompt,
                model: model.trim() || undefined,
                max_tokens: 512,
                temperature: 0.7,
            });
            setResponse(data);
        } catch (err) {
            setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section data-testid="try-console" className="cyber-card p-6">
            <p className="section-tag">// try-it console</p>
            <p className="mt-2 text-sm text-mc-muted">
                Live LLM call routed through your vault-sealed BYO key. No data hits an
                Emergent server — your key talks straight to the provider.{" "}
                <Link to="/dashboard/settings" className="link">
                    Add a key →
                </Link>
            </p>

            <form onSubmit={submit} className="mt-5 grid lg:grid-cols-12 gap-3">
                <label className="lg:col-span-3 block">
                    <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        provider
                    </span>
                    <select
                        value={provider}
                        onChange={(e) => setProvider(e.target.value)}
                        data-testid="try-provider"
                        className="mt-1 w-full bg-black/40 border border-[rgba(57,255,20,0.25)] focus:border-mc-green focus:outline-none text-mc-text font-mono text-sm px-3 py-2"
                    >
                        {PROVIDERS_FOR_TRY.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="lg:col-span-3 block">
                    <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        model (optional)
                    </span>
                    <input
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        placeholder="auto"
                        data-testid="try-model"
                        className="mt-1 w-full bg-black/40 border border-[rgba(57,255,20,0.25)] focus:border-mc-green focus:outline-none text-mc-text font-mono text-sm px-3 py-2"
                    />
                </label>
                <label className="lg:col-span-12 block">
                    <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        prompt
                    </span>
                    <textarea
                        rows={3}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        data-testid="try-prompt"
                        placeholder="Probe the model: 'Explain SSRF in two sentences.'"
                        className="mt-1 w-full bg-black/40 border border-[rgba(57,255,20,0.25)] focus:border-mc-green focus:outline-none text-mc-text font-mono text-sm px-3 py-2 resize-y"
                    />
                </label>
                <button
                    type="submit"
                    disabled={loading}
                    data-testid="try-submit"
                    className="lg:col-span-3 btn-cli notched"
                >
                    {loading ? "Routing..." : "$ route →"}
                </button>
            </form>

            {error && (
                <div className="mt-4">
                    <PanelError message={error} />
                </div>
            )}
            {response && (
                <div data-testid="try-response" className="mt-6 terminal p-5">
                    <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted border-b border-[rgba(57,255,20,0.18)] pb-2 mb-3">
                        <span>
                            {response.provider} · {response.model}
                        </span>
                        <span className="flex gap-3">
                            <span>in {response.tokens_in}</span>
                            <span>out {response.tokens_out}</span>
                            <span className="text-mc-green">{response.duration_ms} ms</span>
                            <span className="text-mc-amber">
                                A${response.cost_aud.toFixed(4)}
                            </span>
                        </span>
                    </div>
                    {response.reasoning && (
                        <details
                            data-testid="try-reasoning"
                            className="mb-3 border-l-2 border-mc-info/40 pl-3"
                        >
                            <summary className="cursor-pointer font-mono text-[10px] tracking-[0.22em] uppercase text-mc-info">
                                // model reasoning ({response.reasoning.length} chars)
                            </summary>
                            <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-mc-muted leading-relaxed">
                                {response.reasoning}
                            </pre>
                        </details>
                    )}
                    <pre className="whitespace-pre-wrap font-mono text-sm text-mc-text leading-relaxed">
                        {response.text || "(empty response)"}
                    </pre>
                </div>
            )}
        </section>
    );
}

export default function LLMRouter() {
    const { data, error } = usePanelData("/dashboard/llm-providers");
    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-llm-router">
            <PanelHeader
                tag="LLM ROUTER"
                title="Model fleet"
                subtitle="Elo-rated provider selection with circuit breakers, latency tracking, and per-request cost accounting."
            />
            {error && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="probing providers" />}
            {data && (
                <div className="overflow-x-auto cyber-card">
                    <table className="w-full text-sm font-mono">
                        <thead>
                            <tr className="text-left text-mc-muted text-[10px] tracking-[0.22em] uppercase border-b border-[rgba(57,255,20,0.16)]">
                                <th className="py-3 px-5">Provider</th>
                                <th className="px-3">Kind</th>
                                <th className="px-3">Key</th>
                                <th className="px-3">7d Req</th>
                                <th className="px-3">7d Spend</th>
                                <th className="px-3">Latency</th>
                                <th className="px-3">$/1K</th>
                                <th className="px-3">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.providers.map((p) => (
                                <tr
                                    key={p.id}
                                    data-testid={`provider-${p.id}`}
                                    className="border-b border-[rgba(255,255,255,0.04)] hover:bg-[rgba(57,255,20,0.03)]"
                                >
                                    <td className="py-3 px-5 text-mc-text">{p.name}</td>
                                    <td className="px-3 text-mc-muted uppercase text-[11px] tracking-wider">
                                        {p.kind}
                                    </td>
                                    <td className="px-3">
                                        {p.has_key ? (
                                            <span className="font-mono text-[10px] tracking-wider uppercase text-mc-green">
                                                ✓ sealed
                                            </span>
                                        ) : (
                                            <span className="font-mono text-[10px] tracking-wider uppercase text-mc-muted/60">
                                                — none
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-3 text-mc-text">
                                        {p.requests_7d || "—"}
                                    </td>
                                    <td className="px-3 text-mc-green">
                                        {p.cost_aud_7d > 0
                                            ? `A$${p.cost_aud_7d.toFixed(4)}`
                                            : "—"}
                                    </td>
                                    <td className="px-3 text-mc-muted">
                                        {p.latency_ms ? `${p.latency_ms} ms` : "—"}
                                    </td>
                                    <td className="px-3 text-mc-muted">
                                        ${(p.cost_per_1k || 0).toFixed(4)}
                                    </td>
                                    <td className="px-3">
                                        <StatusPill status={p.status} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <TryConsole />
        </div>
    );
}
