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
        // Append persistent UI to <html> so it survives body innerHTML swaps.
        const root = document.documentElement;

        if (!document.getElementById('pageTransition')) {
            const overlay = document.createElement('div');
            overlay.className = 'page-transition';
            overlay.id = 'pageTransition';
            root.appendChild(overlay);
        }

        if (!document.getElementById('pageLoader')) {
            const loader = document.createElement('div');
            loader.className = 'page-loader';
            loader.id = 'pageLoader';
            loader.innerHTML = '<div class="spinner"></div>';
            root.appendChild(loader);
        }

        if (!document.getElementById('pageProgress')) {
            const progress = document.createElement('div');
            progress.className = 'page-progress';
            progress.id = 'pageProgress';
            root.appendChild(progress);
        }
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
                const base = new URL(url, window.location.origin);
                const toAbs = (attr) => attr ? new URL(attr, base).href : null;

                const parser = new DOMParser();
                const doc = parser.parseFromString(html, 'text/html');
                const newTitle = doc.title;

                // Capture currently-loaded resources (as absolute URLs) BEFORE swapping.
                const currentLinks = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'));
                const currentLinkSet = new Set(currentLinks.map(l => l.href));
                const loadedScriptSet = new Set(
                    Array.from(document.querySelectorAll('script[src]')).map(s => s.src)
                );

                // Capture the new page's scripts (external + inline) BEFORE stripping
                // them. Scripts inserted via innerHTML never execute, so we remove them
                // from the markup and re-inject real, executing copies below.
                const newScriptSrcs = Array.from(doc.querySelectorAll('script[src]'))
                    .map(s => toAbs(s.getAttribute('src')))
                    .filter(Boolean);
                const inlineScripts = Array.from(doc.body.querySelectorAll('script:not([src])'))
                    .map(s => s.textContent);
                doc.querySelectorAll('script').forEach(s => s.remove());

                // Swap content + title, reset scroll.
                document.body.innerHTML = doc.body.innerHTML;
                document.title = newTitle;
                window.scrollTo(0, 0);

                // ----- Sync stylesheets (compare by absolute URL) -----
                const newLinkInfos = Array.from(doc.head.querySelectorAll('link[rel="stylesheet"]'))
                    .map(l => ({ abs: toAbs(l.getAttribute('href')), href: l.getAttribute('href') }))
                    .filter(i => i.abs);
                const newLinkSet = new Set(newLinkInfos.map(i => i.abs));

                newLinkInfos.forEach(info => {
                    if (!currentLinkSet.has(info.abs)) {
                        const link = document.createElement('link');
                        link.rel = 'stylesheet';
                        link.href = info.abs;
                        document.head.appendChild(link);
                    }
                });
                currentLinks.forEach(oldLink => {
                    if (!newLinkSet.has(oldLink.href)) oldLink.remove();
                });

                // ----- Inject scripts so they actually execute (preserve order) -----
                newScriptSrcs.forEach(abs => {
                    if (!loadedScriptSet.has(abs)) {
                        const script = document.createElement('script');
                        script.src = abs;
                        script.async = false;
                        document.body.appendChild(script);
                        loadedScriptSet.add(abs);
                    }
                });

                // Re-execute inline body scripts (e.g. page-specific form handlers).
                inlineScripts.forEach(code => {
                    if (!code || !code.trim()) return;
                    const script = document.createElement('script');
                    script.textContent = code;
                    document.body.appendChild(script);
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

                    // Trigger scroll reveal (navigation links use a persistent
                    // delegated listener on document, so no re-bind is needed).
                    setTimeout(initScrollReveal, 100);
                }, 400);
            })
            .catch(error => {
                console.error('Navigation error:', error);
                // Fallback to normal navigation
                window.location.href = url;
            });
    }

    reinitializePage() {
        // The body was replaced, so re-inject the navbar component and global UI.
        if (typeof loadNavbar === 'function') {
            loadNavbar();
        }
        if (typeof ensureGlobalUI === 'function') {
            ensureGlobalUI();
        }
        this.createTransitionElements();

        // Re-init annuaire (script may load slightly after navigation)
        if (document.getElementById('contactsList')) {
            const tryContacts = (n) => {
                if (typeof displayContacts === 'function') displayContacts();
                else if (n > 0) setTimeout(() => tryContacts(n - 1), 120);
            };
            tryContacts(8);
        }

        // Re-init agenda
        if (document.getElementById('tasksList')) {
            const tryTasks = (n) => {
                if (typeof displayTasks === 'function') displayTasks();
                else if (n > 0) setTimeout(() => tryTasks(n - 1), 120);
            };
            tryTasks(8);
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

let _navbarScrollBound = false;
function attachNavbarScroll() {
    // Bind a single persistent scroll handler that queries the current navbar,
    // so SPA navigations don't accumulate duplicate listeners.
    if (_navbarScrollBound) return;
    _navbarScrollBound = true;

    let lastScroll = 0;
    let isNavbarHidden = false;

    window.addEventListener('scroll', () => {
        const navbar = document.querySelector('.navbar');
        if (!navbar) return;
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
    const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .reveal-up');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(el => observer.observe(el));
}

// ============================================
// GLOBAL UI: reading progress, scroll-to-top, hero cue
// ============================================
function ensureGlobalUI() {
    const root = document.documentElement;

    if (!document.getElementById('readingProgress')) {
        const bar = document.createElement('div');
        bar.className = 'reading-progress';
        bar.id = 'readingProgress';
        root.appendChild(bar);
    }

    if (!document.getElementById('scrollTopBtn')) {
        const btn = document.createElement('button');
        btn.className = 'scroll-top';
        btn.id = 'scrollTopBtn';
        btn.setAttribute('aria-label', 'Revenir en haut');
        btn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        btn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        root.appendChild(btn);
    }

    // Add an animated scroll cue to the home hero (once).
    const homeHero = document.querySelector('.hero-home');
    if (homeHero && !homeHero.querySelector('.hero-scroll-cue')) {
        const cue = document.createElement('div');
        cue.className = 'hero-scroll-cue';
        homeHero.appendChild(cue);
    }
}

function updateGlobalUIOnScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

    const bar = document.getElementById('readingProgress');
    if (bar) bar.style.width = pct + '%';

    const btn = document.getElementById('scrollTopBtn');
    if (btn) btn.classList.toggle('show', scrollTop > 400);
}

// ============================================
// BUTTON RIPPLE MICRO-INTERACTION
// ============================================
function initRipples() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.addEventListener('click', (e) => {
        const target = e.target.closest('.btn-primary, .btn-secondary, .btn-outline, .btn-rejoindre, .filter-btn');
        if (!target) return;

        const rect = target.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
        ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';

        const style = getComputedStyle(target);
        if (style.position === 'static') target.style.position = 'relative';
        if (style.overflow !== 'hidden') target.style.overflow = 'hidden';

        target.appendChild(ripple);
        ripple.addEventListener('animationend', () => ripple.remove());
    });
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    // Initialize page transition system
    const pageTransition = new PageTransition();

    // Load navbar
    loadNavbar();

    // Global UI + micro-interactions
    ensureGlobalUI();
    initRipples();
    window.addEventListener('scroll', updateGlobalUIOnScroll, { passive: true });
    updateGlobalUIOnScroll();

    // Init scroll reveal
    setTimeout(initScrollReveal, 100);

    // Add slide-in animation to page content
    document.body.classList.add('page-content');
});