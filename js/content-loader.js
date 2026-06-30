// ========== CONTENT LOADER ==========
// Loads full book chapters from separate
// content files to keep things manageable
// =====================================

function loadAllContent() {
    // Load public domain full books
    if (typeof loadThinkAndGrowRich === 'function') loadThinkAndGrowRich();
    if (typeof loadArtOfWar === 'function') loadArtOfWar();
    if (typeof loadRichestManInBabylon === 'function') loadRichestManInBabylon();

    // Load detailed summaries for copyrighted books
    if (typeof loadAllSummaries === 'function') loadAllSummaries();
}

// Call on load
loadAllContent();
