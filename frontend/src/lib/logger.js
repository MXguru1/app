/**
 * Dev-only logger — strips console output in production builds.
 * In production, replace with Sentry / Datadog / your preferred service.
 */
const isDev = process.env.NODE_ENV !== "production";

export const devLog = {
    error: (...args) => isDev && console.error(...args),
    warn: (...args) => isDev && console.warn(...args),
    info: (...args) => isDev && console.info(...args),
};
