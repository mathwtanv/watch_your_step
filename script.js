const rollBtn = document.getElementById("roll-btn");
const stopBtn = document.getElementById("stop-btn");
const turnIndicator = document.getElementById("turn-indicator");
const diceResult = document.getElementById("dice-result");
const scoresDiv = document.getElementById("scores");
const winnerDiv = document.getElementById("winner");
const tokensDiv = document.getElementById("tokens");


const numPlayers = 4;
const steps = 10; // 0–9
let currentPlayer = 1;
let positions = {};
let scores = {};
let stopped = {};
let gameOver = false;
let gameOverAfterRound = false;


let moveCounter = 1;            // increments whenever somebody moves
let lastMoved = {};             // timestamp (counter) of last move per player
for (let p = 1; p <= numPlayers; p++) lastMoved[p] = 0;

let sunk = {};
for (let p = 1; p <= numPlayers; p++) sunk[p] = false;


// === Coordinates for each step (you can adjust manually) ===
// Format: [x, y] relative to board image
const coords = {
  0: [2, 460],   // dock/start
  1: [90, 375],
  2: [145, 311],
  3: [190, 250],
  4: [275, 255],
  5: [365, 235],
  6: [480, 260],
  7: [540, 210],
  8: [573, 163],
  9: [630, 120],  // final rock

  10: [530, 100], 
};

const playerColors = {
  1: '#5c9cff',
  2: '#ff5c5c',
  3: '#f5a623',
  4: '#2ec46c'
};

const infoBtn = document.getElementById('info-btn');
const rulesModal = document.getElementById('rules-modal');
const closeRules = document.getElementById('close-rules');

infoBtn.addEventListener('click', () => {
  rulesModal.style.display = 'block';
});

closeRules.addEventListener('click', () => {
  rulesModal.style.display = 'none';
});

// Close modal if click outside content
window.addEventListener('click', (e) => {
  if (e.target === rulesModal) {
    rulesModal.style.display = 'none';
  }
});

// === Init ===
for (let p = 1; p <= numPlayers; p++) {
  positions[p] = 0;
  scores[p] = 0;
  stopped[p] = false;
}

function renderTokens() {
  tokensDiv.innerHTML = "";

  let stepGroups = {};
  for (let p = 1; p <= numPlayers; p++) {
    if (sunk[p]) continue; // skip sunk tokens
    const step = positions[p];
    if (!(step in stepGroups)) stepGroups[step] = [];
    stepGroups[step].push(p);
  }

  for (const step in stepGroups) {
    const playersAtStep = stepGroups[step];
    if (step in coords) {
      const [x, y] = coords[step];
      playersAtStep.forEach((p, i) => {
        const token = document.createElement("div");
        token.classList.add("token", `player${p}`);
        token.style.left = `${x + 25}px`;
        token.style.top = `${y - i * 10}px`;
        token.style.zIndex = String(100 + i);
        tokensDiv.appendChild(token);
      });
    }
  }

  // update scoreboard text
  const scoresUl = document.getElementById("scores");
  scoresUl.innerHTML = "";

  const playerColors = {
  1: '#5c9cff',
  2: '#ff5c5c',
  3: '#f5a623',
  4: '#2ec46c'
};

for (let p = 1; p <= numPlayers; p++) {
  const li = document.createElement("li");
  li.innerHTML = `Player <span style="color:${playerColors[p]}; font-weight:bold;">${p}</span>: ${scores[p]}`;
  scoresUl.appendChild(li);
}
}


function rollDie() {
  return Math.floor(Math.random() * 6) + 1;
}

function nextPlayer() {
  let found = false;
  for (let i = 0; i < numPlayers; i++) {
    currentPlayer = (currentPlayer % numPlayers) + 1;
    if (!stopped[currentPlayer]) {
      found = true;
      break;
    }
  }
  if (!found) {
    endRound();
  } else {
    // turnIndicator.textContent = `Player ${currentPlayer}'s turn`;
    stopBtn.disabled = true;
  }
}



function updateScoreForPlayer(p) {
  // sinking = fell off past last step
  if (positions[p] >= steps) {
    scores[p] -= 1; 
  }
  // stopping safely on the path
  else if (positions[p] >= 6 && positions[p] <= 8) {
    scores[p] += 1;
  }
  else if (positions[p] === 9) {
    scores[p] += 3;
  }

  // if a player reaches 12, mark to end after round
  if (scores[p] >= 12) {
    gameOverAfterRound = true;
  }

  renderTokens(); // refresh scoreboard
}


function endRound() {
  // Award +2 to furthest ahead players who didn’t sink
  let furthest = 0;
  let furthestPlayers = [];
  for (let p = 1; p <= numPlayers; p++) {
    if (!sunk[p] && positions[p] < steps) {
      if (positions[p] > furthest) {
        furthest = positions[p];
        furthestPlayers = [p];
      } else if (positions[p] === furthest) {
        furthestPlayers.push(p);
      }
    }
  }
  furthestPlayers.forEach(p => scores[p] += 2);

  renderTokens();

  // 2️⃣ Check if anyone reached 12 points this round
  let maxScore = Math.max(...Object.values(scores));
  if (maxScore >= 12) {
    // Game ends immediately
    let winners = [];
    for (let p = 1; p <= numPlayers; p++) {
      if (scores[p] === maxScore) winners.push(p);
    }

    // Only the player number is colored; "Player" stays normal
    const winnersText = winners
      .map(p => `Player <span style="color:${playerColors[p]}; font-weight:bold;">${p}</span>`)
      .join(', ');

    winnerDiv.innerHTML = `${winnersText} ${winners.length > 1 ? 'TIE' : 'WINS'} the game!`;

    gameOver = true;
    rollBtn.disabled = true;
    stopBtn.disabled = true;
    return; // Stop here — don’t reset tokens
  }

  // 3️⃣ If game not over, reset tokens for next round
  for (let p = 1; p <= numPlayers; p++) {
    positions[p] = 0;
    stopped[p] = false;
    sunk[p] = false;
  }

  currentPlayer = 1;
  turnIndicator.textContent = `Player ${currentPlayer}'s turn`;

  // 4️⃣ Disable roll until first stop click
  rollBtn.disabled = true;
  stopBtn.disabled = false;

  renderTokens();
}


// Stop button handler
stopBtn.addEventListener("click", () => {
  stopped[currentPlayer] = true;
  updateScoreForPlayer(currentPlayer); // award points

  // Enable roll button for next turn
  if (!gameOver) {
    rollBtn.disabled = false;
    nextPlayer();
  }
});

rollBtn.addEventListener("click", () => {
  if (gameOver) return;
  

  const roll = rollDie();
  diceResult.innerHTML = `Player <span style="color:${playerColors[currentPlayer]}; font-weight:bold;">${currentPlayer}</span> rolled ${roll}`;

  positions[currentPlayer] += roll;

  // record arrival time so stacking order reflects last arrival
  lastMoved[currentPlayer] = moveCounter++;
  
if (positions[currentPlayer] >= steps) {
  positions[currentPlayer] = 10;
  renderTokens();

  const token = tokensDiv.querySelector(`.player${currentPlayer}`);
  if (token) {
    setTimeout(() => {
      token.classList.add("sinking");
      setTimeout(() => {
        token.remove();

        // update score AFTER token vanishes
        updateScoreForPlayer(currentPlayer);

        renderTokens(); // refresh scoreboard

        // advance turn only after score + render
        nextPlayer();
      }, 600);
    }, 50);
  }

  sunk[currentPlayer] = true;
  stopped[currentPlayer] = true;
}

else {
  renderTokens();
  stopBtn.disabled = false;
}
});


renderTokens();


