import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    House,
    Cpu,
    Robot,
    Siren,
    Lock,
    Graph,
    Crosshair,
    ClipboardText,
    Buildings,
    GearSix,
    SignOut,
    Plugs,
    LockKey,
    ChartLine,
} from "@phosphor-icons/react";
import { useAuth } from "../../contexts/AuthContext";
import { canAccessTier, tierLabel } from "../../lib/tiers";

const NAV = [
    { to: "/dashboard", end: true, icon: House, label: "Overview", code: "00", tier: "free" },
    { to: "/dashboard/llm-router", icon: Cpu, label: "LLM Router", code: "01", tier: "free" },
    { to: "/dashboard/spend", icon: ChartLine, label: "LLM Spend", code: "02", tier: "free" },
    { to: "/dashboard/agents", icon: Robot, label: "Agent Swarm", code: "03", tier: "free" },
    { to: "/dashboard/war-room", icon: Siren, label: "War Room", code: "04", tier: "tactical" },
    { to: "/dashboard/vault", icon: Lock, label: "Encrypted Vault", code: "05", tier: "free" },
    { to: "/dashboard/knowledge", icon: Graph, label: "Knowledge Graph", code: "06", tier: "free" },
    { to: "/dashboard/pentest", icon: Crosshair, label: "Pentest Pipeline", code: "07", tier: "free" },
    { to: "/dashboard/audit", icon: ClipboardText, label: "Audit Logs", code: "08", tier: "free" },
    { to: "/dashboard/plugins", icon: Plugs, label: "Plugins", code: "09", tier: "command" },
    { to: "/dashboard/workspaces", icon: Buildings, label: "Workspaces", code: "10", tier: "strategic" },
    { to: "/dashboard/settings", icon: GearSix, label: "Settings", code: "11", tier: "free" },
];

export default function DashboardLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const userTier = user?.subscription_tier || "free";

    return (
        <div data-testid="dashboard-layout" className="scanlines min-h-screen bg-mc-bg text-mc-text flex">
            <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-[rgba(57,255,20,0.16)] bg-[#070707]">
                <div className="px-6 h-16 flex items-center border-b border-[rgba(57,255,20,0.16)]">
                    <span className="inline-block w-2 h-2 bg-mc-green shadow-[0_0_10px_rgb(57,255,20)] mr-3" />
                    <div>
                        <p className="font-mono text-xs tracking-[0.22em] text-mc-text">
                            SOVEREIGN/HIVE
                        </p>
                        <p className="font-mono text-[10px] tracking-[0.3em] text-mc-muted">
                            MASTER·CHIEF v0.1
                        </p>
                    </div>
                </div>

                <nav className="flex-1 py-6 overflow-y-auto">
                    <p className="px-6 mb-3 font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        // panels
                    </p>
                    <ul className="space-y-px">
                        {NAV.map((n) => {
                            const Icon = n.icon;
                            const allowed = canAccessTier(userTier, n.tier);
                            return (
                                <li key={n.to}>
                                    <NavLink
                                        to={n.to}
                                        end={n.end}
                                        data-testid={`side-nav-${n.code}`}
                                        title={
                                            allowed
                                                ? n.label
                                                : `${n.label} — requires ${tierLabel(n.tier)}`
                                        }
                                        className={({ isActive }) =>
                                            `flex items-center gap-3 px-6 py-2.5 font-mono text-sm tracking-tight border-l-2 transition-colors ${
                                                isActive
                                                    ? "bg-[rgba(57,255,20,0.06)] border-mc-green text-mc-green"
                                                    : allowed
                                                      ? "border-transparent text-mc-muted hover:text-mc-text hover:bg-[rgba(255,255,255,0.02)]"
                                                      : "border-transparent text-mc-dim opacity-60 hover:opacity-90"
                                            }`
                                        }
                                    >
                                        <Icon size={16} weight="duotone" />
                                        <span className="text-mc-muted/70 mr-1 font-mono text-[10px]">
                                            {n.code}
                                        </span>
                                        <span className="uppercase tracking-wide text-xs flex-1">
                                            {n.label}
                                        </span>
                                        {!allowed && (
                                            <LockKey size={12} weight="bold" className="text-mc-amber" />
                                        )}
                                    </NavLink>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="border-t border-[rgba(57,255,20,0.16)] p-5">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 border border-mc-green/50 text-mc-green flex items-center justify-center font-mono text-xs">
                            {user?.name?.[0]?.toUpperCase() || "?"}
                        </div>
                        <div className="min-w-0">
                            <p
                                data-testid="dashboard-user-name"
                                className="font-mono text-xs text-mc-text truncate"
                            >
                                {user?.name || "Operator"}
                            </p>
                            <p
                                data-testid="dashboard-user-tier"
                                className="font-mono text-[10px] text-mc-muted truncate"
                            >
                                {tierLabel(userTier).toUpperCase()} · CLR-{user?.clearance ?? 0} · {user?.role}
                            </p>
                        </div>
                    </div>
                    <button
                        data-testid="dashboard-logout"
                        onClick={async () => {
                            navigate("/");
                            await logout();
                        }}
                        className="mt-4 btn-cli ghost w-full text-xs"
                    >
                        <SignOut size={14} weight="bold" /> Sign out
                    </button>
                </div>
            </aside>

            <div className="flex-1 min-w-0 flex flex-col">
                <div className="lg:hidden border-b border-[rgba(57,255,20,0.16)] px-5 h-14 flex items-center justify-between bg-[#070707]">
                    <p className="font-mono text-xs tracking-[0.22em] text-mc-text">
                        SOVEREIGN/HIVE
                    </p>
                    <button
                        data-testid="dashboard-mobile-logout"
                        onClick={async () => {
                            navigate("/");
                            await logout();
                        }}
                        className="font-mono text-[10px] tracking-[0.22em] text-mc-muted uppercase"
                    >
                        // sign out
                    </button>
                </div>

                <main className="flex-1 overflow-y-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
