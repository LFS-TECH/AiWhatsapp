export interface ImageInterpretationResult {
    hasText: boolean;
    ocrText: string;
    summary: string;
    formattedPrompt: string;
    detectedApp?: string;
    hasError: boolean;
}
export declare class ImageInterpretationService {
    interpretImage(imagePathOrUrl: string, caption?: string): Promise<ImageInterpretationResult>;
}
export declare const imageInterpretationService: ImageInterpretationService;
