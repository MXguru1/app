import React from "react";
import { PanelHeader, StatusPill, PanelLoading, PanelError } from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";

export default function AgentSwarm() {
    const { data, error } = usePanelData("/dashboard/agents");
    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-agent-swarm">
            <PanelHeader
                tag="AGENT SWARM"
                title="Autonomous workers"
                subtitle="Zero-trust delegation. Cryptographic bidding. Reputation slashing for under-performing agents."
            />
            {error && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="polling swarm" />}
            {data && (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {data.agents.map((a) => (
                        <article
                            key={a.id}
                            data-testid={`agent-${a.id}`}
                            className="cyber-card p-6"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                                        {a.id}
                                    </p>
                                    <h3 className="mt-1 font-mono text-base text-mc-text uppercase tracking-tight">
                                        {a.name}
                                    </h3>
                                </div>
                                <StatusPill status={a.status} />
                            </div>
                            <p className="mt-4 text-sm text-mc-muted">{a.task}</p>
                            <dl className="mt-5 grid grid-cols-3 gap-3 text-[11px] font-mono">
                                <div>
                                    <dt className="text-mc-muted uppercase tracking-wider">
                                        Reputation
                                    </dt>
                                    <dd className="text-mc-green text-lg">
                                        {a.reputation.toFixed(2)}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-mc-muted uppercase tracking-wider">
                                        Clearance
                                    </dt>
                                    <dd className="text-mc-amber text-lg">{a.clearance}</dd>
                                </div>
                                <div>
                                    <dt className="text-mc-muted uppercase tracking-wider">
                                        Uptime
                                    </dt>
                                    <dd className="text-mc-text text-lg">{a.uptime_h}h</dd>
                                </div>
                            </dl>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
