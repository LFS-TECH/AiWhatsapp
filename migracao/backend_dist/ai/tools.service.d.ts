export declare function stripAccents(str: string): string;
export declare function isProtheusAccessIssue(text: string): boolean;
export interface DocScheduleEvaluation {
    allowed: boolean;
    isInScheduleWindow: boolean;
    effectiveContent: string;
    notice?: string;
}
export declare function parseScheduleDays(raw?: string | null): number[];
export declare function evaluateDocSchedule(doc: any, targetDate?: Date): DocScheduleEvaluation;
export declare function getContactDepartments(contact?: {
    department?: string | null;
    departments?: string | null;
} | null): string[];
export declare function buildAccessFilter(allowPrivateKnowledge: boolean, contactDepartment?: string | string[] | null): any;
export declare function isDocAllowedForContact(doc: {
    accessLevel?: string;
    isGlobalDepartment?: boolean;
    targetDepartments?: string | null;
}, allowPrivateKnowledge: boolean, contactDepartment?: string | string[] | null): boolean;
export declare class ToolsService {
    getEmployee(phone: string): Promise<{
        found: boolean;
        message: string;
        id?: undefined;
        name?: undefined;
        phone?: undefined;
        isEmployee?: undefined;
        matricula?: undefined;
        department?: undefined;
        departments?: undefined;
        unit?: undefined;
        allowKnowledgeBase?: undefined;
    } | {
        found: boolean;
        id: string;
        name: string;
        phone: string;
        isEmployee: boolean;
        matricula: string;
        department: string;
        departments: string[];
        unit: string;
        allowKnowledgeBase: boolean;
        message?: undefined;
    }>;
    getTicket(ticketNumber: string): Promise<{
        found: boolean;
        message: string;
        number?: undefined;
        description?: undefined;
        status?: undefined;
        requester?: undefined;
        responsible?: undefined;
    } | {
        found: boolean;
        number: string;
        description: string;
        status: string;
        requester: string;
        responsible: string;
        message?: undefined;
    }>;
    getEquipment(employeeIdOrName: string): Promise<{
        found: boolean;
        type: string;
        patrimonio: string;
        serial: string;
        status: string;
        ip: string;
        unit: string;
    }>;
    getKnowledge(query: string, allowPrivateKnowledge?: boolean, contactDepartment?: string | string[] | null, targetDate?: Date): Promise<any[]>;
    private mapKnowledgeDocs;
    createNotification(data: {
        recipientName?: string;
        title: string;
        content: string;
        conversationId?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        conversationId: string | null;
        title: string;
        content: string;
        recipientName: string;
        type: string;
        read: boolean;
        recipientId: string | null;
    }>;
}
export declare const toolsService: ToolsService;
