import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import api, { formatApiErrorDetail } from "../lib/api";
import { devLog } from "../lib/logger";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);

    const fetchMe = useCallback(async () => {
        try {
            const { data } = await api.get("/auth/me");
            setUser(data.user);
            return data.user;
        } catch (err) {
            devLog.error("Failed to fetch current user:", err);
            setUser(false);
            return null;
        }
    }, [setUser]);

    useEffect(() => {
        fetchMe();
    }, [fetchMe]);

    const login = useCallback(async (email, password) => {
        try {
            const { data } = await api.post("/auth/login", { email, password });
            setUser(data.user);
            return { ok: true, user: data.user };
        } catch (err) {
            return {
                ok: false,
                error: formatApiErrorDetail(err.response?.data?.detail) || err.message,
            };
        }
    }, [setUser]);

    const register = useCallback(async (email, password, name) => {
        try {
            const { data } = await api.post("/auth/register", { email, password, name });
            setUser(data.user);
            return { ok: true, user: data.user };
        } catch (err) {
            return {
                ok: false,
                error: formatApiErrorDetail(err.response?.data?.detail) || err.message,
            };
        }
    }, [setUser]);

    const logout = useCallback(async () => {
        try {
            await api.post("/auth/logout");
        } catch (err) {
            devLog.error("Logout API call failed:", err);
        }
        setUser(false);
    }, [setUser]);

    const value = useMemo(
        () => ({ user, setUser, login, register, logout, refresh: fetchMe }),
        [user, setUser, login, register, logout, fetchMe]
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
