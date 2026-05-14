import React, { useEffect, useState } from "react";

/**
 * Live Telemetry — Semaphore(1) Serialized Queue visualizer.
 * Renders a "traffic cop" line: ONE gateway slot, queued workers waiting,
 * tokens streaming out at 70 t/s while the cycle runs.
 */
function SemaphoreTicker() {
    const [tick, setTick] = useState(0);
    useEffect(() => {
        const id = setInterval(() => setTick((t) => t + 1), 1100);
        return () => clearInterval(id);
    }, []); // interval is self-contained, no external deps needed

    const queue = ["recon", "sentry", "guard", "smith", "audit", "drag-n"];
    const active = queue[tick % queue.length];
    const tps = 68 + (tick % 5);

    return (
        <div
            data-testid="semaphore-ticker"
            className="mt-8 terminal p-5 sm:p-6 font-mono text-[12px] sm:text-[13px]"
        >
            <div className="flex items-center justify-between border-b border-[rgba(57,255,20,0.18)] pb-3 mb-4">
                <p className="text-mc-amber tracking-[0.22em] uppercase text-[10px]">
                    // live telemetry · serialized queue gateway
                </p>
                <span className="text-mc-muted text-[10px] tracking-wider uppercase">
                    semaphore(1) · 12GB VRAM
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-3">
                    <p className="text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        agents in queue
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {queue.map((q) => (
                            <span
                                key={q}
                                data-testid={`queue-${q}`}
                                className={`px-2 py-0.5 border text-[10px] uppercase tracking-wider ${
                                    q === active
                                        ? "border-mc-green text-mc-green bg-[rgba(57,255,20,0.08)]"
                                        : "border-[rgba(224,224,224,0.18)] text-mc-muted"
                                }`}
                            >
                                {q}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="md:col-span-5">
                    <p className="text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        gateway → vram → tokens
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                        <span className="px-2 py-1 border border-mc-amber text-mc-amber text-[10px] uppercase tracking-wider">
                            sem(1)
                        </span>
                        <span className="text-mc-muted">→</span>
                        <span className="px-2 py-1 border border-mc-green text-mc-green text-[10px] uppercase tracking-wider">
                            {active}
                        </span>
                        <span className="text-mc-muted">→</span>
                        <span className="flex-1 relative h-2 border border-[rgba(57,255,20,0.3)] overflow-hidden">
                            <span
                                key={tick}
                                className="absolute inset-y-0 left-0 bg-mc-green"
                                style={{
                                    width: "100%",
                                    animation: "mc-stream 1s linear",
                                }}
                            />
                        </span>
                        <span className="text-mc-green text-[11px] tabular-nums">
                            {tps} t/s
                        </span>
                    </div>
                    <p className="mt-2 text-[10px] tracking-wider text-mc-muted">
                        radix-cached prefix · iq3_m quants · prefill amortised
                    </p>
                </div>

                <div className="md:col-span-4">
                    <p className="text-[10px] tracking-[0.22em] uppercase text-mc-muted">
                        zero disk-offload
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                        <Cell label="serialized" value="1 of 1" colour="text-mc-green" />
                        <Cell label="queued" value={queue.length - 1} colour="text-mc-amber" />
                        <Cell label="dropped" value="0" colour="text-mc-green" />
                        <Cell label="vram free" value="5.0 GB" colour="text-mc-info" />
                    </div>
                </div>
            </div>

            <style>{`@keyframes mc-stream { from { transform: translateX(-100%); } to { transform: translateX(0%); } }`}</style>
        </div>
    );
}

function Cell({ label, value, colour }) {
    return (
        <div className="border border-[rgba(57,255,20,0.16)] p-2">
            <p className="text-[9px] tracking-[0.22em] uppercase text-mc-muted">
                {label}
            </p>
            <p className={`text-base ${colour} font-bold`}>{value}</p>
        </div>
    );
}

export default function ExecutiveSummary() {
    return (
        <section
            id="executive-summary"
            data-testid="executive-summary"
            className="relative py-20 lg:py-28 border-y border-[rgba(57,255,20,0.16)] bg-gradient-to-b from-[#070707] via-[#050505] to-[#070707]"
        >
            <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
            <div className="relative max-w-6xl mx-auto px-6 lg:px-10">
                <p className="section-tag">// EXECUTIVE SUMMARY</p>
                <h2
                    data-testid="exec-title"
                    className="mt-3 headline text-4xl sm:text-5xl lg:text-6xl text-mc-text"
                >
                    THE SOVEREIGN HIVE
                </h2>
                <p className="mt-4 font-mono text-lg sm:text-xl text-mc-green font-bold tracking-tight">
                    Apex Intelligence. Local Silicon. Absolute Defense.
                </p>

                <div className="mt-10 space-y-6 max-w-4xl text-mc-text leading-relaxed text-base sm:text-[17px]">
                    <p>
                        <strong className="text-mc-text font-bold">
                            The architecture of security has shifted.
                        </strong>{" "}
                        For decades, the industry relied on reactive, rule-based
                        filters that left human analysts drowning in alert fatigue.
                        Then came the Cloud AI era — promising speed, but delivering
                        only{" "}
                        <span className="text-mc-danger font-semibold">
                            data-leaks
                        </span>
                        ,{" "}
                        <span className="text-mc-danger font-semibold">
                            vendor censorship
                        </span>
                        , and{" "}
                        <span className="text-mc-danger font-semibold">
                            unacceptable latency
                        </span>
                        .
                    </p>
                    <p className="font-mono text-xl sm:text-2xl text-mc-amber font-extrabold tracking-tight uppercase">
                        Master Chief is the breach in that wall.
                    </p>
                    <p>
                        The Sovereign Hive is a{" "}
                        <strong className="text-mc-green">
                            battle-hardened, multi-agent AI ecosystem
                        </strong>{" "}
                        designed for{" "}
                        <strong className="text-mc-text">
                            Autonomous Defensive Dominance
                        </strong>
                        . We have successfully decomposed the complex requirements
                        of an elite Security Operations Center into{" "}
                        <strong className="text-mc-green">
                            12 independently scalable Service Packages
                        </strong>
                        , unified by a single, local-first brain.
                    </p>
                </div>

                {/* Section 1 */}
                <article
                    data-testid="exec-section-1"
                    className="mt-14 grid lg:grid-cols-12 gap-8"
                >
                    <div className="lg:col-span-1">
                        <span className="block headline text-5xl text-mc-green">01</span>
                    </div>
                    <div className="lg:col-span-11">
                        <h3 className="headline text-2xl sm:text-3xl text-mc-text">
                            Breaching the Bottleneck:{" "}
                            <span className="text-mc-green">Latency Vaporized</span>
                        </h3>
                        <p className="mt-4 text-mc-muted text-base leading-relaxed">
                            The industry said you couldn't run a world-class swarm on
                            consumer hardware.{" "}
                            <strong className="text-mc-text">
                                We proved them wrong.
                            </strong>{" "}
                            By engineering a custom{" "}
                            <strong className="text-mc-amber">
                                Serialized Queue Gateway
                            </strong>{" "}
                            and moving to{" "}
                            <strong className="text-mc-amber">
                                Radix-Cached prefix sharing
                            </strong>
                            , we eliminated the "Prefill Tax."
                        </p>
                        <ul className="mt-5 space-y-3">
                            <li className="flex gap-3">
                                <span className="text-mc-green font-bold">→</span>
                                <span>
                                    <strong className="text-mc-text">The Result:</strong>{" "}
                                    A 6-agent Socratic logic loop that used to take{" "}
                                    <span className="line-through text-mc-muted">
                                        minutes
                                    </span>{" "}
                                    now completes in{" "}
                                    <strong className="text-mc-green">seconds</strong>.
                                </span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-mc-green font-bold">→</span>
                                <span>
                                    <strong className="text-mc-text">The Edge:</strong>{" "}
                                    Our{" "}
                                    <strong className="text-mc-amber">
                                        IQ3_M Importance Matrix
                                    </strong>{" "}
                                    quants let massive 14B reasoning models breathe on
                                    12GB VRAM, leaving a{" "}
                                    <strong className="text-mc-green">
                                        5GB Context Runway
                                    </strong>{" "}
                                    for long-context forensic audits.
                                </span>
                            </li>
                        </ul>

                        <SemaphoreTicker />
                    </div>
                </article>

                {/* Section 2 */}
                <article
                    data-testid="exec-section-2"
                    className="mt-14 grid lg:grid-cols-12 gap-8"
                >
                    <div className="lg:col-span-1">
                        <span className="block headline text-5xl text-mc-amber">02</span>
                    </div>
                    <div className="lg:col-span-11">
                        <h3 className="headline text-2xl sm:text-3xl text-mc-text">
                            The Swarm:{" "}
                            <span className="text-mc-amber">A Digital Meritocracy</span>
                        </h3>
                        <p className="mt-4 text-mc-muted text-base leading-relaxed">
                            The Hive is{" "}
                            <strong className="text-mc-text">
                                not a single chatbot
                            </strong>
                            ; it is a specialized strike team.
                        </p>
                        <div className="mt-5 grid sm:grid-cols-3 gap-4">
                            <div className="cyber-card p-5">
                                <p className="pill danger w-fit">
                                    <span className="dot" /> Red Team
                                </p>
                                <p className="mt-3 text-sm text-mc-text leading-relaxed">
                                    Powered by unrestricted{" "}
                                    <strong>Abliterated</strong> tiers
                                    (Heretic / Dragon), the Hive generates
                                    high-fidelity adversarial weapons to test its
                                    own armor.
                                </p>
                            </div>
                            <div className="cyber-card p-5">
                                <p className="pill info w-fit">
                                    <span className="dot" /> Blue Team
                                </p>
                                <p className="mt-3 text-sm text-mc-text leading-relaxed">
                                    Leveraging the Apex Stack, agents perform{" "}
                                    <strong>nanosecond syscall containment</strong>{" "}
                                    via eBPF tripwires at the kernel.
                                </p>
                            </div>
                            <div className="cyber-card p-5">
                                <p className="pill w-fit">
                                    <span className="dot" /> Socratic Loop
                                </p>
                                <p className="mt-3 text-sm text-mc-text leading-relaxed">
                                    Nothing reaches your desk without verified
                                    consensus. Builders, auditors, and contrarians
                                    work governed by a{" "}
                                    <strong>Zero-Trust RBAC spine</strong>.
                                </p>
                            </div>
                        </div>
                    </div>
                </article>

                {/* Section 3 */}
                <article
                    data-testid="exec-section-3"
                    className="mt-14 grid lg:grid-cols-12 gap-8"
                >
                    <div className="lg:col-span-1">
                        <span className="block headline text-5xl text-mc-info">03</span>
                    </div>
                    <div className="lg:col-span-11">
                        <h3 className="headline text-2xl sm:text-3xl text-mc-text">
                            Total{" "}
                            <span className="text-mc-info">Physical Sovereignty</span>
                        </h3>
                        <p className="mt-4 text-mc-muted text-base leading-relaxed">
                            We treat data residency as a{" "}
                            <strong className="text-mc-text">
                                kinetic requirement
                            </strong>
                            . By bridging the Windows "Brain" to a Linux "Nervous
                            System" via a high-performance{" "}
                            <strong className="text-mc-info">
                                gRPC Spinal Cord
                            </strong>
                            , the Hive interacts with your hardware at the kernel
                            level.
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3 font-mono text-sm uppercase tracking-wider">
                            <span className="px-4 py-2 border border-mc-green text-mc-green">
                                <strong>Your Weights.</strong>
                            </span>
                            <span className="px-4 py-2 border border-mc-amber text-mc-amber">
                                <strong>Your Silicon.</strong>
                            </span>
                            <span className="px-4 py-2 border border-mc-info text-mc-info">
                                <strong>Your DNA.</strong>
                            </span>
                        </div>
                    </div>
                </article>

                {/* Section 4 */}
                <article
                    data-testid="exec-section-4"
                    className="mt-14 grid lg:grid-cols-12 gap-8"
                >
                    <div className="lg:col-span-1">
                        <span className="block headline text-5xl text-mc-green">04</span>
                    </div>
                    <div className="lg:col-span-11">
                        <h3 className="headline text-2xl sm:text-3xl text-mc-text">
                            The Maturity Threshold:{" "}
                            <span className="text-mc-green">100% Shipped</span>
                        </h3>
                        <p className="mt-4 text-mc-muted text-base leading-relaxed">
                            <strong className="text-mc-text">
                                This isn't a roadmap of "maybes."
                            </strong>{" "}
                            As of May 2026, the Apex Sovereign Architecture is{" "}
                            <strong className="text-mc-green">code-complete</strong>.
                            With{" "}
                            <strong className="text-mc-green">
                                718+ passing tests
                            </strong>{" "}
                            and{" "}
                            <strong className="text-mc-green">
                                all 12 SPs in active "Live Fire" deployment
                            </strong>
                            , the engine is stabilized. We have moved from the
                            "Experimental" to the{" "}
                            <strong className="text-mc-amber">"Kinetic."</strong>
                        </p>
                        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-px bg-[rgba(57,255,20,0.16)] border border-[rgba(57,255,20,0.16)]">
                            {[
                                { v: "12 / 12", l: "Service Packages" },
                                { v: "718+", l: "Passing Tests" },
                                { v: "0", l: "Failure Baseline" },
                                { v: "100%", l: "Code Complete" },
                            ].map((s) => (
                                <div key={s.l} className="bg-mc-bg p-5">
                                    <p className="headline text-3xl text-mc-green">
                                        {s.v}
                                    </p>
                                    <p className="mt-1 font-mono text-[10px] tracking-[0.18em] uppercase text-mc-muted">
                                        {s.l}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </article>

                {/* Final salvo */}
                <div className="mt-16 text-center max-w-3xl mx-auto">
                    <p className="headline text-2xl sm:text-3xl lg:text-4xl text-mc-text">
                        The World is Moving at{" "}
                        <span className="text-mc-danger">Machine Speed.</span>
                    </p>
                    <p className="mt-5 text-mc-muted text-base sm:text-lg leading-relaxed">
                        The Sovereign Hive ensures you aren't just{" "}
                        <em className="text-mc-text">watching</em> the evolution —{" "}
                        <strong className="text-mc-green">
                            you are directing it.
                        </strong>
                    </p>
                </div>
            </div>
        </section>
    );
}
