import React from "react";
import { PanelHeader, StatusPill, PanelLoading, PanelError } from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";
import { useAuth } from "../../contexts/AuthContext";

export default function Overview() {
    const { user } = useAuth();
    const { data, error } = usePanelData("/dashboard/overview");

    return (
        <div className="p-6 lg:p-10 space-y-10" data-testid="panel-overview">
            <PanelHeader
                tag="OVERVIEW"
                title={`Welcome, ${user?.name || "Operator"}`}
                subtitle={`Clearance-${user?.clearance ?? 0} session active. Master Chief node operational. ${new Date().toUTCString()}`}
                actions={
                    <span className="pill">
                        <span className="dot" /> Node Online
                    </span>
                }
            />

            {error && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="fetching telemetry" />}

            {data && (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-[rgba(57,255,20,0.16)] border border-[rgba(57,255,20,0.16)]">
                        {[
                            { v: data.stats.api_routes, l: "API Routes" },
                            { v: data.stats.providers, l: "LLM Providers" },
                            { v: data.stats.active_agents, l: "Active Agents" },
                            { v: data.stats.open_incidents, l: "Open Incidents" },
                            { v: data.stats.data_leaks, l: "Data Leaks" },
                        ].map((s) => (
                            <div
                                key={s.l}
                                data-testid={`overview-stat-${s.l.toLowerCase().replace(/\s/g, "-")}`}
                                className="bg-mc-bg p-6"
                            >
                                <p className="headline text-4xl text-mc-green">{s.v}</p>
                                <p className="mt-2 font-mono text-[11px] tracking-[0.18em] uppercase text-mc-muted">
                                    {s.l}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="grid lg:grid-cols-5 gap-8">
                        <div className="lg:col-span-3 cyber-card p-6">
                            <p className="section-tag mb-4">// active pipeline</p>
                            <table className="w-full text-sm font-mono">
                                <thead>
                                    <tr className="text-left text-mc-muted text-[11px] tracking-[0.18em] uppercase border-b border-[rgba(57,255,20,0.16)]">
                                        <th className="py-2">Phase</th>
                                        <th>Tools</th>
                                        <th>Started</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.active_pipeline.map((p) => (
                                        <tr
                                            key={p.id}
                                            className="border-b border-[rgba(255,255,255,0.04)]"
                                        >
                                            <td className="py-3 text-mc-text">{p.phase}</td>
                                            <td className="text-mc-muted">
                                                {p.tools.join(", ")}
                                            </td>
                                            <td className="text-mc-muted">{p.started}</td>
                                            <td>
                                                <StatusPill status={p.status} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="lg:col-span-2 cyber-card p-6">
                            <p className="section-tag mb-4">// recent incidents</p>
                            <ul className="space-y-4">
                                {data.recent_incidents.map((i) => (
                                    <li
                                        key={i.id}
                                        data-testid={`overview-incident-${i.id}`}
                                        className="border-l-2 border-mc-amber pl-4"
                                    >
                                        <p className="font-mono text-[11px] tracking-wider text-mc-muted">
                                            {i.id} · {i.owner}
                                        </p>
                                        <p className="mt-1 text-sm text-mc-text">
                                            {i.title}
                                        </p>
                                        <div className="mt-2">
                                            <StatusPill status={i.severity} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
