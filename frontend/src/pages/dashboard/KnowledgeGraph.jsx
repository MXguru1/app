import React from "react";
import { PanelHeader, PanelLoading, PanelError } from "../../components/dashboard/PanelKit";
import { usePanelData } from "../../components/dashboard/usePanelData";

const TYPES = {
    host: "text-mc-green",
    vulnerability: "text-mc-danger",
    identity: "text-mc-amber",
    ioc: "text-mc-info",
    document: "text-mc-muted",
};

export default function KnowledgeGraph() {
    const { data, error } = usePanelData("/dashboard/knowledge");
    return (
        <div className="p-6 lg:p-10 space-y-8" data-testid="panel-knowledge">
            <PanelHeader
                tag="KNOWLEDGE GRAPH"
                title="Cross-session memory"
                subtitle="Every finding, host, identity, and IOC your agents touch is stored as a node with semantic embeddings and relationship extraction."
            />
            {error && <PanelError message={error} />}
            {!data && !error && <PanelLoading label="indexing nodes" />}
            {data && (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {data.nodes.map((n) => (
                        <article
                            key={n.id}
                            data-testid={`node-${n.id}`}
                            className="cyber-card p-5"
                        >
                            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                                {n.id}
                            </p>
                            <h3
                                className={`mt-2 font-mono text-base ${TYPES[n.type] || "text-mc-text"} truncate`}
                            >
                                {n.label}
                            </h3>
                            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-mc-muted">
                                <span className="uppercase tracking-wider">{n.type}</span>
                                <span>
                                    {n.edges} <span className="text-mc-muted/60">edges</span>
                                </span>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
