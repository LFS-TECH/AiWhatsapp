export declare class AIService {
    generateResponse(params: {
        userMessage: string;
        contact?: any;
        conversation?: any;
        variables?: Record<string, any>;
        history?: Array<{
            role: 'user' | 'assistant';
            content: string;
        }>;
    }): Promise<{
        content: string;
        modelUsed: string;
        buttons?: Array<{
            text: string;
            value: string;
        }>;
        attachmentUrl?: string;
        attachmentType?: string;
        attachmentName?: string;
    }>;
    private generateFallbackResponse;
    generateConversationSummary(messages: Array<{
        senderType: string;
        senderName?: string | null;
        content: string;
    }>, contact?: any): Promise<string>;
    synthesizeKnowledgeAnswer(params: {
        userQuery: string;
        doc: {
            id: string;
            title: string;
            content: string;
            quickSummary?: string | null;
            attachmentUrl?: string | null;
            attachmentName?: string | null;
            attachmentType?: string | null;
        };
        contact?: any;
        conversation?: any;
    }): Promise<{
        replyText: string;
        buttons: Array<{
            text: string;
            value: string;
        }>;
        hasAttachmentOffer: boolean;
        isSpecificItem: boolean;
    }>;
}
export declare const aiService: AIService;
