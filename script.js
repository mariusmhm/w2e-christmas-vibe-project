document.addEventListener('DOMContentLoaded', () => {
    // Mode Switching
    const modeSimpleBtn = document.getElementById('mode-simple-btn');
    const modeSmartBtn = document.getElementById('mode-smart-btn');
    const simpleContainer = document.getElementById('simple-container');
    const smartContainer = document.getElementById('smart-container');
    
    // Inputs
    const namesInput = document.getElementById('names-input');
    const participantsContainer = document.getElementById('participants-container');
    const addParticipantBtn = document.getElementById('add-participant-btn');
    
    // Main Controls
    const startBtn = document.getElementById('start-btn');
    const resetBtn = document.getElementById('reset-btn');
    const errorMsg = document.getElementById('error-msg');
    
    // Sections
    const inputSection = document.getElementById('input-section');
    const resultSection = document.getElementById('result-section');
    const resultsList = document.getElementById('results-list');

    let currentMode = 'simple'; // 'simple' or 'smart'

    // Initialize with 3 empty rows
    addParticipantRow();
    addParticipantRow();
    addParticipantRow();

    // Event Listeners
    modeSimpleBtn.addEventListener('click', () => setMode('simple'));
    modeSmartBtn.addEventListener('click', () => setMode('smart'));
    
    addParticipantBtn.addEventListener('click', () => addParticipantRow());
    startBtn.addEventListener('click', handleStart);
    resetBtn.addEventListener('click', resetApp);

    function setMode(mode) {
        currentMode = mode;
        clearError();

        if (mode === 'simple') {
            modeSimpleBtn.classList.add('active');
            modeSmartBtn.classList.remove('active');
            simpleContainer.classList.remove('hidden');
            smartContainer.classList.add('hidden');
            startBtn.textContent = '🎁 Wichtel auslosen';
        } else {
            modeSimpleBtn.classList.remove('active');
            modeSmartBtn.classList.add('active');
            simpleContainer.classList.add('hidden');
            smartContainer.classList.remove('hidden');
            startBtn.textContent = '🎁 Smartes Wichteln starten';
        }
    }

    function addParticipantRow() {
        const row = document.createElement('div');
        row.className = 'participant-row';
        row.innerHTML = `
            <input type="text" class="name-input" placeholder="Name (z.B. Maria)">
            <input type="text" class="interest-input" placeholder="Interessen, Wünsche (z.B. Kochen, Sci-Fi, Wolle)">
            <button class="remove-btn" title="Entfernen">&times;</button>
        `;

        row.querySelector('.remove-btn').addEventListener('click', () => {
            if (participantsContainer.children.length > 2) {
                row.remove();
            } else {
                showError("Mindestens 2 Teilnehmer werden benötigt.");
            }
        });

        participantsContainer.appendChild(row);
    }

    function handleStart() {
        if (currentMode === 'simple') {
            startSimpleWichteln();
        } else {
            startSmartWichteln();
        }
    }

    function startSimpleWichteln() {
        const rawText = namesInput.value;
        const names = rawText.split('\n')
            .map(name => name.trim())
            .filter(name => name.length > 0);

        if (names.length < 2) {
            showError("Bitte gib mindestens 2 Namen ein, damit das Wichteln funktioniert!");
            return;
        }

        const uniqueNames = new Set(names);
        if (uniqueNames.size !== names.length) {
            showError("Einige Namen kommen doppelt vor. Bitte benutze eindeutige Namen.");
            return;
        }

        clearError();
        
        // Simple shuffle
        const participants = names.map(n => ({ name: n, interests: null }));
        const assignments = generateRandomAssignments(participants);
        renderResults(assignments, 'simple');
        
        inputSection.classList.add('hidden');
        resultSection.classList.remove('hidden');
    }

    function startSmartWichteln() {
        const rows = document.querySelectorAll('.participant-row');
        const participants = [];
        const namesSet = new Set();

        for (let row of rows) {
            const name = row.querySelector('.name-input').value.trim();
            const interests = row.querySelector('.interest-input').value.trim();

            if (name) {
                if (namesSet.has(name)) {
                    showError(`Der Name "${name}" kommt doppelt vor. Bitte eindeutige Namen verwenden.`);
                    return;
                }
                namesSet.add(name);
                participants.push({
                    name: name,
                    interests: interests,
                    keywords: interests.toLowerCase().split(/[\s,.;]+/).filter(k => k.length > 2)
                });
            }
        }

        if (participants.length < 2) {
            showError("Bitte gib mindestens 2 Namen ein, damit das Wichteln funktioniert!");
            return;
        }

        clearError();
        
        const assignments = generateSmartAssignments(participants);
        renderResults(assignments, 'smart');
        
        inputSection.classList.add('hidden');
        resultSection.classList.remove('hidden');
    }

    function generateRandomAssignments(participants) {
        // Basic Derangement
        let givers = [...participants];
        let receivers = [...participants];
        let isValid = false;
        let attempts = 0;

        while (!isValid && attempts < 1000) {
            receivers = shuffleArray(receivers);
            isValid = true;
            for (let i = 0; i < givers.length; i++) {
                if (givers[i].name === receivers[i].name) {
                    isValid = false;
                    break;
                }
            }
            attempts++;
        }

        if (!isValid) {
            const first = receivers.shift();
            receivers.push(first);
        }

        return givers.map((giver, index) => ({
            giver: giver,
            receiver: receivers[index],
            commonInterests: []
        }));
    }

    function generateSmartAssignments(participants) {
        let bestAssignment = null;
        let maxScore = -1;
        const attempts = 2000;

        for (let i = 0; i < attempts; i++) {
            const shuffled = shuffleArray([...participants]);
            let isValid = true;
            let currentScore = 0;
            const currentPairs = [];

            for (let j = 0; j < participants.length; j++) {
                if (participants[j].name === shuffled[j].name) {
                    isValid = false;
                    break;
                }
                
                const intersection = participants[j].keywords.filter(k => 
                    shuffled[j].keywords.includes(k)
                );
                
                currentScore += intersection.length;
                
                currentPairs.push({
                    giver: participants[j],
                    receiver: shuffled[j],
                    commonInterests: intersection
                });
            }

            if (isValid) {
                if (currentScore > maxScore) {
                    maxScore = currentScore;
                    bestAssignment = currentPairs;
                }
            }
        }

        if (!bestAssignment) {
            // Fallback to random if smart fails
            return generateRandomAssignments(participants);
        }

        return bestAssignment;
    }

    function shuffleArray(array) {
        let currentIndex = array.length, randomIndex;
        const newArray = [...array];
        while (currentIndex != 0) {
            randomIndex = Math.floor(Math.random() * currentIndex);
            currentIndex--;
            [newArray[currentIndex], newArray[randomIndex]] = [
                newArray[randomIndex], newArray[currentIndex]];
        }
        return newArray;
    }

    function renderResults(assignments, mode) {
        resultsList.innerHTML = '';

        assignments.forEach(pair => {
            const item = document.createElement('div');
            item.className = 'result-item';
            
            let extraContent = '';
            
            if (mode === 'smart') {
                // Smart Mode: Reason and Wishes
                let reasonHtml = '';
                if (pair.commonInterests.length > 0) {
                    const keywords = pair.commonInterests.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(', ');
                    reasonHtml = `<div class="match-reason">✨ <strong>Smart Match:</strong> Ihr habt beide Interesse an: ${keywords}</div>`;
                } else {
                    reasonHtml = `<div class="match-reason">🎲 <strong>Zufalls-Match:</strong> Eine spannende Herausforderung für dich!</div>`;
                }

                const receiverWishes = pair.receiver.interests 
                    ? `<div class="wishes-box">💡 <strong>Interessen/Wünsche:</strong> ${pair.receiver.interests}</div>`
                    : '';
                
                extraContent = reasonHtml + receiverWishes;
            } else {
                // Simple Mode: Just the name (and minimal copy text)
                extraContent = `<div class="wishes-box" style="display:none"></div>`; // Hidden placeholder
            }

            item.innerHTML = `
                <span class="giver-name">🎁 Für: ${pair.giver.name}</span>
                <div class="reveal-area">
                    <span class="click-hint">Klicken, um dein Wichtelkind zu sehen</span>
                    <div class="result-content">
                        <span class="receiver-name">Du beschenkst: ${pair.receiver.name}</span>
                        ${extraContent}
                        <button class="copy-btn">📋 Infos kopieren</button>
                    </div>
                </div>
            `;

            // Toggle reveal
            item.addEventListener('click', (e) => {
                if (e.target.closest('.copy-btn')) return;
                
                if (item.classList.contains('revealed')) {
                    item.classList.remove('revealed');
                } else {
                    document.querySelectorAll('.result-item').forEach(el => el.classList.remove('revealed'));
                    item.classList.add('revealed');
                }
            });

            // Copy functionality
            const copyBtn = item.querySelector('.copy-btn');
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                let text = '';
                if (mode === 'smart') {
                    text = `Hallo ${pair.giver.name}!\nDein Wichtelkind ist: ${pair.receiver.name}\nVorlieben: ${pair.receiver.interests || 'Keine Angabe'}\nViel Spaß beim Schenken! 🎄`;
                } else {
                    text = `Hallo ${pair.giver.name}!\nDein Wichtelkind ist: ${pair.receiver.name} 🎄`;
                }
                
                navigator.clipboard.writeText(text).then(() => {
                    const originalText = copyBtn.textContent;
                    copyBtn.textContent = '✅ Kopiert!';
                    setTimeout(() => copyBtn.textContent = originalText, 2000);
                });
            });

            resultsList.appendChild(item);
        });
    }

    function resetApp() {
        resultSection.classList.add('hidden');
        inputSection.classList.remove('hidden');
        resultsList.innerHTML = '';
        // Don't reset inputs, so users can correct/retry easily
    }

    function showError(msg) {
        errorMsg.textContent = msg;
        setTimeout(() => {
            errorMsg.textContent = '';
        }, 5000);
    }

    function clearError() {
        errorMsg.textContent = '';
    }
});