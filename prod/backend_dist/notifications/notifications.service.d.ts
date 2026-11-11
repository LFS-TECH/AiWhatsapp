export declare class NotificationsService {
    listNotifications(unreadOnly?: boolean): Promise<({
        conversation: {
            contact: {
                id: string;
                name: string | null;
                department: string | null;
                phone: string;
                active: boolean;
                createdAt: Date;
                updatedAt: Date;
                status: import(".prisma/client").$Enums.ContactStatus;
                isSimulated: boolean;
                departments: string | null;
                matricula: string | null;
                whatsappId: string | null;
                isEmployee: boolean;
                unit: string | null;
                allowKnowledgeBase: boolean;
                isIgnored: boolean;
                isDeleted: boolean;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.ConversationStatus;
            mode: import(".prisma/client").$Enums.ConversationMode;
            currentNodeId: string | null;
            currentProtocolNumber: string | null;
            priority: string;
            category: string | null;
            flowVariables: string;
            ticketNumber: string | null;
            rating: number | null;
            feedbackReason: string | null;
            satisfactionSurveyStatus: string | null;
            isSimulated: boolean;
            startedAt: Date;
            lastMessageAt: Date;
            closedAt: Date | null;
            contactId: string;
            assignedUserId: string | null;
            currentFlowId: string | null;
        };
    } & {
        id: string;
        createdAt: Date;
        conversationId: string | null;
        title: string;
        content: string;
        recipientName: string;
        type: string;
        read: boolean;
        recipientId: string | null;
    })[]>;
    markAsRead(id: string): Promise<{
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
    markAllAsRead(): Promise<import(".prisma/client").Prisma.BatchPayload>;
}
export declare const notificationsService: NotificationsService;
