// ========== READER PAGE LOGIC ==========
let currentBook = null;
let currentChapter = 0;
let fontSize = 18;
let fontFamily = 'Merriweather';
let lineHeight = 1.8;
let readerTheme = 'light';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const bookId = parseInt(params.get('id'));
    const chapterIdx = parseInt(params.get('chapter')) || 0;

    if (bookId) {
        currentBook = books.find(b => b.id === bookId);
        if (currentBook) {
            currentChapter = chapterIdx;
            loadBook();
            loadSettings();
            setupScrollProgress();
            checkBookmark();
        }
    }

    if (!currentBook) {
        document.querySelector('.reader-main').innerHTML = `
            <div style="text-align:center;padding:100px 20px;">
                <h2>Book not found</h2>
                <p>Please select a book from the library.</p>
                <a href="../index.html" style="color:#6c5ce7;">Go to Library</a>
            </div>`;
    }
});


function loadBook() {
    document.title = `${currentBook.title} - MindShelf`;
    document.getElementById('bookTitleNav').textContent = currentBook.title;
    document.getElementById('bookAuthorNav').textContent = currentBook.author;

    // Build TOC
    const tocList = document.getElementById('tocList');
    tocList.innerHTML = currentBook.chapters.map((ch, idx) => `
        <div class="toc-item ${idx === currentChapter ? 'active' : ''}" onclick="goToChapter(${idx})">
            ${ch.title}
        </div>
    `).join('');

    loadChapter();
    updateProgress();
    saveReadingState();
}

function loadChapter() {
    const chapter = currentBook.chapters[currentChapter];
    document.getElementById('chapterLabel').textContent = `Chapter ${currentChapter + 1} of ${currentBook.chapters.length}`;
    document.getElementById('chapterTitle').textContent = chapter.title;

    // Format content into paragraphs
    const paragraphs = chapter.content.split('. ').reduce((acc, sentence, idx) => {
        const groupIdx = Math.floor(idx / 3);
        if (!acc[groupIdx]) acc[groupIdx] = [];
        acc[groupIdx].push(sentence);
        return acc;
    }, []).map(group => `<p>${group.join('. ')}.</p>`).join('');

    document.getElementById('readerContent').innerHTML = paragraphs;

    // Update navigation buttons
    document.getElementById('prevChapterBtn').disabled = currentChapter === 0;
    document.getElementById('nextChapterBtn').disabled = currentChapter === currentBook.chapters.length - 1;

    // Update TOC active state
    document.querySelectorAll('.toc-item').forEach((item, idx) => {
        item.classList.toggle('active', idx === currentChapter);
    });

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    updateProgress();
}

function goToChapter(idx) {
    currentChapter = idx;
    loadChapter();
    saveReadingState();
    closeTOC();
}

function nextChapter() {
    if (currentChapter < currentBook.chapters.length - 1) {
        currentChapter++;
        loadChapter();
        saveReadingState();
    }
}

function prevChapter() {
    if (currentChapter > 0) {
        currentChapter--;
        loadChapter();
        saveReadingState();
    }
}

function updateProgress() {
    if (!currentBook) return;
    const progress = ((currentChapter + 1) / currentBook.chapters.length) * 100;
    document.getElementById('readingProgress').style.width = progress + '%';
    document.getElementById('progressText').textContent = Math.round(progress) + '% complete';
}


// ===== SETTINGS =====
function toggleSettings() {
    const panel = document.getElementById('settingsPanel');
    panel.classList.toggle('active');
    document.getElementById('tocSidebar').classList.remove('active');
}

function toggleTOC() {
    const sidebar = document.getElementById('tocSidebar');
    sidebar.classList.toggle('active');
    document.getElementById('settingsPanel').classList.remove('active');
}

function closeTOC() {
    document.getElementById('tocSidebar').classList.remove('active');
}

function changeFontSize(delta) {
    fontSize = Math.max(14, Math.min(28, fontSize + delta));
    document.getElementById('fontSizeDisplay').textContent = fontSize + 'px';
    document.getElementById('readerContent').style.fontSize = fontSize + 'px';
    saveSettings();
}

function changeFont(font) {
    fontFamily = font;
    document.getElementById('readerContent').style.fontFamily = font;
    document.querySelectorAll('.font-option').forEach(btn => {
        btn.classList.toggle('active', btn.style.fontFamily.includes(font) || 
            (font === 'Merriweather' && btn.textContent === 'Serif') ||
            (font === 'Inter' && btn.textContent === 'Sans') ||
            (font === 'Lora' && btn.textContent === 'Lora'));
    });
    saveSettings();
}

function setReaderTheme(theme) {
    readerTheme = theme;
    document.body.setAttribute('data-theme', theme);
    document.querySelectorAll('.theme-option').forEach(btn => {
        btn.classList.toggle('active', btn.classList.contains(theme));
    });
    saveSettings();
}

function changeLineHeight(value) {
    lineHeight = value;
    document.getElementById('readerContent').style.lineHeight = value;
    saveSettings();
}

function saveSettings() {
    localStorage.setItem('readerSettings', JSON.stringify({
        fontSize, fontFamily, lineHeight, readerTheme
    }));
}

function loadSettings() {
    const saved = localStorage.getItem('readerSettings');
    if (saved) {
        const s = JSON.parse(saved);
        fontSize = s.fontSize || 18;
        fontFamily = s.fontFamily || 'Merriweather';
        lineHeight = s.lineHeight || 1.8;
        readerTheme = s.readerTheme || 'light';

        document.getElementById('readerContent').style.fontSize = fontSize + 'px';
        document.getElementById('readerContent').style.fontFamily = fontFamily;
        document.getElementById('readerContent').style.lineHeight = lineHeight;
        document.getElementById('fontSizeDisplay').textContent = fontSize + 'px';
        document.getElementById('lineHeightSlider').value = lineHeight;
        setReaderTheme(readerTheme);
    }
}

// ===== BOOKMARKS =====
function toggleBookmark() {
    if (!currentBook) return;
    let bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
    const idx = bookmarks.indexOf(currentBook.id);
    if (idx > -1) {
        bookmarks.splice(idx, 1);
        document.getElementById('bookmarkBtn').classList.remove('active');
    } else {
        bookmarks.push(currentBook.id);
        document.getElementById('bookmarkBtn').classList.add('active');
    }
    localStorage.setItem('bookmarks', JSON.stringify(bookmarks));
}

function checkBookmark() {
    if (!currentBook) return;
    const bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
    if (bookmarks.includes(currentBook.id)) {
        document.getElementById('bookmarkBtn').classList.add('active');
    }
}

// ===== READING STATE =====
function saveReadingState() {
    if (!currentBook) return;
    let reading = JSON.parse(localStorage.getItem('readingState') || '{}');
    reading[currentBook.id] = {
        chapter: currentChapter,
        timestamp: Date.now()
    };
    localStorage.setItem('readingState', JSON.stringify(reading));
}

// ===== SCROLL PROGRESS =====
function setupScrollProgress() {
    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = (scrollTop / docHeight) * 100;
        document.getElementById('scrollProgress').style.width = Math.min(100, progress) + '%';
    });
}

// Close panels when clicking outside
document.addEventListener('click', (e) => {
    const settings = document.getElementById('settingsPanel');
    const settingsBtn = document.getElementById('settingsBtn');
    const toc = document.getElementById('tocSidebar');
    const tocBtn = document.getElementById('tocBtn');

    if (!settings.contains(e.target) && e.target !== settingsBtn && !settingsBtn.contains(e.target)) {
        settings.classList.remove('active');
    }
    if (!toc.contains(e.target) && e.target !== tocBtn && !tocBtn.contains(e.target)) {
        toc.classList.remove('active');
    }
});
