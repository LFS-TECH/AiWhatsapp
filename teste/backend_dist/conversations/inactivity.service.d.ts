export interface InactivitySettings {
    enabled: boolean;
    timeoutMinutes: number;
    message: string;
    buttons: Array<{
        text: string;
        value: string;
    }>;
    autoCloseMinutes: number;
    autoCloseMessage: string;
    manualCloseMessage: string;
}
export declare class InactivityService {
    private configPath;
    private settings;
    private workerInterval;
    constructor();
    private loadSettings;
    getSettings(): InactivitySettings;
    updateSettings(newSettings: Partial<InactivitySettings>): InactivitySettings;
    checkInactivity(): Promise<void>;
    startWorker(intervalMs?: number): void;
    stopWorker(): void;
}
export declare const inactivityService: InactivityService;
