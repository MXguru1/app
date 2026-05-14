import React from "react";
import {
    PanelHeader,
    StatusPill,
    PanelLoading,
    PanelError,
    LockedPanel,
} from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";
import { useAuth } from "../../contexts/AuthContext";
import { Plugs, Download } from "@phosphor-icons/react";

export default function Plugins() {
    const { user } = useAuth();
    const { data, error, status } = usePanelData("/dashboard/plugins");

    if (status === 403) {
        return (
            <div className="p-6 lg:p-10">
                <LockedPanel
                    panelName="Plugins"
                    requiredTier="command"
                    currentTier={user?.subscription_tier}
                />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-plugins">
            <PanelHeader
                tag="PLUGINS"
                title="Power-ups"
                subtitle="31 back-end power-ups (11 UI-surfaced). Hot-loaded into the Hive. Signed manifests, sandboxed execution."
                actions={
                    <button data-testid="plugins-marketplace" className="btn-cli text-xs">
                        <Plugs size={14} weight="bold" /> Open Marketplace
                    </button>
                }
            />
            {error && status !== 403 && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="enumerating extensions" />}
            {data && (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {data.plugins.map((p) => (
                        <article
                            key={p.id}
                            data-testid={`plugin-${p.id}`}
                            className="cyber-card p-5"
                        >
                            <div className="flex items-start justify-between">
                                <div className="min-w-0">
                                    <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                                        {p.category} · v{p.version}
                                    </p>
                                    <h3 className="mt-1 font-mono text-base text-mc-text uppercase tracking-tight truncate">
                                        {p.name}
                                    </h3>
                                </div>
                                <StatusPill status={p.status} />
                            </div>
                            <div className="mt-5 flex items-center justify-between font-mono text-[11px] text-mc-muted">
                                <span className="flex items-center gap-1">
                                    <Download size={12} /> {p.downloads.toLocaleString()}
                                </span>
                                <button
                                    data-testid={`plugin-${p.id}-toggle`}
                                    className="font-mono text-[10px] uppercase tracking-wider text-mc-green hover:underline"
                                >
                                    {p.status === "enabled" ? "disable" : "enable"}
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
