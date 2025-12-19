// js/systems/share.js - SISTEMA DE COMPARTILHAMENTO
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
    
    const copyLinkBtn = document.querySelector('.conteudo-social a:last-child');
    if (copyLinkBtn && !copyLinkBtn.getAttribute('data-copy-set')) {
        copyLinkBtn.href = "javascript:void(0);";
        copyLinkBtn.onclick = copyToClipboard;
        copyLinkBtn.setAttribute('data-copy-set', 'true');
    }
}

function copyToClipboard() {
    navigator.clipboard.writeText(window.location.href).then(() => {
        const originalHTML = this.innerHTML;
        this.innerHTML = '<i class="fa-solid fa-check"></i>';
        this.style.color = '#bafa00';
        
        setTimeout(() => {
            this.innerHTML = originalHTML;
            this.style.color = '';
        }, 2000);
    }).catch(err => {
        console.error('Erro ao copiar link: ', err);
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

function setupShareToggleDelegation() {
    document.addEventListener('click', function(e) {
        if (e.target.closest('.share-toggle')) {
            e.preventDefault();
            const shareToggle = e.target.closest('.share-toggle');
            const shareContainer = shareToggle.closest('.c-bloco-share');
            if (shareContainer) {
                shareContainer.classList.toggle('show-share');
                
                document.querySelectorAll('.c-bloco-share.show-share').forEach(other => {
                    if (other !== shareContainer) {
                        other.classList.remove('show-share');
                    }
                });
            }
        }
        
        if (!e.target.closest('.c-bloco-share')) {
            document.querySelectorAll('.c-bloco-share.show-share').forEach(shareContainer => {
                shareContainer.classList.remove('show-share');
            });
        }
    });
}