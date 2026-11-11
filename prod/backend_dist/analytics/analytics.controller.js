"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analytics_service_1 = require("./analytics.service");
const auth_middleware_1 = require("../auth/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.get('/monitor', async (_req, res) => {
    try {
        const metrics = await analytics_service_1.analyticsService.getDashboardMetrics();
        const infra = await analytics_service_1.analyticsService.getInfraHealth(false).catch(() => null);
        const alerts = await analytics_service_1.analyticsService.getOperationalAlerts().catch(() => []);
        return res.json({
            metrics,
            infra,
            alerts,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/dashboard', async (req, res) => {
    try {
        const userRole = req.user?.role;
        const attendantId = req.query.attendantId || req.user?.id;
        const metrics = await analytics_service_1.analyticsService.getDashboardMetrics(attendantId, userRole);
        return res.json(metrics);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/infra-health', async (req, res) => {
    try {
        const force = req.query.force === 'true' || req.query.refresh === 'true';
        const health = await analytics_service_1.analyticsService.getInfraHealth(force);
        return res.json(health);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
router.get('/alerts', async (req, res) => {
    try {
        const alerts = await analytics_service_1.analyticsService.getOperationalAlerts();
        return res.json(alerts);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=analytics.controller.js.map