import { useState, useCallback } from "react";

/**
 * Shared form submission logic for auth pages (Login, Register, ForgotPassword, ResetPassword).
 * Reduces boilerplate across all auth forms.
 */
export function useAuthForm(submitFn) {
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            await submitFn();
        } catch (err) {
            setError(typeof err === "string" ? err : (err?.message || "An error occurred."));
        } finally {
            setLoading(false);
        }
    }, [submitFn]);

    return { error, setError, loading, handleSubmit };
}
