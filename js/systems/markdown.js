// js/systems/markdown.js - SISTEMA DE MARKDOWN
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
        console.error(`Erro ao carregar markdown ${url}:`, error);
        element.innerHTML = '<p class="erro-markdown">Conteúdo indisponível</p>';
        DebugSystem.trackError('MARKDOWN_LOAD', error);
    }
}

// Sistema de post único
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
        console.error('Erro ao carregar post único:', error);
        const erroMsg = '<p>Erro ao carregar conteúdo</p>';
        postCentroMd.innerHTML = postTituloMd.innerHTML = erroMsg;
        DebugSystem.trackError('SINGLE_POST', error);
    }
}

// Inicializar post único se necessário
document.addEventListener('DOMContentLoaded', () => {
    const postCentroMd = document.querySelector('.post-centro-md');
    if (postCentroMd?.hasAttribute('data-md')) {
        carregarPostUnico();
    }
});