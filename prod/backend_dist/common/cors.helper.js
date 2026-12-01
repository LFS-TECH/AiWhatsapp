"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRequestOriginAllowed = isRequestOriginAllowed;
exports.isOriginInStaticAllowlist = isOriginInStaticAllowlist;

const DEFAULT_ORIGINS = [
    'http://localhost',
    'https://localhost',
    'http://localhost:3700',
    'http://localhost:3800',
    'http://127.0.0.1',
    'https://127.0.0.1',
    'http://127.0.0.1:3700',
    'http://127.0.0.1:3800',
    'capacitor://localhost',
];

function getStaticAllowedOrigins() {
    const set = new Set(DEFAULT_ORIGINS);
    const addUrl = (raw) => {
        if (!raw || typeof raw !== 'string') return;
        const trimmed = raw.trim().replace(/\/+$/, '');
        if (trimmed) set.add(trimmed);
    };
    addUrl(process.env.FRONTEND_URL);
    addUrl(process.env.PUBLIC_URL);
    if (process.env.CORS_ALLOWED_ORIGINS) {
        for (const item of process.env.CORS_ALLOWED_ORIGINS.split(',')) {
            addUrl(item);
        }
    }
    return set;
}

function isOriginInStaticAllowlist(origin) {
    if (!origin) return true;
    const normalized = String(origin).trim().replace(/\/+$/, '');
    return getStaticAllowedOrigins().has(normalized);
}

function isRequestOriginAllowed(origin, headers) {
    if (!origin) return true;
    const normalized = String(origin).trim().replace(/\/+$/, '');
    if (getStaticAllowedOrigins().has(normalized)) {
        return true;
    }
    const rawHost = (headers && (headers['x-forwarded-host'] || headers.host)) || '';
    const host = String(rawHost).split(',')[0].trim();
    if (host) {
        if (normalized === `https://${host}` || normalized === `http://${host}`) {
            return true;
        }
    }
    return false;
}
