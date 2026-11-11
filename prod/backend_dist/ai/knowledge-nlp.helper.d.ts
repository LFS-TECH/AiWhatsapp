export interface FormattedKnowledgeAnswer {
    replyText: string;
    buttons: Array<{
        text: string;
        value: string;
        number?: string;
    }>;
    isSpecificItem: boolean;
    hasAttachmentOffer: boolean;
    attachmentUrl?: string;
    attachmentName?: string;
    attachmentType?: string;
}
export declare function formatKnowledgeResponse(userQuery: string, doc: {
    id: string;
    title: string;
    content: string;
    quickSummary?: string | null;
    attachmentUrl?: string | null;
    attachmentName?: string | null;
    attachmentType?: string | null;
}): FormattedKnowledgeAnswer;
