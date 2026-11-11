export declare class WhatsAppService {
    private lastStatus;
    getActiveProvider(): 'BAILEYS' | 'META_CLOUD';
    private phoneToJidMap;
    getLocalStatus(): {
        provider: "BAILEYS" | "META_CLOUD";
        connected: boolean;
        phone: string;
        qr: string;
        status: string;
    };
    registerJid(phone: string, remoteJid: string): void;
    getStatus(): Promise<{
        connected: boolean;
        phone: string;
        qr: string;
        status: string;
    } | {
        provider: string;
        connected: boolean;
        status: "CONNECTED" | "DISCONNECTED" | "ERROR" | "NOT_CONFIGURED";
        phone?: string;
        verifiedName?: string;
        qualityRating?: string;
        codeVerificationStatus?: string;
        error?: string;
        qr?: null;
    } | {
        provider: string;
        connected: boolean;
        phone: string;
        qr: string;
        status: string;
    }>;
    getQrCode(): Promise<any>;
    syncGroups(): Promise<any>;
    getGroupMetadata(jid: string): Promise<any>;
    sendMessage(phone: string, text: string, buttons?: Array<{
        text: string;
        value: string;
        number?: string;
    }>, jid?: string, media?: {
        url: string;
        type?: string;
        name?: string;
    }, contactCard?: {
        name: string;
        phone: string;
        organization?: string;
        role?: string;
    } | Array<{
        name: string;
        phone: string;
        organization?: string;
        role?: string;
    }>, contactCards?: Array<{
        name: string;
        phone: string;
        organization?: string;
        role?: string;
    }>, buttonMode?: 'interactive' | 'text', buttonStartIndex?: number): Promise<{
        sent: boolean;
        messageId?: string;
        error?: string;
    } | {
        sent: boolean;
        messageId: any;
        error?: undefined;
    } | {
        sent: boolean;
        error: any;
        messageId?: undefined;
    }>;
    sendPresence(phone: string, presence?: 'composing' | 'paused', jid?: string): Promise<void>;
    updateLocalStatus(status: {
        connected: boolean;
        phone?: string;
        qr?: string;
        status?: string;
    }): void;
    getSyncSettings(): Promise<{
        syncOldMessages: any;
        syncPeriodDays: any;
    }>;
    updateSyncSettings(syncOldMessages: boolean, syncPeriodDays?: number): Promise<any>;
    reconnect(options?: {
        syncOldMessages?: boolean;
        syncPeriodDays?: number;
        forceNew?: boolean;
    }): Promise<any>;
    disconnect(): Promise<any>;
    requestHistorySync(syncPeriodDays?: number): Promise<any>;
    getDeviceContacts(): Promise<{
        total: number;
        contacts: Array<{
            id: string;
            phone: string;
            name: string;
            whatsappId?: string;
            pushName?: string;
            isMyContact?: boolean;
        }>;
    }>;
    getProfilePicture(phone?: string, jid?: string): Promise<string | null>;
    syncCallSettings(autoReject: boolean): Promise<void>;
    clearDeviceContacts(): Promise<void>;
}
export declare const whatsappService: WhatsAppService;
