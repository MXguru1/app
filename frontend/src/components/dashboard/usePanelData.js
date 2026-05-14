import { useEffect, useState, useCallback } from "react";
import api, { formatApiErrorDetail } from "../../lib/api";

export function usePanelData(path) {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [status, setStatus] = useState(null);

    const fetchData = useCallback(() => {
        let cancelled = false;
        setData(null);
        setError("");
        setStatus(null);
        api
            .get(path)
            .then((r) => {
                if (!cancelled) {
                    setData(r.data);
                    setStatus(r.status);
                }
            })
            .catch((e) => {
                if (cancelled) return;
                setStatus(e.response?.status || 0);
                setError(
                    formatApiErrorDetail(e.response?.data?.detail) || e.message,
                );
            });
        return () => {
            cancelled = true;
        };
    }, [path, setData, setError, setStatus]);

    useEffect(() => {
        const cleanup = fetchData();
        return cleanup;
    }, [fetchData]);

    return { data, error, status };
}
