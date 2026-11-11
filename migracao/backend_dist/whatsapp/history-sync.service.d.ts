export interface RawHistoryChat {
    remoteJid?: string;
    phone: string;
    name?: string;
    isGroup?: boolean;
    lastMessageAt?: number;
    unreadCount?: number;
}
export interface RawHistoryMessage {
    externalId?: string;
    phone: string;
    remoteJid?: string;
    name?: string;
    content: string;
    type?: string;
    direction: 'INCOMING' | 'OUTGOING';
    isGroup?: boolean;
    timestamp: number;
}
export declare class HistorySyncService {
    importHistory(_data: {
        chats?: RawHistoryChat[];
        contacts?: any[];
        messages?: RawHistoryMessage[];
    }): Promise<{
        importedChatsCount: number;
        importedCount: number;
        disabled: boolean;
    }>;
    updateContacts(contactsList: Array<{
        id: string;
        name: string;
        whatsappId?: string;
    }>): Promise<{
        updated: number;
    }>;
}
export declare const historySyncService: HistorySyncService;
