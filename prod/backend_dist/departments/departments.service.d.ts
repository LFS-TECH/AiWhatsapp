export declare const DEFAULT_DEPARTMENTS: {
    name: string;
    description: string;
    colorBadge: string;
    order: number;
}[];
export declare class DepartmentsService {
    ensureDefaultDepartments(): Promise<void>;
    listDepartments(includeInactive?: boolean): Promise<{
        description: string | null;
        id: string;
        name: string;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        order: number;
        colorBadge: string | null;
    }[]>;
    getDepartmentById(id: string): Promise<{
        description: string | null;
        id: string;
        name: string;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        order: number;
        colorBadge: string | null;
    }>;
    createDepartment(data: {
        name: string;
        description?: string;
        colorBadge?: string;
        order?: number;
    }): Promise<{
        description: string | null;
        id: string;
        name: string;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        order: number;
        colorBadge: string | null;
    }>;
    updateDepartment(id: string, data: {
        name?: string;
        description?: string;
        colorBadge?: string;
        active?: boolean;
        order?: number;
    }): Promise<{
        description: string | null;
        id: string;
        name: string;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        order: number;
        colorBadge: string | null;
    }>;
    deleteDepartment(id: string): Promise<{
        description: string | null;
        id: string;
        name: string;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        order: number;
        colorBadge: string | null;
    }>;
}
export declare const departmentsService: DepartmentsService;
