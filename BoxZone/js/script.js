// js/script.js - SISTEMA MODULAR ORGANIZADO

const CONFIG = {
    DEBOUNCE_DELAY: 150,
    MARKDOWN_TIMEOUT: 3000,
    LAZY_LOAD_DELAY: 50,
    BATCH_SIZE: 8,
    CONCURRENT_LIMIT: 4,
    POSTS_PER_PAGE: 5,
    SEARCH_DEBOUNCE: 200,
    MEMORY_CLEANUP_INTERVAL: 30000,
    LOAD_MORE_INCREMENT: 3,
    CACHE_TTL: 300000
};

// ========== CACHE SYSTEM ==========
const DOMCache = new Map();
const MarkdownCache = new Map();
const cacheTimestamps = new Map();

// ========== DOM UTILITIES ==========
function $(selector, root = document) {
    const key = root === document ? selector : `${selector}-${root.id}`;
    if (!DOMCache.has(key)) {
        DOMCache.set(key, root.querySelector(selector));
    }
    return DOMCache.get(key);
}

function $$(selector, root = document) {
    return root.querySelectorAll(selector);
}

// ========== DISQUS LOADER ==========
function loadDisqus() {
    // Aguarda um pouco mais para garantir que o markdown foi processado
    setTimeout(() => {
        const disqusThread = document.getElementById('disqus_thread');
        if (!disqusThread) {
            console.log('Disqus thread não encontrado, tentando novamente...');
            setTimeout(loadDisqus, 500);
            return;
        }
        
        console.log('Carregando Disqus...');
        const script = document.createElement('script');
        script.src = 'https://https-deltbox-netlify-app-1.disqus.com/embed.js';
        script.setAttribute('data-timestamp', +new Date());
        document.body.appendChild(script);
    }, 1000);
}

// ========== SHARE BUTTONS SYSTEM ==========
function setShareButtons() {
    const url = encodeURIComponent(location.href);

    const links = {
        "share-facebook": `https://www.facebook.com/sharer/sharer.php?u=${url}`,
        "share-twitter":  `https://x.com/intent/tweet?url=${url}&text=${encodeURIComponent("Confira este post:")}`,
        "share-reddit":   `https://www.reddit.com/submit?url=${url}&title=${encodeURIComponent("Confira este post!")}`
    };

    for (const id in links) {
        const el = document.getElementById(id);
        if (el) {
            el.href = links[id];
            el.target = "_blank";
            el.rel = "noopener";
        }
    }
    
    // Configurar o botão de copiar link
    const copyLinkBtn = document.querySelector('.conteudo-social a:last-child');
    if (copyLinkBtn && !copyLinkBtn.getAttribute('data-copy-set')) {
        copyLinkBtn.href = "javascript:void(0);";
        copyLinkBtn.onclick = copyToClipboard;
        copyLinkBtn.setAttribute('data-copy-set', 'true');
    }
}

function copyToClipboard() {
    navigator.clipboard.writeText(window.location.href).then(() => {
        // Feedback visual opcional
        const originalHTML = this.innerHTML;
        this.innerHTML = '<i class="fa-solid fa-check"></i>';
        this.style.color = '#bafa00';
        
        setTimeout(() => {
            this.innerHTML = originalHTML;
            this.style.color = '';
        }, 2000);
    }).catch(err => {
        console.error('Erro ao copiar link: ', err);
        // Fallback para navegadores mais antigos
        const textArea = document.createElement('textarea');
        textArea.value = window.location.href;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        const originalHTML = this.innerHTML;
        this.innerHTML = '<i class="fa-solid fa-check"></i>';
        this.style.color = '#bafa00';
        
        setTimeout(() => {
            this.innerHTML = originalHTML;
            this.style.color = '';
        }, 2000);
    });
}

// ========== SHARE TOGGLE SYSTEM ==========
function setupShareToggleDelegation() {
    document.addEventListener('click', function(e) {
        if (e.target.closest('.share-toggle')) {
            e.preventDefault();
            const shareToggle = e.target.closest('.share-toggle');
            const shareContainer = shareToggle.closest('.c-bloco-share');
            if (shareContainer) {
                shareContainer.classList.toggle('show-share');
                
                // Fechar outros abertos
                document.querySelectorAll('.c-bloco-share.show-share').forEach(other => {
                    if (other !== shareContainer) {
                        other.classList.remove('show-share');
                    }
                });
            }
        }
        
        // Fechar ao clicar fora
        if (!e.target.closest('.c-bloco-share')) {
            document.querySelectorAll('.c-bloco-share.show-share').forEach(shareContainer => {
                shareContainer.classList.remove('show-share');
            });
        }
    });
}

// ========== SEARCH SYSTEM ==========
class SearchSystem {
    constructor() {
        this.searchInput = $('#arquivos-search');
        this.arquivosCentro = $('.arquivos-centro');
        this.tituloArchives = $('.titulo-arquivos h1');
        this.allPosts = [];
        this.filteredPosts = [];
        this.isSearching = false;
        this.blocosVisiveis = CONFIG.POSTS_PER_PAGE;
        this.currentSearchTerm = '';
        this.postElements = null;
        
        if (this.searchInput) {
            this.init().catch(console.error);
        }
    }

    async init() {
        // MOSTRAR OS PRIMEIROS POSTS IMEDIATAMENTE
        this.showInitialPosts();
        
        await this.waitForMarkdownLoad();
        await this.collectPosts();
        this.checkInitialSearch();
        this.setupEventListeners();
        this.integrateWithLoadMore();
        
        // Atualizar a exibição após carregar todos os posts
        this.updatePostVisibility();
    }

    showInitialPosts() {
        // Mostrar os primeiros posts imediatamente, antes do carregamento completo
        this.postElements = $$('.arquivo-bloco[data-md]');
        
        console.log('Total de posts encontrados:', this.postElements.length);
        
        // SEM ANIMAÇÃO: Aplicar estilos instantaneamente
        for (let i = 0; i < this.postElements.length; i++) {
            if (i < this.blocosVisiveis) {
                this.postElements[i].style.opacity = '1';
                this.postElements[i].style.visibility = 'visible';
                this.postElements[i].style.height = 'auto';
                this.postElements[i].style.overflow = 'visible';
                this.postElements[i].style.marginBottom = '';
                this.postElements[i].style.padding = '';
                this.postElements[i].style.transition = 'none'; // Remover transição
            } else {
                this.postElements[i].style.opacity = '0';
                this.postElements[i].style.visibility = 'hidden';
                this.postElements[i].style.height = '0';
                this.postElements[i].style.overflow = 'hidden';
                this.postElements[i].style.marginBottom = '0';
                this.postElements[i].style.padding = '0';
                this.postElements[i].style.border = 'none';
                this.postElements[i].style.transition = 'none'; // Remover transição
            }
        }
        
        // FORÇAR mostrar o botão inicialmente se houver mais de 5 posts
        const vejaMaisBtn = $('.veja-mais', this.arquivosCentro);
        if (vejaMaisBtn && this.postElements.length > CONFIG.POSTS_PER_PAGE) {
            vejaMaisBtn.style.display = 'flex';
            vejaMaisBtn.style.visibility = 'visible';
            vejaMaisBtn.style.opacity = '1';
        }
        
        this.updateLoadMoreButton();
    }

    waitForMarkdownLoad() {
        return new Promise((resolve) => {
            let attempts = 0;
            const check = () => {
                this.postElements = $$('.arquivo-bloco[data-md]');
                if (this.postElements.length > 0 || attempts > 50) {
                    resolve();
                } else {
                    setTimeout(check, 50);
                    attempts++;
                }
            };
            check();
        });
    }

    async collectPosts() {
        if (!this.postElements) return;
        
        const elements = Array.from(this.postElements);
        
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
    }

    async processPost(element, index) {
        const cacheKey = element.getAttribute('data-md');
        
        const cached = MarkdownCache.get(cacheKey);
        if (cached) {
            return this.createPostData(element, cached, index);
        }
        
        if (element.innerHTML.trim().length > 10) {
            const content = this.extractContentFromHTML(element);
            MarkdownCache.set(cacheKey, content);
            return this.createPostData(element, content, index);
        }
        
        const content = await this.fetchMarkdown(cacheKey);
        if (content) {
            MarkdownCache.set(cacheKey, content);
            return this.createPostData(element, content, index);
        }
        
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
            text: this.extractText(content).toLowerCase(),
            index: index,
            visible: false
        };
    }

    extractContentFromHTML(element) {
        return element.textContent || '';
    }

    extractTitle(content) {
        const match = content.match(/^#\s+([^\n]+)/m);
        return match?.[1]?.trim() || '';
    }

    extractText(content) {
        return content
            .replace(/^#.+$/gm, ' ')
            .replace(/[#*\[\]()`><\-+]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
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
        }
    }

    integrateWithLoadMore() {
        const vejaMaisBtn = $('.veja-mais', this.arquivosCentro);
        if (vejaMaisBtn) {
            vejaMaisBtn.onclick = () => {
                this.isSearching ? this.loadMoreSearchResults() : this.loadMoreLatestPosts();
            };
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
        this.filteredPosts = this.allPosts.filter(post => 
            post.title.includes(searchTerm) || post.text.includes(searchTerm)
        );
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
        // Se não há posts coletados ainda, usar a exibição inicial
        if (this.allPosts.length === 0) {
            this.showInitialPosts();
            return;
        }

        for (let i = 0; i < this.allPosts.length; i++) {
            const post = this.allPosts[i];
            let isVisible = false;
            
            if (this.isSearching) {
                const resultIndex = this.filteredPosts.indexOf(post);
                isVisible = resultIndex !== -1 && resultIndex < this.blocosVisiveis;
            } else {
                isVisible = i < this.blocosVisiveis;
            }
            
            // SEM ANIMAÇÃO: Aplicar estilos instantaneamente
            if (isVisible) {
                post.element.style.opacity = '1';
                post.element.style.visibility = 'visible';
                post.element.style.height = 'auto';
                post.element.style.overflow = 'visible';
                post.element.style.marginBottom = '';
                post.element.style.padding = '';
                post.element.style.border = '';
                post.element.style.transition = 'none'; // Remover transição
            } else {
                post.element.style.opacity = '0';
                post.element.style.visibility = 'hidden';
                post.element.style.height = '0';
                post.element.style.overflow = 'hidden';
                post.element.style.marginBottom = '0';
                post.element.style.padding = '0';
                post.element.style.border = 'none';
                post.element.style.transition = 'none'; // Remover transição
            }
            
            post.visible = isVisible;
        }
    }

    loadMoreLatestPosts() {
        this.blocosVisiveis += CONFIG.LOAD_MORE_INCREMENT;
        this.updatePostVisibility();
        this.updateLoadMoreButton();
    }

    loadMoreSearchResults() {
        this.blocosVisiveis += CONFIG.LOAD_MORE_INCREMENT;
        this.updatePostVisibility();
        this.updateLoadMoreButton();
    }

    hideAllPosts() {
        for (let i = 0; i < this.allPosts.length; i++) {
            // SEM ANIMAÇÃO: Aplicar estilos instantaneamente
            this.allPosts[i].element.style.opacity = '0';
            this.allPosts[i].element.style.visibility = 'hidden';
            this.allPosts[i].element.style.height = '0';
            this.allPosts[i].element.style.overflow = 'hidden';
            this.allPosts[i].element.style.marginBottom = '0';
            this.allPosts[i].element.style.padding = '0';
            this.allPosts[i].element.style.border = 'none';
            this.allPosts[i].element.style.transition = 'none'; // Remover transição
        }
    }

    updateLoadMoreButton() {
        const vejaMaisBtn = $('.veja-mais', this.arquivosCentro);
        if (vejaMaisBtn) {
            let total;
            
            if (this.isSearching) {
                total = this.filteredPosts.length;
            } else {
                // Se ainda não coletou todos os posts, usar a contagem dos elementos
                total = this.allPosts.length > 0 ? this.allPosts.length : this.postElements?.length || 0;
            }
            
            const hasMore = this.blocosVisiveis < total;
            
            console.log('Status Veja Mais:', {
                total: total,
                visible: this.blocosVisiveis,
                hasMore: hasMore,
                allPosts: this.allPosts.length,
                postElements: this.postElements?.length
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
        let noResultsMsg = $('.no-results-message', this.arquivosCentro);
        if (!noResultsMsg && this.arquivosCentro) {
            noResultsMsg = document.createElement('div');
            noResultsMsg.className = 'no-results-message';
            noResultsMsg.textContent = `Nenhum resultado encontrado para "${this.currentSearchTerm}".`;
            noResultsMsg.style.cssText = 'text-align:center;padding:40px 20px;color:rgba(207,194,250,0.7);font-family:trebuc,sans-serif;font-size:16px;border:1px solid rgba(207,194,250,0.2);border-radius:6px;margin:20px 0;grid-column:1/-1';
            this.arquivosCentro.appendChild(noResultsMsg);
        }
    }

    hideNoResultsMessage() {
        $('.no-results-message', this.arquivosCentro)?.remove();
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

// ========== MARKDOWN SYSTEM ==========
async function carregarMarkdowns() {
    if (typeof marked === 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 50));
        return carregarMarkdowns();
    }

    const markdownElements = Array.from($$('[data-md]'));
    if (!markdownElements.length) {
        document.dispatchEvent(new CustomEvent('markdownLoaded'));
        return;
    }

    const promises = [];
    
    for (let i = 0; i < markdownElements.length; i += CONFIG.CONCURRENT_LIMIT) {
        const batch = markdownElements.slice(i, i + CONFIG.CONCURRENT_LIMIT);
        
        for (const element of batch) {
            promises.push(loadMarkdown(element));
        }
        
        await Promise.allSettled(promises);
        promises.length = 0;
        
        if (i % 12 === 0) await new Promise(resolve => setTimeout(resolve, 10));
    }

    document.dispatchEvent(new CustomEvent('markdownLoaded'));
}

async function loadMarkdown(element) {
    const url = element.getAttribute('data-md');
    
    const cached = MarkdownCache.get(url);
    if (cached) {
        element.innerHTML = marked.parse(cached);
        element.setAttribute('data-carregado', 'true');
        return;
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), CONFIG.MARKDOWN_TIMEOUT);
        
        const response = await fetch(url, { 
            signal: controller.signal
        });
        
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const md = await response.text();
        clearTimeout(timeoutId);
        
        if (md?.trim()) {
            MarkdownCache.set(url, md);
            element.innerHTML = marked.parse(md);
            element.setAttribute('data-carregado', 'true');
        }
    } catch (error) {
        element.innerHTML = '<p class="erro-markdown">Conteúdo indisponível</p>';
    }
}

// ========== MENU SYSTEM ==========
function inicializarEventosMenu() {
    const menuSanduiche = $(".menu-sanduiche");
    const menuMobile = $(".menu-mobile");
    const search = $('.search');
    const menu = $('.menu');
    const searchButton = $('#menu-search-click');
    const searchBar = $('#search-bar');

    const toggleSearch = (e) => {
        e?.preventDefault();
        e?.stopPropagation();
        
        const willOpen = !search?.classList.contains('active');
        
        if (willOpen && menuMobile?.classList.contains("show")) {
            closeMobileMenu();
        }
        
        search?.classList.toggle('active');
        menu?.classList.toggle('search-open');
        
        if (willOpen) {
            setTimeout(() => searchBar?.focus(), 25);
        }
    };

    const closeSearch = () => {
        search?.classList.remove('active');
        menu?.classList.remove('search-open');
    };

    const closeMobileMenu = () => {
        menuSanduiche?.classList.remove("open");
        menuMobile?.classList.remove("show");
    };

    const toggleMobileMenu = (e) => {
        e?.stopPropagation();
        menuSanduiche?.classList.toggle("open");
        menuMobile?.classList.toggle("show");
        
        if (search?.classList.contains('active')) {
            closeSearch();
        }
    };

    searchButton?.addEventListener('click', toggleSearch);
    menuSanduiche?.addEventListener("click", toggleMobileMenu);

    menuMobile?.addEventListener("click", (e) => {
        if (e.target.tagName === 'A') closeMobileMenu();
    });

    document.addEventListener("click", (e) => {
        const target = e.target;
        
        if (search?.classList.contains("active")) {
            if (!search.contains(target) && !searchButton?.contains(target)) {
                closeSearch();
            }
        }
        
        if (menuMobile?.classList.contains("show")) {
            if (!menuMobile.contains(target) && !menuSanduiche?.contains(target)) {
                closeMobileMenu();
            }
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        
        if (search?.classList.contains('active')) {
            closeSearch();
        } else if (menuMobile?.classList.contains("show")) {
            closeMobileMenu();
        }
    });
}

// ========== GLOBAL SEARCH ==========
function initSearchSystem() {
    const searchForm = $('.search');
    const searchInput = $('#search-bar');
    if (!searchForm || !searchInput) return;

    const handleSearch = (e) => {
        e?.preventDefault();
        
        const searchTerm = searchInput.value.trim();
        
        if (searchTerm) {
            $('.search')?.classList.remove('active');
            $('.menu')?.classList.remove('search-open');
            window.location.href = `arquivos.html?search=${encodeURIComponent(searchTerm)}`;
        } else {
            searchInput.focus();
        }
    };
    
    $('button', searchForm)?.addEventListener('click', handleSearch);
    searchForm.addEventListener('submit', handleSearch);
    
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSearch(e);
        }
    });
}

// ========== SLIDER SYSTEM ==========
function initSliders(root = document) {
    const sliders = $$('.slider', root);
    
    sliders.forEach((slider) => {
        // Encontrar elementos DENTRO deste slider específico
        const imgsContainer = slider.querySelector('.imgs');
        if (!imgsContainer) return;
        
        const imgs = imgsContainer.querySelectorAll('img');
        if (!imgs.length) return;

        // Encontrar elementos relacionados a ESTE slider
        const sliderArea = slider.closest('.slider-area');
        const barrasContainer = sliderArea ? sliderArea.querySelector('.barras') : null;
        const descContainer = sliderArea ? sliderArea.querySelector('.desc') : null;
        const descricoes = descContainer ? Array.from(descContainer.querySelectorAll('div')) : [];
        
        // Estado isolado para ESTE slider
        let currentIndex = 0;
        let startX = 0;
        let isMoving = false;

        // Criar barras apenas para ESTE slider
        if (barrasContainer && barrasContainer.children.length === 0) {
            barrasContainer.innerHTML = ''; // Limpar qualquer conteúdo anterior
            for (let i = 0; i < imgs.length; i++) {
                const bar = document.createElement('div');
                if (i === 0) bar.classList.add('ativo');
                bar.addEventListener('click', () => goToSlide(i));
                barrasContainer.appendChild(bar);
            }
        }

        const updateSlider = () => {
            imgsContainer.style.transition = 'transform 0.3s ease';
            imgsContainer.style.transform = `translateX(${-currentIndex * 100}%)`;
            
            // Atualizar barras DESTE slider
            if (barrasContainer) {
                const barras = barrasContainer.children;
                for (let i = 0; i < barras.length; i++) {
                    barras[i].classList.toggle('ativo', i === currentIndex);
                }
            }
            
            // Atualizar descrições DESTE slider
            for (let i = 0; i < descricoes.length; i++) {
                descricoes[i].classList.toggle('ativo', i === currentIndex);
            }
        };

        const moveSlide = (direction) => {
            currentIndex = (currentIndex + direction + imgs.length) % imgs.length;
            updateSlider();
        };

        const goToSlide = (index) => {
            currentIndex = index;
            updateSlider();
        };

        // Configurar botões DESTE slider
        const btnLeft = slider.querySelector('.btn.left');
        const btnRight = slider.querySelector('.btn.right');
        
        if (btnLeft) {
            btnLeft.onclick = () => moveSlide(-1);
        }
        
        if (btnRight) {
            btnRight.onclick = () => moveSlide(1);
        }

        // Touch events para ESTE slider
        const handleTouchStart = (e) => {
            startX = e.touches[0].clientX;
            isMoving = true;
            imgsContainer.style.transition = 'none';
        };

        const handleTouchMove = (e) => {
            if (!isMoving) return;
            const moveX = e.touches[0].clientX - startX;
            imgsContainer.style.transform = `translateX(${-currentIndex * 100 + (moveX / slider.offsetWidth) * 100}%)`;
        };

        const handleTouchEnd = (e) => {
            if (!isMoving) return;
            const deltaX = e.changedTouches[0].clientX - startX;
            isMoving = false;
            
            imgsContainer.style.transition = 'transform 0.3s ease';

            if (Math.abs(deltaX) > 50) {
                if (deltaX > 50) {
                    moveSlide(-1);
                } else {
                    moveSlide(1);
                }
            } else {
                updateSlider();
            }
        };

        // Limpar event listeners anteriores e adicionar novos
        imgsContainer.removeEventListener('touchstart', handleTouchStart);
        imgsContainer.removeEventListener('touchmove', handleTouchMove);
        imgsContainer.removeEventListener('touchend', handleTouchEnd);

        imgsContainer.addEventListener('touchstart', handleTouchStart, { passive: true });
        imgsContainer.addEventListener('touchmove', handleTouchMove, { passive: true });
        imgsContainer.addEventListener('touchend', handleTouchEnd, { passive: true });

        // Inicializar ESTE slider
        updateSlider();
    });
}

// ========== MAIN INITIALIZATION ==========
document.addEventListener("DOMContentLoaded", () => {
    // INICIALIZAR SHARE TOGGLE PRIMEIRO
    setupShareToggleDelegation();
    
    // INICIALIZAR SHARE BUTTONS
    setShareButtons();
    
    // CONFIGURAR DISQUS
    document.addEventListener('markdownLoaded', loadDisqus);
    
    // Fallback: tenta carregar após 3 segundos
    setTimeout(loadDisqus, 3000);
    
    fetch('./html/menu.html')
        .then(response => response.ok ? response.text() : Promise.reject(`HTTP ${response.status}`))
        .then(data => {
            $('#menu-container').innerHTML = data;
            inicializarEventosMenu();
            initSearchSystem();
        })
        .catch(() => {
            console.warn('Erro ao carregar menu, continuando sem ele...');
        });

    fetch('./html/roda-pe.html')
        .then(response => response.ok ? response.text() : Promise.reject(`HTTP ${response.status}`))
        .then(data => {
            $('#footer-container').innerHTML = data;
        })
        .catch(() => {
            console.warn('Erro ao carregar footer, continuando sem ele...');
        });

    carregarMarkdowns().then(() => {
        if ($('#arquivos-search')) {
            window.searchSystem = new SearchSystem();
        }
        initSliders();
        ativarEmbedReddit(); // ← ADICIONE ESTA LINHA
    });
});

document.addEventListener('markdownLoaded', () => {
    initSliders();
    ativarEmbedReddit(); // ← ADICIONE ESTA LINHA
    setShareButtons(); // Reconfigurar botões de compartilhamento após markdown carregar
});

// ========== MEMORY MANAGEMENT ==========
let cleanupInterval = setInterval(() => {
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

// ========== SINGLE POST SYSTEM ==========
async function carregarPostUnico() {
    const [postTituloMd, postCentroMd] = [
        document.querySelector('.post-titulo-md'),
        document.querySelector('.post-centro-md')
    ];
    
    if (!postTituloMd || !postCentroMd) return;
    
    const arquivoMd = postCentroMd.getAttribute('data-md');
    if (!arquivoMd) return;

    try {
        const response = await fetch(arquivoMd);
        if (!response.ok) throw new Error('Arquivo não encontrado');
        
        const markdown = await response.text();
        const html = marked.parse(markdown);
        
        postCentroMd.innerHTML = html;
        
        const tituloPost = html.match(/<div class="titulo-post">([\s\S]*?)<\/div>/)?.[0];
        
        if (tituloPost) {
            postTituloMd.innerHTML = tituloPost;
        }
        
    } catch (error) {
        console.error('Erro:', error);
        const erroMsg = '<p>Erro ao carregar conteúdo</p>';
        postCentroMd.innerHTML = postTituloMd.innerHTML = erroMsg;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const postCentroMd = document.querySelector('.post-centro-md');
    if (postCentroMd?.hasAttribute('data-md')) {
        carregarPostUnico();
    }
});









// ========== AUDIO PLAYER SYSTEM ==========
function initAudioPlayers() {
    console.log('Inicializando players de áudio...'); // Debug
    const players = document.querySelectorAll('.player');
    console.log('Players encontrados:', players.length); // Debug
    
    players.forEach((player) => {
        const waveElement = player.querySelector('#wave');
        const btn = player.querySelector('#btn');
        const icon = player.querySelector('#icon');
        const speedBtn = player.querySelector('#speedBtn');
        
        if (!waveElement || !btn || !icon || !speedBtn) {
            console.warn('Elementos do player não encontrados');
            return;
        }

        // Verificar se o WaveSurfer está disponível
        if (typeof WaveSurfer === 'undefined') {
            console.error('WaveSurfer não carregado');
            return;
        }

        try {
            const wavesurfer = WaveSurfer.create({
                container: waveElement,
                waveColor: '#cfc2fa',
                progressColor: '#a594f0',
                height: 60
            });

            // Pega o áudio do data attribute
            const audioFile = waveElement.getAttribute('data-audio');
            if (!audioFile) {
                console.warn('Arquivo de áudio não especificado');
                return;
            }

            // Gerar uma chave única para este áudio no localStorage
            const storageKey = `audioPosition_${audioFile}`;

            // Função para salvar a posição atual
            const savePosition = () => {
                const currentTime = wavesurfer.getCurrentTime();
                const duration = wavesurfer.getDuration();
                
                // Só salva se o áudio tiver sido ouvido por pelo menos 5 segundos
                // e não estiver no início ou fim
                if (currentTime > 5 && currentTime < duration - 5) {
                    localStorage.setItem(storageKey, currentTime.toString());
                    console.log(`Posição salva: ${currentTime.toFixed(2)}s`); // Debug
                }
            };

            // Função para restaurar a posição salva
            const restorePosition = () => {
                const savedTime = localStorage.getItem(storageKey);
                if (savedTime) {
                    const time = parseFloat(savedTime);
                    wavesurfer.setTime(time);
                    console.log(`Posição restaurada: ${time.toFixed(2)}s`); // Debug
                }
            };

            wavesurfer.load(audioFile);

            // Velocidades disponíveis
            const speeds = [1, 1.5, 2];
            let currentSpeedIndex = 0;

            // Play/Pause
            btn.addEventListener('click', () => {
                if (wavesurfer.isPlaying()) {
                    // Se está tocando, salva a posição ao pausar
                    wavesurfer.pause();
                    savePosition();
                } else {
                    // Se vai começar a tocar, restaura a posição salva
                    restorePosition();
                    wavesurfer.play();
                }
            });

            // Controle de velocidade
            speedBtn.addEventListener('click', () => {
                currentSpeedIndex = (currentSpeedIndex + 1) % speeds.length;
                const speed = speeds[currentSpeedIndex];
                
                wavesurfer.setPlaybackRate(speed);
                speedBtn.textContent = speed + 'x';
            });

            // Event listeners para mudar ícone
            wavesurfer.on('play', () => {
                icon.className = 'fa-solid fa-pause';
            });
            
            wavesurfer.on('pause', () => {
                icon.className = 'fa-solid fa-play';
                savePosition(); // Salva a posição sempre que pausar
            });
            
            wavesurfer.on('finish', () => {
                icon.className = 'fa-solid fa-play';
                // Remove a posição salva quando o áudio termina
                localStorage.removeItem(storageKey);
                console.log('Áudio finalizado, posição removida'); // Debug
            });

            // Salvar posição periodicamente durante a reprodução
            wavesurfer.on('audioprocess', () => {
                // Salva a cada 10 segundos durante a reprodução
                if (wavesurfer.isPlaying()) {
                    const currentTime = wavesurfer.getCurrentTime();
                    if (currentTime % 10 < 0.1) { // Aproximadamente a cada 10 segundos
                        savePosition();
                    }
                }
            });

            // Salvar posição quando o usuário navega para outra página
            window.addEventListener('beforeunload', savePosition);

            // Salvar posição quando a página está sendo descarregada
            window.addEventListener('pagehide', savePosition);

            // Tratamento de erro
            wavesurfer.on('error', (error) => {
                console.error('Erro no WaveSurfer:', error);
                icon.className = 'fa-solid fa-play';
            });

            console.log('Player de áudio inicializado com sucesso'); // Debug

        } catch (error) {
            console.error('Erro ao inicializar WaveSurfer:', error);
        }
    });
}

// Adicionar esta linha no final do seu arquivo, DEPOIS de tudo:
document.addEventListener('markdownLoaded', initAudioPlayers);




// Iframe Reddit
// Função para ativar embeds do Reddit após carregar o Markdown
function ativarEmbedReddit() {
  // Se o script do Reddit já estiver carregado
  if (window.reddit && window.reddit.init) {
    window.reddit.init();
  } else {
    // Caso contrário, cria o script novamente
    const script = document.createElement('script');
    script.src = "https://embed.reddit.com/widgets.js";
    script.async = true;
    document.body.appendChild(script);
  }
}

// Após o Markdown ser carregado, ativar sliders e embeds do Reddit
document.addEventListener('markdownLoaded', () => {
  initSliders();
  ativarEmbedReddit(); // <-- adicionamos isso
});



// Função para ativar embeds do Twitter após carregar o Markdown
function ativarEmbedTwitter() {
    // Verifica se já existem tweets para renderizar
    const twitterEmbeds = document.querySelectorAll('.twitter-tweet');
    
    if (twitterEmbeds.length === 0) {
        return; // Não há tweets para carregar
    }
    
    // Se o script do Twitter já está carregado, usa ele
    if (window.twttr && window.twttr.widgets) {
        window.twttr.widgets.load();
        console.log('Twitter embeds carregados via twttr.widgets.load()');
    } else {
        // Carrega o script do Twitter
        const script = document.createElement('script');
        script.src = "https://platform.twitter.com/widgets.js";
        script.charset = "utf-8";
        script.async = true;
        
        // Adiciona event listeners para saber quando carregou
        script.onload = function() {
            console.log('Script Twitter carregado, aguardando twttr estar pronto...');
            // O Twitter tem seu próprio sistema de ready
            if (window.twttr && window.twttr.ready) {
                window.twttr.ready(function(twttr) {
                    console.log('twttr pronto, carregando widgets...');
                    twttr.widgets.load();
                });
            }
        };
        
        script.onerror = function() {
            console.error('Erro ao carregar script do Twitter');
        };
        
        document.body.appendChild(script);
    }
}

// Atualizar o event listener para incluir ambas as funções
document.addEventListener('markdownLoaded', () => {
    console.log('Markdown carregado, inicializando componentes...');
    initSliders();
    ativarEmbedReddit();
    
    // Pequeno delay para garantir que o DOM está totalmente atualizado
    setTimeout(() => {
        ativarEmbedTwitter();
    }, 100);
});

// Também tenta carregar quando a página termina de carregar completamente
window.addEventListener('load', () => {
    console.log('Página totalmente carregada, verificando Twitter embeds...');
    setTimeout(() => {
        ativarEmbedTwitter();
    }, 500);
});






// Função para ativar embeds do Instagram após carregar o Markdown
function ativarEmbedInstagram() {
    // Verifica se já existem posts do Instagram para renderizar
    const instagramEmbeds = document.querySelectorAll('.instagram-media');
    
    if (instagramEmbeds.length === 0) {
        console.log('Nenhum embed do Instagram encontrado');
        return; // Não há posts do Instagram para carregar
    }
    
    console.log(`Encontrados ${instagramEmbeds.length} embeds do Instagram`);
    
    // Se o script do Instagram já está carregado, usa ele
    if (window.instgrm && window.instgrm.Embeds) {
        window.instgrm.Embeds.process();
        console.log('Instagram embeds carregados via instgrm.Embeds.process()');
    } else {
        // Carrega o script do Instagram
        const script = document.createElement('script');
        script.src = "https://www.instagram.com/embed.js";
        script.async = true;
        
        // Adiciona event listeners para saber quando carregou
        script.onload = function() {
            console.log('Script Instagram carregado, processando embeds...');
            // O Instagram tem seu próprio sistema de process
            if (window.instgrm && window.instgrm.Embeds) {
                window.instgrm.Embeds.process();
                console.log('Instagram embeds processados com sucesso');
            }
        };
        
        script.onerror = function() {
            console.error('Erro ao carregar script do Instagram');
        };
        
        document.body.appendChild(script);
    }
}

// Atualizar o event listener para incluir todas as funções
document.addEventListener('markdownLoaded', () => {
    console.log('Markdown carregado, inicializando componentes...');
    initSliders();
    ativarEmbedReddit();
    ativarEmbedTwitter();
    
    // Pequeno delay para garantir que o DOM está totalmente atualizado
    setTimeout(() => {
        ativarEmbedInstagram();
    }, 100);
});

// Também tenta carregar quando a página termina de carregar completamente
window.addEventListener('load', () => {
    console.log('Página totalmente carregada, verificando Instagram embeds...');
    setTimeout(() => {
        ativarEmbedInstagram();
    }, 500);
});



// ========== FACEBOOK SIMPLES ==========
function ativarEmbedFacebook() {
    // Se já tem FB, usa ele
    if (window.FB) {
        window.FB.XFBML.parse();
        return;
    }
    
    // Se não tem, carrega o SDK
    const script = document.createElement('script');
    script.src = "https://connect.facebook.net/pt_BR/sdk.js#xfbml=1&version=v19.0";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
}

document.addEventListener('markdownLoaded', () => {
    setTimeout(ativarEmbedFacebook, 500);
});