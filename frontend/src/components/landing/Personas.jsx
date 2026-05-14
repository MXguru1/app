import React from "react";
import {
    Crosshair,
    Buildings,
    Cpu,
    Storefront,
    Code,
    Bank,
} from "@phosphor-icons/react";

const PERSONAS = [
    {
        icon: Crosshair,
        title: "Pentesters & Red Teams",
        body: "Replace 6 disconnected tools with one platform. Run automated recon-to-report pipelines while you focus on the high-value adversary emulation.",
    },
    {
        icon: Buildings,
        title: "Security Operations Centres",
        body: "Single pane of glass for multi-model AI, agent swarms, and incident response. Full audit trail for compliance. Runs on your infrastructure — not a vendor's cloud.",
    },
    {
        icon: Cpu,
        title: "AI / ML Infrastructure Engineers",
        body: "Stop wiring together model providers manually. Master Chief routes, tracks cost, handles failures, and benchmarks quality across every provider you use.",
    },
    {
        icon: Storefront,
        title: "MSSPs & Boutique Firms",
        body: "White-label the platform per client. Per-instance pricing, full isolation, client-ready reporting. Turn a week-long engagement into a 3-day one.",
    },
    {
        icon: Code,
        title: "Solo Researchers & Indie Hackers",
        body: "Get the capabilities of a full security team without the team. $49/mo for everything core — model router, knowledge graph, encrypted vault, and audit logs.",
    },
    {
        icon: Bank,
        title: "Defence & Government",
        body: "Fully on-premise. Zero external dependencies. SBOM published. Clearance-level RBAC. Essential Eight aligned. IRAP assessment pathway on request.",
    },
];

export default function Personas() {
    return (
        <section id="personas" className="relative py-20 lg:py-28 bg-[#070707]">
            <div className="max-w-7xl mx-auto px-6 lg:px-10">
                <div className="max-w-3xl">
                    <p className="section-tag">// WHO IT'S FOR</p>
                    <h2 className="mt-4 headline text-3xl sm:text-4xl lg:text-5xl text-mc-text">
                        Built for people who ship{" "}
                        <span className="text-mc-amber">real security work.</span>
                    </h2>
                </div>

                <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {PERSONAS.map((p, i) => {
                        const Icon = p.icon;
                        return (
                            <article
                                key={p.title}
                                data-testid={`persona-${i + 1}`}
                                className="cyber-card notched p-7 group"
                            >
                                <div className="w-12 h-12 border border-[rgba(255,176,0,0.4)] flex items-center justify-center text-mc-amber">
                                    <Icon size={22} weight="duotone" />
                                </div>
                                <h3 className="mt-6 font-mono text-base text-mc-text uppercase tracking-tight group-hover:text-mc-amber transition-colors">
                                    {p.title}
                                </h3>
                                <p className="mt-3 text-sm text-mc-muted leading-relaxed">
                                    {p.body}
                                </p>
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
