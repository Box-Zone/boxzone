// js/utils/cache.js - SISTEMA DE CACHE
const MarkdownCache = new Map();
const cacheTimestamps = new Map();

// Gerenciamento de memória
const cleanupInterval = setInterval(() => {
    const now = Date.now();
    
    for (const [key, timestamp] of cacheTimestamps) {
        if (now - timestamp > CONFIG.CACHE_TTL) {
            MarkdownCache.delete(key);
            cacheTimestamps.delete(key);
        }
    }
    
    if (DOMCache.size > 100) {
        DOMCache.clear();
    }
}, CONFIG.MEMORY_CLEANUP_INTERVAL);

window.addEventListener('beforeunload', () => {
    clearInterval(cleanupInterval);
    DOMCache.clear();
    MarkdownCache.clear();
    cacheTimestamps.clear();
});

window.addEventListener('pagehide', () => {
    DOMCache.clear();
});