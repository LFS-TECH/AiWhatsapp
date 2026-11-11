export interface HourlyFlowItem {
    hour: string;
    ia: number;
    humano: number;
    isPeak: boolean;
}
export interface InfraServiceDetail {
    name: string;
    status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
    available: boolean;
    latencyMs: number | null;
    latency: string;
    endpoint: string;
    model?: string;
    engine?: string;
    details?: string;
}
export interface DockerContainerDetail {
    name: string;
    service: string;
    displayName: string;
    category: string;
    role: string;
    description: string;
    status: string;
    state: string;
    isRunning: boolean;
}
export interface DockerHealthDetail {
    available: boolean;
    status: 'OPERATIONAL' | 'ATTENTION';
    containers: DockerContainerDetail[];
    totalRunning: number;
    totalEssential: number;
    error?: string;
}
export interface InfraHealthResult {
    overallStatus: 'OPERATIONAL' | 'ATTENTION';
    overallLatency: string;
    lastChecked: string;
    text: InfraServiceDetail;
    audio: InfraServiceDetail;
    image: InfraServiceDetail;
    video: InfraServiceDetail;
    docker: DockerHealthDetail;
    services?: {
        text: InfraServiceDetail;
        audio: InfraServiceDetail;
        image: InfraServiceDetail;
        video: InfraServiceDetail;
        docker: DockerHealthDetail;
    };
}
export interface AverageAttendance24h {
    averageSeconds: number;
    formattedAverage: string;
    minSeconds: number;
    formattedMin: string;
    maxSeconds: number;
    formattedMax: string;
    totalAnalyzed: number;
    averageRating24h: number;
    formattedRating24h: string;
    comparisonText: string;
    comparisonPercentage: number | null;
}
export interface OperationalAlert {
    id: string;
    tipo: 'WAITING_HUMAN' | 'AI_SERVICE' | 'DOCKER' | 'SYSTEM';
    severidade: 'CRITICAL' | 'WARNING' | 'INFO';
    titulo: string;
    mensagem: string;
    dataHora: string;
    link: string;
}
export interface TeamAttendantMetric {
    id: string;
    name: string;
    email: string;
    department?: string;
    presenceStatus: 'ONLINE' | 'AWAY' | 'BUSY' | 'BREAK' | 'OFFLINE' | string;
    activeChats: number;
    finishedToday: number;
    csatRating?: number;
}
export interface WaitingQueueItem {
    id: string;
    contactName: string;
    phone: string;
    department?: string;
    waitMinutes: number;
    lastMessage?: string;
    priority?: string;
}
export interface AttendantMetrics {
    myActiveCount: number;
    myTransferredCount: number;
    myFinishedToday: number;
    myAverageCsat?: number | null;
    waitingQueue: WaitingQueueItem[];
}
export declare class AnalyticsService {
    private infraHealthCache;
    private readonly CACHE_TTL_MS;
    private formatSeconds;
    getInfraHealth(forceRefresh?: boolean): Promise<InfraHealthResult>;
    getAverageAttendance24h(): Promise<AverageAttendance24h>;
    getOperationalAlerts(): Promise<OperationalAlert[]>;
    getExpedienteSpecialStatus(settings?: any): {
        expediente_ativo: boolean;
        modo_especial: boolean;
        modo: string;
        descricao: string;
        mensagem: string;
        targetTab: string;
    };
    calculateExpedienteStatus(settings?: any, now?: Date): {
        expediente_ativo: boolean;
        modo_especial: boolean;
        modo: string;
        descricao: string;
        mensagem: string;
        targetTab: string;
        status: string;
        schedule: string;
        remainingJourney: string;
        tempoDecorrido: string;
        horarioInicio: any;
        horarioFim: any;
    };
    bootstrapSampleProtocols(): Promise<void>;
    getDashboardMetrics(attendantId?: string, userRole?: string): Promise<{
        attendantMetrics?: AttendantMetrics;
        cards: {
            total: number;
            novos: number;
            aguardandoUsuario: number;
            iaAtendendo: number;
            aguardandoHumano: number;
            atendimentoHumano: number;
            finalizados: number;
            assuntosExternos: number;
            totalContatos: number;
            totalMensagens: number;
        };
        departments: {
            department: string;
            count: number;
        }[];
        taxaResolucaoIA: number;
        cycleMetrics: {
            taxaIA: number;
            autonomous: {
                count: number;
                percentage: number;
            };
            handover: {
                count: number;
                percentage: number;
            };
            queue: {
                count: number;
                percentage: number;
            };
            totalCycle: number;
            tempoMedioIA: string;
            chamadosTotal: number;
            mensagensTotal: number;
            statusMotor: string;
        };
        hourlyFlow: {
            hoje: HourlyFlowItem[];
            seteDias: HourlyFlowItem[];
        };
        frequentTopics: {
            label: string;
            count: number;
            pct: number;
            color: string;
        }[];
        systemStatus: {
            motorIA: {
                active: boolean;
                model: string;
                latency: string;
                status: string;
                operationalStatus: "OPERATIONAL" | "ATTENTION";
                services: {
                    text: boolean;
                    audio: boolean;
                    image: boolean;
                    video: boolean;
                    docker: boolean;
                };
                details: string;
                autoDetect: string;
            };
            expediente: {
                expediente_ativo: boolean;
                modo_especial: boolean;
                modo: string;
                descricao: string;
                mensagem: string;
                targetTab: string;
                status: string;
                schedule: string;
                remainingJourney: string;
                tempoDecorrido: string;
                horarioInicio: any;
                horarioFim: any;
            };
            averageAttendance24h: {
                formattedAverage: string;
                averageSeconds: number;
                formattedMin: string;
                minSeconds: number;
                formattedMax: string;
                maxSeconds: number;
                totalAnalyzed: number;
                comparison: string;
                comparisonPercentage: number;
            };
            slaGlobal: {
                percentage: number;
                avgFirstContactSeconds: number;
                averageAttendance24h: string;
            };
        };
        averageAttendance24h: AverageAttendance24h;
        infraHealth: InfraHealthResult;
        teamAttendants: TeamAttendantMetric[];
    }>;
}
export declare const analyticsService: AnalyticsService;
