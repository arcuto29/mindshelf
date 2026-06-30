// ========== AUDIOBOOK PLAYER LOGIC ==========
// Uses Web Speech API with robust fixes for common issues:
// 1. Voices not loaded on page load (async loading)
// 2. Chrome bug: speech stops after ~15 seconds
// 3. Need user interaction before audio plays
// 4. Resume after pause not working in some browsers
// 5. VOICE SELECTION - Choose different reader voices
// ==============================================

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
let voicesLoaded = false;
let selectedVoice = null;
let availableVoices = [];
let chunks = [];
let currentChunkIndex = 0;


// ===== VOICE LOADING (Critical fix) =====
function loadVoices() {
    return new Promise((resolve) => {
        let voices = speechSynth.getVoices();
        if (voices.length > 0) {
            voicesLoaded = true;
            availableVoices = voices;
            selectedVoice = getSavedVoice(voices) || pickBestVoice(voices);
            resolve(voices);
            return;
        }
        speechSynth.onvoiceschanged = () => {
            voices = speechSynth.getVoices();
            voicesLoaded = true;
            availableVoices = voices;
            selectedVoice = getSavedVoice(voices) || pickBestVoice(voices);
            resolve(voices);
        };
        setTimeout(() => {
            voices = speechSynth.getVoices();
            voicesLoaded = true;
            availableVoices = voices;
            if (voices.length > 0) {
                selectedVoice = getSavedVoice(voices) || pickBestVoice(voices);
            }
            resolve(voices);
        }, 1000);
    });
}

function getSavedVoice(voices) {
    const savedName = localStorage.getItem('mindshelf_voice');
    if (savedName) {
        const found = voices.find(v => v.name === savedName);
        if (found) return found;
    }
    return null;
}

function pickBestVoice(voices) {
    const priorities = [
        v => v.name.includes('Google') && v.lang.startsWith('en'),
        v => v.name.includes('Microsoft') && v.lang.startsWith('en'),
        v => v.name.includes('Samantha'),
        v => v.name.includes('Daniel'),
        v => v.name.includes('Alex'),
        v => v.lang.startsWith('en-US'),
        v => v.lang.startsWith('en'),
    ];
    for (const test of priorities) {
        const found = voices.find(test);
        if (found) return found;
    }
    return voices[0] || null;
}

// ===== VOICE SELECTOR UI =====
function buildVoiceSelector() {
    const container = document.getElementById('voiceSelectorContainer');
    if (!container) return;

    // Filter to English voices and categorize them
    const englishVoices = availableVoices.filter(v => v.lang.startsWith('en'));
    const otherVoices = availableVoices.filter(v => !v.lang.startsWith('en'));

    // Group voices by type
    const voiceGroups = {
        'Premium': englishVoices.filter(v => v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('Neural')),
        'Standard': englishVoices.filter(v => !v.name.includes('Google') && !v.name.includes('Microsoft') && !v.name.includes('Neural')),
        'Other Languages': otherVoices.slice(0, 10)
    };

    let optionsHTML = '';
    for (const [group, voices] of Object.entries(voiceGroups)) {
        if (voices.length === 0) continue;
        optionsHTML += `<optgroup label="${group}">`;
        voices.forEach(v => {
            const label = `${v.name} (${v.lang})`;
            const selected = selectedVoice && selectedVoice.name === v.name ? 'selected' : '';
            optionsHTML += `<option value="${v.name}" ${selected}>${label}</option>`;
        });
        optionsHTML += `</optgroup>`;
    }

    container.innerHTML = `
        <div class="voice-selector">
            <div class="voice-selector-header" onclick="toggleVoicePanel()">
                <div class="voice-current">
                    <i class="fas fa-microphone-alt"></i>
                    <span id="currentVoiceName">${selectedVoice ? selectedVoice.name : 'Default Voice'}</span>
                </div>
                <i class="fas fa-chevron-down voice-toggle-icon" id="voiceToggleIcon"></i>
            </div>
            <div class="voice-panel" id="voicePanel">
                <div class="voice-search">
                    <i class="fas fa-search"></i>
                    <input type="text" id="voiceSearchInput" placeholder="Search voices..." oninput="filterVoices(this.value)">
                </div>
                <div class="voice-list" id="voiceList">
                    ${buildVoiceList(englishVoices, otherVoices)}
                </div>
                <div class="voice-preview">
                    <button class="preview-btn" onclick="previewVoice()">
                        <i class="fas fa-play"></i> Preview Voice
                    </button>
                </div>
            </div>
        </div>`;
}

function buildVoiceList(englishVoices, otherVoices) {
    let html = '';

    // Premium voices first
    const premium = englishVoices.filter(v => v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('Neural'));
    if (premium.length > 0) {
        html += `<div class="voice-group-label"><i class="fas fa-crown"></i> Premium Voices</div>`;
        premium.forEach(v => {
            html += createVoiceItem(v);
        });
    }

    // Standard English voices
    const standard = englishVoices.filter(v => !v.name.includes('Google') && !v.name.includes('Microsoft') && !v.name.includes('Neural'));
    if (standard.length > 0) {
        html += `<div class="voice-group-label"><i class="fas fa-user"></i> Standard Voices</div>`;
        standard.forEach(v => {
            html += createVoiceItem(v);
        });
    }

    // Other languages
    if (otherVoices.length > 0) {
        html += `<div class="voice-group-label"><i class="fas fa-globe"></i> Other Languages</div>`;
        otherVoices.slice(0, 15).forEach(v => {
            html += createVoiceItem(v);
        });
    }

    return html;
}

function createVoiceItem(voice) {
    const isSelected = selectedVoice && selectedVoice.name === voice.name;
    const genderGuess = guessGender(voice.name);
    const genderIcon = genderGuess === 'female' ? 'fa-venus' : genderGuess === 'male' ? 'fa-mars' : 'fa-user';
    
    return `
        <div class="voice-item ${isSelected ? 'active' : ''}" onclick="selectVoiceByName('${voice.name.replace(/'/g, "\\'")}')">
            <div class="voice-item-info">
                <i class="fas ${genderIcon} voice-gender-icon"></i>
                <div>
                    <span class="voice-item-name">${voice.name}</span>
                    <span class="voice-item-lang">${voice.lang}</span>
                </div>
            </div>
            ${isSelected ? '<i class="fas fa-check voice-check"></i>' : ''}
        </div>`;
}

function guessGender(name) {
    const femaleNames = ['Samantha', 'Victoria', 'Karen', 'Moira', 'Tessa', 'Fiona', 'Veena', 'Zira', 'Hazel', 'Susan', 'Aria', 'Jenny', 'Sara', 'Female'];
    const maleNames = ['Daniel', 'Alex', 'Fred', 'Thomas', 'Oliver', 'David', 'James', 'Mark', 'George', 'Guy', 'Male'];
    
    if (femaleNames.some(n => name.includes(n))) return 'female';
    if (maleNames.some(n => name.includes(n))) return 'male';
    return 'unknown';
}

function toggleVoicePanel() {
    const panel = document.getElementById('voicePanel');
    const icon = document.getElementById('voiceToggleIcon');
    panel.classList.toggle('active');
    icon.classList.toggle('rotated');
}

function filterVoices(query) {
    const items = document.querySelectorAll('.voice-item');
    const q = query.toLowerCase();
    items.forEach(item => {
        const name = item.querySelector('.voice-item-name').textContent.toLowerCase();
        const lang = item.querySelector('.voice-item-lang').textContent.toLowerCase();
        item.style.display = (name.includes(q) || lang.includes(q)) ? 'flex' : 'none';
    });
}

function selectVoiceByName(name) {
    const voice = availableVoices.find(v => v.name === name);
    if (voice) {
        selectedVoice = voice;
        localStorage.setItem('mindshelf_voice', voice.name);
        document.getElementById('currentVoiceName').textContent = voice.name;
        
        // Update active state
        document.querySelectorAll('.voice-item').forEach(el => el.classList.remove('active'));
        event.currentTarget.classList.add('active');
        
        // Rebuild to show check mark
        const englishVoices = availableVoices.filter(v => v.lang.startsWith('en'));
        const otherVoices = availableVoices.filter(v => !v.lang.startsWith('en'));
        document.getElementById('voiceList').innerHTML = buildVoiceList(englishVoices, otherVoices);
        
        // If currently playing, restart with new voice
        if (isPlaying) {
            speechSynth.cancel();
            speakNextChunk();
        }
    }
}

function previewVoice() {
    speechSynth.cancel();
    const utterance = new SpeechSynthesisUtterance("Hello! I'll be reading your audiobook today. Let's begin this journey together.");
    utterance.rate = playbackSpeed;
    utterance.volume = volume;
    if (selectedVoice) utterance.voice = selectedVoice;
    speechSynth.speak(utterance);
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', async () => {
    await loadVoices();

    const params = new URLSearchParams(window.location.search);
    const bookId = parseInt(params.get('id'));
    const chapterIdx = parseInt(params.get('chapter')) || 0;

    if (bookId) {
        currentBook = books.find(b => b.id === bookId);
        if (currentBook) {
            currentChapter = chapterIdx;
            loadAudioBook();
            checkAudioBookmark();
            buildVoiceSelector();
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
    document.title = `${currentBook.title} - Audiobook`;
    document.getElementById('audioBookTitle').textContent = currentBook.title;
    document.getElementById('audioBookAuthor').textContent = currentBook.author;
    document.getElementById('totalChapters').textContent = currentBook.chapters.length;

    const coverEl = document.getElementById('audiobookCover');
    coverEl.innerHTML = `
        <div class="cover-placeholder" style="background:linear-gradient(135deg, ${currentBook.color}, ${currentBook.color}dd)">
            <i class="fas fa-headphones"></i>
        </div>`;

    const totalWords = currentBook.chapters.reduce((sum, ch) => sum + ch.content.split(' ').length, 0);
    const totalMinutes = Math.round(totalWords / 150);
    document.getElementById('totalDuration').textContent = formatTime(totalMinutes * 60);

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
    stopSpeech();
    currentChapter = idx;
    chapterElapsed = 0;
    currentChunkIndex = 0;
    updateNowPlaying();
    loadChapterList();
}

function updateNowPlaying() {
    const chapter = currentBook.chapters[currentChapter];
    document.getElementById('nowPlayingChapter').textContent = chapter.title;
    const words = chapter.content.split(' ').length;
    const duration = Math.round(words / 150);
    document.getElementById('chapterDuration').textContent = formatTime(duration * 60);
    document.getElementById('currentTime').textContent = formatTime(chapterElapsed);
}

// ===== TEXT CHUNKING (Critical fix for Chrome) =====
function splitIntoChunks(text, maxLength = 200) {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const result = [];
    let current = '';

    for (const sentence of sentences) {
        if ((current + sentence).length > maxLength && current.length > 0) {
            result.push(current.trim());
            current = sentence;
        } else {
            current += sentence;
        }
    }
    if (current.trim().length > 0) {
        result.push(current.trim());
    }
    return result;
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
    speechSynth.cancel();

    const chapter = currentBook.chapters[currentChapter];
    chunks = splitIntoChunks(chapter.content, 180);
    currentChunkIndex = 0;

    isPlaying = true;
    document.getElementById('playPauseBtn').innerHTML = '<i class="fas fa-pause"></i>';
    chapterStartTime = Date.now() - (chapterElapsed * 1000);
    startProgressTracking();
    speakNextChunk();
}

function speakNextChunk() {
    if (!isPlaying || currentChunkIndex >= chunks.length) {
        if (isPlaying && currentChunkIndex >= chunks.length) {
            if (currentChapter < currentBook.chapters.length - 1) {
                currentChapter++;
                chapterElapsed = 0;
                currentChunkIndex = 0;
                loadChapterList();
                updateNowPlaying();
                startSpeech();
            } else {
                stopSpeech();
            }
        }
        return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[currentChunkIndex]);
    utterance.rate = playbackSpeed;
    utterance.volume = volume;
    utterance.pitch = 1;

    if (selectedVoice) {
        utterance.voice = selectedVoice;
    }

    utterance.onend = () => {
        currentChunkIndex++;
        if (isPlaying) {
            speakNextChunk();
        }
    };

    utterance.onerror = (e) => {
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        console.warn('Speech error:', e.error);
        currentChunkIndex++;
        if (isPlaying) {
            setTimeout(() => speakNextChunk(), 100);
        }
    };

    currentUtterance = utterance;
    speechSynth.speak(utterance);
}

function pauseSpeech() {
    isPlaying = false;
    speechSynth.cancel();
    document.getElementById('playPauseBtn').innerHTML = '<i class="fas fa-play"></i>';
    stopProgressTracking();
    chapterElapsed = (Date.now() - chapterStartTime) / 1000;
}

function stopSpeech() {
    isPlaying = false;
    speechSynth.cancel();
    document.getElementById('playPauseBtn').innerHTML = '<i class="fas fa-play"></i>';
    stopProgressTracking();
}

function skipForward() {
    currentChunkIndex = Math.min(currentChunkIndex + 3, chunks.length - 1);
    chapterElapsed = Math.min(chapterElapsed + 15, getChapterDuration());
    if (isPlaying) {
        speechSynth.cancel();
        speakNextChunk();
    }
    updateProgressBar();
    document.getElementById('currentTime').textContent = formatTime(Math.floor(chapterElapsed));
}

function skipBackward() {
    currentChunkIndex = Math.max(0, currentChunkIndex - 3);
    chapterElapsed = Math.max(0, chapterElapsed - 15);
    chapterStartTime = Date.now() - (chapterElapsed * 1000);
    if (isPlaying) {
        speechSynth.cancel();
        speakNextChunk();
    }
    updateProgressBar();
    document.getElementById('currentTime').textContent = formatTime(Math.floor(chapterElapsed));
}

function changeSpeed() {
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const idx = speeds.indexOf(playbackSpeed);
    playbackSpeed = speeds[(idx + 1) % speeds.length];
    document.getElementById('speedDisplay').textContent = playbackSpeed + 'x';
    if (isPlaying) {
        speechSynth.cancel();
        speakNextChunk();
    }
}

function changeVolume(val) {
    volume = val / 100;
    const icon = document.getElementById('volumeIcon');
    if (volume === 0) icon.className = 'fas fa-volume-mute';
    else if (volume < 0.5) icon.className = 'fas fa-volume-down';
    else icon.className = 'fas fa-volume-up';
}

// ===== PROGRESS TRACKING =====
function startProgressTracking() {
    stopProgressTracking();
    progressInterval = setInterval(() => {
        if (isPlaying) {
            chapterElapsed = (Date.now() - chapterStartTime) / 1000;
            updateProgressBar();
            document.getElementById('currentTime').textContent = formatTime(Math.floor(chapterElapsed));
        }
    }, 500);
}

function stopProgressTracking() {
    if (progressInterval) { clearInterval(progressInterval); progressInterval = null; }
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
    return (words / 150) * 60;
}

function seekAudio(event) {
    const bar = document.getElementById('audioProgressBar');
    const rect = bar.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    chapterElapsed = percent * getChapterDuration();
    chapterStartTime = Date.now() - (chapterElapsed * 1000);
    currentChunkIndex = Math.floor(percent * chunks.length);
    updateProgressBar();
    document.getElementById('currentTime').textContent = formatTime(Math.floor(chapterElapsed));
    if (isPlaying) {
        speechSynth.cancel();
        speakNextChunk();
    }
}

// ===== SLEEP TIMER =====
function toggleSleepTimer() {
    document.getElementById('sleepTimerModal').classList.toggle('active');
}

function setSleepTimer(minutes) {
    if (sleepTimerId) { clearInterval(sleepTimerId); sleepTimerId = null; }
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
            clearInterval(sleepTimerId); sleepTimerId = null;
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
    if (idx > -1) { bookmarks.splice(idx, 1); btn.classList.remove('active'); }
    else { bookmarks.push(currentBook.id); btn.classList.add('active'); }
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

// Chrome workaround: keep speech alive
setInterval(() => {
    if (isPlaying && speechSynth.speaking) {
        speechSynth.resume();
    }
}, 5000);

// Cleanup
window.addEventListener('beforeunload', () => { speechSynth.cancel(); });
