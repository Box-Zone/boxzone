// js/embeds/disqus.js - SISTEMA DISQUS
function loadDisqus() {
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
        
        script.onerror = function() {
            console.error('Erro ao carregar Disqus');
            DebugSystem.trackError('DISQUS_LOAD', new Error('Falha ao carregar script Disqus'));
        };
        
        document.body.appendChild(script);
    }, 1000);
}