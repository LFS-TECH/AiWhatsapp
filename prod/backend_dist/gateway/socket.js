"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initSocketIO = initSocketIO;
exports.getIO = getIO;
exports.emitNewMessage = emitNewMessage;
exports.emitConversationUpdated = emitConversationUpdated;
exports.emitNotification = emitNotification;
exports.emitWhatsAppStatus = emitWhatsAppStatus;
exports.emitSyncComplete = emitSyncComplete;
exports.emitUrgentAlert = emitUrgentAlert;
exports.emitSystemSettingsUpdated = emitSystemSettingsUpdated;
exports.emitUserPresence = emitUserPresence;
const socket_io_1 = require("socket.io");
const auth_service_1 = require("../auth/auth.service");
let io = null;
const allowedOrigins = [
    'http://localhost:3700',
    'http://localhost:3800',
    'http://127.0.0.1:3700',
    'http://127.0.0.1:3800',
];
if (process.env.FRONTEND_URL && !allowedOrigins.includes(process.env.FRONTEND_URL)) {
    allowedOrigins.push(process.env.FRONTEND_URL);
}
function extractToken(socket) {
    const authHeader = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
    if (authHeader) {
        return authHeader.replace(/^Bearer\s+/i, '');
    }
    const queryToken = socket.handshake.query?.token;
    if (queryToken && typeof queryToken === 'string') {
        return queryToken;
    }
    const cookieHeader = socket.handshake.headers?.cookie;
    if (cookieHeader) {
        const match = cookieHeader.match(/whatsapp_ai_token=([^;]+)/);
        if (match) {
            return decodeURIComponent(match[1]);
        }
    }
    return null;
}
function isOriginAllowed(origin) {
    return true;
}
function initSocketIO(server) {
    io = new socket_io_1.Server(server, {
        cors: {
            origin: (origin, callback) => {
                if (isOriginAllowed(origin)) {
                    callback(null, true);
                }
                else {
                    callback(new Error('Origem de WebSocket rejeitada pela política de CORS.'));
                }
            },
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });
    io.use(async (socket, next) => {
        const token = extractToken(socket);
        if (token) {
            try {
                const user = await auth_service_1.authService.verifyToken(token);
                if (user) {
                    socket.user = user;
                    socket.isAuthenticated = true;
                }
            }
            catch (err) { }
        }
        next();
    });
    io.on('connection', (socket) => {
        if (socket.isAuthenticated) {
            socket.join('authenticated_users');
            console.log(`🔌 Cliente WebSocket autenticado conectado: ${socket.id} (${socket.user?.email || socket.user?.name})`);
        }
        else {
            console.log(`🔒 Conexão WebSocket não autenticada recebida: ${socket.id}. Aguardando autenticação...`);
            const authTimeout = setTimeout(() => {
                if (!socket.isAuthenticated) {
                    console.log(`⛔ Desconectando socket não autenticado após timeout: ${socket.id}`);
                    try {
                        socket.emit('unauthorized', { error: 'Autenticação necessária para conexão em tempo real' });
                        socket.disconnect(true);
                    }
                    catch (e) { }
                }
            }, 5000);
            socket.on('disconnect', () => clearTimeout(authTimeout));
        }
        socket.on('authenticate', async (token) => {
            if (typeof token === 'string' && token.length > 10) {
                const user = await auth_service_1.authService.verifyToken(token);
                if (user) {
                    socket.user = user;
                    socket.isAuthenticated = true;
                    socket.join('authenticated_users');
                    socket.emit('authenticated', { success: true, user });
                    console.log(`🔑 Cliente ${socket.id} autenticado com sucesso via evento.`);
                }
                else {
                    socket.emit('unauthorized', { error: 'Token inválido' });
                    socket.disconnect(true);
                }
            }
            else {
                socket.emit('unauthorized', { error: 'Token não fornecido ou inválido' });
                socket.disconnect(true);
            }
        });
        socket.on('join_conversation', (conversationId) => {
            if (!socket.isAuthenticated) {
                return;
            }
            if (typeof conversationId === 'string' && /^[a-zA-Z0-9_-]+$/.test(conversationId)) {
                socket.join(`conversation_${conversationId}`);
                socket.join(conversationId);
            }
        });
        socket.on('leave_conversation', (conversationId) => {
            if (typeof conversationId === 'string' && /^[a-zA-Z0-9_-]+$/.test(conversationId)) {
                socket.leave(`conversation_${conversationId}`);
                socket.leave(conversationId);
            }
        });
        socket.on('disconnect', () => {
            console.log(`🔌 Cliente WebSocket desconectado: ${socket.id}`);
        });
    });
    return io;
}
function getIO() {
    if (!io) {
        throw new Error('Socket.IO não foi inicializado ainda!');
    }
    return io;
}
function emitNewMessage(conversationId, message, isSimulated) {
    if (io) {
        const isSim = Boolean(isSimulated ??
            message?.isSimulated ??
            message?.conversation?.isSimulated ??
            message?.contact?.isSimulated ??
            message?.phone === '5500000000000');
        io.to(`conversation_${conversationId}`).to(conversationId).emit('message:new', message);
        if (!isSim) {
            io.to('authenticated_users').emit('conversation:message_received', { conversationId, message });
        }
    }
}
function emitConversationUpdated(conversation) {
    if (io) {
        const isSim = Boolean(conversation?.isSimulated ??
            conversation?.contact?.isSimulated ??
            conversation?.contact?.phone === '5500000000000');
        if (isSim) {
            if (conversation?.id) {
                io.to(`conversation_${conversation.id}`).to(conversation.id).emit('conversation:updated', conversation);
            }
        }
        else {
            io.to('authenticated_users').emit('conversation:updated', conversation);
        }
    }
}
function emitNotification(notification) {
    if (io) {
        const isSim = Boolean(notification?.isSimulated ??
            notification?.conversation?.isSimulated ??
            notification?.contact?.isSimulated);
        if (!isSim) {
            io.to('authenticated_users').emit('notification:new', notification);
        }
    }
}
function emitWhatsAppStatus(status) {
    if (io) {
        io.to('authenticated_users').emit('whatsapp:status', status);
    }
}
function emitSyncComplete() {
    if (io) {
        io.to('authenticated_users').emit('whatsapp:sync_complete');
    }
}
function emitUrgentAlert(alert) {
    if (io) {
        const isSim = Boolean((alert?.isSimulated) ??
            (alert?.phone === '5500000000000' ||
                alert?.phone?.includes('00000000000') ||
                alert?.contactName?.includes('Colaborador de Teste')));
        if (!isSim) {
            io.to('authenticated_users').emit('urgent:alert', {
                ...alert,
                timestamp: alert.timestamp || new Date().toISOString(),
            });
        }
    }
}
function emitSystemSettingsUpdated(settings) {
    if (io) {
        io.to('authenticated_users').emit('settings:updated', settings);
    }
}
function emitUserPresence(payload) {
    if (io) {
        io.to('authenticated_users').emit('user:presence', payload);
    }
}
//# sourceMappingURL=socket.js.map