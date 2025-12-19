// js/utils/debug.js - SISTEMA DE DEBUG
const DebugSystem = {
    errors: [],
    warnings: [],
    performance: {},
    isEnabled: true,

    init() {
        if (!this.isEnabled) return;

        console.log('🐛 Sistema de debug ativado');
        
        // Monitorar erros globais
        window.addEventListener('error', this.trackError.bind(this));
        window.addEventListener('unhandledrejection', this.trackPromiseError.bind(this));
        
        // Monitorar performance
        this.performance.startTime = performance.now();
    },

    trackError(context, error) {
        if (!this.isEnabled) return;

        const errorInfo = {
            context,
            message: error.message,
            stack: error.stack,
            timestamp: new Date().toISOString(),
            url: window.location.href,
            userAgent: navigator.userAgent
        };

        this.errors.push(errorInfo);
        
        console.group('🚨 ERRO DETECTADO');
        console.log('Contexto:', context);
        console.log('Erro:', error);
        console.log('Timestamp:', errorInfo.timestamp);
        console.groupEnd();

        this.saveToStorage();
    },

    trackPromiseError(event) {
        this.trackError('UNHANDLED_PROMISE', event.reason);
    },

    trackWarning(message, data = {}) {
        if (!this.isEnabled) return;

        const warningInfo = {
            message,
            data,
            timestamp: new Date().toISOString()
        };

        this.warnings.push(warningInfo);
        console.warn('⚠️ AVISO:', message, data);
    },

    trackPerformance(marker) {
        if (!this.isEnabled) return;

        this.performance[marker] = performance.now();
        console.log(`⏱️ ${marker}:`, this.performance[marker]);
    },

    saveToStorage() {
        try {
            const debugData = {
                errors: this.errors,
                warnings: this.warnings,
                performance: this.performance,
                lastUpdate: new Date().toISOString()
            };
            
            localStorage.setItem('debug_system', JSON.stringify(debugData));
        } catch (error) {
            console.error('Erro ao salvar debug data:', error);
        }
    },

    generateReport() {
        const report = {
            summary: {
                totalErrors: this.errors.length,
                totalWarnings: this.warnings.length,
                loadTime: performance.now() - (this.performance.startTime || 0),
                page: window.location.href
            },
            errors: this.errors,
            warnings: this.warnings,
            performance: this.performance
        };

        console.group('📊 RELATÓRIO DE DEBUG');
        console.log('Resumo:', report.summary);
        
        if (this.errors.length > 0) {
            console.group('Erros:');
            this.errors.forEach(error => console.log(error));
            console.groupEnd();
        }
        
        if (this.warnings.length > 0) {
            console.group('Avisos:');
            this.warnings.forEach(warning => console.log(warning));
            console.groupEnd();
        }
        
        console.groupEnd();

        return report;
    },

    downloadReport() {
        const report = this.generateReport();
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", `debug-report-${new Date().toISOString()}.json`);
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    },

    clear() {
        this.errors = [];
        this.warnings = [];
        this.performance = {};
        localStorage.removeItem('debug_system');
        console.log('🧹 Debug data limpa');
    }
};

// Inicializar automaticamente
DebugSystem.init();

// Expor globalmente para acesso fácil
window.debug = DebugSystem;

// Comando rápido no console: debug.generateReport()