import { ConversationStatus } from '@prisma/client';
export interface FlowProcessResult {
    replyMessage?: string;
    prefixMessage?: string;
    buttons?: Array<{
        text: string;
        value: string;
        number?: string;
    }>;
    buttonMode?: 'interactive' | 'text';
    buttonStartIndex?: number;
    newStatus?: ConversationStatus;
    advanceToNext?: boolean;
    handledByFlow: boolean;
    mediaUrl?: string;
    mediaType?: string;
    mediaName?: string;
    contactCard?: {
        name: string;
        phone: string;
        organization?: string;
        role?: string;
    };
    contactCards?: Array<{
        name: string;
        phone: string;
        organization?: string;
        role?: string;
    }>;
    source?: 'FLOW' | 'AI_KNOWLEDGE';
    flowId?: string;
    flowName?: string;
}
export declare const OFFICIAL_UNITS: readonly ["Linhares-ES", "Cataguases-MG", "Ponte Nova-MG", "Camanducaia-MG"];
export declare function isValidOfficialUnit(unit?: string | null): boolean;
export declare function normalizeUnitInput(input?: string | null): string | null;
export declare function hasRealContactPhone(contact: any, vars?: Record<string, any>): boolean;
export interface PendingFieldInfo {
    key: 'nome' | 'telefone' | 'matricula' | 'setor' | 'unidade';
    label: string;
    reason: string;
}
export declare function getPendingRegistrationFields(contact: any, vars?: Record<string, any>): PendingFieldInfo[];
export declare function isContactProfileComplete(contact: any, vars?: Record<string, any>): boolean;
export declare function isPrivateKnowledgeApproved(contact: any, vars?: Record<string, any>): boolean;
export declare function canAccessInternalKnowledge(contact: any, vars?: Record<string, any>): boolean;
export declare function getNextPendingRegistrationField(contact: any, vars?: Record<string, any>): 'telefone' | 'matricula' | 'setor' | 'unidade' | null;
export declare function formatCollaboratorConfirmation(contact: any, vars?: Record<string, any>, customTemplate?: string): {
    question: string;
    buttons: Array<{
        text: string;
        value: string;
        number?: string;
    }>;
    isComplete: boolean;
};
export interface KnowledgeAccessResult {
    allowed: boolean;
    reason?: 'NOT_EMPLOYEE' | 'INCOMPLETE_PROFILE' | 'NOT_APPROVED';
    message?: string;
    nextPendingNodeId?: string;
    buttons?: Array<{
        text: string;
        value: string;
        number?: string;
    }>;
    buttonMode?: 'interactive' | 'text';
}
export declare function checkKnowledgeAccess(contact: any, vars?: Record<string, any>): KnowledgeAccessResult;
export declare function ensureUniqueButtonNumbers<T extends {
    text: string;
    value: string;
    number?: string;
    targetFlowId?: string;
    targetNodeId?: string;
}>(buttons: T[]): T[];
export declare function getButtonsFromKnowledgeDoc(doc: any, fallbackButtons: Array<{
    text: string;
    value: string;
    number?: string;
    targetFlowId?: string;
    targetNodeId?: string;
    destType?: string;
}>): Array<{
    text: string;
    value: string;
    number?: string;
    targetFlowId?: string;
    targetNodeId?: string;
    destType?: string;
}>;
export declare class FlowEngineService {
    processInput(params: {
        conversation: any;
        contact: any;
        userInput: string;
        forcedFlowId?: string;
        isAudio?: boolean;
    }): Promise<FlowProcessResult>;
    private resolveTargetFlow;
    private interpolate;
    provideKnowledgeArticle(query: string, conversation: any, contact: any, variables: Record<string, any>, options?: {
        ticketWaitOnSuccess?: boolean;
        customPromptSuffix?: string;
        isAudio?: boolean;
        defaultFallbackButtons?: Array<{
            text: string;
            value: string;
        }>;
    }): Promise<FlowProcessResult | null>;
    listKnowledgeProcedures(conversation: any, contact: any, variables: Record<string, any>): Promise<FlowProcessResult>;
    triggerEvaluationFlow(conversationId: string): Promise<boolean>;
}
export declare const flowEngineService: FlowEngineService;
