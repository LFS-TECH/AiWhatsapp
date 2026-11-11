import { ConversationStatus } from '@prisma/client';
export declare class StateMachineService {
    private allowedTransitions;
    canTransition(currentStatus: ConversationStatus, targetStatus: ConversationStatus): boolean;
    validateTransition(currentStatus: ConversationStatus, targetStatus: ConversationStatus): void;
}
export declare const stateMachineService: StateMachineService;
