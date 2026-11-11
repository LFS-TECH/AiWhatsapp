export declare class AuthService {
    login(email: string, pass: string): Promise<{
        token: string;
        user: {
            id: string;
            email: string;
            name: string;
            role: import(".prisma/client").$Enums.Role;
            avatar: string;
            signatureCardUrl: string;
        };
    }>;
    verifyToken(token: string): Promise<any>;
}
export declare const authService: AuthService;
