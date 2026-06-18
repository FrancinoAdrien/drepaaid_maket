// ============================================
// PAGE TRANSITION SYSTEM
// ============================================
class PageTransition {
    constructor() {
        this.isTransitioning = false;
        this.currentPage = window.location.pathname;
        this.createTransitionElements();
        this.bindNavigationLinks();
        this.bindPopState();
    }

    createTransitionElements() {
        // Create overlay
        const overlay = document.createElement('div');
        overlay.className = 'page-transition';
        overlay.id = 'pageTransition';
        document.body.appendChild(overlay);

        // Create loader
        const loader = document.createElement('div');
        loader.className = 'page-loader';
        loader.id = 'pageLoader';
        loader.innerHTML = '<div class="spinner"></div>';
        document.body.appendChild(loader);

        // Create progress bar
        const progress = document.createElement('div');
        progress.className = 'page-progress';
        progress.id = 'pageProgress';
        document.body.appendChild(progress);
    }

    bindNavigationLinks() {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (!link) return;

            // Check if it's an internal link
            const href = link.getAttribute('href');
            if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto') || href.startsWith('tel')) return;
            if (href.includes('javascript:')) return;

            // Check if it's the same page
            const currentPath = window.location.pathname;
            const targetPath = new URL(href, window.location.origin).pathname;
            if (currentPath === targetPath) return;

            e.preventDefault();
            this.navigateTo(href);
        });
    }

    bindPopState() {
        window.addEventListener('popstate', () => {
            this.navigateTo(window.location.pathname + window.location.search, true);
        });
    }

    navigateTo(url, isPopState = false) {
        if (this.isTransitioning) return;
        this.isTransitioning = true;

        const overlay = document.getElementById('pageTransition');
        const loader = document.getElementById('pageLoader');
        const progress = document.getElementById('pageProgress');

        // Show progress bar
        progress.style.width = '30%';

        // Show loader
        loader.classList.add('active');

        // Animate overlay in
        overlay.classList.add('active');

        // Update progress
        setTimeout(() => { progress.style.width = '60%'; }, 200);

        // Fetch new page
        fetch(url)
            .then(response => {
                if (!response.ok) throw new Error('Page not found');
                progress.style.width = '80%';
                return response.text();
            })
            .then(html => {
                // Extract content between body tags
                const parser = new DOMParser();
                const doc = parser.parseFromString(html, 'text/html');
                const newBody = doc.body.innerHTML;
                const newTitle = doc.title;

                // Update page content
                document.body.innerHTML = newBody;
                document.title = newTitle;
                
                // ALSO WE NEED TO INJECT THE PAGE SPECIFIC CSS AND JS!
                // Wait, PageTransition with dynamic CSS/JS might be problematic if we just replace body.
                // We should probably just do a full reload if the head needs changes, OR we extract the new styles and scripts from the new head.
                // Since this was built without separating files, we must update the transition to handle scripts and styles,
                // OR we can just fallback to normal navigation if we are changing head links.
                // It's much safer to fallback to normal navigation for page transitions now that CSS and JS are separated,
                // OR we can update head tags. Let's update head tags:
                
                const oldLinks = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'));
                const newLinks = Array.from(doc.head.querySelectorAll('link[rel="stylesheet"]'));
                
                // Add new links that don't exist
                newLinks.forEach(newLink => {
                    const href = newLink.getAttribute('href');
                    if (!oldLinks.find(ol => ol.getAttribute('href') === href)) {
                        const link = document.createElement('link');
                        link.rel = 'stylesheet';
                        link.href = href;
                        document.head.appendChild(link);
                    }
                });
                
                // Remove old links that are not in new head
                oldLinks.forEach(oldLink => {
                    const href = oldLink.getAttribute('href');
                    if (!newLinks.find(nl => nl.getAttribute('href') === href)) {
                        oldLink.remove();
                    }
                });
                
                // Update scripts
                const oldScripts = Array.from(document.head.querySelectorAll('script')).concat(Array.from(document.body.querySelectorAll('script')));
                const newScripts = Array.from(doc.head.querySelectorAll('script')).concat(Array.from(doc.body.querySelectorAll('script')));
                
                newScripts.forEach(newScript => {
                    const src = newScript.getAttribute('src');
                    if (src && !oldScripts.find(os => os.getAttribute('src') === src)) {
                        const script = document.createElement('script');
                        script.src = src;
                        document.body.appendChild(script);
                    }
                });

                // Update URL without reload
                if (!isPopState) {
                    window.history.pushState({}, '', url);
                }

                progress.style.width = '100%';

                // Reinitialize scripts
                this.reinitializePage();

                // Animate out
                setTimeout(() => {
                    overlay.classList.remove('active');
                    loader.classList.remove('active');
                    progress.style.width = '0%';
                    this.isTransitioning = false;

                    // Trigger scroll reveal
                    setTimeout(() => {
                        initScrollReveal();
                        // Re-bind navigation links
                        this.bindNavigationLinks();
                    }, 100);
                }, 400);
            })
            .catch(error => {
                console.error('Navigation error:', error);
                // Fallback to normal navigation
                window.location.href = url;
            });
    }

    reinitializePage() {
        // Re-run all initialization functions
        if (typeof loadNavbar === 'function') {
            attachNavbarMenuToggle();
            attachNavbarScroll();
        }

        // Re-init annuaire
        if (typeof displayContacts === 'function' && document.getElementById('contactsList')) {
            displayContacts();
        }

        // Re-init agenda
        if (typeof displayTasks === 'function' && document.getElementById('tasksList')) {
            displayTasks();
        }

        // Re-init scroll reveal
        initScrollReveal();

        // Re-init event listeners
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keyup', (e) => {
                if (e.key === 'Enter' && typeof searchContacts === 'function') searchContacts();
            });
        }
    }
}


// ============================================
// NAVBAR COMPONENT LOADER
// ============================================
async function loadNavbar() {
    const isViewPage = window.location.pathname.includes('/views/');
    const paths = isViewPage ? {
        component: '../components/navbar.html',
        logoPath: '../assets/images/DrepaAid_logo.png',
        index: '../index.html',
        services: 'services.html',
        annuaire: 'annuaire.html',
        conseils: 'conseils.html',
        agenda: 'agenda.html',
        rejoindre: 'rejoindre.html'
    } : {
        component: 'components/navbar.html',
        logoPath: 'assets/images/DrepaAid_logo.png',
        index: 'index.html',
        services: 'views/services.html',
        annuaire: 'views/annuaire.html',
        conseils: 'views/conseils.html',
        agenda: 'views/agenda.html',
        rejoindre: 'views/rejoindre.html'
    };

    const pageKey = getCurrentPageKey();
    let navbarHtml = '';

    try {
        const response = await fetch(paths.component);
        if (response.ok) {
            navbarHtml = await response.text();
        } else {
            throw new Error('Navbar component not found');
        }
    } catch (error) {
        console.warn('Navbar component load failed, using fallback.', error);
        navbarHtml = getNavbarFallback(paths);
    }

    navbarHtml = navbarHtml
        .replace(/{logoPath}/g, paths.logoPath)
        .replace(/{index}/g, paths.index)
        .replace(/{services}/g, paths.services)
        .replace(/{annuaire}/g, paths.annuaire)
        .replace(/{conseils}/g, paths.conseils)
        .replace(/{agenda}/g, paths.agenda)
        .replace(/{rejoindre}/g, paths.rejoindre);

    const placeholder = document.getElementById('navbar-placeholder');
    if (placeholder) {
        placeholder.innerHTML = navbarHtml;
    } else {
        document.body.insertAdjacentHTML('afterbegin', navbarHtml);
    }

    setActiveNavbar(pageKey);
    attachNavbarMenuToggle();
    attachNavbarScroll();
}

function getCurrentPageKey() {
    const path = window.location.pathname.toLowerCase();
    if (path.endsWith('/index.html') || path.endsWith('/') || path.endsWith('\\index.html')) return 'index';
    if (path.includes('services')) return 'services';
    if (path.includes('annuaire')) return 'annuaire';
    if (path.includes('conseils')) return 'conseils';
    if (path.includes('agenda')) return 'agenda';
    if (path.includes('rejoindre')) return 'rejoindre';
    return 'index';
}

function getNavbarFallback(paths) {
    return `
<nav class="navbar">
    <div class="container">
        <a href="${paths.index}" class="logo">
            <img src="${paths.logoPath}" alt="DREPAAID Logo" class="logo-image">
            <span class="logo-text">DREPAAID</span>
        </a>
        <ul class="nav-links">
            <li><a href="${paths.index}" data-page="index">Accueil</a></li>
            <li><a href="${paths.services}" data-page="services">Services</a></li>
            <li><a href="${paths.annuaire}" data-page="annuaire">Annuaire</a></li>
            <li><a href="${paths.conseils}" data-page="conseils">Conseils de vie</a></li>
            <li><a href="${paths.agenda}" data-page="agenda">Agenda</a></li>
            <li class="nav-btn-wrapper"><a href="${paths.rejoindre}" class="btn-rejoindre" data-page="rejoindre">Nous rejoindre</a></li>
        </ul>
        <div class="menu-toggle">
            <i class="fas fa-bars"></i>
        </div>
    </div>
</nav>
`;
}

function setActiveNavbar(pageKey) {
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.classList.toggle('active', link.dataset.page === pageKey);
    });
}

function attachNavbarMenuToggle() {
    const toggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (toggle && navLinks) {
        // Remove old listeners
        toggle.replaceWith(toggle.cloneNode(true));
        const newToggle = document.querySelector('.menu-toggle');
        const newNavLinks = document.querySelector('.nav-links');
        
        newToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            newNavLinks.classList.toggle('active');
            const icon = this.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars');
                icon.classList.toggle('fa-times');
            }
        });
        
        // Close on link click (mobile)
        newNavLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                newNavLinks.classList.remove('active');
                const icon = newToggle.querySelector('i');
                if (icon) {
                    icon.classList.add('fa-bars');
                    icon.classList.remove('fa-times');
                }
            });
        });

        // Close on outside click
        document.addEventListener('click', (e) => {
            if (!newNavLinks.contains(e.target) && !newToggle.contains(e.target)) {
                newNavLinks.classList.remove('active');
                const icon = newToggle.querySelector('i');
                if (icon) {
                    icon.classList.add('fa-bars');
                    icon.classList.remove('fa-times');
                }
            }
        });
    }
}

function attachNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    
    let lastScroll = 0;
    let isNavbarHidden = false;
    
    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
        
        if (currentScroll > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        
        // Hide on scroll down, show on scroll up
        if (currentScroll > lastScroll && currentScroll > 200 && !isNavbarHidden) {
            navbar.style.transform = 'translateY(-100%)';
            navbar.style.opacity = '0';
            isNavbarHidden = true;
        } else if (currentScroll < lastScroll && isNavbarHidden) {
            navbar.style.transform = 'translateY(0)';
            navbar.style.opacity = '1';
            isNavbarHidden = false;
        }
        lastScroll = currentScroll;
    });
}

// ============================================
// SCROLL REVEAL ANIMATIONS
// ============================================
function initScrollReveal() {
    const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -40px 0px'
    });
    
    revealElements.forEach(el => observer.observe(el));
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    // Initialize page transition system
    const pageTransition = new PageTransition();
    
    // Load navbar
    loadNavbar();
    
    // Init scroll reveal
    setTimeout(initScrollReveal, 100);

    // Add slide-in animation to page content
    document.body.classList.add('page-content');
});