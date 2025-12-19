// js/systems/menu.js - SISTEMA DE MENU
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

// Sistema de busca global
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