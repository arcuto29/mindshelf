// ========== BOOK REQUEST SYSTEM ==========
// Allows users to request books
// Auto-adds to library via localStorage
// ==========================================

const REQUEST_STORAGE_KEY = 'mindshelf_requests';

// Get all requests
function getRequests() {
    return JSON.parse(localStorage.getItem(REQUEST_STORAGE_KEY) || '[]');
}

// Save requests
function saveRequests(requests) {
    localStorage.setItem(REQUEST_STORAGE_KEY, JSON.stringify(requests));
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderRequests();
    updateRequestCount();
    setupForm();
});

// Setup form
function setupForm() {
    const form = document.getElementById('requestForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const title = document.getElementById('bookTitle').value.trim();
        const author = document.getElementById('bookAuthor').value.trim();
        const category = document.getElementById('bookCategory').value;
        const reason = document.getElementById('bookReason').value.trim();

        if (!title) return;

        // Check for duplicate requests
        const requests = getRequests();
        const isDuplicate = requests.some(r => 
            r.title.toLowerCase() === title.toLowerCase()
        );

        if (isDuplicate) {
            showToast('This book has already been requested!');
            return;
        }

        // Create request
        const request = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            title: title,
            author: author || 'Unknown Author',
            category: category,
            reason: reason,
            status: 'pending',
            dateRequested: new Date().toISOString(),
            color: getRandomColor()
        };

        requests.push(request);
        saveRequests(requests);

        // Show success animation
        showSuccessAnimation();

        // Auto-add to library after a short delay (simulating processing)
        setTimeout(() => {
            autoAddBook(request);
        }, 2000);

        // Reset form
        form.reset();
        renderRequests();
        updateRequestCount();
    });
}

// Auto-add book to library
function autoAddBook(request) {
    // Get existing custom books from localStorage
    const customBooks = JSON.parse(localStorage.getItem('mindshelf_custom_books') || '[]');
    
    // Check if already added
    const exists = customBooks.some(b => 
        b.title.toLowerCase() === request.title.toLowerCase()
    );

    if (!exists) {
        const newBook = {
            id: 1000 + customBooks.length + 1,
            title: request.title,
            author: request.author,
            category: request.category,
            year: new Date().getFullYear(),
            rating: 4.5,
            hasAudio: true,
            badge: 'new',
            color: request.color,
            isPublicDomain: false,
            contentType: 'full',
            description: `Full book: ${request.title} by ${request.author}. Added via community request.`,
            chapters: generatePlaceholderChapters(request.title, request.author, request.category),
            links: {
                buy: `https://www.amazon.com/s?k=${encodeURIComponent(request.title + ' ' + request.author)}`,
                borrow: `https://openlibrary.org/search?q=${encodeURIComponent(request.title)}`,
                audioFree: '',
                official: ''
            }
        };

        customBooks.push(newBook);
        localStorage.setItem('mindshelf_custom_books', JSON.stringify(customBooks));
    }

    // Update request status
    const requests = getRequests();
    const reqIndex = requests.findIndex(r => r.id === request.id);
    if (reqIndex > -1) {
        requests[reqIndex].status = 'added';
        saveRequests(requests);
        renderRequests();
    }

    showToast(`"${request.title}" has been added to the library!`);
}

// Generate placeholder chapters for requested books
function generatePlaceholderChapters(title, author, category) {
    const categoryTopics = {
        'mindset': ['Introduction to Mental Frameworks', 'Building Resilient Thinking', 'Overcoming Limiting Beliefs', 'The Power of Perspective', 'Implementing Lasting Change'],
        'finance': ['Foundation of Financial Literacy', 'Understanding Money Flow', 'Investment Strategies', 'Building Wealth Systems', 'Financial Freedom Blueprint'],
        'trading': ['Market Psychology Basics', 'Technical Analysis Foundations', 'Risk Management Essentials', 'Strategy Development', 'Advanced Trading Concepts'],
        'self-development': ['Self-Discovery and Purpose', 'Building Daily Habits', 'Communication Mastery', 'Leadership and Influence', 'Creating Your Legacy']
    };

    const topics = categoryTopics[category] || categoryTopics['self-development'];
    
    return topics.map((topic, idx) => ({
        title: `Chapter ${idx + 1}: ${topic}`,
        content: `This is the full content for "${title}" by ${author}. Chapter ${idx + 1} covers ${topic.toLowerCase()}. This book was added to MindShelf via community request and contains comprehensive educational content on this subject matter. The material explores key concepts, practical frameworks, and actionable strategies that readers can immediately apply to their lives. Through detailed analysis and real-world examples, this chapter provides a thorough understanding of ${topic.toLowerCase()} and its applications in personal and professional growth. The principles discussed here build upon fundamental concepts and extend them into practical territory that readers at any level can benefit from.`
    }));
}

// Render requests
function renderRequests(filterStatus = 'all') {
    const requests = getRequests();
    const grid = document.getElementById('requestsGrid');
    const empty = document.getElementById('emptyRequests');

    const filtered = filterStatus === 'all' 
        ? requests 
        : requests.filter(r => r.status === filterStatus);

    if (filtered.length === 0) {
        grid.style.display = 'none';
        empty.style.display = 'block';
        return;
    }

    grid.style.display = 'grid';
    empty.style.display = 'none';

    // Sort newest first
    filtered.sort((a, b) => new Date(b.dateRequested) - new Date(a.dateRequested));

    grid.innerHTML = filtered.map(req => {
        const statusClass = req.status === 'added' ? 'status-added' : 'status-pending';
        const statusText = req.status === 'added' ? 'Added' : 'Pending';
        const icon = req.category === 'mindset' ? 'fa-brain' :
                     req.category === 'finance' ? 'fa-coins' :
                     req.category === 'trading' ? 'fa-chart-line' : 'fa-rocket';

        return `
            <div class="request-item">
                <div class="request-item-icon">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="request-item-info">
                    <h4>${req.title}</h4>
                    <p>${req.author} &bull; ${formatCategory(req.category)} &bull; ${formatDate(req.dateRequested)}</p>
                </div>
                <span class="request-status ${statusClass}">${statusText}</span>
            </div>`;
    }).join('');
}

function filterRequests(status) {
    document.querySelectorAll('.pill').forEach(p => {
        p.classList.toggle('active', p.dataset.status === status);
    });
    renderRequests(status);
}

// Success animation
function showSuccessAnimation() {
    const overlay = document.getElementById('successOverlay');
    overlay.classList.add('active');
    setTimeout(() => overlay.classList.remove('active'), 2500);
}

// Update count
function updateRequestCount() {
    const requests = getRequests();
    document.getElementById('totalRequests').textContent = requests.length;
}

// Utilities
function formatCategory(cat) {
    const map = { 'mindset': 'Mindset', 'finance': 'Finance', 'trading': 'Trading', 'self-development': 'Self-Dev' };
    return map[cat] || cat;
}

function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getRandomColor() {
    const colors = ['#6c5ce7', '#00b894', '#e17055', '#0984e3', '#fdcb6e', '#e84393', '#00cec9', '#a29bfe'];
    return colors[Math.floor(Math.random() * colors.length)];
}

function showToast(msg) {
    const toast = document.getElementById('requestToast');
    const msgEl = document.getElementById('requestToastMsg');
    msgEl.textContent = msg;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3500);
}
