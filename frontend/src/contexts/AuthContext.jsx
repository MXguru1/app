import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import api, { formatApiErrorDetail } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    // null = checking, false = unauthenticated, object = authenticated
    const [user, setUser] = useState(null);

    const fetchMe = useCallback(async () => {
        try {
            const { data } = await api.get("/auth/me");
            setUser(data.user);
            return data.user;
        } catch (e) {
            console.error("Failed to fetch current user:", e);
            setUser(false);
            return null;
        }
    }, []);

    useEffect(() => {
        fetchMe();
    }, [fetchMe]);

    const login = useCallback(async (email, password) => {
        try {
            const { data } = await api.post("/auth/login", { email, password });
            setUser(data.user);
            return { ok: true, user: data.user };
        } catch (e) {
            return {
                ok: false,
                error:
                    formatApiErrorDetail(e.response?.data?.detail) || e.message,
            };
        }
    }, []);

    const register = useCallback(async (email, password, name) => {
        try {
            const { data } = await api.post("/auth/register", {
                email,
                password,
                name,
            });
            setUser(data.user);
            return { ok: true, user: data.user };
        } catch (e) {
            return {
                ok: false,
                error:
                    formatApiErrorDetail(e.response?.data?.detail) || e.message,
            };
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post("/auth/logout");
        } catch (e) {
            console.error("Logout API call failed:", e);
        }
        setUser(false);
    }, []);

    const value = useMemo(
        () => ({ user, setUser, login, register, logout, refresh: fetchMe }),
        [user, login, register, logout, fetchMe]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
}
