// ========== PERSONAL BOOK UPLOAD SYSTEM ==========
// Stores books in IndexedDB (browser storage)
// Supports PDF, EPUB, TXT files
// ================================================

let db = null;
const DB_NAME = 'MindShelfBooks';
const DB_VERSION = 1;
const STORE_NAME = 'books';


// Initialize IndexedDB
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        request.onupgradeneeded = (e) => {
            const database = e.target.result;
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                database.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
    });
}

// Get all books from DB
function getAllBooks() {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Save book to DB
function saveBook(bookData) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(bookData);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Delete book from DB
function deleteBook(id) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}


// ===== FILE UPLOAD HANDLING =====
document.addEventListener('DOMContentLoaded', async () => {
    await initDB();
    renderBooks();
    setupUploadZone();
    updateStorageInfo();
});

function setupUploadZone() {
    const zone = document.getElementById('uploadZone');
    const input = document.getElementById('fileInput');

    zone.addEventListener('click', () => input.click());

    zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('dragover');
    });

    zone.addEventListener('dragleave', () => {
        zone.classList.remove('dragover');
    });

    zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    });

    input.addEventListener('change', (e) => {
        handleFiles(e.target.files);
        input.value = '';
    });
}

async function handleFiles(files) {
    for (const file of files) {
        const ext = file.name.split('.').pop().toLowerCase();
        if (!['pdf', 'epub', 'txt'].includes(ext)) {
            showToast(`Skipped ${file.name} - unsupported format`);
            continue;
        }

        const arrayBuffer = await file.arrayBuffer();
        const bookData = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2,9),
            name: file.name.replace(/\.[^/.]+$/, ''),
            fileName: file.name,
            type: ext,
            size: file.size,
            data: arrayBuffer,
            dateAdded: new Date().toISOString(),
            lastOpened: null,
            color: getRandomColor()
        };

        await saveBook(bookData);
        showToast(`"${bookData.name}" uploaded successfully!`);
    }

    renderBooks();
    updateStorageInfo();
}


// ===== RENDER BOOKS =====
async function renderBooks() {
    const books = await getAllBooks();
    const grid = document.getElementById('myBooksGrid');
    const empty = document.getElementById('emptyState');
    const countEl = document.getElementById('bookCount');

    countEl.textContent = books.length;

    if (books.length === 0) {
        grid.style.display = 'none';
        empty.style.display = 'block';
        return;
    }

    grid.style.display = 'grid';
    empty.style.display = 'none';

    // Sort by date added (newest first)
    books.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));

    grid.innerHTML = books.map(book => {
        const icon = book.type === 'pdf' ? 'fa-file-pdf' :
                     book.type === 'epub' ? 'fa-book' : 'fa-file-alt';
        const sizeStr = formatFileSize(book.size);
        return `
            <div class="uploaded-book-card">
                <div class="book-card-cover" style="background:linear-gradient(135deg,${book.color},${book.color}cc)">
                    <i class="fas ${icon}"></i>
                    <span class="file-type">${book.type.toUpperCase()}</span>
                </div>
                <div class="book-card-info">
                    <h4 title="${book.name}">${book.name}</h4>
                    <p class="book-size">${sizeStr} • ${book.type.toUpperCase()}</p>
                    <div class="book-card-actions">
                        <button class="btn-open" onclick="openBook('${book.id}')">
                            <i class="fas fa-book-open"></i> Read
                        </button>
                        <button class="btn-delete" onclick="removeBook('${book.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>`;
    }).join('');
}

// ===== OPEN BOOK =====
async function openBook(id) {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => {
        const book = request.result;
        if (!book) return;

        const modal = document.getElementById('readerModal');
        const content = document.getElementById('readerModalContent');
        const title = document.getElementById('readerModalTitle');

        title.textContent = book.name;
        modal.classList.add('active');

        if (book.type === 'pdf') {
            // PDF - create blob URL and use iframe
            const blob = new Blob([book.data], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            content.innerHTML = `<iframe src="${url}#toolbar=1&navpanes=1"></iframe>`;
        } else if (book.type === 'txt') {
            // TXT - decode and show as text
            const decoder = new TextDecoder('utf-8');
            const text = decoder.decode(book.data);
            content.innerHTML = `<div class="text-reader">${escapeHtml(text)}</div>`;
        } else if (book.type === 'epub') {
            // EPUB - simplified display
            content.innerHTML = `
                <div class="text-reader" style="text-align:center;padding-top:60px;">
                    <i class="fas fa-book" style="font-size:4rem;color:#6c5ce7;margin-bottom:20px;display:block;"></i>
                    <h2>${book.name}</h2>
                    <p style="color:rgba(255,255,255,0.5);margin:20px 0;">
                        EPUB file stored successfully (${formatFileSize(book.size)})
                    </p>
                    <p style="color:rgba(255,255,255,0.4);font-size:0.9rem;">
                        For the best EPUB reading experience, we recommend opening in:<br><br>
                        <a href="https://www.fbreader.org/" target="_blank" style="color:#6c5ce7;">FBReader</a> •
                        <a href="https://calibre-ebook.com/" target="_blank" style="color:#6c5ce7;">Calibre</a> •
                        <a href="https://thorium.edrlab.org/" target="_blank" style="color:#6c5ce7;">Thorium Reader</a>
                    </p>
                    <button onclick="downloadBook('${book.id}')" style="margin-top:20px;padding:12px 24px;border-radius:50px;background:#6c5ce7;color:white;border:none;cursor:pointer;font-size:0.9rem;">
                        <i class="fas fa-download"></i> Download to read in EPUB reader
                    </button>
                </div>`;
        }

        // Update last opened
        book.lastOpened = new Date().toISOString();
        saveBook(book);
    };
}


// ===== CLOSE READER =====
function closeReaderModal() {
    const modal = document.getElementById('readerModal');
    const content = document.getElementById('readerModalContent');
    // Revoke any blob URLs
    const iframe = content.querySelector('iframe');
    if (iframe && iframe.src.startsWith('blob:')) {
        URL.revokeObjectURL(iframe.src);
    }
    content.innerHTML = '';
    modal.classList.remove('active');
}

function toggleFullscreen() {
    const modal = document.getElementById('readerModal');
    if (!document.fullscreenElement) {
        modal.requestFullscreen();
    } else {
        document.exitFullscreen();
    }
}

// ===== DELETE BOOK =====
async function removeBook(id) {
    if (!confirm('Delete this book? This cannot be undone.')) return;
    await deleteBook(id);
    showToast('Book deleted');
    renderBooks();
    updateStorageInfo();
}

// ===== CLEAR ALL =====
async function clearAllBooks() {
    const books = await getAllBooks();
    if (books.length === 0) return;
    if (!confirm(`Delete all ${books.length} books? This cannot be undone.`)) return;

    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();

    tx.oncomplete = () => {
        showToast('All books cleared');
        renderBooks();
        updateStorageInfo();
    };
}

// ===== EXPORT/DOWNLOAD =====
async function downloadBook(id) {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => {
        const book = request.result;
        if (!book) return;
        const blob = new Blob([book.data]);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = book.fileName;
        a.click();
        URL.revokeObjectURL(url);
    };
}

async function exportAllBooks() {
    const books = await getAllBooks();
    if (books.length === 0) {
        showToast('No books to export');
        return;
    }
    for (const book of books) {
        const blob = new Blob([book.data]);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = book.fileName;
        a.click();
        URL.revokeObjectURL(url);
        await new Promise(r => setTimeout(r, 500));
    }
    showToast(`Exported ${books.length} books`);
}

// ===== UTILITIES =====
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function getRandomColor() {
    const colors = ['#6c5ce7','#00b894','#e17055','#0984e3','#fdcb6e',
                    '#e84393','#00cec9','#a29bfe','#2d3436','#d63031'];
    return colors[Math.floor(Math.random() * colors.length)];
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function updateStorageInfo() {
    const books = await getAllBooks();
    const totalSize = books.reduce((sum, b) => sum + b.size, 0);
    document.getElementById('storageUsed').textContent = formatFileSize(totalSize);
}

function showToast(msg) {
    const toast = document.getElementById('uploadToast');
    const msgEl = document.getElementById('uploadToastMsg');
    msgEl.textContent = msg;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3000);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeReaderModal();
});



// ===== INDEXEDDB SETUP =====
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => { db = request.result; resolve(db); };
        request.onupgradeneeded = (e) => {
            const database = e.target.result;
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                database.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
    });
}

function getAllBooks() {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function saveBook(bookData) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(bookData);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

function deleteBook(id) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
    await initDB();
    renderBooks();
    setupUploadZone();
    updateStorageInfo();
});

function setupUploadZone() {
    const zone = document.getElementById('uploadZone');
    const input = document.getElementById('fileInput');
    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('dragover'); handleFiles(e.dataTransfer.files); });
    input.addEventListener('change', (e) => { handleFiles(e.target.files); input.value = ''; });
}



async function handleFiles(files) {
    for (const file of files) {
        const ext = file.name.split('.').pop().toLowerCase();
        if (!['pdf', 'epub', 'txt'].includes(ext)) { showToast(`Skipped ${file.name} - unsupported format`); continue; }
        const arrayBuffer = await file.arrayBuffer();
        const bookData = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2,9),
            name: file.name.replace(/\.[^/.]+$/, ''),
            fileName: file.name,
            type: ext,
            size: file.size,
            data: arrayBuffer,
            dateAdded: new Date().toISOString(),
            color: ['#6c5ce7','#00b894','#e17055','#0984e3','#fdcb6e','#e84393','#00cec9','#a29bfe'][Math.floor(Math.random()*8)]
        };
        await saveBook(bookData);
        showToast(`"${bookData.name}" uploaded!`);
    }
    renderBooks();
    updateStorageInfo();
}

async function renderBooks() {
    const books = await getAllBooks();
    const grid = document.getElementById('myBooksGrid');
    const empty = document.getElementById('emptyState');
    document.getElementById('bookCount').textContent = books.length;
    if (books.length === 0) { grid.style.display = 'none'; empty.style.display = 'block'; return; }
    grid.style.display = 'grid'; empty.style.display = 'none';
    books.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
    grid.innerHTML = books.map(book => {
        const icon = book.type === 'pdf' ? 'fa-file-pdf' : book.type === 'epub' ? 'fa-book' : 'fa-file-alt';
        return `<div class="uploaded-book-card">
            <div class="book-card-cover" style="background:linear-gradient(135deg,${book.color},${book.color}cc)">
                <i class="fas ${icon}"></i><span class="file-type">${book.type.toUpperCase()}</span>
            </div>
            <div class="book-card-info">
                <h4 title="${book.name}">${book.name}</h4>
                <p class="book-size">${formatSize(book.size)} • ${book.type.toUpperCase()}</p>
                <div class="book-card-actions">
                    <button class="btn-open" onclick="openBook('${book.id}')"><i class="fas fa-book-open"></i> Read</button>
                    <button class="btn-delete" onclick="removeBook('${book.id}')"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>`;
    }).join('');
}



async function openBook(id) {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);
    request.onsuccess = () => {
        const book = request.result;
        if (!book) return;
        const modal = document.getElementById('readerModal');
        const content = document.getElementById('readerModalContent');
        document.getElementById('readerModalTitle').textContent = book.name;
        modal.classList.add('active');
        if (book.type === 'pdf') {
            const blob = new Blob([book.data], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            content.innerHTML = `<iframe src="${url}#toolbar=1&navpanes=1" style="width:100%;height:100%;border:none;"></iframe>`;
        } else if (book.type === 'txt') {
            const text = new TextDecoder('utf-8').decode(book.data);
            content.innerHTML = `<div class="text-reader">${escapeHtml(text)}</div>`;
        } else if (book.type === 'epub') {
            content.innerHTML = `<div class="text-reader" style="text-align:center;padding-top:60px;">
                <i class="fas fa-book" style="font-size:4rem;color:#6c5ce7;margin-bottom:20px;display:block;"></i>
                <h2>${book.name}</h2>
                <p style="color:rgba(255,255,255,0.5);margin:20px 0;">EPUB stored (${formatSize(book.size)}). Download to read in an EPUB reader.</p>
                <button onclick="downloadBook('${book.id}')" style="padding:12px 24px;border-radius:50px;background:#6c5ce7;color:white;border:none;cursor:pointer;">
                    <i class="fas fa-download"></i> Download EPUB
                </button>
            </div>`;
        }
    };
}

function closeReaderModal() {
    const modal = document.getElementById('readerModal');
    const content = document.getElementById('readerModalContent');
    const iframe = content.querySelector('iframe');
    if (iframe && iframe.src.startsWith('blob:')) URL.revokeObjectURL(iframe.src);
    content.innerHTML = '';
    modal.classList.remove('active');
}

function toggleFullscreen() {
    if (!document.fullscreenElement) document.getElementById('readerModal').requestFullscreen();
    else document.exitFullscreen();
}

async function removeBook(id) {
    if (!confirm('Delete this book?')) return;
    await deleteBook(id);
    showToast('Book deleted');
    renderBooks(); updateStorageInfo();
}

async function clearAllBooks() {
    const books = await getAllBooks();
    if (!books.length || !confirm(`Delete all ${books.length} books?`)) return;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => { showToast('All books cleared'); renderBooks(); updateStorageInfo(); };
}

async function downloadBook(id) {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => {
        const book = request.result; if (!book) return;
        const blob = new Blob([book.data]);
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = book.fileName; a.click();
    };
}

async function exportAllBooks() {
    const books = await getAllBooks();
    if (!books.length) { showToast('No books to export'); return; }
    for (const book of books) {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([book.data])); a.download = book.fileName; a.click();
        await new Promise(r => setTimeout(r, 500));
    }
    showToast(`Exported ${books.length} books`);
}

// Utilities
function formatSize(bytes) { return bytes < 1024*1024 ? (bytes/1024).toFixed(1)+' KB' : (bytes/(1024*1024)).toFixed(1)+' MB'; }
function escapeHtml(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
async function updateStorageInfo() { const b = await getAllBooks(); document.getElementById('storageUsed').textContent = formatSize(b.reduce((s,x)=>s+x.size,0)); }
function showToast(msg) { const t = document.getElementById('uploadToast'); document.getElementById('uploadToastMsg').textContent = msg; t.classList.add('active'); setTimeout(()=>t.classList.remove('active'),3000); }
document.addEventListener('keydown', (e) => { if (e.key==='Escape') closeReaderModal(); });
