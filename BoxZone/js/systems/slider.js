// js/systems/slider.js - SISTEMA DE SLIDERS
function initSliders(root = document) {
    const sliders = $$('.slider', root);
    
    sliders.forEach((slider) => {
        const imgsContainer = slider.querySelector('.imgs');
        if (!imgsContainer) return;
        
        const imgs = imgsContainer.querySelectorAll('img');
        if (!imgs.length) return;

        const sliderArea = slider.closest('.slider-area');
        const barrasContainer = sliderArea ? sliderArea.querySelector('.barras') : null;
        const descContainer = sliderArea ? sliderArea.querySelector('.desc') : null;
        const descricoes = descContainer ? Array.from(descContainer.querySelectorAll('div')) : [];
        
        let currentIndex = 0;
        let startX = 0;
        let isMoving = false;

        if (barrasContainer && barrasContainer.children.length === 0) {
            barrasContainer.innerHTML = '';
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
            
            if (barrasContainer) {
                const barras = barrasContainer.children;
                for (let i = 0; i < barras.length; i++) {
                    barras[i].classList.toggle('ativo', i === currentIndex);
                }
            }
            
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

        const btnLeft = slider.querySelector('.btn.left');
        const btnRight = slider.querySelector('.btn.right');
        
        if (btnLeft) {
            btnLeft.onclick = () => moveSlide(-1);
        }
        
        if (btnRight) {
            btnRight.onclick = () => moveSlide(1);
        }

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

        imgsContainer.removeEventListener('touchstart', handleTouchStart);
        imgsContainer.removeEventListener('touchmove', handleTouchMove);
        imgsContainer.removeEventListener('touchend', handleTouchEnd);

        imgsContainer.addEventListener('touchstart', handleTouchStart, { passive: true });
        imgsContainer.addEventListener('touchmove', handleTouchMove, { passive: true });
        imgsContainer.addEventListener('touchend', handleTouchEnd, { passive: true });

        updateSlider();
    });
}