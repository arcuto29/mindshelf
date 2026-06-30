// ========== AUDIOBOOK PLAYER LOGIC ==========
// Simulated audio player (uses Web Speech API for text-to-speech)
let currentBook = null;
let currentChapter = 0;
let isPlaying = false;
let playbackSpeed = 1;
let volume = 0.8;
let speechSynth = window.speechSynthesis;
let currentUtterance = null;
let sleepTimerId = null;
let sleepTimeRemaining = 0;
let progressInterval = null;
let chapterStartTime = 0;
let chapterElapsed = 0;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const bookId = parseInt(params.get('id'));
    const chapterIdx = parseInt(params.get('chapter')) || 0;

    if (bookId) {
        currentBook = books.find(b => b.id === bookId);
        if (currentBook) {
            currentChapter = chapterIdx;
            loadAudioBook();
            checkAudioBookmark();
        }
    }

    if (!currentBook) {
        document.querySelector('.audiobook-main').innerHTML = `
            <div style="text-align:center;padding:100px 20px;color:white;">
                <h2>Book not found</h2>
                <p>Please select a book from the library.</p>
                <a href="../index.html" style="color:#a29bfe;">Go to Library</a>
            </div>`;
    }
});

function loadAudioBook() {
    document.title = `${currentBook.title} - Audiobook - MindShelf`;
    document.getElementById('audioBookTitle').textContent = currentBook.title;
    document.getElementById('audioBookAuthor').textContent = currentBook.author;
    document.getElementById('totalChapters').textContent = currentBook.chapters.length;

    // Set cover
    const coverEl = document.getElementById('audiobookCover');
    coverEl.innerHTML = `
        <div class="cover-placeholder" style="background:linear-gradient(135deg, ${currentBook.color}, ${currentBook.color}dd)">
            <i class="fas fa-headphones"></i>
        </div>`;

    // Estimate total duration (based on word count)
    const totalWords = currentBook.chapters.reduce((sum, ch) => sum + ch.content.split(' ').length, 0);
    const totalMinutes = Math.round(totalWords / 150); // ~150 words per minute speaking rate
    document.getElementById('totalDuration').textContent = formatTime(totalMinutes * 60);

    // Build chapter list
    loadChapterList();
    updateNowPlaying();
}


function loadChapterList() {
    const list = document.getElementById('audioChapterList');
    list.innerHTML = currentBook.chapters.map((ch, idx) => {
        const words = ch.content.split(' ').length;
        const duration = Math.round(words / 150);
        return `
            <div class="chapter-item ${idx === currentChapter ? 'active' : ''}" onclick="selectChapter(${idx})">
                <span class="chapter-name">${ch.title}</span>
                <span class="chapter-duration">${duration}:00</span>
            </div>`;
    }).join('');
}

function selectChapter(idx) {
    if (isPlaying) {
        stopSpeech();
    }
    currentChapter = idx;
    chapterElapsed = 0;
    updateNowPlaying();
    loadChapterList();
    if (isPlaying) {
        startSpeech();
    }
}

function updateNowPlaying() {
    const chapter = currentBook.chapters[currentChapter];
    document.getElementById('nowPlayingChapter').textContent = chapter.title;
    const words = chapter.content.split(' ').length;
    const duration = Math.round(words / 150);
    document.getElementById('chapterDuration').textContent = formatTime(duration * 60);
    document.getElementById('currentTime').textContent = formatTime(chapterElapsed);
}

// ===== PLAYBACK CONTROLS =====
function togglePlay() {
    if (isPlaying) {
        pauseSpeech();
    } else {
        startSpeech();
    }
}

function startSpeech() {
    if (!currentBook) return;

    // Cancel any existing speech
    speechSynth.cancel();

    const chapter = currentBook.chapters[currentChapter];
    currentUtterance = new SpeechSynthesisUtterance(chapter.content);
    currentUtterance.rate = playbackSpeed;
    currentUtterance.volume = volume;
    currentUtterance.pitch = 1;

    // Try to get a good voice
    const voices = speechSynth.getVoices();
    const preferredVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel'));
    if (preferredVoice) {
        currentUtterance.voice = preferredVoice;
    }

    currentUtterance.onend = () => {
        if (currentChapter < currentBook.chapters.length - 1) {
            currentChapter++;
            chapterElapsed = 0;
            loadChapterList();
            updateNowPlaying();
            startSpeech();
        } else {
            pauseSpeech();
        }
    };

    speechSynth.speak(currentUtterance);
    isPlaying = true;
    document.getElementById('playPauseBtn').innerHTML = '<i class="fas fa-pause"></i>';
    chapterStartTime = Date.now() - (chapterElapsed * 1000);
    startProgressTracking();
}

function pauseSpeech() {
    speechSynth.pause();
    isPlaying = false;
    document.getElementById('playPauseBtn').innerHTML = '<i class="fas fa-play"></i>';
    stopProgressTracking();
}

function stopSpeech() {
    speechSynth.cancel();
    isPlaying = false;
    document.getElementById('playPauseBtn').innerHTML = '<i class="fas fa-play"></i>';
    stopProgressTracking();
}

function skipForward() {
    chapterElapsed = Math.min(chapterElapsed + 15, getChapterDuration());
    if (isPlaying) {
        stopSpeech();
        startSpeech();
    }
    updateProgressBar();
    updateNowPlaying();
}

function skipBackward() {
    chapterElapsed = Math.max(0, chapterElapsed - 15);
    if (isPlaying) {
        stopSpeech();
        startSpeech();
    }
    updateProgressBar();
    updateNowPlaying();
}

function changeSpeed() {
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const currentIdx = speeds.indexOf(playbackSpeed);
    playbackSpeed = speeds[(currentIdx + 1) % speeds.length];
    document.getElementById('speedDisplay').textContent = playbackSpeed + 'x';

    if (isPlaying && currentUtterance) {
        stopSpeech();
        startSpeech();
    }
}

function changeVolume(val) {
    volume = val / 100;
    const icon = document.getElementById('volumeIcon');
    if (volume === 0) icon.className = 'fas fa-volume-mute';
    else if (volume < 0.5) icon.className = 'fas fa-volume-down';
    else icon.className = 'fas fa-volume-up';

    if (currentUtterance) {
        currentUtterance.volume = volume;
    }
}


// ===== PROGRESS TRACKING =====
function startProgressTracking() {
    stopProgressTracking();
    progressInterval = setInterval(() => {
        chapterElapsed = (Date.now() - chapterStartTime) / 1000;
        updateProgressBar();
        document.getElementById('currentTime').textContent = formatTime(Math.floor(chapterElapsed));
    }, 500);
}

function stopProgressTracking() {
    if (progressInterval) {
        clearInterval(progressInterval);
        progressInterval = null;
    }
}

function updateProgressBar() {
    const duration = getChapterDuration();
    const progress = Math.min(100, (chapterElapsed / duration) * 100);
    document.getElementById('audioProgressPlayed').style.width = progress + '%';
    document.getElementById('audioProgressHandle').style.left = progress + '%';
}

function getChapterDuration() {
    if (!currentBook) return 60;
    const words = currentBook.chapters[currentChapter].content.split(' ').length;
    return (words / 150) * 60; // seconds
}

function seekAudio(event) {
    const bar = document.getElementById('audioProgressBar');
    const rect = bar.getBoundingClientRect();
    const percent = (event.clientX - rect.left) / rect.width;
    const duration = getChapterDuration();
    chapterElapsed = percent * duration;
    chapterStartTime = Date.now() - (chapterElapsed * 1000);
    updateProgressBar();
    document.getElementById('currentTime').textContent = formatTime(Math.floor(chapterElapsed));

    if (isPlaying) {
        stopSpeech();
        startSpeech();
    }
}

// ===== SLEEP TIMER =====
function toggleSleepTimer() {
    const modal = document.getElementById('sleepTimerModal');
    modal.classList.toggle('active');
}

function setSleepTimer(minutes) {
    if (sleepTimerId) {
        clearInterval(sleepTimerId);
        sleepTimerId = null;
    }

    if (minutes === 0) {
        document.getElementById('timerActive').style.display = 'none';
        document.getElementById('sleepTimerModal').classList.remove('active');
        return;
    }

    sleepTimeRemaining = minutes * 60;
    document.getElementById('timerActive').style.display = 'block';

    sleepTimerId = setInterval(() => {
        sleepTimeRemaining--;
        document.getElementById('timerCountdown').textContent = formatTime(sleepTimeRemaining);

        if (sleepTimeRemaining <= 0) {
            clearInterval(sleepTimerId);
            sleepTimerId = null;
            pauseSpeech();
            document.getElementById('timerActive').style.display = 'none';
        }
    }, 1000);

    document.getElementById('sleepTimerModal').classList.remove('active');
}

// ===== BOOKMARK =====
function toggleAudioBookmark() {
    if (!currentBook) return;
    let bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
    const idx = bookmarks.indexOf(currentBook.id);
    const btn = document.getElementById('bookmarkAudioBtn');

    if (idx > -1) {
        bookmarks.splice(idx, 1);
        btn.classList.remove('active');
    } else {
        bookmarks.push(currentBook.id);
        btn.classList.add('active');
    }
    localStorage.setItem('bookmarks', JSON.stringify(bookmarks));
}

function checkAudioBookmark() {
    if (!currentBook) return;
    const bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
    if (bookmarks.includes(currentBook.id)) {
        document.getElementById('bookmarkAudioBtn').classList.add('active');
    }
}

// ===== HELPERS =====
function formatTime(seconds) {
    seconds = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Load voices (needed for some browsers)
if (speechSynth.onvoiceschanged !== undefined) {
    speechSynth.onvoiceschanged = () => {};
}

// Cleanup on page leave
window.addEventListener('beforeunload', () => {
    speechSynth.cancel();
});
