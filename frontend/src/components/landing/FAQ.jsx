import React from "react";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "../ui/accordion";

const FAQS = [
    {
        q: "Does my data leave my machine?",
        a: "No — unless you explicitly configure an external model provider (OpenRouter, Anthropic, etc.). By default, Master Chief routes queries to your local Ollama or LM Studio instance. There is zero telemetry. The only outbound traffic is what you set up yourself.",
    },
    {
        q: 'What does "local-first" mean in practice?',
        a: "It means the platform runs on your hardware, stores data in your SQLite databases, and uses your model providers. You can use it completely offline. No account, no cloud sync, no vendor lock-in. The paid subscription unlocks features — it does not host your data.",
    },
    {
        q: "How does billing work? Is there a free trial?",
        a: "The Free tier is permanently free — install from GitHub and self-host. Paid tiers are billed monthly in AUD via Stripe. Click any paid tier to go straight to secure Stripe checkout — your license key is emailed to you seconds after payment. 14-day refund policy on paid tiers. Cancel any time — no contract.",
    },
    {
        q: "Can I run it on a Windows machine? Linux? Mac?",
        a: "Yes to all three. Master Chief is Python + React — no platform-specific binaries required. Tested on Windows 11, Ubuntu 22.04, and macOS Ventura. The pentest modules have the widest tool coverage on Linux, but the core platform is fully cross-platform.",
    },
    {
        q: "What LLM providers does it support?",
        a: "10 verified providers: Anthropic (Claude), OpenAI (GPT-4/o), Google Gemini, OpenRouter, Ollama, LM Studio, Deepseek, Kimi/Moonshot, Zhipu GLM, and xAI Grok. The model router benchmarks them and routes to the best available option based on your configuration.",
    },
    {
        q: 'Does "SOC2-Ready" mean you\'re SOC2 certified?',
        a: 'No — and we won\'t claim that. SOC2 certification requires a licensed CPA auditor to formally attest your controls. "SOC2-Ready" means Master Chief produces the exact evidence that auditor needs: append-only access logs, key rotation history, RBAC records, and a one-click Compliance Evidence Pack.',
    },
    {
        q: "Is this enterprise-ready?",
        a: "Yes. Completed hardening includes: WAL-mode SQLite, WebSocket backpressure guards, rate limiting on all sensitive routes (SlowAPI global middleware), full SOC2-style audit logging, security response headers (CSP, HSTS, X-Frame-Options), secrets startup validator, SBOMs, dependency vulnerability sweep, and 3-tier clearance-based RBAC.",
    },
    {
        q: "Can MSSPs white-label it?",
        a: "Yes — on the Strategic tier. You get white-label rights, per-client instance deployment, and a dedicated CSM. Revenue-share MSSP licensing is available for high-volume partners. Contact us to discuss.",
    },
];

export default function FAQ() {
    return (
        <section id="faq" className="relative py-20 lg:py-28 bg-[#070707]">
            <div className="max-w-5xl mx-auto px-6 lg:px-10">
                <div className="max-w-3xl">
                    <p className="section-tag">// FAQ</p>
                    <h2 className="mt-4 headline text-3xl sm:text-4xl lg:text-5xl text-mc-text">
                        Common questions.
                    </h2>
                </div>

                <Accordion
                    type="single"
                    collapsible
                    className="mt-12 border-t border-[rgba(57,255,20,0.16)]"
                    data-testid="faq-accordion"
                >
                    {FAQS.map((f, i) => (
                        <AccordionItem
                            key={f.q}
                            value={`item-${i}`}
                            className="border-b border-[rgba(57,255,20,0.16)]"
                        >
                            <AccordionTrigger
                                data-testid={`faq-q-${i}`}
                                className="text-left font-mono text-sm sm:text-base uppercase tracking-tight text-mc-text hover:text-mc-green hover:no-underline py-5"
                            >
                                <span className="text-mc-muted mr-3 font-mono text-xs">
                                    [{String(i + 1).padStart(2, "0")}]
                                </span>
                                {f.q}
                            </AccordionTrigger>
                            <AccordionContent className="text-mc-muted leading-relaxed pb-6 pl-10">
                                {f.a}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </div>
        </section>
    );
}
