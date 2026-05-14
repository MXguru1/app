import React from "react";
import { PanelHeader, PanelLoading, PanelError } from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";

const statusColor = (s) =>
    s >= 500 ? "text-mc-danger" : s >= 400 ? "text-mc-amber" : "text-mc-green";

export default function AuditLogs() {
    const { data, error } = usePanelData("/dashboard/audit");
    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-audit">
            <PanelHeader
                tag="AUDIT LOG"
                title="Append-only JSONL"
                subtitle="Every authenticated request is recorded. Daily rotation. SIEM-compatible. Format: NDJSON."
                actions={
                    <span className="pill info">
                        <span className="dot" /> SOC2-Ready
                    </span>
                }
            />
            {error && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="tailing log stream" />}
            {data && (
                <div className="cyber-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm font-mono">
                            <thead>
                                <tr className="text-left text-mc-muted text-[10px] tracking-[0.22em] uppercase border-b border-[rgba(57,255,20,0.16)]">
                                    <th className="py-3 px-5">Timestamp</th>
                                    <th className="px-3">User</th>
                                    <th className="px-3">Clr</th>
                                    <th className="px-3">IP</th>
                                    <th className="px-3">Path</th>
                                    <th className="px-3">Status</th>
                                    <th className="px-3">ms</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.events.map((e, i) => (
                                    <tr
                                        key={`${e.ts}-${e.path}`}
                                        data-testid={`audit-row-${i}`}
                                        className="border-b border-[rgba(255,255,255,0.04)]"
                                    >
                                        <td className="py-3 px-5 text-mc-muted text-[11px]">
                                            {e.ts}
                                        </td>
                                        <td className="px-3 text-mc-text">{e.user}</td>
                                        <td className="px-3 text-mc-amber">{e.clearance}</td>
                                        <td className="px-3 text-mc-muted">{e.ip}</td>
                                        <td className="px-3 text-mc-text">{e.path}</td>
                                        <td className={`px-3 ${statusColor(e.status)}`}>
                                            {e.status}
                                        </td>
                                        <td className="px-3 text-mc-muted">
                                            {e.duration_ms}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
