"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
const socket_1 = require("./gateway/socket");
const auth_controller_1 = __importDefault(require("./auth/auth.controller"));
const users_controller_1 = __importDefault(require("./users/users.controller"));
const contacts_controller_1 = __importDefault(require("./contacts/contacts.controller"));
const conversations_controller_1 = __importDefault(require("./conversations/conversations.controller"));
const whatsapp_controller_1 = __importDefault(require("./whatsapp/whatsapp.controller"));
const prompts_controller_1 = __importDefault(require("./prompts/prompts.controller"));
const flows_controller_1 = __importDefault(require("./flows/flows.controller"));
const notifications_controller_1 = __importDefault(require("./notifications/notifications.controller"));
const analytics_controller_1 = __importDefault(require("./analytics/analytics.controller"));
const knowledge_controller_1 = __importDefault(require("./knowledge/knowledge.controller"));
const system_settings_controller_1 = __importDefault(require("./settings/system-settings.controller"));
const protocols_controller_1 = __importDefault(require("./conversations/protocols.controller"));
const departments_controller_1 = __importDefault(require("./departments/departments.controller"));
const audit_controller_1 = __importDefault(require("./audit/audit.controller"));
const inactivity_service_1 = require("./conversations/inactivity.service");
const cors_helper_1 = require("./common/cors.helper");
const app = (0, express_1.default)();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});
const server = http_1.default.createServer(app);
(0, socket_1.initSocketIO)(server);
app.use((0, cors_1.default)((req, callback) => {
    const origin = req.headers.origin;
    if ((0, cors_helper_1.isRequestOriginAllowed)(origin, req.headers)) {
        callback(null, { origin: true, credentials: true });
    }
    else {
        console.warn(`[CORS BLOQUEADO] Origem rejeitada: "${origin}" (host: "${req.headers.host || ''}")`);
        callback(null, { origin: false });
    }
}));
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
const storagePath = path_1.default.resolve(process.env.STORAGE_PATH || './storage');
const BLOCKED_STORAGE_PATTERNS = [
    /(?:^|\/)\./,
    /^\/?(system-settings\.json|inactivity-config\.json)$/i,
    /^\/?flow_backups(\/|$)/i,
    /\.(json|js|mjs|cjs|ts|map|html|htm|env|db|sqlite|sqlite3|sql|bak|log|sh|bat|ps1|py|crt|key|pem|pfx|p12)$/i,
];
app.use('/storage', (req, res, next) => {
    const reqPath = (req.path || '').replace(/\\/g, '/');
    if (BLOCKED_STORAGE_PATTERNS.some((re) => re.test(reqPath))) {
        return res.status(403).json({ error: 'Acesso não autorizado a este recurso.' });
    }
    return next();
}, express_1.default.static(storagePath, { dotfiles: 'deny', index: false }));
app.use('/api/auth', auth_controller_1.default);
app.use('/api/users', users_controller_1.default);
app.use('/api/contacts', contacts_controller_1.default);
app.use('/api/conversations', conversations_controller_1.default);
app.use('/api/whatsapp', whatsapp_controller_1.default);
app.use('/api/prompts', prompts_controller_1.default);
app.use('/api/flows', flows_controller_1.default);
app.use('/api/notifications', notifications_controller_1.default);
app.use('/api/reports', analytics_controller_1.default);
app.use('/api/knowledge', knowledge_controller_1.default);
app.use('/api/system-settings', system_settings_controller_1.default);
app.use('/api/settings', system_settings_controller_1.default);
app.use('/api/protocols', protocols_controller_1.default);
app.use('/api/departments', departments_controller_1.default);
app.use('/api/audit', audit_controller_1.default);
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'whatsapp-ai-backend',
        timestamp: new Date().toISOString(),
    });
});
const PORT = process.env.PORT || process.env.BACKEND_PORT || 3001;
server.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 Servidor Backend iniciado na porta ${PORT}`);
    console.log(`📡 WebSocket Gateway ativo`);
    console.log(`📂 Armazenamento configurado em: ${storagePath}`);
    console.log(`====================================================`);
    inactivity_service_1.inactivityService.startWorker();
});
//# sourceMappingURL=main.js.map