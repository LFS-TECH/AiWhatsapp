export declare class UsersService {
    listUsers(): Promise<{
        id: string;
        email: string;
        name: string;
        role: import(".prisma/client").$Enums.Role;
        avatar: string;
        signatureCardUrl: string;
        department: string;
        phone: string;
        active: boolean;
        presenceStatus: string;
        presenceMessage: string;
        createdAt: Date;
        _count: {
            conversations: number;
        };
    }[]>;
    getAllUsers(): Promise<{
        id: string;
        email: string;
        name: string;
        role: import(".prisma/client").$Enums.Role;
        avatar: string;
        signatureCardUrl: string;
        department: string;
        phone: string;
        active: boolean;
        presenceStatus: string;
        presenceMessage: string;
        createdAt: Date;
        _count: {
            conversations: number;
        };
    }[]>;
    listAttendants(): Promise<{
        id: string;
        name: string;
        email: string;
        role: import(".prisma/client").$Enums.Role;
        presenceStatus: string;
        avatar: string;
        signatureCardUrl: string;
        department: string;
        phone: string;
        activeConversationsCount: number;
    }[]>;
    getUserById(id: string): Promise<{
        id: string;
        email: string;
        name: string;
        role: import(".prisma/client").$Enums.Role;
        avatar: string;
        signatureCardUrl: string;
        department: string;
        phone: string;
        active: boolean;
        presenceStatus: string;
        presenceMessage: string;
        createdAt: Date;
        _count: {
            conversations: number;
        };
    }>;
    createUser(data: {
        email: string;
        password: string;
        name: string;
        role?: any;
        avatar?: string;
        signatureCardUrl?: string;
        department?: string;
        phone?: string;
        active?: boolean;
    }): Promise<{
        id: string;
        email: string;
        name: string;
        role: import(".prisma/client").$Enums.Role;
        avatar: string;
        signatureCardUrl: string;
        department: string;
        phone: string;
        active: boolean;
        presenceStatus: string;
        presenceMessage: string;
        createdAt: Date;
    }>;
    updateUser(id: string, data: {
        name?: string;
        email?: string;
        role?: any;
        avatar?: string | null;
        signatureCardUrl?: string | null;
        department?: string;
        phone?: string;
        active?: boolean;
        presenceStatus?: 'ONLINE' | 'AWAY' | 'BUSY' | 'BREAK' | 'OFFLINE';
        password?: string;
    }): Promise<{
        id: string;
        email: string;
        name: string;
        role: import(".prisma/client").$Enums.Role;
        avatar: string;
        signatureCardUrl: string;
        department: string;
        phone: string;
        active: boolean;
        presenceStatus: string;
        presenceMessage: string;
        createdAt: Date;
    }>;
    updatePresence(userId: string, presenceStatus: 'ONLINE' | 'AWAY' | 'BUSY' | 'BREAK' | 'OFFLINE', presenceMessage?: string | null): Promise<{
        id: string;
        email: string;
        name: string;
        role: import(".prisma/client").$Enums.Role;
        avatar: string;
        signatureCardUrl: string;
        department: string;
        phone: string;
        active: boolean;
        presenceStatus: string;
        presenceMessage: string;
        createdAt: Date;
    }>;
    resetPassword(id: string, newPass: string): Promise<{
        success: boolean;
        message: string;
    }>;
    deleteUser(id: string): Promise<{
        success: boolean;
    }>;
}
export declare const usersService: UsersService;
