import React from "react";
import { Link } from "react-router-dom";
import { Lock } from "@phosphor-icons/react";
import { tierLabel } from "../../lib/tiers";

export function PanelHeader({ tag, title, subtitle, actions, testId }) {
    return (
        <div
            data-testid={testId || "panel-header"}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[rgba(57,255,20,0.16)]"
        >
            <div>
                <p className="section-tag">// {tag}</p>
                <h1 className="mt-2 headline text-3xl sm:text-4xl text-mc-text">
                    {title}
                    <span className="mc-cursor" />
                </h1>
                {subtitle && (
                    <p className="mt-2 text-sm text-mc-muted max-w-2xl">{subtitle}</p>
                )}
            </div>
            {actions && <div className="flex gap-2">{actions}</div>}
        </div>
    );
}

export function StatusPill({ status }) {
    const map = {
        online: { cls: "", label: "Online" },
        running: { cls: "", label: "Running" },
        complete: { cls: "", label: "Complete" },
        enabled: { cls: "", label: "Enabled" },
        idle: { cls: "dim", label: "Idle" },
        disabled: { cls: "dim", label: "Disabled" },
        degraded: { cls: "amber", label: "Degraded" },
        awaiting_approval: { cls: "amber", label: "Awaiting Approval" },
        monitoring: { cls: "info", label: "Monitoring" },
        investigating: { cls: "info", label: "Investigating" },
        offline: { cls: "danger", label: "Offline" },
        stopped: { cls: "danger", label: "Stopped" },
        open: { cls: "danger", label: "Open" },
        critical: { cls: "danger", label: "Critical" },
        high: { cls: "danger", label: "High" },
        medium: { cls: "amber", label: "Medium" },
        low: { cls: "dim", label: "Low" },
        resolved: { cls: "dim", label: "Resolved" },
        pending: { cls: "dim", label: "Pending" },
    };
    const cfg = map[status] || { cls: "dim", label: status };
    return (
        <span className={`pill ${cfg.cls}`}>
            <span className="dot" />
            {cfg.label}
        </span>
    );
}

export function PanelLoading({ label = "loading" }) {
    return (
        <div
            data-testid="panel-loading"
            className="font-mono text-xs uppercase tracking-[0.22em] text-mc-muted"
        >
            <span className="mc-cursor">// {label}</span>
        </div>
    );
}

export function PanelError({ message }) {
    return (
        <div
            data-testid="panel-error"
            className="font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2 inline-block"
        >
            ✗ {message}
        </div>
    );
}

/**
 * LockedPanel — shown when user's tier is too low for a feature.
 * Use inside dashboard panels OR as a wrapper around route content.
 */
export function LockedPanel({ requiredTier, panelName, currentTier }) {
    const required = tierLabel(requiredTier);
    return (
        <div
            data-testid="locked-panel"
            className="relative cyber-card notched p-10 sm:p-14 text-center max-w-2xl mx-auto"
        >
            <div className="mx-auto w-14 h-14 border border-mc-amber text-mc-amber flex items-center justify-center">
                <Lock size={26} weight="duotone" />
            </div>
            <p className="mt-6 section-tag">// access denied · clearance insufficient</p>
            <h2 className="mt-3 headline text-3xl text-mc-text">
                {panelName} is locked
            </h2>
            <p className="mt-4 text-sm text-mc-muted leading-relaxed">
                Your operator clearance is{" "}
                <strong className="text-mc-text">{tierLabel(currentTier)}</strong>.
                This panel unlocks at the{" "}
                <strong className="text-mc-amber">{required}</strong> tier.
            </p>
            <div className="mt-7 flex justify-center gap-3 flex-wrap">
                <Link
                    to="/#pricing"
                    data-testid="locked-cta-upgrade"
                    className="btn-cli amber notched"
                >
                    Upgrade to {required} →
                </Link>
                <Link to="/dashboard" className="btn-cli ghost">
                    Back to overview
                </Link>
            </div>
        </div>
    );
}
