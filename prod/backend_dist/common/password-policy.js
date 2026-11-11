"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validatePassword = void 0;

function validatePassword(password) {
    if (!password || typeof password !== "string") {
        return { valid: false, error: "A senha é obrigatória." };
    }
    const trimmed = password.trim();
    if (trimmed.length < 8) {
        return { valid: false, error: "A senha deve conter no mínimo 8 caracteres." };
    }
    if (!/[A-Z]/.test(trimmed)) {
        return { valid: false, error: "A senha deve conter pelo menos uma letra maiúscula (A-Z)." };
    }
    if (!/[a-z]/.test(trimmed)) {
        return { valid: false, error: "A senha deve conter pelo menos uma letra minúscula (a-z)." };
    }
    if (!/[0-9]/.test(trimmed)) {
        return { valid: false, error: "A senha deve conter pelo menos um número (0-9)." };
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(trimmed)) {
        return { valid: false, error: "A senha deve conter pelo menos um caractere especial (!@#$%^&*...)." };
    }
    return { valid: true };
}
exports.validatePassword = validatePassword;
