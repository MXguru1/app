import React from "react";
import {
    PanelHeader,
    PanelLoading,
    PanelError,
    LockedPanel,
} from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";
import { useAuth } from "../../contexts/AuthContext";
import { Buildings, ShieldCheck, Robot } from "@phosphor-icons/react";

export default function Workspaces() {
    const { user } = useAuth();
    const { data, error, status } = usePanelData("/dashboard/workspaces");

    if (status === 403) {
        return (
            <div className="p-6 lg:p-10">
                <LockedPanel
                    panelName="Workspaces"
                    requiredTier="strategic"
                    currentTier={user?.subscription_tier}
                />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-workspaces">
            <PanelHeader
                tag="WORKSPACES"
                title="Multi-tenant isolation"
                subtitle="Each workspace is cryptographically partitioned. Agents, vaults, and audit logs cannot bleed across tenants."
                actions={
                    <button data-testid="workspace-new" className="btn-cli text-xs">
                        + New Workspace
                    </button>
                }
            />
            {error && status !== 403 && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="enumerating tenants" />}
            {data && (
                <div className="grid md:grid-cols-3 gap-6">
                    {data.workspaces.map((w) => (
                        <article
                            key={w.id}
                            data-testid={`workspace-${w.id}`}
                            className="cyber-card notched p-6"
                        >
                            <div className="flex items-center justify-between">
                                <Buildings size={26} weight="duotone" className="text-mc-green" />
                                <span className="pill info">
                                    <span className="dot" /> {w.tier}
                                </span>
                            </div>
                            <h3 className="mt-5 font-mono text-base text-mc-text uppercase tracking-tight">
                                {w.name}
                            </h3>
                            <p className="mt-1 text-sm text-mc-muted">{w.client}</p>
                            <dl className="mt-5 grid grid-cols-2 gap-3 font-mono text-[11px]">
                                <div>
                                    <dt className="text-mc-muted uppercase tracking-wider">
                                        Agents
                                    </dt>
                                    <dd className="text-mc-green text-lg flex items-center gap-1">
                                        <Robot size={14} /> {w.agents}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-mc-muted uppercase tracking-wider">
                                        Isolated
                                    </dt>
                                    <dd className="text-mc-amber text-lg flex items-center gap-1">
                                        <ShieldCheck size={14} />{" "}
                                        {w.isolated ? "yes" : "no"}
                                    </dd>
                                </div>
                            </dl>
                            <p className="mt-4 font-mono text-[10px] tracking-wider text-mc-muted uppercase">
                                created · {w.created}
                            </p>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
