// Charity Water Memory Game JavaScript

const board = document.getElementById('board');
const scoreDisplay = document.getElementById('score');
const movesDisplay = document.getElementById('moves');
const maxMovesDisplay = document.getElementById('max-moves');
const timeDisplay = document.getElementById('time');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const popup = document.getElementById('popup');

//Function that shows popup
function showPopup(message, type = 'info', duration = 3000) {
  if (!popup) return;
  popup.textContent = message;
  popup.className = `popup show ${type}`;

  clearTimeout(popup._timeout);
  popup._timeout = setTimeout(() => {
    popup.className = 'popup';
  }, duration);
}

const cardsData = ['💧', '🚰', '🌊', '🪣', '🏠', '🌍'];
const difficultySelect = document.getElementById('difficulty');

//Game difficulties
const gameModes = {
  easy: {
    time: 30,
    maxMoves: 12,
    matchScore: 10,
    mismatchPenalty: 1,
  },
  hard: {
    time: 20,
    maxMoves: 9,
    matchScore: 15,
    mismatchPenalty: 2,
  },
  challenge: {
    time: 10,
    maxMoves: 9,
    matchScore: 20,
    mismatchPenalty: 3,
  },
};

let selectedMode = 'easy';
let firstCard = null;
let secondCard = null;
let lockBoard = false;
let moves = 0;
let score = 0;
let matchedPairs = 0;
let timer = null;
let secondsElapsed = 0;
let gameStarted = false;
let hasErrors = false;
let maxMoves = gameModes[selectedMode].maxMoves;
let initialTime = gameModes[selectedMode].time;
let matchScore = gameModes[selectedMode].matchScore;
let mismatchPenalty = gameModes[selectedMode].mismatchPenalty;

function setMode(mode) {
  selectedMode = mode;
  const settings = gameModes[mode] || gameModes.easy;
  maxMoves = settings.maxMoves;
  initialTime = settings.time;
  matchScore = settings.matchScore;
  mismatchPenalty = settings.mismatchPenalty;
}

difficultySelect.addEventListener('change', (event) => {
  setMode(event.target.value);
  updateStats();
  timeDisplay.textContent = formatTime(initialTime);
});

function shuffle(array) {
  return array
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function updateStats() {
  scoreDisplay.textContent = score;
  movesDisplay.textContent = moves;
  maxMovesDisplay.textContent = maxMoves;
  timeDisplay.textContent = formatTime(secondsElapsed);
}

function endGame(message) {
  stopTimer();
  lockBoard = true;
  gameStarted = false;
  startBtn.disabled = false;
  showPopup(message, 'error', 3600);
}

function winGame(message) {
  playCheerSound();
  showConfetti();
  stopTimer();
  lockBoard = true;
  gameStarted = false;
  startBtn.disabled = false;

  showPopup(message, 'success', 3600);
}

// Timer functions
function startTimer() {
  clearInterval(timer);
  secondsElapsed = initialTime;
  timeDisplay.textContent = formatTime(secondsElapsed);
  timer = setInterval(() => {
    secondsElapsed -= 1;
    if (secondsElapsed <= 0) {
      secondsElapsed = 0;
      timeDisplay.textContent = formatTime(secondsElapsed);
      endGame('Time is up! Try again to improve your score.');
      return;
    }
    timeDisplay.textContent = formatTime(secondsElapsed);
  }, 1000);
}

function stopTimer() {
  clearInterval(timer);
}

//Makes card and handles selection and matching
function createCard(value) {
  const card = document.createElement('div');
  card.classList.add('card');
  card.dataset.value = value;
  card.textContent = '';

  card.addEventListener('click', () => {
    if (!gameStarted || lockBoard || card.classList.contains('matched') || card === firstCard) {
      return;
    }

    card.classList.add('flipped');
    card.textContent = value;

    if (!firstCard) {
      firstCard = card;
      return;
    }

    secondCard = card;
    moves += 1;

    if (firstCard.dataset.value === secondCard.dataset.value) {
      firstCard.classList.add('matched');
      secondCard.classList.add('matched');
      score += matchScore;
      matchedPairs += 1;

      if (matchedPairs === Math.floor(cardsData.length / 2) && !hasErrors) {
        secondsElapsed += 10;
        timeDisplay.textContent = formatTime(secondsElapsed);
        showPopup('Bonus! +10 seconds for perfect half!', 'success', 2600);
      }

      resetTurn();

      if (matchedPairs === cardsData.length) {
        winGame(`Great job! You finished in ${formatTime(secondsElapsed)} with ${moves} moves and ${score} score.`);
      }
    } else {
      lockBoard = true;
      hasErrors = true;
      score = Math.max(0, score - mismatchPenalty);
      setTimeout(() => {
        firstCard.classList.remove('flipped');
        secondCard.classList.remove('flipped');
        firstCard.textContent = '';
        secondCard.textContent = '';
        resetTurn();
      }, 800);
    }

    updateStats();

    if (gameStarted && matchedPairs !== cardsData.length && moves >= maxMoves) {
      endGame(`Game over! You used ${moves} moves and did not finish all pairs. Score: ${score}.`);
    }
  });

  return card;
}

function resetTurn() {
  [firstCard, secondCard] = [null, null];
  lockBoard = false;
}

//Handles boards and cards
function initializeBoard() {
  board.innerHTML = '';
  const deck = shuffle([...cardsData, ...cardsData]);

  deck.forEach((symbol) => {
    const cardElement = createCard(symbol);
    board.appendChild(cardElement);
  });
}

function playCheerSound() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
  oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
  oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5

  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.5);
}

function showConfetti() {
  const confettiContainer = document.createElement('div');
  confettiContainer.style.position = 'fixed';
  confettiContainer.style.top = '0';
  confettiContainer.style.left = '0';
  confettiContainer.style.width = '100%';
  confettiContainer.style.height = '100%';
  confettiContainer.style.pointerEvents = 'none';
  confettiContainer.style.zIndex = '1000';
  document.body.appendChild(confettiContainer);

  for (let i = 0; i < 100; i++) {
    const confetti = document.createElement('div');
    confetti.style.position = 'absolute';
    confetti.style.width = '10px';
    confetti.style.height = '10px';
    confetti.style.backgroundColor = ['#FFC907', '#2E9DF7', '#4FCB53', '#FF902A'][Math.floor(Math.random() * 4)];
    confetti.style.left = Math.random() * 100 + '%';
    confetti.style.animation = `fall ${Math.random() * 3 + 2}s linear`;
    confettiContainer.appendChild(confetti);
  }

  setTimeout(() => {
    document.body.removeChild(confettiContainer);
  }, 5000);
}

//Begins the game
function startGame() {
  selectedMode = difficultySelect.value || 'easy';
  setMode(selectedMode);

  moves = 0;
  score = 0;
  matchedPairs = 0;
  hasErrors = false;
  resetTurn();
  initializeBoard();
  updateStats();
  gameStarted = true;
  startBtn.disabled = true;
  lockBoard = true; // Prevent clicking during preview

  // Show cards for 3 seconds
  const allCards = document.querySelectorAll('.card');
  allCards.forEach(card => {
    card.classList.add('flipped');
    card.textContent = card.dataset.value;
  });
  setTimeout(() => {
    allCards.forEach(card => {
      card.classList.remove('flipped');
      card.textContent = '';
    });
    lockBoard = false; // Allow clicking after preview
    startTimer();
  }, 2000);
}

restartBtn.addEventListener('click', () => {
  startGame();
});

startBtn.addEventListener('click', () => {
  if (!gameStarted) {
    startGame();
  }
});

window.addEventListener('DOMContentLoaded', () => {
  initializeBoard();
  updateStats();
  timeDisplay.textContent = formatTime(initialTime);
});

