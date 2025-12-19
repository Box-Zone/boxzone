// js/loader.js - CARREGADOR DE MÓDULOS
console.log('🚀 Iniciando carregamento do sistema...');

// Carrega módulos na ordem correta
const MODULES = [
    'js/config.js',
    'js/utils/dom.js',
    'js/utils/cache.js',
    'js/utils/debug.js',
    'js/systems/share.js',
    'js/systems/markdown.js',
    'js/systems/menu.js',
    'js/systems/search.js',
    'js/systems/slider.js',
    'js/systems/audio.js',
    'js/embeds/social.js',
    'js/embeds/disqus.js'
];

class ModuleLoader {
    constructor() {
        this.loadedCount = 0;
        this.failedModules = [];
        this.startTime = performance.now();
        this.domReady = false;
    }

    async loadAll() {
        console.log(`📦 Carregando ${MODULES.length} módulos...`);
        
        // Verificar se o DOM já está pronto
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.domReady = true;
                console.log('🏁 DOM detectado como pronto durante carregamento');
            });
        } else {
            this.domReady = true;
            console.log('🏁 DOM já estava pronto');
        }
        
        for (const module of MODULES) {
            await this.loadModule(module);
        }
        
        this.finalize();
    }

    async loadModule(modulePath) {
        try {
            const script = document.createElement('script');
            script.src = modulePath;
            script.async = false;
            
            await new Promise((resolve, reject) => {
                script.onload = () => {
                    this.loadedCount++;
                    console.log(`✅ ${modulePath} carregado`);
                    resolve();
                };
                script.onerror = () => {
                    this.failedModules.push(modulePath);
                    console.error(`❌ Falha ao carregar: ${modulePath}`);
                    resolve(); // Continua mesmo com erro
                };
                document.head.appendChild(script);
            });
            
        } catch (error) {
            console.error(`Erro ao carregar ${modulePath}:`, error);
            this.failedModules.push(modulePath);
        }
    }

    finalize() {
        const loadTime = (performance.now() - this.startTime).toFixed(2);
        
        if (this.failedModules.length > 0) {
            console.warn(`⚠️ ${this.failedModules.length} módulos falharam:`, this.failedModules);
        }
        
        console.log(`🎉 Sistema carregado! ${this.loadedCount}/${MODULES.length} módulos | ${loadTime}ms`);
        
        // Inicializar sistema imediatamente
        this.initializeSystem();
    }

    initializeSystem() {
        console.log('🚦 Inicializando sistema principal...');
        
        try {
            // 1. Share system primeiro (mais crítico)
            if (typeof setupShareToggleDelegation === 'function') {
                setupShareToggleDelegation();
                console.log('✅ Share system inicializado');
            }

            if (typeof setShareButtons === 'function') {
                setShareButtons();
                console.log('✅ Share buttons configurados');
            }

            // 2. Carregar componentes externos
            this.loadExternalComponents();

            // 3. Configurar eventos globais
            document.addEventListener('markdownLoaded', this.onMarkdownLoaded.bind(this));

            // 4. Inicializar sistemas específicos de página
            this.initializePageSpecificSystems();

            // 5. Forçar carregamento de markdowns se necessário
            if (typeof carregarMarkdowns === 'function') {
                console.log('📄 Iniciando carregamento de markdowns...');
                carregarMarkdowns().then(() => {
                    console.log('✅ Markdowns carregados com sucesso');
                }).catch(error => {
                    console.error('❌ Erro ao carregar markdowns:', error);
                });
            }

            console.log('✅ Sistema principal inicializado com sucesso');

        } catch (error) {
            console.error('❌ Erro na inicialização do sistema:', error);
            if (typeof DebugSystem !== 'undefined') {
                DebugSystem.trackError('MAIN_INIT', error);
            }
        }
    }

    loadExternalComponents() {
        console.log('🌐 Carregando componentes externos...');
        
        // Menu
        const menuContainer = document.getElementById('menu-container');
        if (menuContainer) {
            fetch('./html/menu.html')
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    return response.text();
                })
                .then(data => {
                    menuContainer.innerHTML = data;
                    console.log('✅ Menu carregado');
                    
                    // Inicializar sistemas do menu
                    if (typeof inicializarEventosMenu === 'function') {
                        inicializarEventosMenu();
                        console.log('✅ Eventos do menu inicializados');
                    }
                    if (typeof initSearchSystem === 'function') {
                        initSearchSystem();
                        console.log('✅ Sistema de busca global inicializado');
                    }
                })
                .catch(error => {
                    console.warn('❌ Menu não carregado:', error);
                    if (typeof DebugSystem !== 'undefined') {
                        DebugSystem.trackError('MENU_LOAD', error);
                    }
                });
        } else {
            console.warn('⚠️ Container do menu não encontrado');
        }

        // Footer
        const footerContainer = document.getElementById('footer-container');
        if (footerContainer) {
            fetch('./html/roda-pe.html')
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    return response.text();
                })
                .then(data => {
                    footerContainer.innerHTML = data;
                    console.log('✅ Footer carregado');
                })
                .catch(error => {
                    console.warn('❌ Footer não carregado:', error);
                    if (typeof DebugSystem !== 'undefined') {
                        DebugSystem.trackError('FOOTER_LOAD', error);
                    }
                });
        } else {
            console.warn('⚠️ Container do footer não encontrado');
        }
    }

    onMarkdownLoaded() {
        console.log('📄 Markdown carregado, ativando componentes...');
        
        // Ativar todos os sistemas que dependem do markdown
        const systems = [
            { name: 'Sliders', func: () => typeof initSliders === 'function' && initSliders() },
            { name: 'Audio Players', func: () => typeof initAudioPlayers === 'function' && initAudioPlayers() },
            { name: 'Social Embeds', func: () => typeof ativarEmbedsSociais === 'function' && ativarEmbedsSociais() },
            { name: 'Share Buttons', func: () => typeof setShareButtons === 'function' && setShareButtons() },
            { name: 'Disqus', func: () => typeof loadDisqus === 'function' && loadDisqus() }
        ];

        systems.forEach(system => {
            try {
                system.func();
                console.log(`✅ ${system.name} ativado`);
            } catch (error) {
                console.error(`❌ Erro em ${system.name}:`, error);
                if (typeof DebugSystem !== 'undefined') {
                    DebugSystem.trackError(system.name.toUpperCase(), error);
                }
            }
        });
    }

    initializePageSpecificSystems() {
        console.log('🔍 Verificando sistemas específicos da página...');
        
        // Sistema de busca (apenas na página de arquivos)
        const searchInput = document.getElementById('arquivos-search');
        if (searchInput && typeof SearchSystem === 'function') {
            // Pequeno delay para garantir que tudo está carregado
            setTimeout(() => {
                if (!window.searchSystem) {
                    window.searchSystem = new SearchSystem();
                    console.log('🔍 Sistema de busca inicializado via loader');
                }
            }, 100);
        }

        // Post único
        const postCentroMd = document.querySelector('.post-centro-md');
        if (postCentroMd?.hasAttribute('data-md') && typeof carregarPostUnico === 'function') {
            carregarPostUnico();
            console.log('📝 Sistema de post único inicializado');
        }

        // Sliders imediatos (se houver)
        if (typeof initSliders === 'function') {
            const sliders = document.querySelectorAll('.slider');
            if (sliders.length > 0) {
                initSliders();
                console.log('🖼️ Sliders inicializados');
            }
        }
    }
}

// Iniciar carregamento imediatamente
new ModuleLoader().loadAll();

// Expor sistemas globalmente para debug
window.MainSystem = MainSystem;
window.DebugSystem = typeof DebugSystem !== 'undefined' ? DebugSystem : null;

// Fallback: se o DOM já estiver pronto, garantir inicialização
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    console.log('⚡ DOM já está pronto, aguardando carregamento de módulos...');
    // A inicialização será chamada pelo ModuleLoader
}