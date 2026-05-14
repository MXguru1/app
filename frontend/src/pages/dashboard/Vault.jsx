import React from "react";
import { PanelHeader, PanelLoading, PanelError } from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";
import { Lock, Key, ArrowsClockwise, ShieldCheck } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

export default function Vault() {
    const { data, error } = usePanelData("/dashboard/vault");
    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-vault">
            <PanelHeader
                tag="ENCRYPTED VAULT"
                title="Secrets & keys"
                subtitle="Fernet-sealed at rest. Rotating key manager with spend caps. Zero plaintext in logs or backups."
                actions={
                    <Link
                        to="/dashboard/settings"
                        data-testid="vault-add"
                        className="btn-cli text-xs"
                    >
                        <Key size={14} weight="bold" /> Add Secret
                    </Link>
                }
            />
            {error && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="decrypting" />}
            {data && (
                <div className="grid md:grid-cols-2 gap-4">
                    {data.items.map((v) => (
                        <article
                            key={v.id}
                            data-testid={`vault-${v.id}`}
                            className="cyber-card p-5 flex items-start gap-4"
                        >
                            {v.user_owned ? (
                                <ShieldCheck
                                    size={22}
                                    weight="duotone"
                                    className="text-mc-green shrink-0 mt-1"
                                />
                            ) : (
                                <Lock
                                    size={22}
                                    weight="duotone"
                                    className="text-mc-amber shrink-0 mt-1"
                                />
                            )}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-baseline justify-between gap-2">
                                    <h3 className="font-mono text-sm text-mc-text uppercase tracking-tight truncate">
                                        {v.name}
                                    </h3>
                                    <span className="font-mono text-[10px] text-mc-muted tracking-wider uppercase">
                                        {(v.provider || v.kind || "").replace("_", " ")}
                                    </span>
                                </div>
                                <p className="mt-1 font-mono text-xs text-mc-green truncate">
                                    {v.prefix}
                                </p>
                                <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-mc-muted">
                                    <span>
                                        Rotated · <span className="text-mc-text">{v.rotated || "—"}</span>
                                    </span>
                                    {v.spend_cap_aud != null && (
                                        <span>
                                            Cap · <span className="text-mc-text">A${v.spend_cap_aud}</span>
                                        </span>
                                    )}
                                </div>
                                {v.user_owned && (
                                    <p className="mt-2 font-mono text-[10px] tracking-wider uppercase text-mc-green">
                                        // your sealed key
                                    </p>
                                )}
                                <button
                                    data-testid={`vault-rotate-${v.id}`}
                                    className="mt-3 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-mc-muted hover:text-mc-green"
                                >
                                    <ArrowsClockwise size={12} /> rotate
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
