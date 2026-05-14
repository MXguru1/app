import React, { useEffect, useState, useCallback } from "react";
import { PanelHeader, PanelError } from "../../components/dashboard/PanelKit";
import { useAuth } from "../../contexts/AuthContext";
import { tierLabel, canAccessTier } from "../../lib/tiers";
import api, { formatApiErrorDetail } from "../../lib/api";
import { devLog } from "../../lib/logger";
import { Trash, Lock, ShieldCheck } from "@phosphor-icons/react";

const PROVIDERS = [
    { id: "openai", label: "OpenAI" },
    { id: "anthropic", label: "Anthropic" },
    { id: "openrouter", label: "OpenRouter" },
    { id: "gemini", label: "Google Gemini" },
    { id: "ollama", label: "Ollama Cloud" },
    { id: "groq", label: "Groq" },
    { id: "together", label: "Together.ai" },
    { id: "mistral", label: "Mistral" },
];

export default function Settings() {
    const { user } = useAuth();
    const [keys, setKeys] = useState([]);
    const [form, setForm] = useState({ provider: "openai", label: "", api_key: "" });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const isStrategic = canAccessTier(user?.subscription_tier, "strategic");

    const loadKeys = useCallback(async () => {
        try {
            const { data } = await api.get("/vault/keys");
            setKeys(data.keys || []);
        } catch (e) {
            setError(
                formatApiErrorDetail(e.response?.data?.detail) || e.message,
            );
        }
    }, []);

    useEffect(() => {
        loadKeys();
    }, [loadKeys]);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        if (form.api_key.length < 8) {
            setError("API key must be at least 8 characters.");
            return;
        }
        setSaving(true);
        try {
            await api.post("/vault/keys", {
                provider: form.provider,
                label: form.label || undefined,
                api_key: form.api_key,
            });
            setSuccess(`✓ ${form.provider} key sealed in vault.`);
            setForm({ provider: form.provider, label: "", api_key: "" });
            loadKeys();
        } catch (e) {
            setError(
                formatApiErrorDetail(e.response?.data?.detail) || e.message,
            );
        } finally {
            setSaving(false);
        }
    };

    const remove = async (id) => {
        try {
            await api.delete(`/vault/keys/${id}`);
            setKeys((ks) => ks.filter((k) => k.id !== id));
        } catch (e) {
            setError(
                formatApiErrorDetail(e.response?.data?.detail) || e.message,
            );
        }
    };

    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-settings">
            <PanelHeader
                tag="SETTINGS"
                title="Operator profile"
                subtitle="Local-first configuration. No data leaves this node unless you explicitly enable an external provider."
            />

            <div className="grid lg:grid-cols-2 gap-6">
                <div className="cyber-card p-6 space-y-4" data-testid="settings-profile">
                    <p className="section-tag">// profile</p>
                    {[
                        ["Callsign", user?.name],
                        ["Email", user?.email],
                        ["Role", user?.role],
                        ["Tier", tierLabel(user?.subscription_tier)],
                        ["Clearance", `Level ${user?.clearance ?? 0}`],
                        ["User ID", user?.id],
                    ].map(([k, v]) => (
                        <div
                            key={k}
                            className="flex items-center justify-between border-b border-[rgba(255,255,255,0.04)] pb-3 last:border-b-0"
                        >
                            <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-mc-muted">
                                {k}
                            </span>
                            <span className="font-mono text-sm text-mc-text truncate max-w-[55%]">
                                {v}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="cyber-card p-6" data-testid="settings-onprem">
                    <p className="section-tag">// on-prem mode</p>
                    <p className="mt-3 text-sm text-mc-muted leading-relaxed">
                        Strategic tier deploys Master Chief entirely on your own hardware
                        with zero outbound calls. Telemetry, model providers, vault, and
                        license validation all stay inside your perimeter.
                    </p>
                    <div
                        className={`mt-5 flex items-center justify-between border p-4 ${
                            isStrategic
                                ? "border-mc-green bg-[rgba(57,255,20,0.04)]"
                                : "border-[rgba(224,224,224,0.18)]"
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            {isStrategic ? (
                                <ShieldCheck size={22} weight="duotone" className="text-mc-green" />
                            ) : (
                                <Lock size={22} weight="duotone" className="text-mc-amber" />
                            )}
                            <div>
                                <p
                                    data-testid="onprem-status"
                                    className={`font-mono text-sm uppercase tracking-tight ${
                                        isStrategic ? "text-mc-green" : "text-mc-amber"
                                    }`}
                                >
                                    {isStrategic ? "Available" : "Locked"}
                                </p>
                                <p className="font-mono text-[10px] tracking-wider uppercase text-mc-muted">
                                    air-gap · zero outbound · sha-256 verified
                                </p>
                            </div>
                        </div>
                        {isStrategic ? (
                            <button
                                data-testid="onprem-toggle"
                                className="btn-cli text-xs"
                            >
                                Enable Air-Gap
                            </button>
                        ) : (
                            <a
                                href="/#pricing"
                                data-testid="onprem-upgrade"
                                className="btn-cli amber text-xs"
                            >
                                Upgrade →
                            </a>
                        )}
                    </div>
                </div>
            </div>

            <div className="cyber-card p-6" data-testid="settings-byo-keys">
                <p className="section-tag">// bring-your-own keys</p>
                <p className="mt-3 text-sm text-mc-muted leading-relaxed max-w-2xl">
                    Master Chief never proxies your provider keys through external
                    services. Pasted keys are sealed with{" "}
                    <strong className="text-mc-text">DPAPI-grade encryption</strong>{" "}
                    (Fernet AES-128 + HMAC-SHA256) and only the masked prefix is ever
                    returned to the UI.
                </p>

                <form
                    onSubmit={submit}
                    data-testid="byo-key-form"
                    className="mt-6 grid lg:grid-cols-12 gap-3 items-end"
                >
                    <label className="lg:col-span-3 block">
                        <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                            provider
                        </span>
                        <select
                            value={form.provider}
                            onChange={(e) =>
                                setForm({ ...form, provider: e.target.value })
                            }
                            data-testid="byo-key-provider"
                            className="mt-1 w-full bg-black/40 border border-[rgba(57,255,20,0.25)] focus:border-mc-green focus:outline-none text-mc-text font-mono text-sm px-3 py-2"
                        >
                            {PROVIDERS.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="lg:col-span-3 block">
                        <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                            label (optional)
                        </span>
                        <input
                            value={form.label}
                            onChange={(e) =>
                                setForm({ ...form, label: e.target.value })
                            }
                            placeholder="Production"
                            data-testid="byo-key-label"
                            className="mt-1 w-full bg-black/40 border border-[rgba(57,255,20,0.25)] focus:border-mc-green focus:outline-none text-mc-text font-mono text-sm px-3 py-2"
                        />
                    </label>
                    <label className="lg:col-span-4 block">
                        <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                            api key
                        </span>
                        <input
                            type="password"
                            required
                            minLength={8}
                            value={form.api_key}
                            onChange={(e) =>
                                setForm({ ...form, api_key: e.target.value })
                            }
                            placeholder="sk-..."
                            data-testid="byo-key-value"
                            className="mt-1 w-full bg-black/40 border border-[rgba(57,255,20,0.25)] focus:border-mc-green focus:outline-none text-mc-text font-mono text-sm px-3 py-2"
                        />
                    </label>
                    <button
                        type="submit"
                        disabled={saving}
                        data-testid="byo-key-save"
                        className="lg:col-span-2 btn-cli text-xs"
                    >
                        {saving ? "sealing..." : "$ seal_vault"}
                    </button>
                </form>

                {error && (
                    <div className="mt-4 inline-block">
                        <PanelError message={error} />
                    </div>
                )}
                {success && (
                    <p
                        data-testid="byo-key-success"
                        className="mt-4 font-mono text-xs text-mc-green border border-mc-green/40 px-3 py-2 inline-block"
                    >
                        {success}
                    </p>
                )}

                <div className="mt-7">
                    <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        // sealed keys ({keys.length})
                    </p>
                    {keys.length === 0 ? (
                        <p className="mt-3 font-mono text-xs text-mc-muted/70">
                            none yet — add one above.
                        </p>
                    ) : (
                        <ul className="mt-3 divide-y divide-[rgba(255,255,255,0.04)]">
                            {keys.map((k) => (
                                <li
                                    key={k.id}
                                    data-testid={`byo-key-${k.id}`}
                                    className="py-3 flex items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Lock size={16} weight="duotone" className="text-mc-amber" />
                                        <div className="min-w-0">
                                            <p className="font-mono text-sm text-mc-text truncate">
                                                {k.label}
                                            </p>
                                            <p className="font-mono text-[11px] text-mc-muted truncate">
                                                {k.provider.toUpperCase()} · {k.masked} ·
                                                rotated {k.rotated}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => remove(k.id)}
                                        data-testid={`byo-key-delete-${k.id}`}
                                        title="Remove key"
                                        className="font-mono text-[10px] uppercase tracking-wider text-mc-danger hover:underline flex items-center gap-1"
                                    >
                                        <Trash size={12} /> remove
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}
