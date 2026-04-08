// Flashcard App JavaScript

// Utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// In-memory deck storage
let decks = [];
let currentDeckId = null;
let modal = null;

// Modal class for accessible modal
class Modal {
    constructor(modalElement) {
        this.modal = modalElement;
        this.focusableElements = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
        this.firstFocusableElement = null;
        this.lastFocusableElement = null;
        this.opener = null;
    }

    open(opener) {
        this.opener = opener;
        this.modal.classList.add('show');
        this.modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';

        // Focus trap setup
        this.updateFocusableElements();
        if (this.firstFocusableElement) {
            this.firstFocusableElement.focus();
        }

        // Event listeners
        this.modal.addEventListener('keydown', this.handleKeydown.bind(this));
        this.modal.addEventListener('click', this.handleBackdropClick.bind(this));
    }

    close() {
        this.modal.classList.remove('show');
        this.modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';

        // Return focus to opener
        if (this.opener) {
            this.opener.focus();
        }

        // Remove event listeners
        this.modal.removeEventListener('keydown', this.handleKeydown.bind(this));
        this.modal.removeEventListener('click', this.handleBackdropClick.bind(this));
    }

    updateFocusableElements() {
        const focusable = this.modal.querySelectorAll(this.focusableElements);
        this.firstFocusableElement = focusable[0];
        this.lastFocusableElement = focusable[focusable.length - 1];
    }

    handleKeydown(e) {
        if (e.key === 'Escape') {
            this.close();
        } else if (e.key === 'Tab') {
            this.handleTab(e);
        }
    }

    handleTab(e) {
        if (e.shiftKey) {
            if (document.activeElement === this.firstFocusableElement) {
                e.preventDefault();
                this.lastFocusableElement.focus();
            }
        } else {
            if (document.activeElement === this.lastFocusableElement) {
                e.preventDefault();
                this.firstFocusableElement.focus();
            }
        }
    }

    handleBackdropClick(e) {
        if (e.target === this.modal) {
            this.close();
        }
    }
}

// Deck CRUD functions
function addDeck(name) {
    const id = Date.now().toString(); // Simple ID generation
    decks.push({ id, name, cards: [] });
    saveState(decks, currentDeckId);
    renderDeckList();
}

function updateDeck(id, name) {
    const deck = decks.find(d => d.id === id);
    if (deck) {
        deck.name = name;
        saveState(decks, currentDeckId);
        renderDeckList();
        if (currentDeckId === id) {
            renderDeckView(id);
        }
    }
}

function deleteDeck(id) {
    decks = decks.filter(d => d.id !== id);
    if (currentDeckId === id) {
        currentDeckId = null;
    }
    saveState(decks, currentDeckId);
    renderDeckList();
    renderDeckView(currentDeckId);
}

function getDecks() {
    return decks;
}
// Card CRUD functions
function addCard(deckId, front, back) {
    const deck = decks.find(d => d.id === deckId);
    if (!deck) return;
    const id = Date.now().toString();
    deck.cards.push({ id, front, back });
    saveState(decks, currentDeckId);
    renderDeckView(deckId);
}

function updateCard(deckId, cardId, front, back) {
    const deck = decks.find(d => d.id === deckId);
    if (!deck) return;
    const card = deck.cards.find(c => c.id === cardId);
    if (card) {
        card.front = front;
        card.back = back;
        saveState(decks, currentDeckId);
        renderDeckView(deckId);
    }
}

function deleteCard(deckId, cardId) {
    const deck = decks.find(d => d.id === deckId);
    if (!deck) return;
    deck.cards = deck.cards.filter(c => c.id !== cardId);
    saveState(decks, currentDeckId);
    renderDeckView(deckId);
}

// Study mode variables
let studyMode = false;
let currentCardIndex = 0;
let studyDeckId = null;
let shuffledCards = [];
let keydownListener = null;

// Search variables
let searchTerm = '';
let debouncedSearch = debounce(performSearch, 300);

// Study mode functions
function enterStudyMode(deckId) {
    const deck = decks.find(d => d.id === deckId);
    if (!deck || deck.cards.length === 0) return;

    studyMode = true;
    studyDeckId = deckId;
    shuffledCards = shuffleArray(deck.cards);
    currentCardIndex = 0;

    renderStudyView();

    // Add keyboard listener
    keydownListener = handleStudyKeydown.bind(null, deck);
    document.addEventListener('keydown', keydownListener);
}

function exitStudyMode() {
    studyMode = false;
    studyDeckId = null;
    currentCardIndex = 0;

    // Remove keyboard listener
    if (keydownListener) {
        document.removeEventListener('keydown', keydownListener);
        keydownListener = null;
    }

    renderDeckView(currentDeckId);
}

function handleStudyKeydown(deck, e) {
    if (!studyMode) return;

    switch (e.key) {
        case ' ': // Space to flip
            e.preventDefault();
            const cardElement = document.querySelector('.study-card');
            if (cardElement) toggleFlip(cardElement);
            break;
        case 'ArrowRight': // Next card
            e.preventDefault();
            nextCard(deck);
            break;
        case 'ArrowLeft': // Previous card
            e.preventDefault();
            prevCard(deck);
            break;
        case 'Escape': // Exit study mode
            e.preventDefault();
            exitStudyMode();
            break;
    }
}

function nextCard(deck) {
    if (currentCardIndex < shuffledCards.length - 1) {
        currentCardIndex++;
        renderStudyView();
    }
}

function prevCard(deck) {
    if (currentCardIndex > 0) {
        currentCardIndex--;
        renderStudyView();
    }
}

function renderStudyView() {
    const deck = decks.find(d => d.id === studyDeckId);
    if (!deck) return;

    const card = shuffledCards[currentCardIndex];
    const deckView = document.getElementById('deck-view');

    deckView.innerHTML = `
        <div class="study-mode" role="main" aria-label="Study mode">
            <div class="study-header">
                <h2>Studying: ${deck.name} <span class="shuffle-indicator">(Shuffled)</span></h2>
                <button id="exit-study" aria-label="Exit study mode">Exit Study Mode</button>
            </div>
            <div class="study-progress" aria-live="polite" aria-atomic="true">
                Card ${currentCardIndex + 1} of ${shuffledCards.length}
            </div>
            <div class="study-card-container">
                <div class="card study-card" onclick="toggleFlip(this)" role="button" tabindex="0" aria-label="Flip current card">
                    <div class="card-inner">
                        <div class="card-front">${card.front}</div>
                        <div class="card-back">${card.back}</div>
                    </div>
                </div>
            </div>
            <div class="study-controls">
                <button id="prev-card" ${currentCardIndex === 0 ? 'disabled aria-disabled="true"' : ''} aria-label="Previous card">Previous</button>
                <button id="next-card" ${currentCardIndex === shuffledCards.length - 1 ? 'disabled aria-disabled="true"' : ''} aria-label="Next card">Next</button>
            </div>
            <div class="study-instructions">
                <p>Space: Flip card | ← →: Navigate | Esc: Exit</p>
            </div>
        </div>
    `;

    // Add event listeners for buttons
    document.getElementById('exit-study').addEventListener('click', exitStudyMode);
    document.getElementById('prev-card').addEventListener('click', () => prevCard(deck));
    document.getElementById('next-card').addEventListener('click', () => nextCard(deck));

    // Add keyboard support for study card
    const studyCard = document.querySelector('.study-card');
    studyCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleFlip(studyCard);
        }
    });
}

function performSearch() {
    const input = document.getElementById('card-search');
    if (input) {
        searchTerm = input.value.toLowerCase();
        renderDeckView(currentDeckId);
    }
}

// UI rendering functions
function renderDeckList() {
    const deckList = document.getElementById('deck-list');
    if (decks.length === 0) {
        deckList.innerHTML = `
            <div class="empty-state" role="region" aria-labelledby="empty-decks-title">
                <div class="empty-icon">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="9" y1="9" x2="15" y2="15"></line>
                        <line x1="15" y1="9" x2="9" y2="15"></line>
                    </svg>
                </div>
                <h3 id="empty-decks-title">No decks yet</h3>
                <p>Create your first deck to get started with flashcards.</p>
                <button id="add-first-deck-btn">Create Deck</button>
            </div>
        `;
        // Add event listener for the button
        document.getElementById('add-first-deck-btn').addEventListener('click', () => {
            document.getElementById('add-deck-btn').click();
        });
        return;
    }

    deckList.innerHTML = '';
    decks.forEach(deck => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${deck.name}</span>
            <div class="deck-actions">
                <button onclick="selectDeck('${deck.id}')" aria-label="Select ${deck.name}">View</button>
                <button onclick="editDeck('${deck.id}')" aria-label="Edit ${deck.name}">Edit</button>
                <button onclick="confirmDeleteDeck('${deck.id}')" aria-label="Delete ${deck.name}">Delete</button>
            </div>
        `;
        deckList.appendChild(li);
    });
}

function renderDeckView(deckId) {
    const deckView = document.getElementById('deck-view');
    if (!deckId) {
        deckView.innerHTML = '<p>Select a deck to view its cards.</p>';
        return;
    }
    const deck = decks.find(d => d.id === deckId);
    if (!deck) {
        deckView.innerHTML = '<p>Deck not found.</p>';
        return;
    }

    // Filter cards based on search term
    const filteredCards = deck.cards.filter(card =>
        card.front.toLowerCase().includes(searchTerm) ||
        card.back.toLowerCase().includes(searchTerm)
    );

    let html = `<h2>${deck.name}</h2>
                <div class="deck-controls">
                    <button data-action="add-card" data-deck-id="${deckId}">Add Card</button>`;
    if (deck.cards.length > 0) {
        html += ` <button onclick="enterStudyMode('${deckId}')">Study</button>`;
    }
    html += `</div>`;

    if (deck.cards.length > 0) {
        html += `
                <div class="search-container">
                    <input type="text" id="card-search" placeholder="Search cards..." value="${searchTerm}" aria-describedby="match-count">
                    <span id="match-count" aria-live="polite">${filteredCards.length} of ${deck.cards.length} cards</span>
                </div>`;
    }

    html += `<div id="cards-list">`;

    if (filteredCards.length === 0) {
        if (deck.cards.length === 0) {
            html += `
                <div class="empty-state" role="region" aria-labelledby="empty-cards-title">
                    <div class="empty-icon">
                        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="9" y1="9" x2="15" y2="15"></line>
                            <line x1="15" y1="9" x2="9" y2="15"></line>
                        </svg>
                    </div>
                    <h3 id="empty-cards-title">No cards yet</h3>
                    <p>Add your first card to start studying.</p>
                    <button data-action="add-card" data-deck-id="${deckId}">Add Card</button>
                </div>
            `;
        } else {
            html += `
                <div class="empty-state" role="region" aria-labelledby="no-matches-title">
                    <div class="empty-icon">
                        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="11" cy="11" r="8"></circle>
                            <path d="m21 21-4.35-4.35"></path>
                        </svg>
                    </div>
                    <h3 id="no-matches-title">No matching cards</h3>
                    <p>Try adjusting your search terms.</p>
                </div>
            `;
        }
    } else {
        filteredCards.forEach(card => {
            html += `
                <div class="card-item" data-card-id="${card.id}">
                    <div class="card flip-card" data-flip-card role="button" tabindex="0" aria-label="Flip card: ${card.front}">
                        <div class="card-inner">
                            <div class="card-front">${card.front}</div>
                            <div class="card-back">${card.back}</div>
                        </div>
                    </div>
                    <div class="card-actions">
                        <button data-action="edit-card" data-card-id="${card.id}" aria-label="Edit card">Edit</button>
                        <button data-action="delete-card" data-card-id="${card.id}" aria-label="Delete card">Delete</button>
                    </div>
                </div>
            `;
        });
    }
    html += '</div>';
    deckView.innerHTML = html;

    // Add event listeners for flip cards
    document.querySelectorAll('.flip-card').forEach(card => {
        card.addEventListener('click', () => toggleFlip(card));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleFlip(card);
            }
        });
    });

    // Set up search input listener if search exists
    const searchInput = document.getElementById('card-search');
    if (searchInput) {
        searchInput.addEventListener('input', debouncedSearch);
    }
}

// Event handlers
function selectDeck(id) {
    currentDeckId = id;
    saveState(decks, currentDeckId);
    renderDeckView(id);
}

function editDeck(id) {
    const deck = decks.find(d => d.id === id);
    if (!deck) return;

    // Hide card fields, show deck field
    document.getElementById('deck-name').style.display = 'block';
    document.getElementById('card-front').style.display = 'none';
    document.getElementById('card-back').style.display = 'none';
    document.getElementById('card-front-label').style.display = 'none';
    document.getElementById('card-back-label').style.display = 'none';

    document.getElementById('modal-title').textContent = 'Edit Deck';
    document.getElementById('modal-description').textContent = 'Update the name for your deck.';
    document.getElementById('deck-name').value = deck.name;
    document.getElementById('deck-form').dataset.mode = 'edit-deck';
    document.getElementById('deck-form').dataset.deckId = id;

    modal.open(document.querySelector(`[onclick="editDeck('${id}')"]`));
}

function confirmDeleteDeck(id) {
    if (confirm('Are you sure you want to delete this deck?')) {
        deleteDeck(id);
    }
}

function toggleFlip(cardElement) {
    cardElement.classList.toggle('is-flipped');
}

function addCardHandler(deckId) {
    // Show card fields, hide deck field
    document.getElementById('deck-name').style.display = 'none';
    document.getElementById('card-front').style.display = 'block';
    document.getElementById('card-back').style.display = 'block';
    document.getElementById('card-front-label').style.display = 'block';
    document.getElementById('card-back-label').style.display = 'block';

    document.getElementById('modal-title').textContent = 'Add Card';
    document.getElementById('modal-description').textContent = 'Enter the front and back for your new card.';
    document.getElementById('card-front').value = '';
    document.getElementById('card-back').value = '';
    document.getElementById('deck-form').dataset.mode = 'add-card';
    document.getElementById('deck-form').dataset.deckId = deckId;

    modal.open(document.querySelector('[data-action="add-card"]'));
}

function editCardHandler(deckId, cardId) {
    const deck = decks.find(d => d.id === deckId);
    const card = deck.cards.find(c => c.id === cardId);
    if (!card) return;

    // Show card fields, hide deck field
    document.getElementById('deck-name').style.display = 'none';
    document.getElementById('card-front').style.display = 'block';
    document.getElementById('card-back').style.display = 'block';
    document.getElementById('card-front-label').style.display = 'block';
    document.getElementById('card-back-label').style.display = 'block';

    document.getElementById('modal-title').textContent = 'Edit Card';
    document.getElementById('modal-description').textContent = 'Update the front and back for your card.';
    document.getElementById('card-front').value = card.front;
    document.getElementById('card-back').value = card.back;
    document.getElementById('deck-form').dataset.mode = 'edit-card';
    document.getElementById('deck-form').dataset.deckId = deckId;
    document.getElementById('deck-form').dataset.cardId = cardId;

    modal.open(document.querySelector('[data-action="edit-card"]'));
}

function deleteCardHandler(deckId, cardId) {
    if (confirm('Are you sure you want to delete this card?')) {
        deleteCard(deckId, cardId);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    const modalElement = document.getElementById('modal');
    modal = new Modal(modalElement);

    // Add deck button
    document.getElementById('add-deck-btn').addEventListener('click', () => {
        // Hide card fields, show deck field
        document.getElementById('deck-name').style.display = 'block';
        document.getElementById('card-front').style.display = 'none';
        document.getElementById('card-back').style.display = 'none';
        document.getElementById('card-front-label').style.display = 'none';
        document.getElementById('card-back-label').style.display = 'none';

        document.getElementById('modal-title').textContent = 'Add Deck';
        document.getElementById('modal-description').textContent = 'Enter the name for your new deck.';
        document.getElementById('deck-name').value = '';
        document.getElementById('deck-form').dataset.mode = 'add-deck';
        delete document.getElementById('deck-form').dataset.deckId;

        modal.open(document.getElementById('add-deck-btn'));
    });

    // Modal close button
    document.getElementById('modal-close').addEventListener('click', () => {
        modal.close();
    });

    // Form submit
    document.getElementById('deck-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const mode = e.target.dataset.mode;
        if (mode === 'add-deck') {
            const name = document.getElementById('deck-name').value.trim();
            if (!name) return;
            addDeck(name);
        } else if (mode === 'edit-deck') {
            const id = e.target.dataset.deckId;
            const name = document.getElementById('deck-name').value.trim();
            if (!name) return;
            updateDeck(id, name);
        } else if (mode === 'add-card') {
            const deckId = e.target.dataset.deckId;
            const front = document.getElementById('card-front').value.trim();
            const back = document.getElementById('card-back').value.trim();
            if (!front || !back) return;
            addCard(deckId, front, back);
        } else if (mode === 'edit-card') {
            const deckId = e.target.dataset.deckId;
            const cardId = e.target.dataset.cardId;
            const front = document.getElementById('card-front').value.trim();
            const back = document.getElementById('card-back').value.trim();
            if (!front || !back) return;
            updateCard(deckId, cardId, front, back);
        }

        modal.close();
    });

    // Delegated events for deck-view
    document.getElementById('deck-view').addEventListener('click', (e) => {
        const target = e.target;
        if (target.matches('[data-action="add-card"]')) {
            const deckId = target.dataset.deckId;
            addCardHandler(deckId);
        } else if (target.matches('[data-action="edit-card"]')) {
            const cardId = target.dataset.cardId;
            const deckId = currentDeckId; // Assuming current deck
            editCardHandler(deckId, cardId);
        } else if (target.matches('[data-action="delete-card"]')) {
            const cardId = target.dataset.cardId;
            const deckId = currentDeckId;
            deleteCardHandler(deckId, cardId);
        }
    });

    // Initial render
    // Load state from localStorage
    const loaded = loadState();
    if (loaded.decks) {
        decks = loaded.decks;
    }
    if (loaded.currentDeckId) {
        currentDeckId = loaded.currentDeckId;
    }

    renderDeckList();
    renderDeckView(currentDeckId);
});