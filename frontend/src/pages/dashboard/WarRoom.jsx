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

export default function WarRoom() {
    const { user } = useAuth();
    const { data, error, status } = usePanelData("/dashboard/incidents");

    if (status === 403) {
        return (
            <div className="p-6 lg:p-10">
                <LockedPanel
                    panelName="War Room"
                    requiredTier="tactical"
                    currentTier={user?.subscription_tier}
                />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-war-room">
            <PanelHeader
                tag="WAR ROOM"
                title="Incident response"
                subtitle="Real-time coordination. Chain of custody is logged for every assignment, finding, and decision."
            />
            {error && status !== 403 && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="syncing incidents" />}
            {data && (
                <div className="space-y-3">
                    {data.incidents.map((i) => (
                        <article
                            key={i.id}
                            data-testid={`incident-${i.id}`}
                            className="cyber-card p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                        >
                            <div className="md:col-span-2 font-mono text-[11px] tracking-wider text-mc-muted">
                                {i.id}
                            </div>
                            <div className="md:col-span-5 text-mc-text text-sm">
                                {i.title}
                            </div>
                            <div className="md:col-span-2 font-mono text-[11px] uppercase tracking-wider text-mc-muted">
                                @{i.owner}
                            </div>
                            <div className="md:col-span-3 flex flex-wrap items-center gap-2 justify-start md:justify-end">
                                <StatusPill status={i.severity} />
                                <StatusPill status={i.status} />
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
