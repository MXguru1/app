import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const NAV = [
    { id: "capabilities", label: "Capabilities" },
    { id: "personas", label: "Operators" },
    { id: "pricing", label: "Pricing" },
    { id: "faq", label: "FAQ" },
];

export default function Navbar() {
    const { user, logout } = useAuth();
    const [scrolled, setScrolled] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const onLanding = location.pathname === "/";

    useEffect(() => {
        const h = () => setScrolled(window.scrollY > 12);
        h();
        window.addEventListener("scroll", h);
        return () => window.removeEventListener("scroll", h);
    }, []); // scroll handler is self-contained, no external deps needed

    const scrollTo = (id) => {
        if (!onLanding) {
            navigate("/#" + id);
            return;
        }
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        <header
            data-testid="site-navbar"
            className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
                scrolled
                    ? "bg-[#050505]/85 backdrop-blur-md border-b border-[rgba(57,255,20,0.14)]"
                    : "bg-transparent"
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
                <Link
                    to="/"
                    data-testid="site-logo"
                    className="flex items-center gap-3 group"
                >
                    <span className="inline-block w-2 h-2 bg-mc-green shadow-[0_0_10px_rgb(57,255,20)]" />
                    <span className="font-mono text-sm tracking-[0.22em] text-mc-text group-hover:text-mc-green">
                        SOVEREIGN/HIVE
                    </span>
                    <span className="hidden sm:inline font-mono text-[10px] tracking-[0.3em] text-mc-muted">
                        / MASTER·CHIEF
                    </span>
                </Link>

                <nav className="hidden md:flex items-center gap-1">
                    {NAV.map((item) => (
                        <button
                            key={item.id}
                            data-testid={`nav-${item.id}`}
                            onClick={() => scrollTo(item.id)}
                            className="px-3 py-2 font-mono text-xs tracking-[0.18em] uppercase text-mc-muted hover:text-mc-green transition-colors"
                        >
                            // {item.label}
                        </button>
                    ))}
                </nav>

                <div className="flex items-center gap-2">
                    {user ? (
                        <>
                            <Link
                                to="/dashboard"
                                data-testid="nav-dashboard"
                                className="btn-cli text-xs notched"
                            >
                                Open Console
                            </Link>
                            <button
                                data-testid="nav-logout"
                                onClick={async () => {
                                    await logout();
                                    navigate("/");
                                }}
                                className="btn-cli ghost text-xs hidden sm:inline-flex"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                data-testid="nav-login"
                                className="btn-cli ghost text-xs"
                            >
                                Sign in
                            </Link>
                            <Link
                                to="/register"
                                data-testid="nav-register"
                                className="btn-cli text-xs notched"
                            >
                                Deploy →
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
