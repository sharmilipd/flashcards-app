// storage.js - Local storage helpers with versioning and safe parsing

const STORAGE_KEY = 'flashcardApp';
const CURRENT_VERSION = '1.0';

function saveState(state, currentDeckId) {
    try {
        const data = {
            version: CURRENT_VERSION,
            data: state,
            currentDeckId: currentDeckId,
            timestamp: Date.now()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error('Failed to save state:', error);
        return false;
    }
}

function loadState() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
            return { decks: null, currentDeckId: null };
        }

        const parsed = JSON.parse(stored);

        // Check version compatibility
        if (!parsed.version || parsed.version !== CURRENT_VERSION) {
            console.warn('Stored data version mismatch, using defaults');
            return { decks: null, currentDeckId: null };
        }

        // Validate data structure
        if (!parsed.data || !Array.isArray(parsed.data)) {
            console.warn('Invalid stored data structure, using defaults');
            return { decks: null, currentDeckId: null };
        }

        return {
            decks: parsed.data,
            currentDeckId: parsed.currentDeckId || null
        };
    } catch (error) {
        console.error('Failed to load state, using defaults:', error);
        return { decks: null, currentDeckId: null };
    }
}

function clearState() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        return true;
    } catch (error) {
        console.error('Failed to clear state:', error);
        return false;
    }
}