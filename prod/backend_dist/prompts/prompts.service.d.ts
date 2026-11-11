export declare class PromptsService {
    listInstructions(): Promise<{
        description: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        priority: number;
        category: string;
        prompt: string;
        enabled: boolean;
        mandatory: boolean;
        createdBy: string | null;
    }[]>;
    createInstruction(data: {
        name: string;
        description?: string;
        prompt: string;
        priority?: number;
        enabled?: boolean;
        mandatory?: boolean;
        category?: string;
    }): Promise<{
        description: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        priority: number;
        category: string;
        prompt: string;
        enabled: boolean;
        mandatory: boolean;
        createdBy: string | null;
    }>;
    updateInstruction(id: string, data: {
        name?: string;
        description?: string;
        prompt?: string;
        priority?: number;
        enabled?: boolean;
        mandatory?: boolean;
        category?: string;
    }, userEmail?: string): Promise<{
        description: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        priority: number;
        category: string;
        prompt: string;
        enabled: boolean;
        mandatory: boolean;
        createdBy: string | null;
    }>;
    deleteInstruction(id: string): Promise<{
        description: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        priority: number;
        category: string;
        prompt: string;
        enabled: boolean;
        mandatory: boolean;
        createdBy: string | null;
    }>;
    buildLayeredPrompt(context: {
        contact?: any;
        conversation?: any;
        variables?: Record<string, any>;
        knowledgeSnippet?: string;
    }): Promise<string>;
}
export declare const promptsService: PromptsService;
