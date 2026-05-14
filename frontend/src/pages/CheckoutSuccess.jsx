import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { formatApiErrorDetail } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";

export default function CheckoutSuccess() {
    const [params] = useSearchParams();
    const sessionId = params.get("session_id");
    const tier = params.get("tier");
    const { refresh } = useAuth();

    const [status, setStatus] = useState({
        state: "polling",
        payment: null,
        attempts: 0,
        error: "",
    });

    useEffect(() => {
        if (!sessionId) {
            setStatus({
                state: "error",
                payment: null,
                attempts: 0,
                error: "Missing session_id in URL.",
            });
            return;
        }
        let cancelled = false;
        let attempts = 0;
        const maxAttempts = 8;
        const intervalMs = 2000;

        const poll = async () => {
            attempts += 1;
            try {
                const { data } = await api.get(`/checkout/status/${sessionId}`);
                if (cancelled) return;
                if (data.payment_status === "paid") {
                    setStatus({
                        state: "success",
                        payment: data,
                        attempts,
                        error: "",
                    });
                    // Pull the freshly-elevated subscription_tier into the auth context.
                    try {
                        await refresh();
                    } catch {}
                    return;
                }
                if (
                    data.status === "expired" ||
                    data.payment_status === "expired"
                ) {
                    setStatus({
                        state: "expired",
                        payment: data,
                        attempts,
                        error: "",
                    });
                    return;
                }
                if (attempts >= maxAttempts) {
                    setStatus({
                        state: "timeout",
                        payment: data,
                        attempts,
                        error: "",
                    });
                    return;
                }
                setStatus({
                    state: "polling",
                    payment: data,
                    attempts,
                    error: "",
                });
                setTimeout(poll, intervalMs);
            } catch (e) {
                if (cancelled) return;
                setStatus({
                    state: "error",
                    payment: null,
                    attempts,
                    error:
                        formatApiErrorDetail(e.response?.data?.detail) ||
                        e.message,
                });
            }
        };

        poll();
        return () => {
            cancelled = true;
        };
    }, [sessionId, refresh]);

    return (
        <div
            data-testid="checkout-success-page"
            className="scanlines min-h-screen bg-mc-bg flex items-center justify-center px-6"
        >
            <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="relative w-full max-w-xl">
                <div className="terminal p-8 sm:p-10">
                    <p className="section-tag">// CHECKOUT</p>

                    {status.state === "polling" && (
                        <>
                            <h1
                                data-testid="checkout-polling"
                                className="mt-2 headline text-3xl text-mc-text"
                            >
                                Verifying payment
                                <span className="mc-cursor" />
                            </h1>
                            <p className="mt-3 font-mono text-xs text-mc-muted">
                                Attempt {status.attempts} · polling Stripe...
                            </p>
                        </>
                    )}

                    {status.state === "success" && (
                        <>
                            <h1
                                data-testid="checkout-success"
                                className="mt-2 headline text-3xl text-mc-green"
                            >
                                ✓ Payment confirmed
                            </h1>
                            <p className="mt-4 text-sm text-mc-text">
                                Welcome to <strong className="uppercase">{tier}</strong>
                                . Your subscription is active.
                            </p>
                            <p className="mt-2 font-mono text-xs text-mc-muted break-all">
                                session: {sessionId}
                            </p>
                            <div className="mt-7 flex gap-3 flex-wrap">
                                <Link
                                    to="/dashboard"
                                    data-testid="checkout-to-dashboard"
                                    className="btn-cli notched"
                                >
                                    Open Console →
                                </Link>
                                <Link to="/" className="btn-cli ghost">
                                    Home
                                </Link>
                            </div>
                        </>
                    )}

                    {status.state === "expired" && (
                        <>
                            <h1
                                data-testid="checkout-expired"
                                className="mt-2 headline text-3xl text-mc-amber"
                            >
                                Session expired
                            </h1>
                            <p className="mt-4 text-sm text-mc-muted">
                                The Stripe checkout window timed out. No charge was
                                made.
                            </p>
                            <Link to="/#pricing" className="mt-7 btn-cli amber notched">
                                Restart Checkout
                            </Link>
                        </>
                    )}

                    {status.state === "timeout" && (
                        <>
                            <h1
                                data-testid="checkout-timeout"
                                className="mt-2 headline text-3xl text-mc-amber"
                            >
                                Still processing
                            </h1>
                            <p className="mt-4 text-sm text-mc-muted">
                                Stripe hasn't confirmed the payment yet. You'll receive
                                an email when it completes. You can refresh this page or
                                continue.
                            </p>
                            <Link
                                to="/dashboard"
                                className="mt-7 btn-cli ghost"
                            >
                                Continue to Console
                            </Link>
                        </>
                    )}

                    {status.state === "error" && (
                        <>
                            <h1
                                data-testid="checkout-error"
                                className="mt-2 headline text-3xl text-mc-danger"
                            >
                                ✗ Verification failed
                            </h1>
                            <p className="mt-4 font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2 inline-block">
                                {status.error}
                            </p>
                            <Link
                                to="/#pricing"
                                className="mt-7 btn-cli ghost"
                            >
                                Back to Pricing
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
