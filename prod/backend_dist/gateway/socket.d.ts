import { Server as SocketIOServer } from 'socket.io';
import { Server as HttpServer } from 'http';
export declare function initSocketIO(server: HttpServer): SocketIOServer;
export declare function getIO(): SocketIOServer;
export declare function emitNewMessage(conversationId: string, message: any, isSimulated?: boolean): void;
export declare function emitConversationUpdated(conversation: any): void;
export declare function emitNotification(notification: any): void;
export declare function emitWhatsAppStatus(status: {
    connected: boolean;
    qr?: string;
    phone?: string;
    info?: any;
}): void;
export declare function emitSyncComplete(): void;
export declare function emitUrgentAlert(alert: {
    conversationId: string;
    contactName: string;
    phone: string;
    title: string;
    message: string;
    ticketNumber?: string;
    timestamp?: string;
    isSimulated?: boolean;
}): void;
export declare function emitSystemSettingsUpdated(settings: any): void;
export declare function emitUserPresence(payload: {
    userId: string;
    presenceStatus: string;
    presenceMessage?: string | null;
    name: string;
}): void;
