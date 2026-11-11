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
const app = (0, express_1.default)();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const server = http_1.default.createServer(app);
(0, socket_1.initSocketIO)(server);
const allowedOrigins = [
    'http://localhost:3700',
    'http://localhost:3800',
    'http://127.0.0.1:3700',
    'http://127.0.0.1:3800',
    'http://aiwatsapp.tocantins.ind.br',
    'https://aiwatsapp.tocantins.ind.br',
    'http://aiwatsapp.tocantins.ind.br:3700',
    'http://aiwatsapp.tocantins.ind.br:3800',
];
if (process.env.FRONTEND_URL && !allowedOrigins.includes(process.env.FRONTEND_URL)) {
    allowedOrigins.push(process.env.FRONTEND_URL);
}
function isOriginAllowed(origin) {
    if (!origin) return true;
    if (allowedOrigins.includes(origin)) return true;
    try {
        const parsed = new URL(origin);
        const host = parsed.hostname.toLowerCase();
        if (host === 'localhost' || host === '127.0.0.1') return true;
        if (host === 'aiwatsapp.tocantins.ind.br' || host.endsWith('.tocantins.ind.br')) return true;
        if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
        if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
        if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
        return false;
    }
    catch {
        return false;
    }
}
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
            callback(null, true);
        }
        else {
            console.warn(`[CORS BLOQUEADO] Origem rejeitada: "${origin}"`);
            callback(new Error('Origem não permitida pela política de CORS corporativa.'));
        }
    },
    credentials: true,
}));
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
const storagePath = path_1.default.resolve(process.env.STORAGE_PATH || './storage');
app.use('/storage', express_1.default.static(storagePath));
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