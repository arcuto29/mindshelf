// ========== MAIN APPLICATION LOGIC ==========
let currentFilter = 'all';
let currentView = 'grid';
let isDarkMode = true;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    loadCustomBooks();
    await loadUploadedBooksToFrontPage();
    renderBooks();
    updateCategoryCounts();
    animateStats();
    setupSearch();
    setupTheme();
    setupMobileMenu();
    setupNavScroll();
});

// Load custom books from request system
function loadCustomBooks() {
    const customBooks = JSON.parse(localStorage.getItem('mindshelf_custom_books') || '[]');
    customBooks.forEach(book => {
        if (!books.find(b => b.id === book.id)) {
            books.push(book);
        }
    });
}

// Load uploaded books from IndexedDB and add them to the front page
async function loadUploadedBooksToFrontPage() {
    try {
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open('MindShelfBooks', 2);
            request.onerror = () => resolve(null);
            request.onsuccess = () => resolve(request.result);
            request.onupgradeneeded = (e) => {
                const database = e.target.result;
                if (!database.objectStoreNames.contains('books')) {
                    database.createObjectStore('books', { keyPath: 'id' });
                }
            };
        });
        if (!db) return;

        const uploadedBooks = await new Promise((resolve, reject) => {
            const tx = db.transaction('books', 'readonly');
            const store = tx.objectStore('books');
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => resolve([]);
        });

        uploadedBooks.forEach(uploaded => {
            const bookId = 'uploaded_' + uploaded.id;
            if (!books.find(b => b.id === bookId)) {
                books.push({
                    id: bookId,
                    title: uploaded.name,
                    author: 'My Library',
                    category: 'my-books',
                    year: new Date(uploaded.dateAdded).getFullYear(),
                    rating: 5.0,
                    hasAudio: false,
                    badge: 'my-book',
                    color: uploaded.color || '#6c5ce7',
                    isPublicDomain: true,
                    contentType: 'uploaded',
                    description: `${uploaded.type.toUpperCase()} file • ${formatFileSize(uploaded.size)}`,
                    cover: '',
                    fileType: uploaded.type,
                    uploadedId: uploaded.id,
                    links: { buy: '', borrow: '', audioFree: '', readFree: '' },
                    chapters: []
                });
            }
        });
        db.close();
    } catch (e) {
        console.warn('Could not load uploaded books:', e);
    }
}

function formatFileSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// ===== RENDER BOOKS =====
function renderBooks(filteredBooks = null) {
    const grid = document.getElementById('booksGrid');
    const booksToRender = filteredBooks || getFilteredBooks();
    const noResults = document.getElementById('noResults');

    if (booksToRender.length === 0) {
        grid.style.display = 'none';
        noResults.style.display = 'block';
        return;
    }

    grid.style.display = '';
    noResults.style.display = 'none';

    grid.innerHTML = booksToRender.map(book => createBookCard(book)).join('');
}

function createBookCard(book) {
    const readingState = getReadingState(book.id);
    let progressHTML = '';
    if (readingState) {
        const progress = ((readingState.chapter + 1) / book.chapters.length) * 100;
        progressHTML = `<div class="book-progress-bar"><div class="book-progress-fill" style="width:${progress}%"></div></div>`;
    }

    const badgeHTML = book.badge ? `<span class="book-badge badge-${book.badge}">${book.badge === 'full-book' ? 'FULL BOOK' : book.badge}</span>` : '';
    const contentLabel = 'Full Book';

    // External links
    let linksHTML = '';
    if (book.links) {
        linksHTML = `<div class="book-external-links">`;
        if (book.links.buy) linksHTML += `<a href="${book.links.buy}" target="_blank" class="ext-link" title="Buy on Amazon"><i class="fas fa-shopping-cart"></i></a>`;
        if (book.links.borrow) linksHTML += `<a href="${book.links.borrow}" target="_blank" class="ext-link" title="Find on Archive.org"><i class="fas fa-archive"></i></a>`;
        if (book.links.audioFree) linksHTML += `<a href="${book.links.audioFree}" target="_blank" class="ext-link ext-link-audio" title="Free Audiobook on YouTube"><i class="fas fa-headphones"></i></a>`;
        if (book.links.readFree) linksHTML += `<a href="${book.links.readFree}" target="_blank" class="ext-link" title="Read Free Online"><i class="fas fa-book-reader"></i></a>`;
        linksHTML += `</div>`;
    }

    // Use real cover image if available, fallback to gradient
    const coverHTML = book.cover 
        ? `<img src="${book.cover}" alt="${book.title}" onerror="this.parentElement.innerHTML='<div class=\\'book-cover-placeholder\\' style=\\'background:linear-gradient(135deg,${book.color},${book.color}cc)\\'><i class=\\'fas fa-book\\'></i><span class=\\'cover-title\\'>${book.title}</span><span class=\\'cover-author\\'>${book.author}</span></div>'">`
        : `<div class="book-cover-placeholder" style="background:linear-gradient(135deg,${book.color},${book.color}cc)"><i class="fas fa-${book.fileType === 'pdf' ? 'file-pdf' : book.fileType === 'epub' ? 'book' : 'book'}"></i><span class="cover-title">${book.title}</span><span class="cover-author">${book.author}</span></div>`;

    // Different actions for uploaded vs built-in books
    const readAction = book.contentType === 'uploaded' 
        ? `openUploadedBook('${book.uploadedId}')`
        : `openReader(${book.id})`;
    const listenAction = book.contentType === 'uploaded'
        ? ''
        : (book.hasAudio ? `<button class="book-action-btn btn-listen" onclick="openAudiobook(${book.id})"><i class="fas fa-headphones"></i> Listen</button>` : '');

    return `
        <div class="book-card" data-id="${book.id}" data-category="${book.category}">
            <div class="book-cover">
                ${coverHTML}
                ${badgeHTML}
                <div class="book-actions">
                    <button class="book-action-btn btn-read" onclick="${readAction}">
                        <i class="fas fa-book-open"></i> Read
                    </button>
                    ${listenAction}
                </div>
            </div>
            <div class="book-info">
                <h3>${book.title}</h3>
                <p class="book-author">${book.author}</p>
                <p class="book-content-type"><i class="fas fa-book"></i> ${contentLabel}</p>
                <div class="book-meta">
                    <span class="book-category-tag">${formatCategory(book.category)}</span>
                    <span class="book-rating">
                        <i class="fas fa-star"></i> ${book.rating}
                    </span>
                </div>
                ${linksHTML}
                ${progressHTML}
            </div>
        </div>`;
}

function getFilteredBooks() {
    if (currentFilter === 'all') return books;
    if (currentFilter === 'my-books') return books.filter(b => b.contentType === 'uploaded');
    return books.filter(b => b.category === currentFilter);
}


// ===== FILTERING =====
function filterByCategory(category) {
    currentFilter = category;

    // Update filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.filter === category);
    });

    renderBooks();

    // Scroll to library if coming from category cards
    const library = document.getElementById('library');
    if (library) {
        library.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// ===== VIEW TOGGLE =====
function setView(view) {
    currentView = view;
    const grid = document.getElementById('booksGrid');
    grid.classList.toggle('list-view', view === 'list');

    document.getElementById('gridViewBtn').classList.toggle('active', view === 'grid');
    document.getElementById('listViewBtn').classList.toggle('active', view === 'list');
}

// ===== SEARCH =====
function setupSearch() {
    const input = document.getElementById('searchInput');
    const results = document.getElementById('searchResults');

    if (!input) return;

    input.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();

        if (query.length < 2) {
            results.classList.remove('active');
            renderBooks();
            return;
        }

        const filtered = books.filter(book =>
            book.title.toLowerCase().includes(query) ||
            book.author.toLowerCase().includes(query) ||
            book.category.toLowerCase().includes(query) ||
            book.description.toLowerCase().includes(query)
        );

        // Show dropdown results
        if (filtered.length > 0) {
            results.innerHTML = filtered.slice(0, 6).map(book => `
                <div class="search-result-item" onclick="openReader(${book.id})">
                    <div class="result-cover">
                        <div style="width:100%;height:100%;background:linear-gradient(135deg,${book.color},${book.color}cc);border-radius:4px;display:flex;align-items:center;justify-content:center;color:white;font-size:0.7rem;">
                            <i class="fas fa-book"></i>
                        </div>
                    </div>
                    <div class="result-info">
                        <h4>${book.title}</h4>
                        <p>${book.author} · ${formatCategory(book.category)}</p>
                    </div>
                </div>
            `).join('');
            results.classList.add('active');
        } else {
            results.innerHTML = '<div class="search-result-item"><div class="result-info"><h4>No results found</h4></div></div>';
            results.classList.add('active');
        }

        // Also filter the main grid
        renderBooks(filtered);
    });

    input.addEventListener('blur', () => {
        setTimeout(() => results.classList.remove('active'), 200);
    });

    input.addEventListener('focus', () => {
        if (input.value.length >= 2) {
            results.classList.add('active');
        }
    });
}

// ===== NAVIGATION =====
function openReader(bookId) {
    const state = getReadingState(bookId);
    const chapter = state ? state.chapter : 0;
    window.location.href = `pages/reader.html?id=${bookId}&chapter=${chapter}`;
}

function openAudiobook(bookId) {
    window.location.href = `pages/audiobook.html?id=${bookId}`;
}

// Open uploaded book directly in browser
function openUploadedBook(uploadedId) {
    window.location.href = `pages/upload.html?open=${uploadedId}`;
}


// ===== MY SHELF MODAL =====
document.getElementById('myShelfBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    openShelfModal();
});
document.getElementById('myShelfBtnMobile')?.addEventListener('click', (e) => {
    e.preventDefault();
    openShelfModal();
    document.getElementById('mobileMenu').classList.remove('active');
});

function openShelfModal() {
    document.getElementById('shelfModal').classList.add('active');
    switchShelfTab('bookmarks');
}

function closeShelfModal() {
    document.getElementById('shelfModal').classList.remove('active');
}

function switchShelfTab(tab) {
    document.querySelectorAll('.shelf-tab').forEach((t, idx) => {
        t.classList.toggle('active', 
            (tab === 'bookmarks' && idx === 0) ||
            (tab === 'reading' && idx === 1) ||
            (tab === 'completed' && idx === 2)
        );
    });

    const content = document.getElementById('shelfContent');
    let items = [];

    if (tab === 'bookmarks') {
        const bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
        items = books.filter(b => bookmarks.includes(b.id));
    } else if (tab === 'reading') {
        const readingState = JSON.parse(localStorage.getItem('readingState') || '{}');
        items = books.filter(b => {
            const state = readingState[b.id];
            return state && state.chapter < b.chapters.length - 1;
        });
    } else if (tab === 'completed') {
        const readingState = JSON.parse(localStorage.getItem('readingState') || '{}');
        items = books.filter(b => {
            const state = readingState[b.id];
            return state && state.chapter >= b.chapters.length - 1;
        });
    }

    if (items.length === 0) {
        content.innerHTML = `
            <div class="shelf-empty">
                <i class="fas fa-${tab === 'bookmarks' ? 'bookmark' : tab === 'reading' ? 'book-open' : 'check-circle'}"></i>
                <h3>No books here yet</h3>
                <p>${tab === 'bookmarks' ? 'Bookmark books from the library to see them here' : 
                    tab === 'reading' ? 'Start reading a book to track your progress' : 
                    'Finish reading a book to see it here'}</p>
            </div>`;
        return;
    }

    content.innerHTML = items.map(book => {
        const state = getReadingState(book.id);
        const progress = state ? Math.round(((state.chapter + 1) / book.chapters.length) * 100) : 0;
        return `
            <div class="shelf-book-item">
                <div class="shelf-book-cover" style="background:linear-gradient(135deg,${book.color},${book.color}cc);display:flex;align-items:center;justify-content:center;color:white;">
                    <i class="fas fa-book" style="font-size:1.2rem;"></i>
                </div>
                <div class="shelf-book-info">
                    <h4>${book.title}</h4>
                    <p>${book.author} · ${progress}% complete</p>
                </div>
                <div class="shelf-book-actions">
                    <button onclick="openReader(${book.id})" style="background:#6c5ce7;color:white;">
                        <i class="fas fa-book-open"></i> Read
                    </button>
                    ${book.hasAudio ? `<button onclick="openAudiobook(${book.id})" style="background:#00cec9;color:white;">
                        <i class="fas fa-headphones"></i>
                    </button>` : ''}
                </div>
            </div>`;
    }).join('');
}

// ===== THEME TOGGLE =====
function setupTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
        isDarkMode = false;
        updateThemeIcon();
    }

    document.getElementById('themeToggle')?.addEventListener('click', () => {
        isDarkMode = !isDarkMode;
        document.documentElement.setAttribute('data-theme', isDarkMode ? '' : 'light');
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
        updateThemeIcon();
    });
}

function updateThemeIcon() {
    const btn = document.getElementById('themeToggle');
    if (btn) {
        btn.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    }
}


// ===== MOBILE MENU =====
function setupMobileMenu() {
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
        document.getElementById('mobileMenu').classList.toggle('active');
    });

    // Close menu on link click
    document.querySelectorAll('.mobile-menu a').forEach(link => {
        link.addEventListener('click', () => {
            document.getElementById('mobileMenu').classList.remove('active');
        });
    });
}

// ===== NAV SCROLL EFFECT =====
function setupNavScroll() {
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
        const navbar = document.getElementById('navbar');
        const scrollTop = window.scrollY;

        if (scrollTop > 100) {
            navbar.style.padding = '10px 0';
            navbar.style.boxShadow = '0 4px 20px rgba(0,0,0,0.2)';
        } else {
            navbar.style.padding = '16px 0';
            navbar.style.boxShadow = 'none';
        }
        lastScroll = scrollTop;
    });
}

// ===== STATS ANIMATION =====
function animateStats() {
    const totalBooksEl = document.getElementById('totalBooks');
    if (!totalBooksEl) return;

    const target = books.length;
    let current = 0;
    const increment = Math.ceil(target / 30);
    const interval = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(interval);
        }
        totalBooksEl.textContent = current;
    }, 50);
}

function updateCategoryCounts() {
    const categories = ['mindset', 'finance', 'trading', 'self-development'];
    categories.forEach(cat => {
        const count = books.filter(b => b.category === cat).length;
        const el = document.getElementById(`${cat}-count`);
        if (el) el.textContent = `${count} books`;
    });
}

// ===== HELPERS =====
function formatCategory(cat) {
    const map = {
        'mindset': 'Mindset',
        'finance': 'Finance',
        'trading': 'Trading',
        'self-development': 'Self-Dev'
    };
    return map[cat] || cat;
}

function getReadingState(bookId) {
    const states = JSON.parse(localStorage.getItem('readingState') || '{}');
    return states[bookId] || null;
}

function showToast(message) {
    const toast = document.getElementById('toast');
    const msg = document.getElementById('toastMessage');
    if (toast && msg) {
        msg.textContent = message;
        toast.classList.add('active');
        setTimeout(() => toast.classList.remove('active'), 3000);
    }
}

// ===== CLOSE MODAL ON OUTSIDE CLICK =====
document.getElementById('shelfModal')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('shelfModal')) {
        closeShelfModal();
    }
});

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', (e) => {
    // Escape to close modals
    if (e.key === 'Escape') {
        closeShelfModal();
        document.getElementById('mobileMenu')?.classList.remove('active');
    }
    // Ctrl+K for search focus
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
    }
});
