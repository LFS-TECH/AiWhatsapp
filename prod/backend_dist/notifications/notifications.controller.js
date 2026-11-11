"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notifications_service_1 = require("./notifications.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.get('/', async (req, res) => {
    try {
        const unreadOnly = req.query.unread === 'true';
        const notifications = await notifications_service_1.notificationsService.listNotifications(unreadOnly);
        return res.json(notifications);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.put('/:id/read', async (req, res) => {
    try {
        const updated = await notifications_service_1.notificationsService.markAsRead(req.params.id);
        return res.json(updated);
    }
    catch (err) {
        return res.status(400).json({ error: err.message });
    }
});
router.post('/read-all', async (req, res) => {
    try {
        await notifications_service_1.notificationsService.markAllAsRead();
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=notifications.controller.js.map