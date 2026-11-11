export declare class AudioTranscriptionService {
    transcribeAudio(audioPathOrUrl: string): Promise<string | null>;
    private transcribeWithGroq;
    private transcribeWithOpenAI;
    private transcribeWithGemini;
    private transcribeWithLocalService;
    private transcribeWithLocalWhisper;
}
export declare const audioTranscriptionService: AudioTranscriptionService;
