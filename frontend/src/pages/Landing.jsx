import React, { useEffect } from "react";
import Navbar from "../components/landing/Navbar";
import Hero from "../components/landing/Hero";
import ExecutiveSummary from "../components/landing/ExecutiveSummary";
import Capabilities from "../components/landing/Capabilities";
import Personas from "../components/landing/Personas";
import Pricing from "../components/landing/Pricing";
import FAQ from "../components/landing/FAQ";
import Footer from "../components/landing/Footer";
import { useLocation } from "react-router-dom";

export default function Landing() {
    const location = useLocation();
    useEffect(() => {
        if (location.hash) {
            const el = document.querySelector(location.hash);
            if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 50);
        } else {
            window.scrollTo({ top: 0 });
        }
    }, [location.hash]);

    return (
        <div className="scanlines grain" data-testid="landing-page">
            <Navbar />
            <main>
                <Hero />
                <ExecutiveSummary />
                <Capabilities />
                <Personas />
                <Pricing />
                <FAQ />
            </main>
            <Footer />
        </div>
    );
}
