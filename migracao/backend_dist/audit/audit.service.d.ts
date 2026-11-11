export interface LogActionParams {
    userId?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    previousValue?: string | object | null;
    newValue?: string | object | null;
    ipAddress?: string | null;
    details?: string | object | null;
}
export interface ListLogsFilters {
    page?: number;
    limit?: number;
    userId?: string;
    action?: string;
    entity?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
}
export declare class AuditService {
    logAction(data: LogActionParams): Promise<{
        id: string;
        createdAt: Date;
        action: string;
        entity: string;
        entityId: string | null;
        previousValue: string | null;
        newValue: string | null;
        ipAddress: string | null;
        userId: string | null;
    }>;
    listLogs(filters?: ListLogsFilters): Promise<{
        logs: ({
            user: {
                id: string;
                email: string;
                name: string;
                role: import(".prisma/client").$Enums.Role;
            };
        } & {
            id: string;
            createdAt: Date;
            action: string;
            entity: string;
            entityId: string | null;
            previousValue: string | null;
            newValue: string | null;
            ipAddress: string | null;
            userId: string | null;
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getAuditStats(): Promise<{
        today: string;
        totalToday: number;
        totalAllTime: number;
        uniqueUsersToday: number;
        topActions: {
            action: string;
            count: number;
        }[];
        topEntities: {
            entity: string;
            count: number;
        }[];
        topActionsToday: {
            action: string;
            count: number;
        }[];
    }>;
}
export declare const auditService: AuditService;
