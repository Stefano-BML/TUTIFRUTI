class MultiplayerTutifrutti {
    constructor() {
        // 🔥 CONFIGURACIÓN DE FIREBASE - PEGA TU CONFIG AQUÍ
        this.firebaseConfig = {
            apiKey: "AIzaSyCIisCPJlPCmrpzrtDexpKi1pZSAQft0T8",
            authDomain: "tutifruti-ea2ca.firebaseapp.com",
            projectId: "tutifruti-ea2ca",
            storageBucket: "tutifruti-ea2ca.firebasestorage.app",
            messagingSenderId: "406496889706",
            appId: "1:406496889706:web:36cb5250f3b979cab37313"
        };
        
        this.db = null;
        this.gameRef = null;
        this.gameCode = null;
        this.playerId = null;
        this.playerName = null;
        this.unsubscribe = null;
        this.timer = null;
        
        this.letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
        this.categories = ['nombre', 'animal', 'color', 'fruta', 'pais', 'objeto'];
        
        this.currentScreen = 'lobbyScreen';
        this.isHost = false;
        
        this.initializeElements();
        this.bindEvents();
        this.initializeFirebase();
    }
    
    initializeElements() {
        // Screens
        this.lobbyScreen = document.getElementById('lobbyScreen');
        this.waitingScreen = document.getElementById('waitingScreen');
        this.gameScreen = document.getElementById('gameScreen');
        
        // Lobby elements
        this.playerNameInput = document.getElementById('playerName');
        this.joinPlayerNameInput = document.getElementById('joinPlayerName');
        this.gameCodeInput = document.getElementById('gameCode');
        this.createGameBtn = document.getElementById('createGameBtn');
        this.joinGameBtn = document.getElementById('joinGameBtn');
        
        // Waiting elements
        this.displayGameCode = document.getElementById('displayGameCode');
        this.playersList = document.getElementById('playersList');
        this.leaveGameBtn = document.getElementById('leaveGameBtn');
        
        // Game elements
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.scoreBtn = document.getElementById('scoreBtn');
        this.newRoundBtn = document.getElementById('newRoundBtn');
        this.disconnectBtn = document.getElementById('disconnectBtn');
        
        // Display elements
        this.currentLetterDisplay = document.getElementById('currentLetter');
        this.timerDisplay = document.getElementById('timer');
        this.roundDisplay = document.getElementById('roundNumber');
        this.gameStatusDisplay = document.getElementById('gameStatus');
        this.timeLimitInput = document.getElementById('timeLimit');
        
        // Player names
        this.myPlayerNameDisplay = document.getElementById('myPlayerName');
        this.opponentPlayerNameDisplay = document.getElementById('opponentPlayerName');
        
        // Input fields
        this.myInputs = {};
        this.opponentInputs = {};
        
        this.categories.forEach(category => {
            this.myInputs[category] = document.getElementById(`my-${category}`);
            this.opponentInputs[category] = document.getElementById(`opponent-${category}`);
        });
        
        // Score elements
        this.myScoreInput = document.getElementById('my-score');
        this.opponentScoreInput = document.getElementById('opponent-score');
        this.myTotalDisplay = document.getElementById('my-total');
        this.opponentTotalDisplay = document.getElementById('opponent-total');
        
        // History
        this.historyDisplay = document.getElementById('gameHistory');
    }
    
    bindEvents() {
        // Lobby events
        this.createGameBtn.addEventListener('click', () => this.createGame());
        this.joinGameBtn.addEventListener('click', () => this.joinGame());
        
        // Waiting events
        this.leaveGameBtn.addEventListener('click', () => this.leaveGame());
        
        // Game events
        this.startBtn.addEventListener('click', () => this.startRound());
        this.stopBtn.addEventListener('click', () => this.stopRound());
        this.scoreBtn.addEventListener('click', () => this.calculateScores());
        this.newRoundBtn.addEventListener('click', () => this.prepareNewRound());
        this.disconnectBtn.addEventListener('click', () => this.disconnectFromGame());
        
        // Input events
        Object.values(this.myInputs).forEach(input => {
            input.addEventListener('input', () => this.updateMyAnswers());
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.stopRound();
                }
            });
        });
        
        this.myScoreInput.addEventListener('input', () => this.updateMyScore());
        this.timeLimitInput.addEventListener('change', () => this.updateGameSettings());
        
        // Enter key events
        this.playerNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.createGame();
        });
        
        this.gameCodeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinGame();
        });
    }
    
    initializeFirebase() {
        try {
            // Verificar que la configuración esté completa
            if (!this.firebaseConfig.apiKey || this.firebaseConfig.apiKey === "TU_API_KEY_AQUI") {
                console.error('⚠️ Configuración de Firebase incompleta');
                this.showConnectionStatus('disconnected');
                alert('⚠️ Debes configurar Firebase en el archivo script.js\n\nBusca la línea que dice "TU_API_KEY_AQUI" y reemplaza con tu configuración real.');
                return;
            }

            if (firebase.apps.length === 0) {
                firebase.initializeApp(this.firebaseConfig);
            }
            this.db = firebase.firestore();
            this.showConnectionStatus('connected');
            console.log('✅ Firebase inicializado correctamente');
        } catch (error) {
            console.error('❌ Error inicializando Firebase:', error);
            this.showConnectionStatus('disconnected');
            alert('❌ Error conectando con Firebase. Verifica tu configuración en script.js');
        }
    }
    
    showConnectionStatus(status) {
        let statusElement = document.querySelector('.connection-status');
        if (!statusElement) {
            statusElement = document.createElement('div');
            statusElement.className = 'connection-status';
            document.body.appendChild(statusElement);
        }
        
        if (status === 'connected') {
            statusElement.textContent = '🟢 Conectado a Firebase';
            statusElement.className = 'connection-status connected';
        } else {
            statusElement.textContent = '🔴 Sin conexión';
            statusElement.className = 'connection-status disconnected';
        }
    }
    
    generateGameCode() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
    
    generatePlayerId() {
        return 'player_' + Math.random().toString(36).substring(2, 15);
    }
    
    async createGame() {
        if (!this.db) {
            alert('Primero configura Firebase');
            return;
        }
        
        const playerName = this.playerNameInput.value.trim();
        if (!playerName) {
            alert('Ingresa tu nombre');
            return;
        }
        
        try {
            this.gameCode = this.generateGameCode();
            this.playerId = this.generatePlayerId();
            this.playerName = playerName;
            this.isHost = true;
            
            const gameData = {
                code: this.gameCode,
                host: this.playerId,
                players: {
                    [this.playerId]: {
                        name: playerName,
                        joined: firebase.firestore.FieldValue.serverTimestamp(),
                        connected: true
                    }
                },
                gameState: {
                    status: 'waiting', // waiting, playing, scoring, finished
                    round: 1,
                    currentLetter: '',
                    timeLeft: 0,
                    timeLimit: 120
                },
                answers: {},
                scores: {
                    [this.playerId]: { total: 0, rounds: [] }
                },
                history: [],
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            await this.db.collection('games').doc(this.gameCode).set(gameData);
            this.setupGameListener();
            this.showScreen('waitingScreen');
            
        } catch (error) {
            console.error('Error creating game:', error);
            alert('Error creando la partida');
        }
    }
    
    async joinGame() {
        if (!this.db) {
            alert('Primero configura Firebase');
            return;
        }
        
        const playerName = this.joinPlayerNameInput.value.trim();
        const gameCode = this.gameCodeInput.value.trim().toUpperCase();
        
        if (!playerName || !gameCode) {
            alert('Ingresa tu nombre y el código de la sala');
            return;
        }
        
        try {
            const gameDoc = await this.db.collection('games').doc(gameCode).get();
            
            if (!gameDoc.exists) {
                alert('La sala no existe');
                return;
            }
            
            const gameData = gameDoc.data();
            const playerCount = Object.keys(gameData.players).length;
            
            if (playerCount >= 2) {
                alert('La sala está llena');
                return;
            }
            
            this.gameCode = gameCode;
            this.playerId = this.generatePlayerId();
            this.playerName = playerName;
            this.isHost = false;
            
            // Agregar jugador a la partida
            await this.db.collection('games').doc(this.gameCode).update({
                [`players.${this.playerId}`]: {
                    name: playerName,
                    joined: firebase.firestore.FieldValue.serverTimestamp(),
                    connected: true
                },
                [`scores.${this.playerId}`]: { total: 0, rounds: [] }
            });
            
            this.setupGameListener();
            this.showScreen('waitingScreen');
            
        } catch (error) {
            console.error('Error joining game:', error);
            alert('Error uniéndose a la partida');
        }
    }
    
    setupGameListener() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }
        
        this.gameRef = this.db.collection('games').doc(this.gameCode);
        this.unsubscribe = this.gameRef.onSnapshot((doc) => {
            if (doc.exists) {
                this.handleGameUpdate(doc.data());
            } else {
                alert('La partida ha sido eliminada');
                this.returnToLobby();
            }
        });
        
        this.displayGameCode.textContent = this.gameCode;
    }
    
    handleGameUpdate(gameData) {
        // Actualizar lista de jugadores
        this.updatePlayersList(gameData.players);
        
        // Verificar si ambos jugadores están conectados
        const players = Object.values(gameData.players);
        const connectedPlayers = players.filter(p => p.connected);
        
        if (connectedPlayers.length === 2 && this.currentScreen === 'waitingScreen') {
            this.showScreen('gameScreen');
            this.setupPlayerNames(gameData.players);
            this.enableHostControls();
        }
        
        // Actualizar estado del juego
        if (this.currentScreen === 'gameScreen') {
            this.updateGameState(gameData);
        }
    }
    
    updatePlayersList(players) {
        this.playersList.innerHTML = '';
        Object.values(players).forEach(player => {
            const playerDiv = document.createElement('div');
            playerDiv.className = 'player-item';
            playerDiv.textContent = `${player.name} ${player.connected ? '🟢' : '🔴'}`;
            this.playersList.appendChild(playerDiv);
        });
    }
    
    setupPlayerNames(players) {
        const playersList = Object.entries(players);
        const myPlayer = playersList.find(([id]) => id === this.playerId);
        const opponent = playersList.find(([id]) => id !== this.playerId);
        
        if (myPlayer && opponent) {
            this.myPlayerNameDisplay.textContent = `👤 ${myPlayer[1].name} (Tú)`;
            this.opponentPlayerNameDisplay.textContent = `👤 ${opponent[1].name}`;
            this.opponentId = opponent[0];
        }
    }
    
    enableHostControls() {
        if (this.isHost) {
            this.startBtn.disabled = false;
            this.gameStatusDisplay.textContent = 'Listo para comenzar';
        } else {
            this.gameStatusDisplay.textContent = 'Esperando que el host inicie la ronda';
        }
    }
    
    updateGameState(gameData) {
        const state = gameData.gameState;
        
        // Actualizar displays
        this.roundDisplay.textContent = state.round;
        this.currentLetterDisplay.textContent = state.currentLetter || '-';
        this.timeLimitInput.value = state.timeLimit;
        
        // Actualizar timer
        if (state.status === 'playing' && state.timeLeft > 0) {
            this.updateTimerDisplay(state.timeLeft);
            this.startLocalTimer(state.timeLeft);
        } else {
            this.stopLocalTimer();
        }
        
        // Actualizar estado de botones y campos
        this.updateUIForGameState(state.status);
        
        // Actualizar respuestas del oponente
        if (gameData.answers && gameData.answers[this.opponentId]) {
            this.updateOpponentAnswers(gameData.answers[this.opponentId]);
        }
        
        // Actualizar puntajes
        if (gameData.scores) {
            this.updateScores(gameData.scores);
        }
        
        // Actualizar historial
        if (gameData.history) {
            this.updateHistory(gameData.history);
        }
    }
    
    updateUIForGameState(status) {
        switch (status) {
            case 'waiting':
                this.enableInputs(false);
                this.startBtn.disabled = !this.isHost;
                this.stopBtn.disabled = true;
                this.scoreBtn.disabled = true;
                this.newRoundBtn.disabled = true;
                this.myScoreInput.disabled = true;
                this.gameStatusDisplay.textContent = this.isHost ? 'Listo para comenzar' : 'Esperando que inicie el host';
                break;
                
            case 'playing':
                this.enableInputs(true);
                this.startBtn.disabled = true;
                this.stopBtn.disabled = false;
                this.scoreBtn.disabled = true;
                this.newRoundBtn.disabled = true;
                this.myScoreInput.disabled = true;
                this.gameStatusDisplay.textContent = 'Jugando...';
                if (this.myInputs.nombre) {
                    this.myInputs.nombre.focus();
                }
                break;
                
            case 'scoring':
                this.enableInputs(false);
                this.startBtn.disabled = true;
                this.stopBtn.disabled = true;
                this.scoreBtn.disabled = false;
                this.newRoundBtn.disabled = true;
                this.myScoreInput.disabled = false;
                this.gameStatusDisplay.textContent = 'Calculando puntos...';
                break;
                
            case 'scored':
                this.enableInputs(false);
                this.startBtn.disabled = true;
                this.stopBtn.disabled = true;
                this.scoreBtn.disabled = true;
                this.newRoundBtn.disabled = !this.isHost;
                this.myScoreInput.disabled = true;
                this.gameStatusDisplay.textContent = this.isHost ? 'Puedes iniciar nueva ronda' : 'Esperando nueva ronda';
                break;
        }
    }
    
    async startRound() {
        if (!this.isHost) return;
        
        try {
            const letter = this.getRandomLetter();
            const timeLimit = parseInt(this.timeLimitInput.value);
            
            await this.gameRef.update({
                'gameState.status': 'playing',
                'gameState.currentLetter': letter,
                'gameState.timeLeft': timeLimit,
                'gameState.timeLimit': timeLimit,
                'gameState.startTime': firebase.firestore.FieldValue.serverTimestamp(),
                // Limpiar respuestas de la ronda anterior
                [`answers.${this.playerId}`]: {},
                [`answers.${this.opponentId}`]: {}
            });
            
        } catch (error) {
            console.error('Error starting round:', error);
        }
    }
    
    async stopRound() {
        try {
            await this.gameRef.update({
                'gameState.status': 'scoring',
                'gameState.timeLeft': 0
            });
        } catch (error) {
            console.error('Error stopping round:', error);
        }
    }
    
    getRandomLetter() {
        return this.letters[Math.floor(Math.random() * this.letters.length)];
    }
    
    startLocalTimer(timeLeft) {
        this.stopLocalTimer();
        
        this.timer = setInterval(async () => {
            timeLeft--;
            this.updateTimerDisplay(timeLeft);
            
            // Actualizar tiempo en Firebase solo si somos el host
            if (this.isHost) {
                try {
                    await this.gameRef.update({
                        'gameState.timeLeft': timeLeft
                    });
                } catch (error) {
                    console.error('Error updating timer:', error);
                }
            }
            
            if (timeLeft <= 0) {
                this.stopLocalTimer();
                if (this.isHost) {
                    this.stopRound();
                }
            }
        }, 1000);
    }
    
    stopLocalTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    
    updateTimerDisplay(timeLeft) {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        this.timerDisplay.textContent = formattedTime;
        
        this.timerDisplay.className = '';
        if (timeLeft <= 10) {
            this.timerDisplay.classList.add('danger');
        } else if (timeLeft <= 30) {
            this.timerDisplay.classList.add('warning');
        }
    }
    
    enableInputs(enabled) {
        Object.values(this.myInputs).forEach(input => input.disabled = !enabled);
    }
    
    async updateMyAnswers() {
        const answers = {};
        this.categories.forEach(category => {
            answers[category] = this.myInputs[category].value;
        });
        
        try {
            await this.gameRef.update({
                [`answers.${this.playerId}`]: answers
            });
        } catch (error) {
            console.error('Error updating answers:', error);
        }
    }
    
    updateOpponentAnswers(answers) {
        this.categories.forEach(category => {
            if (this.opponentInputs[category]) {
                this.opponentInputs[category].value = answers[category] || '';
            }
        });
    }
    
    async updateMyScore() {
        const score = parseInt(this.myScoreInput.value) || 0;
        
        try {
            await this.gameRef.update({
                [`scores.${this.playerId}.currentRoundScore`]: score
            });
        } catch (error) {
            console.error('Error updating score:', error);
        }
    }
    
    async calculateScores() {
        const myScore = parseInt(this.myScoreInput.value) || 0;
        
        try {
            // Obtener datos actuales
            const gameDoc = await this.gameRef.get();
            const gameData = gameDoc.data();
            
            const currentScores = gameData.scores[this.playerId];
            const newTotal = (currentScores.total || 0) + myScore;
            
            await this.gameRef.update({
                [`scores.${this.playerId}.total`]: newTotal,
                [`scores.${this.playerId}.rounds`]: firebase.firestore.FieldValue.arrayUnion({
                    round: gameData.gameState.round,
                    score: myScore,
                    letter: gameData.gameState.currentLetter
                }),
                'gameState.status': 'scored'
            });
            
        } catch (error) {
            console.error('Error calculating scores:', error);
        }
    }
    
    updateScores(scores) {
        if (scores[this.playerId]) {
            this.myTotalDisplay.textContent = scores[this.playerId].total || 0;
        }
        
        if (scores[this.opponentId]) {
            this.opponentTotalDisplay.textContent = scores[this.opponentId].total || 0;
            this.opponentScoreInput.value = scores[this.opponentId].currentRoundScore || 0;
        }
    }
    
    async prepareNewRound() {
        if (!this.isHost) return;
        
        try {
            const gameDoc = await this.gameRef.get();
            const gameData = gameDoc.data();
            
            await this.gameRef.update({
                'gameState.status': 'waiting',
                'gameState.round': gameData.gameState.round + 1,
                'gameState.currentLetter': '',
                'gameState.timeLeft': 0,
                // Limpiar scores de ronda actual
                [`scores.${this.playerId}.currentRoundScore`]: 0,
                [`scores.${this.opponentId}.currentRoundScore`]: 0
            });
            
            // Limpiar campos localmente
            this.clearMyInputs();
            
        } catch (error) {
            console.error('Error preparing new round:', error);
        }
    }
    
    clearMyInputs() {
        Object.values(this.myInputs).forEach(input => input.value = '');
        this.myScoreInput.value = 0;
    }
    
    updateHistory(history) {
        this.historyDisplay.innerHTML = '';
        
        history.slice(-5).reverse().forEach(round => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            
            const myData = round.players[this.playerId];
            const opponentData = round.players[this.opponentId];
            
            historyItem.innerHTML = `
                <h4>Ronda ${round.round} - Letra: ${round.letter}</h4>
                <div class="history-scores">
                    <span>${myData ? myData.name : 'Tú'}: ${myData ? myData.score : 0} puntos</span>
                    <span>${opponentData ? opponentData.name : 'Oponente'}: ${opponentData ? opponentData.score : 0} puntos</span>
                </div>
            `;
            
            this.historyDisplay.appendChild(historyItem);
        });
    }
    
    async updateGameSettings() {
        if (!this.isHost) return;
        
        try {
            const timeLimit = parseInt(this.timeLimitInput.value);
            await this.gameRef.update({
                'gameState.timeLimit': timeLimit
            });
        } catch (error) {
            console.error('Error updating settings:', error);
        }
    }
    
    async leaveGame() {
        await this.disconnectFromGame();
    }
    
    async disconnectFromGame() {
        try {
            if (this.gameRef && this.playerId) {
                await this.gameRef.update({
                    [`players.${this.playerId}.connected`]: false
                });
            }
            
            this.cleanup();
            this.returnToLobby();
            
        } catch (error) {
            console.error('Error disconnecting:', error);
            this.cleanup();
            this.returnToLobby();
        }
    }
    
    cleanup() {
        if (this.unsubscribe) {
            this.unsubscribe();
            this.unsubscribe = null;
        }
        
        this.stopLocalTimer();
        
        this.gameRef = null;
        this.gameCode = null;
        this.playerId = null;
        this.playerName = null;
        this.opponentId = null;
        this.isHost = false;
    }
    
    returnToLobby() {
        this.showScreen('lobbyScreen');
        
        // Limpiar campos
        this.playerNameInput.value = '';
        this.joinPlayerNameInput.value = '';
        this.gameCodeInput.value = '';
        this.clearMyInputs();
    }
    
    showScreen(screenId) {
        // Ocultar todas las pantallas
        this.lobbyScreen.classList.add('hidden');
        this.waitingScreen.classList.add('hidden');
        this.gameScreen.classList.add('hidden');
        
        // Mostrar la pantalla seleccionada
        document.getElementById(screenId).classList.remove('hidden');
        this.currentScreen = screenId;
    }
}

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    new MultiplayerTutifrutti();
});