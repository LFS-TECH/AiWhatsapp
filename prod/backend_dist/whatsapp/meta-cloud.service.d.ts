export interface MetaCloudStatus {
    connected: boolean;
    status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'NOT_CONFIGURED';
    provider: 'META_CLOUD';
    phone?: string;
    verifiedName?: string;
    qualityRating?: string;
    codeVerificationStatus?: string;
    error?: string;
    qr?: null;
}
export declare class MetaCloudService {
    private recentMessageIds;
    private maxCacheSize;
    private getConfig;
    verifyWebhookToken(mode: string, token: string, challenge: string): string | null;
    getStatus(): Promise<MetaCloudStatus>;
    testConnection(credentials?: {
        accessToken?: string;
        phoneNumberId?: string;
        apiVersion?: string;
    }): Promise<{
        success: boolean;
        data?: any;
        error?: string;
    }>;
    formatPhoneNumber(phone: string): string;
    downloadAndSaveMedia(mediaId: string, mimeTypeHint?: string): Promise<{
        mediaUrl: string;
        mediaType: string;
        filename: string;
    }>;
    sendMessage(phone: string, text: string, buttons?: Array<{
        text: string;
        value: string;
        number?: string;
    }>, media?: {
        url: string;
        type?: string;
        name?: string;
    }, contactCards?: Array<{
        name: string;
        phone: string;
        organization?: string;
        role?: string;
    }>, buttonMode?: 'interactive' | 'text'): Promise<{
        sent: boolean;
        messageId?: string;
        error?: string;
    }>;
    processWebhookPayload(body: any): Promise<{
        received: boolean;
        count: number;
    }>;
}
export declare const metaCloudService: MetaCloudService;
