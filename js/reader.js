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

    // Format content into paragraphs with engagement elements
    const sentences = chapter.content.split(/(?<=[.!?])\s+/);
    const paragraphs = [];
    let current = [];

    sentences.forEach((sentence, idx) => {
        current.push(sentence);
        if (current.length >= 3 || idx === sentences.length - 1) {
            paragraphs.push(current.join(' '));
            current = [];
        }
    });

    // Add takeaway cards and quotes every few paragraphs
    let html = '';
    html += `<div class="reading-modes">
        <button class="mode-btn" onclick="toggleBionic()" id="bionicBtn"><i class="fas fa-bolt"></i> Bionic</button>
        <button class="mode-btn" onclick="toggleFocusMode()" id="focusBtn"><i class="fas fa-crosshairs"></i> Focus</button>
        <button class="mode-btn" onclick="startSpeedReader()" id="speedBtn"><i class="fas fa-tachometer-alt"></i> Speed Read</button>
    </div>`;
    html += `<div class="reading-stats">
        <span class="stat-pill"><i class="fas fa-clock"></i> <span id="readTime">0 min</span></span>
        <span class="stat-pill"><i class="fas fa-fire"></i> <span id="streakCount">${getStreak()}</span> day streak</span>
        <span class="stat-pill"><i class="fas fa-star"></i> <span id="xpCount">${getXP()}</span> XP</span>
    </div>`;

    paragraphs.forEach((para, idx) => {
        // Add a highlighted quote every 4th paragraph
        if (idx > 0 && idx % 4 === 0 && para.length > 50) {
            const quoteText = para.split('.')[0] + '.';
            html += `<div class="quote-highlight">${quoteText}</div>`;
        }

        html += `<p>${bionicMode ? applyBionic(para) : para}</p>`;

        // Add takeaway card after every 5th paragraph
        if (idx > 0 && idx % 5 === 0) {
            const takeaway = generateTakeaway(para);
            html += `<div class="takeaway-card">
                <h4><i class="fas fa-lightbulb"></i> Key Insight</h4>
                <p>${takeaway}</p>
            </div>`;
        }
    });

    // Chapter complete card at the end
    if (currentChapter < currentBook.chapters.length - 1) {
        html += `<div class="chapter-complete">
            <div class="complete-emoji">🎉</div>
            <h3>Chapter Complete!</h3>
            <p>You earned +${50 + (currentChapter * 10)} XP for finishing this chapter</p>
            <button onclick="nextChapter()"><i class="fas fa-arrow-right"></i> Next Chapter</button>
        </div>`;
    } else {
        html += `<div class="chapter-complete">
            <div class="complete-emoji">🏆</div>
            <h3>Book Complete!</h3>
            <p>Congratulations! You've finished ${currentBook.title}</p>
            <button onclick="window.location.href='../index.html'"><i class="fas fa-book"></i> Back to Library</button>
        </div>`;
    }

    document.getElementById('readerContent').innerHTML = html;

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



// ===== ENGAGEMENT FEATURES =====
let bionicMode = false;
let focusMode = false;
let readingStartTime = Date.now();
let speedReaderInterval = null;
let speedReaderWPM = 300;

// Bionic Reading - bolds first part of each word
function toggleBionic() {
    bionicMode = !bionicMode;
    document.body.classList.toggle('bionic-mode', bionicMode);
    document.getElementById('bionicBtn').classList.toggle('active', bionicMode);
    loadChapter(); // Re-render with bionic
    localStorage.setItem('bionicMode', bionicMode);
}

function applyBionic(text) {
    return text.replace(/\b(\w+)\b/g, (match) => {
        if (match.length <= 1) return match;
        const boldLen = Math.ceil(match.length * 0.4);
        return `<b>${match.slice(0, boldLen)}</b>${match.slice(boldLen)}`;
    });
}

// Focus Mode - highlights one paragraph at a time
function toggleFocusMode() {
    focusMode = !focusMode;
    document.body.classList.toggle('focus-mode', focusMode);
    document.getElementById('focusBtn').classList.toggle('active', focusMode);
    if (focusMode) {
        setupFocusScroll();
    }
}

function setupFocusScroll() {
    const paragraphs = document.querySelectorAll('.reader-content p');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && focusMode) {
                paragraphs.forEach(p => p.classList.remove('focused'));
                entry.target.classList.add('focused');
            }
        });
    }, { threshold: 0.6, rootMargin: '-30% 0px -30% 0px' });
    paragraphs.forEach(p => observer.observe(p));
}

// Speed Reader (RSVP - Rapid Serial Visual Presentation)
function startSpeedReader() {
    const content = currentBook.chapters[currentChapter].content;
    const words = content.split(/\s+/);
    let wordIndex = 0;

    // Create overlay if not exists
    let overlay = document.querySelector('.speed-reader-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'speed-reader-overlay';
        overlay.innerHTML = `
            <button class="speed-reader-close" onclick="stopSpeedReader()"><i class="fas fa-times"></i></button>
            <div class="speed-reader-word" id="speedWord"></div>
            <div class="speed-reader-controls">
                <button onclick="adjustSpeed(-50)"><i class="fas fa-minus"></i></button>
                <span class="wpm-display"><span id="wpmDisplay">${speedReaderWPM}</span> WPM</span>
                <button onclick="adjustSpeed(50)"><i class="fas fa-plus"></i></button>
                <button id="speedPlayPause" onclick="toggleSpeedReader()"><i class="fas fa-pause"></i></button>
            </div>
        `;
        document.body.appendChild(overlay);
    }
    overlay.classList.add('active');

    const wordEl = document.getElementById('speedWord');

    function showNextWord() {
        if (wordIndex >= words.length) {
            stopSpeedReader();
            return;
        }
        const word = words[wordIndex];
        // Highlight the middle letter
        const mid = Math.floor(word.length / 2);
        const before = word.slice(0, mid);
        const letter = word[mid] || '';
        const after = word.slice(mid + 1);
        wordEl.innerHTML = `${before}<span class="highlight-letter">${letter}</span>${after}`;
        wordIndex++;
    }

    speedReaderInterval = setInterval(showNextWord, 60000 / speedReaderWPM);
    showNextWord();
}

function stopSpeedReader() {
    if (speedReaderInterval) clearInterval(speedReaderInterval);
    speedReaderInterval = null;
    const overlay = document.querySelector('.speed-reader-overlay');
    if (overlay) overlay.classList.remove('active');
}

function toggleSpeedReader() {
    const btn = document.getElementById('speedPlayPause');
    if (speedReaderInterval) {
        clearInterval(speedReaderInterval);
        speedReaderInterval = null;
        btn.innerHTML = '<i class="fas fa-play"></i>';
    } else {
        startSpeedReader();
        btn.innerHTML = '<i class="fas fa-pause"></i>';
    }
}

function adjustSpeed(delta) {
    speedReaderWPM = Math.max(100, Math.min(800, speedReaderWPM + delta));
    document.getElementById('wpmDisplay').textContent = speedReaderWPM;
    if (speedReaderInterval) {
        clearInterval(speedReaderInterval);
        startSpeedReader();
    }
}

// Generate takeaway from paragraph content
function generateTakeaway(text) {
    // Extract the core message - take the first meaningful sentence
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    if (sentences.length > 0) {
        return sentences[0].trim() + '.';
    }
    return text.split('.')[0] + '.';
}

// ===== GAMIFICATION =====
function getXP() {
    return parseInt(localStorage.getItem('mindshelf_xp') || '0');
}

function addXP(amount) {
    const current = getXP();
    const newXP = current + amount;
    localStorage.setItem('mindshelf_xp', newXP);
    updateXPDisplay();
    checkLevelUp(current, newXP);
}

function updateXPDisplay() {
    const el = document.getElementById('xpCount');
    if (el) el.textContent = getXP();
    // Update XP bar
    const xpBar = document.getElementById('xpBarFill');
    if (xpBar) {
        const level = Math.floor(getXP() / 500);
        const progress = (getXP() % 500) / 500 * 100;
        xpBar.style.width = progress + '%';
    }
}

function checkLevelUp(oldXP, newXP) {
    const oldLevel = Math.floor(oldXP / 500);
    const newLevel = Math.floor(newXP / 500);
    if (newLevel > oldLevel) {
        showLevelUp(newLevel);
    }
}

function showLevelUp(level) {
    let toast = document.querySelector('.level-up-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'level-up-toast';
        document.body.appendChild(toast);
    }
    const emojis = ['📚', '🧠', '⚡', '🔥', '💎', '🏆', '👑', '🚀'];
    toast.innerHTML = `
        <span class="level-emoji">${emojis[level % emojis.length]}</span>
        <h3>Level ${level}!</h3>
        <p>Keep reading to level up more</p>
    `;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3000);
}

// ===== STREAK TRACKING =====
function getStreak() {
    const data = JSON.parse(localStorage.getItem('mindshelf_streak') || '{"count":0,"lastDate":""}');
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (data.lastDate === today) return data.count;
    if (data.lastDate === yesterday) return data.count; // streak still valid
    return 0; // streak broken
}

function updateStreak() {
    const data = JSON.parse(localStorage.getItem('mindshelf_streak') || '{"count":0,"lastDate":""}');
    const today = new Date().toDateString();
    if (data.lastDate === today) return; // Already counted today
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (data.lastDate === yesterday || data.lastDate === '') {
        data.count++;
    } else {
        data.count = 1; // Reset streak
    }
    data.lastDate = today;
    localStorage.setItem('mindshelf_streak', JSON.stringify(data));
}

// Track reading time and award XP
function startReadingTimer() {
    readingStartTime = Date.now();
    setInterval(() => {
        const minutes = Math.floor((Date.now() - readingStartTime) / 60000);
        const el = document.getElementById('readTime');
        if (el) el.textContent = minutes + ' min';
        // Award XP every 2 minutes of reading
        if (minutes > 0 && minutes % 2 === 0) {
            const awarded = parseInt(localStorage.getItem('lastXPAward') || '0');
            if (minutes > awarded) {
                addXP(10);
                localStorage.setItem('lastXPAward', minutes);
            }
        }
    }, 10000);
}

// Show streak badge
function showStreakBadge() {
    const streak = getStreak();
    if (streak > 0) {
        let badge = document.querySelector('.streak-badge');
        if (!badge) {
            badge = document.createElement('div');
            badge.className = 'streak-badge';
            document.body.appendChild(badge);
        }
        badge.innerHTML = `<i class="fas fa-fire"></i> ${streak} day streak`;
    }
}

// Initialize engagement features on load
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        updateStreak();
        startReadingTimer();
        showStreakBadge();
        addXP(20); // XP for opening a book
        // Restore bionic mode preference
        if (localStorage.getItem('bionicMode') === 'true') {
            bionicMode = true;
            document.body.classList.add('bionic-mode');
        }
    }, 1000);
});
