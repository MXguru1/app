import React from "react";
import {
    Lightning,
    MagnifyingGlass,
    Robot,
    ShieldCheck,
    Lock,
    Graph,
    DeviceMobile,
    GlobeHemisphereWest,
    ClipboardText,
    Buildings,
} from "@phosphor-icons/react";

const CAPS = [
    {
        icon: Lightning,
        title: "Multi-Model LLM Router",
        body: "Route queries across 10 providers — Anthropic, OpenAI, Gemini, OpenRouter, Ollama, LM Studio, Deepseek, Kimi/Moonshot, Zhipu GLM, and xAI Grok. Elo-rated model selection with circuit breakers and cost tracking per request.",
    },
    {
        icon: MagnifyingGlass,
        title: "Automated Pentest Pipeline",
        body: "Recon → exploit → report with human approval gates. Integrates Nmap, Nuclei, SQLmap, Metasploit, and custom payloads into a single orchestrated workflow.",
    },
    {
        icon: Robot,
        title: "Agent Swarm Orchestration",
        body: "Zero Trust Architecture for agent-to-agent delegation. Cryptographic bidding, reputation slashing, compartmentalised blackboard — agents that work while you sleep.",
    },
    {
        icon: ShieldCheck,
        title: "War Room — Incident Response",
        body: "Real-time incident coordination panel. Assign tasks, track findings, maintain chain of custody, and generate client-ready reports without leaving the platform.",
    },
    {
        icon: Lock,
        title: "Encrypted Secrets Vault",
        body: "DPAPI-encrypted vault for API keys, credentials, and findings. Zero plaintext-at-rest. Rotating key manager with spend caps to prevent runaway API costs.",
    },
    {
        icon: Graph,
        title: "Knowledge Graph Memory",
        body: "Persistent graph of everything your agents learn. Cross-session context, semantic search across all past findings, and automatic relationship extraction.",
    },
    {
        icon: DeviceMobile,
        title: "Android Forensics Suite",
        body: "ADB-powered device management, data extraction, forensic imaging, and vulnerability assessment — built into the same dashboard as everything else.",
    },
    {
        icon: GlobeHemisphereWest,
        title: "Local-First, Air-Gap Ready",
        body: "No telemetry by default. No external calls unless you configure them. Runs on a laptop, a homelab server, or a classified workstation. You own your data entirely.",
    },
    {
        icon: ClipboardText,
        title: "SOC2-Ready Audit Trail",
        body: "Append-only JSONL audit logs for every authenticated request. Daily rotation. SIEM-compatible. Formal certification by a licensed auditor is a separate engagement.",
    },
    {
        icon: Buildings,
        title: "Multi-Tenant Workspace Isolation",
        body: "Cryptographically isolated workspaces per client. Agents, vaults, generated telemetry, and audit logs are strictly partitioned — Client A's data can never bleed into Client B.",
    },
];

export default function Capabilities() {
    return (
        <section id="capabilities" className="relative py-20 lg:py-28">
            <div className="max-w-7xl mx-auto px-6 lg:px-10">
                <div className="max-w-3xl">
                    <p className="section-tag">// CAPABILITIES</p>
                    <h2 className="mt-4 headline text-3xl sm:text-4xl lg:text-5xl text-mc-text">
                        Everything your security team needs.{" "}
                        <span className="text-mc-muted">Nothing it doesn't.</span>
                    </h2>
                    <p className="mt-5 text-mc-muted max-w-xl">
                        Built for practitioners, hardened for enterprise, deployed on your own
                        hardware.
                    </p>
                </div>

                <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[rgba(57,255,20,0.12)] border border-[rgba(57,255,20,0.12)]">
                    {CAPS.map((c, i) => {
                        const Icon = c.icon;
                        const idx = String(i + 1).padStart(2, "0");
                        return (
                            <article
                                key={c.title}
                                data-testid={`capability-${idx}`}
                                className="cyber-card p-7 lg:p-8 group"
                            >
                                <div className="flex items-center justify-between">
                                    <Icon
                                        size={28}
                                        weight="duotone"
                                        className="text-mc-green"
                                    />
                                    <span className="font-mono text-[10px] tracking-[0.22em] text-mc-muted">
                                        // {idx}
                                    </span>
                                </div>
                                <h3 className="mt-6 font-mono text-base sm:text-lg text-mc-text uppercase tracking-tight group-hover:text-mc-green transition-colors">
                                    {c.title}
                                </h3>
                                <p className="mt-3 text-sm text-mc-muted leading-relaxed">
                                    {c.body}
                                </p>
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
