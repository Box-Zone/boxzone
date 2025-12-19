// js/embeds/social.js - EMBEDS DE REDES SOCIAIS
function ativarEmbedsSociais() {
    ativarEmbedReddit();
    ativarEmbedTwitter();
    ativarEmbedInstagram();
    ativarEmbedFacebook();
}

// Reddit
function ativarEmbedReddit() {
    if (window.reddit && window.reddit.init) {
        window.reddit.init();
    } else {
        const script = document.createElement('script');
        script.src = "https://embed.reddit.com/widgets.js";
        script.async = true;
        document.body.appendChild(script);
    }
}

// Twitter
function ativarEmbedTwitter() {
    const twitterEmbeds = document.querySelectorAll('.twitter-tweet');
    
    if (twitterEmbeds.length === 0) {
        return;
    }
    
    if (window.twttr && window.twttr.widgets) {
        window.twttr.widgets.load();
        console.log('Twitter embeds carregados via twttr.widgets.load()');
    } else {
        const script = document.createElement('script');
        script.src = "https://platform.twitter.com/widgets.js";
        script.charset = "utf-8";
        script.async = true;
        
        script.onload = function() {
            console.log('Script Twitter carregado, aguardando twttr estar pronto...');
            if (window.twttr && window.twttr.ready) {
                window.twttr.ready(function(twttr) {
                    console.log('twttr pronto, carregando widgets...');
                    twttr.widgets.load();
                });
            }
        };
        
        script.onerror = function() {
            console.error('Erro ao carregar script do Twitter');
            DebugSystem.trackError('TWITTER_EMBED', new Error('Falha ao carregar script Twitter'));
        };
        
        document.body.appendChild(script);
    }
}

// Instagram
function ativarEmbedInstagram() {
    const instagramEmbeds = document.querySelectorAll('.instagram-media');
    
    if (instagramEmbeds.length === 0) {
        console.log('Nenhum embed do Instagram encontrado');
        return;
    }
    
    console.log(`Encontrados ${instagramEmbeds.length} embeds do Instagram`);
    
    if (window.instgrm && window.instgrm.Embeds) {
        window.instgrm.Embeds.process();
        console.log('Instagram embeds carregados via instgrm.Embeds.process()');
    } else {
        const script = document.createElement('script');
        script.src = "https://www.instagram.com/embed.js";
        script.async = true;
        
        script.onload = function() {
            console.log('Script Instagram carregado, processando embeds...');
            if (window.instgrm && window.instgrm.Embeds) {
                window.instgrm.Embeds.process();
                console.log('Instagram embeds processados com sucesso');
            }
        };
        
        script.onerror = function() {
            console.error('Erro ao carregar script do Instagram');
            DebugSystem.trackError('INSTAGRAM_EMBED', new Error('Falha ao carregar script Instagram'));
        };
        
        document.body.appendChild(script);
    }
}

// Facebook
function ativarEmbedFacebook() {
    if (window.FB) {
        window.FB.XFBML.parse();
        return;
    }
    
    const script = document.createElement('script');
    script.src = "https://connect.facebook.net/pt_BR/sdk.js#xfbml=1&version=v19.0";
    script.async = true;
    script.defer = true;
    
    script.onerror = function() {
        console.error('Erro ao carregar script do Facebook');
        DebugSystem.trackError('FACEBOOK_EMBED', new Error('Falha ao carregar script Facebook'));
    };
    
    document.body.appendChild(script);
}