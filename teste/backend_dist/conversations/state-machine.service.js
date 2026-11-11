"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stateMachineService = exports.StateMachineService = void 0;
class StateMachineService {
    constructor() {
        this.allowedTransitions = {
            NEW: ['IDENTIFICATION', 'AI_ACTIVE', 'EXTERNAL', 'HUMAN_ACTIVE', 'CANCELLED'],
            IDENTIFICATION: ['AI_ACTIVE', 'WAITING_USER', 'EXTERNAL', 'HUMAN_ACTIVE', 'CANCELLED'],
            WAITING_USER: ['AI_ACTIVE', 'WAITING_HUMAN', 'HUMAN_ACTIVE', 'NO_RESPONSE', 'CANCELLED'],
            AI_ACTIVE: ['WAITING_USER', 'WAITING_TICKET', 'TICKET_INFORMED', 'WAITING_HUMAN', 'HUMAN_ACTIVE', 'PAUSED', 'RESOLVED', 'FINISHED', 'EXTERNAL'],
            WAITING_TICKET: ['TICKET_INFORMED', 'WAITING_HUMAN', 'HUMAN_ACTIVE', 'WAITING_USER', 'CANCELLED', 'NO_RESPONSE'],
            TICKET_INFORMED: ['WAITING_HUMAN', 'HUMAN_ACTIVE', 'RESOLVED'],
            WAITING_HUMAN: ['HUMAN_ACTIVE', 'PAUSED', 'RESOLVED', 'FINISHED', 'AI_ACTIVE'],
            HUMAN_ACTIVE: ['WAITING_USER', 'RESOLVED', 'FINISHED', 'AI_ACTIVE', 'PAUSED'],
            PAUSED: ['AI_ACTIVE', 'HUMAN_ACTIVE', 'FINISHED', 'CANCELLED'],
            RESOLVED: ['FINISHED', 'AI_ACTIVE', 'HUMAN_ACTIVE'],
            FINISHED: ['NEW', 'AI_ACTIVE', 'HUMAN_ACTIVE'],
            EXTERNAL: ['WAITING_HUMAN', 'HUMAN_ACTIVE', 'FINISHED'],
            NO_RESPONSE: ['NEW', 'FINISHED', 'CANCELLED', 'HUMAN_ACTIVE'],
            CANCELLED: ['NEW', 'HUMAN_ACTIVE'],
        };
    }
    canTransition(currentStatus, targetStatus) {
        if (currentStatus === targetStatus)
            return true;
        const allowed = this.allowedTransitions[currentStatus] || [];
        return allowed.includes(targetStatus);
    }
    validateTransition(currentStatus, targetStatus) {
        if (!this.canTransition(currentStatus, targetStatus)) {
            throw new Error(`Transição de estado inválida: de [${currentStatus}] para [${targetStatus}].`);
        }
    }
}
exports.StateMachineService = StateMachineService;
exports.stateMachineService = new StateMachineService();
//# sourceMappingURL=state-machine.service.js.map