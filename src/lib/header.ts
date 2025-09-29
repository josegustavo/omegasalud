// Header functionality and interactions

/**
 * Initialize location selector modal
 */
export function initLocationSelector() {
    const locationButton = document.querySelector('[data-modal="location-selector"]');
    const locationModal = document.getElementById('location-selector-modal');
    const locationCloseButton = document.querySelector('[data-modal-close="location-selector"]');
    const locationOptions = document.querySelectorAll('[data-location]');

    if (!locationButton || !locationModal) return;

    function openLocationModal() {
        if (locationModal) {
            locationModal.classList.remove('hidden');
            locationModal.classList.add('flex');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeLocationModal() {
        if (locationModal) {
            locationModal.classList.add('hidden');
            locationModal.classList.remove('flex');
            document.body.style.overflow = '';
        }
    }

    locationButton.addEventListener('click', (e) => {
        e.preventDefault();
        openLocationModal();
    });

    locationCloseButton?.addEventListener('click', closeLocationModal);

    // Close on backdrop click
    locationModal.addEventListener('click', (e) => {
        if (e.target === locationModal) {
            closeLocationModal();
        }
    });

    // Handle location selection
    locationOptions.forEach((option) => {
        option.addEventListener('click', () => {
            const selectedLocation = option.getAttribute('data-location');
            const locationText = locationButton.querySelector('p');

            if (locationText && selectedLocation) {
                locationText.textContent = selectedLocation;
                // Store in localStorage for persistence
                localStorage.setItem('selectedLocation', selectedLocation);
            }

            closeLocationModal();
        });
    });

    // Load saved location on page load
    const savedLocation = localStorage.getItem('selectedLocation');
    if (savedLocation) {
        const locationText = locationButton.querySelector('p');
        if (locationText) {
            locationText.textContent = savedLocation;
        }
    }
}

/**
 * Initialize search functionality
 */
export function initSearchForm() {
    const searchForm = document.querySelector('.header-search form');
    const searchInput = document.querySelector('.header-search input[type="search"]') as HTMLInputElement;
    const searchSuggestions = document.getElementById('search-suggestions');

    if (!searchInput || !searchSuggestions) return;

    let searchTimeout: ReturnType<typeof setTimeout>;

    // Show suggestions on focus
    searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim().length >= 2) {
            searchSuggestions.classList.remove('hidden');
        }
    });

    // Hide suggestions on blur (with delay for clicking)
    searchInput.addEventListener('blur', () => {
        setTimeout(() => {
            searchSuggestions.classList.add('hidden');
        }, 200);
    });

    // Search as user types
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        const query = searchInput.value.trim();

        if (query.length >= 2) {
            searchTimeout = setTimeout(() => {
                // Here you would typically fetch search suggestions
                searchSuggestions.classList.remove('hidden');
            }, 300);
        } else {
            searchSuggestions.classList.add('hidden');
        }
    });

    // Handle form submission
    searchForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();

        if (query) {
            // Redirect to search results
            window.location.href = `/search?q=${encodeURIComponent(query)}`;
        }
    });
}

/**
 * Initialize cart functionality
 */
export function initCartButton() {
    const cartButton = document.querySelector('.cart-button a');
    const miniCartDropdown = document.getElementById('mini-cart-dropdown');

    if (!cartButton || !miniCartDropdown) return;

    let hideTimeout: ReturnType<typeof setTimeout>;

    // Show mini cart on hover (desktop only)
    if (window.innerWidth >= 1024) {
        cartButton.addEventListener('mouseenter', () => {
            clearTimeout(hideTimeout);
            miniCartDropdown.classList.remove('hidden');
        });

        cartButton.addEventListener('mouseleave', () => {
            hideTimeout = setTimeout(() => {
                miniCartDropdown.classList.add('hidden');
            }, 300);
        });

        miniCartDropdown.addEventListener('mouseenter', () => {
            clearTimeout(hideTimeout);
        });

        miniCartDropdown.addEventListener('mouseleave', () => {
            miniCartDropdown.classList.add('hidden');
        });
    }
}

/**
 * Initialize sticky header behavior
 */
export function initStickyHeader() {
    const headerMain = document.querySelector('.header-main') as HTMLElement;
    const headerTopbar = document.querySelector('.header-topbar') as HTMLElement;

    if (!headerMain) return;

    let lastScrollY = window.scrollY;
    let isScrollingDown = false;
    let topbarHeight = 0;

    // Calculate topbar height if it exists
    if (headerTopbar) {
        topbarHeight = headerTopbar.offsetHeight;
    }

    function updateStickyHeader() {
        const currentScrollY = window.scrollY;

        // Add sticky class and backdrop blur when scrolled past topbar
        if (currentScrollY > topbarHeight) {
            headerMain.classList.add('sticky-active');

            // Optional: Hide header on scroll down, show on scroll up
            if (currentScrollY > lastScrollY && !isScrollingDown && currentScrollY > 100) {
                // Scrolling down - could hide header here if desired
                // headerMain.style.transform = 'translateY(-100%)';
                isScrollingDown = true;
            } else if (currentScrollY < lastScrollY && isScrollingDown) {
                // Scrolling up - show header
                headerMain.style.transform = 'translateY(0)';
                isScrollingDown = false;
            }
        } else {
            headerMain.classList.remove('sticky-active');
            headerMain.style.transform = 'translateY(0)';
            isScrollingDown = false;
        }

        lastScrollY = currentScrollY;
    }

    // Throttle scroll events using requestAnimationFrame
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                updateStickyHeader();
                ticking = false;
            });
            ticking = true;
        }
    });

    // Initial call
    updateStickyHeader();
}

/**
 * Initialize header navigation dropdowns
 */
export function initNavDropdowns() {
    const navItems = document.querySelectorAll('.main-navigation .group');

    navItems.forEach((item) => {
        const dropdown = item.querySelector('.absolute');
        if (!dropdown) return;

        let showTimeout: ReturnType<typeof setTimeout>;
        let hideTimeout: ReturnType<typeof setTimeout>;

        item.addEventListener('mouseenter', () => {
            clearTimeout(hideTimeout);
            showTimeout = setTimeout(() => {
                dropdown.classList.remove('opacity-0', 'invisible');
                dropdown.classList.add('opacity-100', 'visible');
            }, 150);
        });

        item.addEventListener('mouseleave', () => {
            clearTimeout(showTimeout);
            hideTimeout = setTimeout(() => {
                dropdown.classList.add('opacity-0', 'invisible');
                dropdown.classList.remove('opacity-100', 'visible');
            }, 300);
        });
    });
}

/**
 * Animate cart count when updated
 */
export function animateCartCount() {
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
        cartCount.classList.add('cart-bounce');
        setTimeout(() => {
            cartCount.classList.remove('cart-bounce');
        }, 600);
    }
}

/**
 * Initialize all header functionality
 */
export function initHeader() {
    initLocationSelector();
    initSearchForm();
    initCartButton();
    initStickyHeader();
    initNavDropdowns();

    console.log('Header initialized successfully');
}

// Auto-initialize on DOM ready
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHeader);
    } else {
        initHeader();
    }

    // Re-initialize on Astro page transitions
    document.addEventListener('astro:page-load', initHeader);
}