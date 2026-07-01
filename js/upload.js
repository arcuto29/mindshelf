// ========== PERSONAL BOOK UPLOAD SYSTEM ==========
// Stores books in IndexedDB (browser storage)
// Supports PDF, EPUB, TXT files
// FEATURES: Duplicate prevention, private storage
// ================================================

let db = null;
const DB_NAME = 'MindShelfBooks';
const DB_VERSION = 2;
const STORE_NAME = 'books';

// Initialize IndexedDB
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => { db = request.result; resolve(db); };
        request.onupgradeneeded = (e) => {
            const database = e.target.result;
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
                store.createIndex('fileName', 'fileName', { unique: false });
                store.createIndex('fileHash', 'fileHash', { unique: false });
            } else {
                const store = e.target.transaction.objectStore(STORE_NAME);
                if (!store.indexNames.contains('fileName')) {
                    store.createIndex('fileName', 'fileName', { unique: false });
                }
                if (!store.indexNames.contains('fileHash')) {
                    store.createIndex('fileHash', 'fileHash', { unique: false });
                }
            }
        };
    });
}

// Generate a hash for file content to detect duplicates
async function generateFileHash(arrayBuffer) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Check if a book already exists (by filename or content hash)
async function isDuplicate(fileName, fileHash) {
    const allBooks = await getAllBooks();
    return allBooks.some(book => 
        book.fileName === fileName || book.fileHash === fileHash
    );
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

    // Auto-open book if URL has ?open= parameter
    const params = new URLSearchParams(window.location.search);
    const openId = params.get('open');
    if (openId) {
        setTimeout(() => openBook(openId), 500);
    }
});

function setupUploadZone() {
    const zone = document.getElementById('uploadZone');
    const input = document.getElementById('fileInput');
    const folderInput = document.getElementById('folderInput');
    
    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', (e) => { 
        e.preventDefault(); 
        zone.classList.remove('dragover');
        // Handle folder drops via DataTransferItem API
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            handleDropItems(e.dataTransfer.items);
        } else {
            handleFiles(e.dataTransfer.files);
        }
    });
    input.addEventListener('change', (e) => { handleFiles(e.target.files); input.value = ''; });
    // Folder input handler
    if (folderInput) {
        folderInput.addEventListener('change', (e) => { handleFiles(e.target.files); folderInput.value = ''; });
    }
}

// Handle drag-and-drop items (supports folders)
async function handleDropItems(items) {
    const entries = [];
    for (let i = 0; i < items.length; i++) {
        const entry = items[i].webkitGetAsEntry ? items[i].webkitGetAsEntry() : null;
        if (entry) {
            entries.push(entry);
        }
    }
    if (entries.length > 0) {
        showToast('Scanning folder for books...', 'info');
        const allFiles = await readAllEntries(entries);
        await handleFiles(allFiles);
    } else {
        // Fallback: treat as regular files
        const files = [];
        for (let i = 0; i < items.length; i++) {
            const file = items[i].getAsFile();
            if (file) files.push(file);
        }
        await handleFiles(files);
    }
}

// Recursively read all files from folder entries
async function readAllEntries(entries) {
    const files = [];
    for (const entry of entries) {
        if (entry.isFile) {
            const file = await new Promise((resolve, reject) => {
                entry.file(resolve, reject);
            });
            files.push(file);
        } else if (entry.isDirectory) {
            const dirReader = entry.createReader();
            const childEntries = await new Promise((resolve) => {
                const results = [];
                const readBatch = () => {
                    dirReader.readEntries((batch) => {
                        if (batch.length === 0) { resolve(results); return; }
                        results.push(...batch);
                        readBatch(); // Keep reading until empty (Chrome reads in batches of 100)
                    });
                };
                readBatch();
            });
            const childFiles = await readAllEntries(childEntries);
            files.push(...childFiles);
        }
    }
    return files;
}

async function handleFiles(files) {
    let duplicateCount = 0;
    let uploadedCount = 0;

    for (const file of files) {
        const ext = file.name.split('.').pop().toLowerCase();
        if (!['pdf', 'epub', 'txt'].includes(ext)) { 
            showToast(`Skipped ${file.name} - unsupported format`, 'warning'); 
            continue; 
        }

        const arrayBuffer = await file.arrayBuffer();
        const fileHash = await generateFileHash(arrayBuffer);

        // Check for duplicates
        const duplicate = await isDuplicate(file.name, fileHash);
        if (duplicate) {
            duplicateCount++;
            continue;
        }

        const bookData = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            name: file.name.replace(/\.[^/.]+$/, ''),
            fileName: file.name,
            fileHash: fileHash,
            type: ext,
            size: file.size,
            data: arrayBuffer,
            dateAdded: new Date().toISOString(),
            lastOpened: null,
            color: getRandomColor()
        };

        await saveBook(bookData);
        uploadedCount++;
    }

    // Show appropriate toast message
    if (duplicateCount > 0 && uploadedCount === 0) {
        showToast(`${duplicateCount} duplicate${duplicateCount > 1 ? 's' : ''} skipped - already in library`, 'info');
    } else if (duplicateCount > 0 && uploadedCount > 0) {
        showToast(`${uploadedCount} uploaded, ${duplicateCount} duplicate${duplicateCount > 1 ? 's' : ''} skipped`, 'info');
    } else if (uploadedCount > 0) {
        showToast(`${uploadedCount} book${uploadedCount > 1 ? 's' : ''} uploaded successfully!`, 'success');
    }

    renderBooks();
    updateStorageInfo();
}

// ===== RENDER BOOKS =====
async function renderBooks() {
    const books = await getAllBooks();
    const grid = document.getElementById('myBooksGrid');
    const empty = document.getElementById('emptyState');
    document.getElementById('bookCount').textContent = books.length;

    if (books.length === 0) { 
        grid.style.display = 'none'; 
        empty.style.display = 'block'; 
        return; 
    }

    grid.style.display = 'grid'; 
    empty.style.display = 'none';
    books.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));

    grid.innerHTML = books.map(book => {
        const icon = book.type === 'pdf' ? 'fa-file-pdf' : book.type === 'epub' ? 'fa-book' : 'fa-file-alt';
        return `<div class="uploaded-book-card">
            <div class="book-card-cover" style="background:linear-gradient(135deg,${book.color},${book.color}cc)">
                <i class="fas ${icon}"></i>
                <span class="file-type">${book.type.toUpperCase()}</span>
            </div>
            <div class="book-card-info">
                <h4 title="${book.name}">${book.name}</h4>
                <p class="book-size">${formatSize(book.size)} &bull; ${book.type.toUpperCase()}</p>
                <div class="book-card-actions">
                    <button class="btn-open" onclick="openBook('${book.id}')"><i class="fas fa-book-open"></i> Read</button>
                    <button class="btn-delete" onclick="removeBook('${book.id}')"><i class="fas fa-trash"></i></button>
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

        // Update last opened
        book.lastOpened = new Date().toISOString();
        saveBook(book);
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
    if (!confirm('Delete this book? This cannot be undone.')) return;
    await deleteBook(id);
    showToast('Book deleted', 'success');
    renderBooks();
    updateStorageInfo();
}

async function clearAllBooks() {
    const books = await getAllBooks();
    if (!books.length || !confirm(`Delete all ${books.length} books? This cannot be undone.`)) return;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => { 
        showToast('All books cleared', 'success'); 
        renderBooks(); 
        updateStorageInfo(); 
    };
}

async function downloadBook(id) {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => {
        const book = request.result;
        if (!book) return;
        const blob = new Blob([book.data]);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = book.fileName;
        a.click();
    };
}

async function exportAllBooks() {
    const books = await getAllBooks();
    if (!books.length) { showToast('No books to export', 'info'); return; }
    for (const book of books) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([book.data]));
        a.download = book.fileName;
        a.click();
        await new Promise(r => setTimeout(r, 500));
    }
    showToast(`Exported ${books.length} books`, 'success');
}

// ===== UTILITIES =====
function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function getRandomColor() {
    const colors = ['#6c5ce7', '#00b894', '#e17055', '#0984e3', '#fdcb6e',
        '#e84393', '#00cec9', '#a29bfe', '#2d3436', '#d63031'];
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
    document.getElementById('storageUsed').textContent = formatSize(totalSize);
}

function showToast(msg, type = 'success') {
    const toast = document.getElementById('uploadToast');
    const msgEl = document.getElementById('uploadToastMsg');
    const icon = toast.querySelector('i');
    
    msgEl.textContent = msg;
    
    // Update icon based on type
    icon.className = type === 'success' ? 'fas fa-check-circle' : 
                     type === 'warning' ? 'fas fa-exclamation-triangle' : 
                     'fas fa-info-circle';
    
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 4000);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeReaderModal(); });
