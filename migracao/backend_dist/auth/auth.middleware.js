"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
exports.roleMiddleware = roleMiddleware;
const auth_service_1 = require("./auth.service");
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ error: 'Token de autenticação não informado.' });
    }
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return res.status(401).json({ error: 'Formato de token inválido. Esperado Bearer <token>' });
    }
    const token = parts[1];
    auth_service_1.authService.verifyToken(token).then((decoded) => {
        if (!decoded) {
            return res.status(401).json({ error: 'Token inválido ou expirado.' });
        }
        req.user = decoded;
        next();
    });
}
function roleMiddleware(allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Acesso negado para o seu perfil de usuário.' });
        }
        next();
    };
}
//# sourceMappingURL=auth.middleware.js.map