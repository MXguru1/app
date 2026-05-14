import React from "react";
import { Link } from "react-router-dom";

/* ─── Sub-components ────────────────────────────────────────── */

const PRODUCT_LINKS = [
    { to: "/#executive-summary", label: "How It Works" },
    { to: "/#capabilities", label: "Capabilities" },
    { to: "/#operators", label: "Operators" },
    { to: "/#pricing", label: "Pricing" },
    { to: "/#faq", label: "FAQ" },
];

const RESOURCE_LINKS = [
    { href: "https://github.com/sovereign-hive/master-chief", label: "GitHub", external: true },
    { href: "mailto:yorhealthduayne@gmail.com", label: "Contact", external: true },
    { to: "/login", label: "Sign In" },
    { to: "/register", label: "Deploy" },
];

function FooterLinkColumn({ title, links }) {
    return (
        <div>
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-mc-muted">{title}</p>
            <ul className="mt-4 space-y-2">
                {links.map((link) => (
                    <li key={link.label}>
                        {link.external ? (
                            <a href={link.href} className="font-mono text-xs text-mc-muted hover:text-mc-green transition-colors" target="_blank" rel="noopener noreferrer">{link.label}</a>
                        ) : (
                            <Link to={link.to} className="font-mono text-xs text-mc-muted hover:text-mc-green transition-colors">{link.label}</Link>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

function FooterBranding() {
    return (
        <div className="flex items-center gap-3">
            <span className="inline-block w-2 h-2 bg-mc-green shadow-[0_0_10px_rgb(57,255,20)]" />
            <span className="font-mono text-xs tracking-[0.22em] text-mc-text uppercase">
                SOVEREIGN/HIVE
            </span>
            <span className="font-mono text-[10px] tracking-[0.3em] text-mc-muted uppercase">
                MASTER·CHIEF
            </span>
        </div>
    );
}

function FooterLegal() {
    return (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="font-mono text-[10px] tracking-[0.22em] text-mc-muted">
                © {new Date().getFullYear()} Sovereign/Hive Pty Ltd · ABN pending
            </span>
            <a href="mailto:yorhealthduayne@gmail.com" className="font-mono text-[10px] tracking-[0.22em] text-mc-muted hover:text-mc-green transition-colors">// CONTACT</a>
        </div>
    );
}

function FooterNav() {
    return (
        <div className="flex flex-wrap gap-x-5 gap-y-2">
            {["SIGN IN", "DEPLOY"].map((label) => (
                <Link
                    key={label}
                    to={label === "SIGN IN" ? "/login" : "/register"}
                    className="font-mono text-[10px] tracking-[0.22em] text-mc-muted hover:text-mc-green uppercase transition-colors"
                >
                    // {label}
                </Link>
            ))}
        </div>
    );
}

/* ─── Main component ────────────────────────────────────────── */

export default function Footer() {
    return (
        <footer className="relative border-t border-[rgba(57,255,20,0.16)] bg-[#050505]">
            <div className="max-w-7xl mx-auto px-6 lg:px-10 py-12">
                <div className="grid sm:grid-cols-3 gap-10">
                    <div>
                        <FooterBranding />
                        <p className="mt-4 text-sm text-mc-muted max-w-xs leading-relaxed">
                            A data-sovereign AI ops platform. Your models, your hardware, your rules.
                        </p>
                    </div>
                    <FooterLinkColumn title="// product" links={PRODUCT_LINKS} />
                    <FooterLinkColumn title="// resources" links={RESOURCE_LINKS} />
                </div>

                <div className="mt-12 pt-6 border-t border-[rgba(57,255,20,0.08)] flex flex-col sm:flex-row justify-between gap-4">
                    <FooterLegal />
                    <FooterNav />
                </div>
            </div>
        </footer>
    );
}
