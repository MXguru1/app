import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { formatApiErrorDetail } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { devLog } from "../lib/logger";

const MAX_ATTEMPTS = 8;
const INTERVAL_MS = 2000;

/* ─── Polling hook ──────────────────────────────────────────────── */

function useCheckoutPoller(sessionId, refresh) {
    const [status, setStatus] = useState(() => ({
        state: sessionId ? "polling" : "error",
        payment: null,
        attempts: 0,
        error: sessionId ? "" : "Missing session_id in URL.",
    }));

    const poll = useCallback(async (attempt, signal) => {
        try {
            const { data } = await api.get(`/checkout/status/${sessionId}`);
            if (signal.cancelled) return;

            if (data.payment_status === "paid") {
                setStatus({ state: "success", payment: data, attempts: attempt, error: "" });
                try {
                    await refresh();
                } catch (err) {
                    devLog.error("Failed to refresh auth after checkout:", err);
                }
                return;
            }
            if (data.status === "expired" || data.payment_status === "expired") {
                setStatus({ state: "expired", payment: data, attempts: attempt, error: "" });
                return;
            }
            if (attempt >= MAX_ATTEMPTS) {
                setStatus({ state: "timeout", payment: data, attempts: attempt, error: "" });
                return;
            }
            setStatus({ state: "polling", payment: data, attempts: attempt, error: "" });
            setTimeout(() => poll(attempt + 1, signal), INTERVAL_MS);
        } catch (err) {
            if (signal.cancelled) return;
            setStatus({
                state: "error",
                payment: null,
                attempts: attempt,
                error: formatApiErrorDetail(err.response?.data?.detail) || err.message,
            });
        }
    }, [sessionId, refresh, setStatus]);

    useEffect(() => {
        if (!sessionId) return;
        const signal = { cancelled: false };
        poll(1, signal);
        return () => { signal.cancelled = true; };
    }, [sessionId, poll]);

    return status;
}

/* ─── Sub-components ────────────────────────────────────────────── */

function PollingState({ attempts }) {
    return (
        <>
            <h1 data-testid="checkout-polling" className="mt-2 headline text-3xl text-mc-text">
                Verifying payment<span className="mc-cursor" />
            </h1>
            <p className="mt-3 font-mono text-xs text-mc-muted">
                Attempt {attempts} · polling Stripe...
            </p>
        </>
    );
}

function SuccessState({ tier, sessionId }) {
    return (
        <>
            <h1 data-testid="checkout-success" className="mt-2 headline text-3xl text-mc-green">
                ✓ Payment confirmed
            </h1>
            <p className="mt-4 text-sm text-mc-text">
                Welcome to <strong className="uppercase">{tier}</strong>. Your subscription is active.
            </p>
            <p className="mt-2 font-mono text-xs text-mc-muted break-all">session: {sessionId}</p>
            <div className="mt-7 flex gap-3 flex-wrap">
                <Link to="/dashboard" data-testid="checkout-to-dashboard" className="btn-cli notched">
                    Open Console →
                </Link>
                <Link to="/" className="btn-cli ghost">Home</Link>
            </div>
        </>
    );
}

function ExpiredState() {
    return (
        <>
            <h1 data-testid="checkout-expired" className="mt-2 headline text-3xl text-mc-amber">
                Session expired
            </h1>
            <p className="mt-4 text-sm text-mc-muted">
                The Stripe checkout window timed out. No charge was made.
            </p>
            <Link to="/#pricing" className="mt-7 btn-cli amber notched">Restart Checkout</Link>
        </>
    );
}

function TimeoutState() {
    return (
        <>
            <h1 data-testid="checkout-timeout" className="mt-2 headline text-3xl text-mc-amber">
                Still processing
            </h1>
            <p className="mt-4 text-sm text-mc-muted">
                Stripe hasn't confirmed the payment yet. You'll receive an email when it completes.
                You can refresh this page or continue.
            </p>
            <Link to="/dashboard" className="mt-7 btn-cli ghost">Continue to Console</Link>
        </>
    );
}

function ErrorState({ error }) {
    return (
        <>
            <h1 data-testid="checkout-error" className="mt-2 headline text-3xl text-mc-danger">
                ✗ Verification failed
            </h1>
            <p className="mt-4 font-mono text-xs text-mc-danger border border-[rgba(255,59,48,0.4)] px-3 py-2 inline-block">
                {error}
            </p>
            <Link to="/#pricing" className="mt-7 btn-cli ghost">Back to Pricing</Link>
        </>
    );
}

/* ─── State → component map ────────────────────────────────────── */

const STATE_COMPONENTS = {
    polling: PollingState,
    success: SuccessState,
    expired: ExpiredState,
    timeout: TimeoutState,
    error: ErrorState,
};

/* ─── Page component ────────────────────────────────────────────── */

export default function CheckoutSuccess() {
    const [params] = useSearchParams();
    const sessionId = params.get("session_id");
    const tier = params.get("tier");
    const { refresh } = useAuth();

    const status = useCheckoutPoller(sessionId, refresh);

    const StateComponent = STATE_COMPONENTS[status.state] || ErrorState;
    const stateProps = useMemo(() => ({
        attempts: status.attempts,
        tier,
        sessionId,
        error: status.error,
    }), [status.attempts, status.error, tier, sessionId]);

    return (
        <div
            data-testid="checkout-success-page"
            className="scanlines min-h-screen bg-mc-bg flex items-center justify-center px-6"
        >
            <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="relative w-full max-w-xl">
                <div className="terminal p-8 sm:p-10">
                    <p className="section-tag">// CHECKOUT</p>
                    <StateComponent {...stateProps} />
                </div>
            </div>
        </div>
    );
}
