/**
 * Main execution function that runs after the HTML document has been fully loaded.
 * It initializes all the interactive features of the website.
 */
document.addEventListener('DOMContentLoaded', () => {
    handleMobileNavigation();
    handleActiveNavLinks();
    handleNavbarShadow();
    handleScrollFadeAnimation();
    handleThemeToggle();
    handleSectionHighlighting();
});

/**
 * Toggles the mobile navigation menu and handles closing it automatically
 * when a link is clicked, Escape is pressed, or when clicking outside the menu.
 */
function handleMobileNavigation() {
    const navToggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (!navToggle || !navLinks) return;

    const closeMenu = (returnFocus = false) => {
        navLinks.classList.remove('nav-open');
        navToggle.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.removeEventListener('keydown', trapTabKey);
        if (returnFocus) navToggle.focus();
    };

    navToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        navLinks.classList.toggle('nav-open');
        navToggle.classList.toggle('nav-open');
        const expanded = navToggle.classList.contains('nav-open');
        navToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        if (expanded) {
            document.addEventListener('keydown', trapTabKey);
            const firstLink = navLinks.querySelector('a');
            if (firstLink) firstLink.focus();
        } else {
            document.removeEventListener('keydown', trapTabKey);
        }
    });

    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => closeMenu(false));
    });

    document.addEventListener('click', (e) => {
        if (navLinks.classList.contains('nav-open') && !navLinks.contains(e.target)) {
            closeMenu(false);
        }
    });

    function trapTabKey(e) {
        if (e.key === 'Escape') {
            closeMenu(true);
            return;
        }
        if (e.key !== 'Tab') return;
        const focusable = navLinks.querySelectorAll('a, button, [tabindex]:not([tabindex="-1"])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }
}

/**
 * Sets the 'active' class on the correct navigation link based on the current page URL.
 */
function handleActiveNavLinks() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-links a');

    navLinks.forEach(link => {
        const href = link.getAttribute('href') || '';
        const linkPage = href.split('#')[0].split('/').pop();
        if (linkPage === currentPage && !href.includes('#')) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
    });
}

/**
 * Adds a shadow to the fixed navigation bar when the user scrolls down.
 */
function handleNavbarShadow() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const update = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 10);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
}

/**
 * Animates elements with the '.scroll-fade' class as they are scrolled into view.
 */
function handleScrollFadeAnimation() {
    const animatedElements = document.querySelectorAll('.scroll-fade');
    if (animatedElements.length === 0) return;

    if (!('IntersectionObserver' in window)) {
        animatedElements.forEach(el => el.classList.add('visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.08
    });

    animatedElements.forEach(el => observer.observe(el));
}

/**
 * Highlights active section (including footer #contact) in the nav as you scroll.
 */
function handleSectionHighlighting() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (currentPage !== 'index.html') return;

    const sections = document.querySelectorAll('section[id], footer[id]');
    const navLinks = document.querySelectorAll('.nav-links a');
    if (sections.length === 0 || navLinks.length === 0) return;

    const setActive = (id) => {
        const target = Array.from(navLinks).find(a => (a.getAttribute('href') || '').endsWith(`#${id}`));
        if (!target) return;
        navLinks.forEach(a => {
            a.classList.remove('active');
            a.removeAttribute('aria-current');
        });
        target.classList.add('active');
        target.setAttribute('aria-current', 'page');
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) setActive(entry.target.id);
        });
    }, { rootMargin: '-20% 0px -55% 0px', threshold: 0.01 });

    sections.forEach(sec => observer.observe(sec));

    window.addEventListener('scroll', () => {
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 20) {
            setActive('contact');
        }
    }, { passive: true });
}

/**
 * Handles dark/light mode toggling and persistence via localStorage.
 * Defaults to the dark accent palette unless the user previously chose light mode.
 */
function handleThemeToggle() {
    const root = document.documentElement;
    const toggle = document.querySelector('.theme-toggle');

    let saved = null;
    try {
        saved = localStorage.getItem('theme');
    } catch {
        saved = null;
    }

    const initialTheme = saved || 'dark';
    root.classList.toggle('theme-dark', initialTheme === 'dark');

    if (!toggle) return;

    const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

    const updateIcon = () => {
        const isDark = root.classList.contains('theme-dark');
        toggle.innerHTML = isDark ? SUN_SVG : MOON_SVG;
        toggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        toggle.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        toggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    };

    updateIcon();

    toggle.addEventListener('click', () => {
        root.classList.toggle('theme-dark');
        const isDark = root.classList.contains('theme-dark');
        try {
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
        } catch {
            // Ignore storage errors in restricted browsing contexts
        }
        updateIcon();
        window.dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: { isDark } }));
    });
}
