// js/systems/search.js - SISTEMA DE BUSCA
class SearchSystem {
    constructor() {
        this.searchInput = document.getElementById('arquivos-search');
        this.arquivosCentro = document.querySelector('.arquivos-centro');
        this.tituloArchives = document.querySelector('.titulo-arquivos h1');
        this.allPosts = [];
        this.filteredPosts = [];
        this.isSearching = false;
        this.blocosVisiveis = CONFIG.POSTS_PER_PAGE;
        this.currentSearchTerm = '';
        this.postElements = null;
        
        if (this.searchInput && this.arquivosCentro) {
            console.log('🔍 SearchSystem: Elementos encontrados, inicializando...');
            this.init().catch(error => {
                console.error('Erro na inicialização do SearchSystem:', error);
                if (typeof DebugSystem !== 'undefined') {
                    DebugSystem.trackError('SEARCH_INIT', error);
                }
            });
        } else {
            console.warn('🔍 SearchSystem: Elementos não encontrados', {
                searchInput: !!this.searchInput,
                arquivosCentro: !!this.arquivosCentro
            });
        }
    }

    async init() {
        console.log('🔍 SearchSystem: Iniciando...');
        
        this.showInitialPosts();
        await this.waitForMarkdownLoad();
        await this.collectPosts();
        this.checkInitialSearch();
        this.setupEventListeners();
        this.integrateWithLoadMore();
        this.updatePostVisibility();
        
        console.log('🔍 SearchSystem: Inicializado com sucesso');
    }

    showInitialPosts() {
        this.postElements = document.querySelectorAll('.arquivo-bloco[data-md]');
        
        console.log('🔍 Total de posts encontrados:', this.postElements.length);
        
        // MOSTRAR OS PRIMEIROS POSTS SEM ANIMAÇÃO (mantendo layout)
        for (let i = 0; i < this.postElements.length; i++) {
            if (i < this.blocosVisiveis) {
                // POSTS VISÍVEIS - manter layout original
                this.postElements[i].style.opacity = '1';
                this.postElements[i].style.visibility = 'visible';
                this.postElements[i].style.height = 'auto';
                this.postElements[i].style.overflow = 'visible';
                this.postElements[i].style.marginBottom = '';
                this.postElements[i].style.padding = '';
                this.postElements[i].style.border = '';
                this.postElements[i].style.transition = 'none';
            } else {
                // POSTS OCULTOS - esconder sem quebrar layout
                this.postElements[i].style.opacity = '0';
                this.postElements[i].style.visibility = 'hidden';
                this.postElements[i].style.height = '0';
                this.postElements[i].style.overflow = 'hidden';
                this.postElements[i].style.marginBottom = '0';
                this.postElements[i].style.padding = '0';
                this.postElements[i].style.border = 'none';
                this.postElements[i].style.transition = 'none';
            }
        }
        
        this.updateLoadMoreButton();
    }

    async waitForMarkdownLoad() {
        return new Promise((resolve) => {
            let attempts = 0;
            const check = () => {
                this.postElements = document.querySelectorAll('.arquivo-bloco[data-md]');
                const loadedPosts = Array.from(this.postElements).filter(el => 
                    el.getAttribute('data-carregado') === 'true' || el.innerHTML.trim().length > 10
                );
                
                if (loadedPosts.length > 0 || attempts > 50) {
                    console.log(`🔍 Posts carregados: ${loadedPosts.length}/${this.postElements.length}`);
                    resolve();
                } else {
                    setTimeout(check, 100);
                    attempts++;
                }
            };
            check();
        });
    }

    async collectPosts() {
        if (!this.postElements) return;
        
        const elements = Array.from(this.postElements);
        console.log('🔍 Coletando dados dos posts...');
        
        for (let i = 0; i < elements.length; i += CONFIG.BATCH_SIZE) {
            const batch = elements.slice(i, i + CONFIG.BATCH_SIZE);
            const promises = batch.map((el, idx) => 
                this.processPost(el, i + idx)
            );
            
            const results = await Promise.allSettled(promises);
            const validPosts = results
                .filter(r => r.status === 'fulfilled')
                .map(r => r.value);
            
            this.allPosts.push(...validPosts);
            
            if (i % 16 === 0) await this.yieldToUI();
        }
        
        // Ordenar posts por índice para manter a ordem original
        this.allPosts.sort((a, b) => a.index - b.index);
        
        // DEBUG: Mostrar conteúdo extraído
        console.log('🔍 DEBUG - Conteúdo extraído da div.search-tags:', 
            this.allPosts.slice(0, 3).map(p => ({
                text: p.text.substring(0, 150) + '...',
                hasSearchTags: !!p.element.querySelector('.search-tags')
            }))
        );
        
        console.log(`🔍 ${this.allPosts.length} posts coletados`);
    }

    async processPost(element, index) {
        const cacheKey = element.getAttribute('data-md');
        
        // Tentar pegar do cache primeiro
        const cached = MarkdownCache.get(cacheKey);
        if (cached) {
            return this.createPostData(element, cached, index);
        }
        
        // Se o elemento já tem conteúdo HTML, extrair dele
        if (element.innerHTML.trim().length > 10) {
            const content = this.extractContentFromHTML(element);
            MarkdownCache.set(cacheKey, content);
            return this.createPostData(element, content, index);
        }
        
        // Se não, buscar o markdown
        const content = await this.fetchMarkdown(cacheKey);
        if (content) {
            MarkdownCache.set(cacheKey, content);
            return this.createPostData(element, content, index);
        }
        
        // Fallback
        return {
            element: element,
            title: `post-${index}`,
            text: '',
            index: index,
            visible: false
        };
    }

    createPostData(element, content, index) {
        return {
            element: element,
            title: this.extractTitle(content).toLowerCase(),
            text: this.extractText(element, content).toLowerCase(), // Passa element também
            index: index,
            visible: false
        };
    }

    extractContentFromHTML(element) {
        // Buscar APENAS dentro da div.search-tags
        const searchTagsDiv = element.querySelector('.search-tags');
        if (searchTagsDiv) {
            return searchTagsDiv.textContent || '';
        }
        
        // Fallback: se não encontrar a div, retorna conteúdo vazio
        return '';
    }

    extractTitle(content) {
        const match = content.match(/^#\s+([^\n]+)/m);
        return match?.[1]?.trim() || '';
    }

    extractText(element, content) {
        // Para conteúdo já processado do HTML (vindo de extractContentFromHTML)
        if (element && element.querySelector) {
            const searchTagsDiv = element.querySelector('.search-tags');
            if (searchTagsDiv) {
                return searchTagsDiv.textContent || '';
            }
        }
        
        // Para conteúdo markdown bruto, extrair apenas o que está entre a div.search-tags
        if (content.includes('<div class="search-tags">')) {
            const match = content.match(/<div class="search-tags">([\s\S]*?)<\/div>/);
            if (match) {
                return match[1]
                    .replace(/[#*\[\]()`><\-+]/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
            }
        }
        
        // Se não encontrar a div, retorna conteúdo vazio
        return '';
    }

    async fetchMarkdown(url) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), CONFIG.MARKDOWN_TIMEOUT);
            
            const response = await fetch(url, { 
                signal: controller.signal
            });
            
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const content = await response.text();
            clearTimeout(timeoutId);
            
            return content?.trim() || '';
        } catch (error) {
            console.warn(`Erro ao carregar ${url}:`, error);
            return '';
        }
    }

    setupEventListeners() {
        if (this.searchInput) {
            this.searchInput.addEventListener('input', this.debounce(() => {
                this.performSearch();
            }, CONFIG.SEARCH_DEBOUNCE));
            
            console.log('🔍 Event listener do search adicionado');
        }
    }

    integrateWithLoadMore() {
        const vejaMaisBtn = this.arquivosCentro.querySelector('.veja-mais');
        if (vejaMaisBtn) {
            vejaMaisBtn.onclick = () => {
                console.log('🔍 Botão Veja Mais clicado', {
                    isSearching: this.isSearching,
                    visible: this.blocosVisiveis,
                    total: this.isSearching ? this.filteredPosts.length : this.allPosts.length
                });
                
                this.isSearching ? this.loadMoreSearchResults() : this.loadMoreLatestPosts();
            };
            console.log('🔍 Botão Veja Mais integrado');
        } else {
            console.warn('🔍 Botão Veja Mais não encontrado');
        }
    }

    debounce(func, wait) {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    performSearch() {
        const searchTerm = this.searchInput.value.trim().toLowerCase();
        console.log('🔍 Buscando:', searchTerm);
        
        if (!searchTerm) {
            this.clearSearch();
            return;
        }

        this.isSearching = true;
        this.currentSearchTerm = searchTerm;
        this.blocosVisiveis = CONFIG.POSTS_PER_PAGE;
        
        this.updateTitle(searchTerm);
        this.filterPosts(searchTerm);
        this.showSearchResults();
    }

    filterPosts(searchTerm) {
        // Busca apenas no texto extraído da div.search-tags
        this.filteredPosts = this.allPosts.filter(post => 
            post.text.includes(searchTerm)
        );
        console.log(`🔍 ${this.filteredPosts.length} resultados para "${searchTerm}"`);
    }

    showSearchResults() {
        this.hideNoResultsMessage();
        
        if (this.filteredPosts.length === 0) {
            this.showNoResultsMessage();
            this.hideAllPosts();
        } else {
            this.updatePostVisibility();
        }
        
        this.updateLoadMoreButton();
    }

    showLatestPosts() {
        this.isSearching = false;
        this.currentSearchTerm = '';
        this.resetTitle();
        this.updatePostVisibility();
        this.hideNoResultsMessage();
    }

    updatePostVisibility() {
        if (this.allPosts.length === 0) {
            console.warn('🔍 Nenhum post disponível para atualizar');
            return;
        }

        console.log('🔍 Atualizando visibilidade dos posts:', {
            isSearching: this.isSearching,
            visible: this.blocosVisiveis,
            total: this.isSearching ? this.filteredPosts.length : this.allPosts.length
        });

        for (let i = 0; i < this.allPosts.length; i++) {
            const post = this.allPosts[i];
            let isVisible = false;
            
            if (this.isSearching) {
                const resultIndex = this.filteredPosts.indexOf(post);
                isVisible = resultIndex !== -1 && resultIndex < this.blocosVisiveis;
            } else {
                isVisible = i < this.blocosVisiveis;
            }
            
            // SEM ANIMAÇÃO - aplicar estilos instantaneamente
            if (isVisible) {
                post.element.style.opacity = '1';
                post.element.style.visibility = 'visible';
                post.element.style.height = 'auto';
                post.element.style.overflow = 'visible';
                post.element.style.marginBottom = '';
                post.element.style.padding = '';
                post.element.style.border = '';
                post.element.style.transition = 'none';
            } else {
                post.element.style.opacity = '0';
                post.element.style.visibility = 'hidden';
                post.element.style.height = '0';
                post.element.style.overflow = 'hidden';
                post.element.style.marginBottom = '0';
                post.element.style.padding = '0';
                post.element.style.border = 'none';
                post.element.style.transition = 'none';
            }
            
            post.visible = isVisible;
        }
    }

    loadMoreLatestPosts() {
        this.blocosVisiveis += CONFIG.LOAD_MORE_INCREMENT;
        console.log('🔍 Carregando mais posts:', this.blocosVisiveis);
        this.updatePostVisibility();
        this.updateLoadMoreButton();
    }

    loadMoreSearchResults() {
        this.blocosVisiveis += CONFIG.LOAD_MORE_INCREMENT;
        console.log('🔍 Carregando mais resultados:', this.blocosVisiveis);
        this.updatePostVisibility();
        this.updateLoadMoreButton();
    }

    hideAllPosts() {
        for (let i = 0; i < this.allPosts.length; i++) {
            const post = this.allPosts[i];
            post.element.style.opacity = '0';
            post.element.style.visibility = 'hidden';
            post.element.style.height = '0';
            post.element.style.overflow = 'hidden';
            post.element.style.marginBottom = '0';
            post.element.style.padding = '0';
            post.element.style.border = 'none';
            post.element.style.transition = 'none';
        }
    }

    updateLoadMoreButton() {
        const vejaMaisBtn = this.arquivosCentro.querySelector('.veja-mais');
        if (vejaMaisBtn) {
            let total;
            
            if (this.isSearching) {
                total = this.filteredPosts.length;
            } else {
                total = this.allPosts.length > 0 ? this.allPosts.length : this.postElements?.length || 0;
            }
            
            const hasMore = this.blocosVisiveis < total;
            
            console.log('🔍 Status Veja Mais:', {
                total: total,
                visible: this.blocosVisiveis,
                hasMore: hasMore,
                isSearching: this.isSearching
            });
            
            if (hasMore) {
                vejaMaisBtn.style.display = 'flex';
                vejaMaisBtn.style.visibility = 'visible';
                vejaMaisBtn.style.opacity = '1';
            } else {
                vejaMaisBtn.style.display = 'none';
            }
        }
    }

    showNoResultsMessage() {
        let noResultsMsg = this.arquivosCentro.querySelector('.no-results-message');
        if (!noResultsMsg && this.arquivosCentro) {
            noResultsMsg = document.createElement('div');
            noResultsMsg.className = 'no-results-message';
            noResultsMsg.textContent = `Nenhum resultado encontrado para "${this.currentSearchTerm}".`;
            noResultsMsg.style.cssText = 'text-align:center;padding:40px 20px;color:rgba(207,194,250,0.7);font-family:trebuc,sans-serif;font-size:16px;border:1px solid rgba(207,194,250,0.2);border-radius:6px;margin:20px 0;grid-column:1/-1';
            this.arquivosCentro.appendChild(noResultsMsg);
        }
    }

    hideNoResultsMessage() {
        const noResultsMsg = this.arquivosCentro.querySelector('.no-results-message');
        if (noResultsMsg) {
            noResultsMsg.remove();
        }
    }

    updateTitle(searchTerm) {
        if (this.tituloArchives) {
            this.tituloArchives.textContent = searchTerm
                .split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
        }
    }

    resetTitle() {
        if (this.tituloArchives) {
            this.tituloArchives.textContent = 'Archives';
        }
    }

    clearSearch() {
        if (this.searchInput) this.searchInput.value = '';
        this.isSearching = false;
        this.currentSearchTerm = '';
        this.blocosVisiveis = CONFIG.POSTS_PER_PAGE;
        this.showLatestPosts();
    }

    checkInitialSearch() {
        const urlParams = new URLSearchParams(window.location.search);
        const searchTerm = urlParams.get('search');
        
        if (searchTerm && this.searchInput) {
            this.searchInput.value = decodeURIComponent(searchTerm);
            setTimeout(() => this.performSearch(), 50);
        }
    }

    async yieldToUI() {
        return new Promise(resolve => setTimeout(resolve, 0));
    }
}

// Inicializar automaticamente quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('arquivos-search')) {
        console.log('🔍 Inicializando SearchSystem...');
        window.searchSystem = new SearchSystem();
    }
});