"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeText = normalizeText;
exports.isAffirmative = isAffirmative;
exports.isNegative = isNegative;
exports.isGreeting = isGreeting;
exports.extractPersonName = extractPersonName;
function normalizeText(text) {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\s]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
const AFFIRMATIVE_PATTERNS = [
    /^s+$/i,
    /^sim+$/i,
    /^si+$/i,
    /^positivo$/i,
    /^claro$/i,
    /^com certeza$/i,
    /^ja$/i,
    /^ja abri$/i,
    /^ja tenho$/i,
    /^ja fiz$/i,
    /^tenho$/i,
    /^sou$/i,
    /^sou colaborador$/i,
    /^correto$/i,
    /^exato$/i,
    /^isso$/i,
    /^isso mesmo$/i,
    /^yep$/i,
    /^yes$/i,
    /^ok$/i,
    /^beleza$/i,
    /^uhum$/i,
    /^aham$/i,
];
const NEGATIVE_PATTERNS = [
    /^n+$/i,
    /^ñ+$/i,
    /^nao$/i,
    /^nao quero$/i,
    /^n quero$/i,
    /^ñ quero$/i,
    /^negativo$/i,
    /^nao sou$/i,
    /^n sou$/i,
    /^ñ sou$/i,
    /^ainda nao$/i,
    /^ainda n$/i,
    /^ainda ñ$/i,
    /^nao abri$/i,
    /^n abri$/i,
    /^ñ abri$/i,
    /^nao tenho$/i,
    /^n tenho$/i,
    /^ñ tenho$/i,
    /^nop$/i,
    /^nope$/i,
    /^nunca$/i,
    /^nenhum$/i,
    /^jamais$/i,
];
function isAffirmative(text) {
    const norm = normalizeText(text);
    if (!norm)
        return false;
    if (norm.includes('problema') ||
        norm.includes('chamado') ||
        norm.includes('erro') ||
        norm.includes('protheus') ||
        norm.split(' ').length > 4) {
        return false;
    }
    for (const pattern of AFFIRMATIVE_PATTERNS) {
        if (pattern.test(norm))
            return true;
    }
    if (norm.startsWith('sim ') || norm.startsWith('ja ') || norm.startsWith('claro ')) {
        return true;
    }
    return false;
}
function isNegative(text) {
    const norm = normalizeText(text);
    if (!norm)
        return false;
    if (norm.includes('consigo') ||
        norm.includes('conecta') ||
        norm.includes('abre') ||
        norm.includes('funciona') ||
        norm.includes('entra') ||
        norm.includes('carrega') ||
        norm.includes('protheus') ||
        norm.includes('sistema') ||
        norm.includes('problema') ||
        norm.split(' ').length > 4) {
        return false;
    }
    for (const pattern of NEGATIVE_PATTERNS) {
        if (pattern.test(norm))
            return true;
    }
    if (norm.startsWith('nao ') || norm.startsWith('n ') || norm.startsWith('ainda nao ')) {
        return true;
    }
    return false;
}
function isGreeting(text) {
    const norm = normalizeText(text);
    const greetings = ['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'eai', 'fala', 'opa', 'salve'];
    return greetings.some((g) => norm === g || norm.startsWith(g + ' '));
}
function extractPersonName(text) {
    if (!text)
        return '';
    let cleaned = text.trim();
    cleaned = cleaned.replace(/^[!?,.;:\s]+|[!?,.;:\s]+$/g, '');
    const prefixes = [
        /^(?:oi|ola|olá|bom dia|boa tarde|boa noite|eai|fala|opa|salve)[,!\s\-]*/i,
        /^(?:por favor|obrigado|obrigada|favor)[,!\s\-]*/i,
        /^(?:eu me chamo|me chamo|meu nome(?: [eé])?|o meu nome(?: [eé])?)\s+/i,
        /^(?:pode me chamar de|me chame de|me chamam de)\s+/i,
        /^(?:aqui (?:e|é)(?: [oa])?)\s+/i,
        /^(?:sou o|sou a|sou|eu sou(?: [oa])?)\s+/i,
    ];
    let changed = true;
    let loops = 0;
    while (changed && loops < 5) {
        changed = false;
        loops++;
        for (const prefix of prefixes) {
            if (prefix.test(cleaned)) {
                cleaned = cleaned.replace(prefix, '').trim();
                cleaned = cleaned.replace(/^[!?,.;:\s]+|[!?,.;:\s]+$/g, '');
                changed = true;
            }
        }
    }
    cleaned = cleaned.replace(/[^\p{L}\s'-]/gu, '').trim();
    if (!cleaned) {
        return text.trim();
    }
    const words = cleaned.split(/\s+/).filter(Boolean);
    const titleCased = words
        .map((w, idx) => {
        const lower = w.toLowerCase();
        if (idx > 0 && ['de', 'da', 'do', 'das', 'dos', 'e'].includes(lower)) {
            return lower;
        }
        return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
        .join(' ');
    return titleCased || text.trim();
}
//# sourceMappingURL=nlp-helper.js.map