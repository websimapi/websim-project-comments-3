// Global mapping for game characters
const characters = {}; // username -> { avatar (the <a> element), pos: { left, top } }
const processedCommentIds = new Set();
const userCommandQueue = new Map(); // Maps username to their command queue
const userActivityCount = new Map(); // Maps username to their command/comment count

// Helper to pause and resume animations - moved to global scope
function pauseAnimations(avatar) {
  // Store current animation states
  const states = {
    spinning: avatar.dataset.spinning === "true",
    bouncing: avatar.dataset.bouncing === "true",
    waving: avatar.dataset.waving === "true",
    drifting: avatar.dataset.drifting === "true",
    wiggling: avatar.dataset.wiggling === "true",
    rotating: avatar.dataset.rotating === "true",
    growing: avatar.dataset.growing === "true",
    shrinking: avatar.dataset.shrinking === "true",
    dancing: avatar.dataset.dancing === "true",
    flipping: avatar.dataset.flipping === "true",
    blinking: avatar.dataset.blinking === "true",
    shaking: avatar.dataset.shaking === "true",
    pulsing: avatar.dataset.pulsing === "true",
    flashing: avatar.dataset.flashing === "true",
    fading: avatar.dataset.fading === "true"
  };

  // Clear all animations
  avatar.style.animation = "";
  avatar.style.transform = "";
  avatar.classList.remove(
    "wiggle-toggle", "shake-toggle", 
    "pulse-toggle", "flash-toggle"
  );

  // Clear all intervals
  clearInterval(avatar._rotateInterval);
  clearInterval(avatar._growInterval);
  clearInterval(avatar._shrinkInterval);
  clearInterval(avatar._danceInterval);
  clearInterval(avatar._flipInterval);
  clearInterval(avatar._blinkInterval);
  clearInterval(avatar._bounceInterval);
  clearInterval(avatar._waveInterval);
  clearInterval(avatar._driftInterval);
  clearInterval(avatar._fadeInterval);

  return states;
}

function resumeAnimations(avatar, states) {
  if (states.spinning) commandSpinToggle(avatar);
  if (states.bouncing) commandBounceToggle(avatar);
  if (states.waving) commandWaveToggle(avatar);
  if (states.drifting) commandDriftToggle(avatar);
  if (states.wiggling) commandWiggleToggle(avatar);
  if (states.rotating) commandRotateToggle(avatar);
  if (states.growing) commandGrowToggle(avatar);
  if (states.shrinking) commandShrinkToggle(avatar);
  if (states.dancing) commandDance(avatar);
  if (states.flipping) commandFlip(avatar);
  if (states.blinking) commandBlinkToggle(avatar);
  if (states.shaking) commandShakeToggle(avatar);
  if (states.pulsing) commandPulseToggle(avatar);
  if (states.flashing) commandFlashToggle(avatar);
  if (states.fading) commandFadeToggle(avatar);
}

function extractCommandParameter(text, command) {
  const regex = new RegExp("\\b" + command + "\\s+(\\w+)", "i");
  const match = text.match(regex);
  return match ? match[1].toLowerCase() : null;
}

function isMovementCommand(commandText) {
  return commandText.startsWith("movement") || 
         commandText.includes("move up") || 
         commandText.includes("move down") || 
         commandText.includes("move left") || 
         commandText.includes("move right");
}

function isCommand(text) {
  const commandKeywords = [
    'move', 'jump', 'rotate', 'grow', 'shrink', 'dance',
    'flip', 'blink', 'wiggle', 'color', 'shake', 'pulse',
    'flash', 'spin', 'bounce', 'wave', 'drift', 'fade',
    'movement'
  ];
  
  return commandKeywords.some(keyword => text.toLowerCase().includes(keyword));
}

function showSpeechBubble(avatar, text) {
  // Get username from avatar's image alt attribute
  const username = avatar.querySelector('img').alt;
  // Remove any existing speech bubble associated with this avatar
  const existingBubble = document.body.querySelector(`.speech-bubble[data-username="${username}"]`);
  if (existingBubble) {
    existingBubble.remove();
  }

  const bubble = document.createElement('div');
  bubble.className = 'speech-bubble';
  bubble.textContent = text;
  bubble.setAttribute('data-username', username);
  bubble.style.visibility = 'hidden';
  bubble.style.position = 'absolute';
  document.body.appendChild(bubble);

  const bubbleRect = bubble.getBoundingClientRect();
  const avatarRect = avatar.getBoundingClientRect();

  const offset = 10; // gap between avatar and bubble
  let left = avatarRect.right + offset;
  let top = avatarRect.top + (avatarRect.height - bubbleRect.height) / 2;

  // If bubble overflows the right edge of the window, position it to the left of the avatar
  if (left + bubbleRect.width > window.innerWidth - 10) {
    left = avatarRect.left - bubbleRect.width - offset;
    bubble.classList.add('left-side');
  } else {
    bubble.classList.remove('left-side');
  }

  // Clamp horizontal position within a margin of 10 pixels
  if (left < 10) {
    left = 10;
  }
  // Ensure vertical position is within screen boundaries
  if (top < 10) {
    top = 10;
  }
  if (top + bubbleRect.height > window.innerHeight - 10) {
    top = window.innerHeight - bubbleRect.height - 10;
  }

  bubble.style.left = `${left}px`;
  bubble.style.top = `${top}px`;
  bubble.style.visibility = 'visible';

  // Remove the bubble after 5 seconds
  setTimeout(() => {
    bubble.remove();
  }, 5000);
}

async function processCommand(username, commandText) {
  // Increment user's activity count
  userActivityCount.set(username, (userActivityCount.get(username) || 0) + 1);
  updateLeaderboard();

  const charData = characters[username];
  if (!charData) return;

  // Initialize queue for this user if it doesn't exist
  if (!userCommandQueue.has(username)) {
    userCommandQueue.set(username, Promise.resolve());
  }

  // If it's not a command, show speech bubble and queue it up
  if (!isCommand(commandText)) {
    const queuedAction = async () => {
      showSpeechBubble(charData.avatar, commandText);
      // Wait for the speech bubble duration
      await new Promise(resolve => setTimeout(resolve, 5000));
    };
    
    userCommandQueue.set(
      username,
      userCommandQueue.get(username).then(queuedAction)
    );
    return;
  }

  // If it's a movement command, queue it up
  if (isMovementCommand(commandText)) {
    const queuedCommand = async () => {
      const states = pauseAnimations(charData.avatar);
      
      try {
        if (commandText.startsWith("movement")) {
          const coordPattern = /movement \[([\d,\s]+)\]/;
          const match = commandText.match(coordPattern);
          if (match) {
            const coords = match[1].split(',').map(Number);
            const points = [];
            for (let i = 0; i < coords.length; i += 2) {
              points.push({x: coords[i], y: coords[i + 1]});
            }
            await animateAlongPath(charData.avatar, points);
          }
        } else {
          let { left, top } = charData.pos;
          const moveDistance = 20;
          let posChanged = false;

          if (commandText.includes("move up")) {
            top = Math.max(0, top - moveDistance);
            posChanged = true;
          }
          if (commandText.includes("move down")) {
            top = Math.min(window.innerHeight - 60, top + moveDistance);
            posChanged = true;
          }
          if (commandText.includes("move left")) {
            left = Math.max(0, left - moveDistance);
            posChanged = true;
          }
          if (commandText.includes("move right")) {
            left = Math.min(window.innerWidth - 60, left + moveDistance);
            posChanged = true;
          }

          if (posChanged) {
            charData.pos.left = left;
            charData.pos.top = top;
            charData.avatar.style.transition = "left 0.3s ease-out, top 0.3s ease-out";
            charData.avatar.style.left = left + 'px';
            charData.avatar.style.top = top + 'px';
            await new Promise(resolve => setTimeout(resolve, 300));
            charData.avatar.style.transition = "";
          }
        }
      } finally {
        resumeAnimations(charData.avatar, states);
      }
    };

    // Queue the movement command
    userCommandQueue.set(
      username,
      userCommandQueue.get(username).then(queuedCommand)
    );
    return;
  }

  // Non-movement commands execute immediately
  if (commandText.includes("jump")) {
    commandJump(charData.avatar);
  }
  if (commandText.includes("rotate")) {
    commandRotateToggle(charData.avatar);
  }
  if (commandText.includes("grow")) {
    commandGrowToggle(charData.avatar);
  }
  if (commandText.includes("shrink")) {
    commandShrinkToggle(charData.avatar);
  }
  if (commandText.includes("dance")) {
    commandDance(charData.avatar);
  }
  if (commandText.includes("flip")) {
    commandFlip(charData.avatar);
  }
  if (commandText.includes("blink")) {
    commandBlinkToggle(charData.avatar);
  }
  if (commandText.includes("wiggle")) {
    commandWiggleToggle(charData.avatar);
  }
  if (/\bcolor\b/.test(commandText)) {
    const colorParam = extractCommandParameter(commandText, "color");
    commandColor(charData.avatar, colorParam);
  }
  if (commandText.includes("shake")) {
    commandShakeToggle(charData.avatar);
  }
  if (commandText.includes("pulse")) {
    commandPulseToggle(charData.avatar);
  }
  if (commandText.includes("flash")) {
    commandFlashToggle(charData.avatar);
  }
  if (commandText.includes("spin")) {
    commandSpinToggle(charData.avatar);
  }
  if (commandText.includes("bounce")) {
    commandBounceToggle(charData.avatar);
  }
  if (commandText.includes("wave")) {
    commandWaveToggle(charData.avatar);
  }
  if (commandText.includes("drift")) {
    commandDriftToggle(charData.avatar);
  }
  if (commandText.includes("fade")) {
    commandFadeToggle(charData.avatar);
  }
}

// Command Functions
function commandJump(avatar) {
  const originalTop = parseFloat(avatar.style.top);
  avatar.style.transition = "top 0.3s ease-out";
  avatar.style.top = (originalTop - 50) + "px";
  setTimeout(() => {
    avatar.style.top = originalTop + "px";
  }, 300);
}

function commandRotateToggle(avatar) {
  if (avatar.dataset.rotating === "true") {
    clearInterval(avatar._rotateInterval);
    avatar.dataset.rotating = "false";
    avatar.style.animation = "";
  } else {
    avatar.dataset.rotating = "true";
    avatar._rotateInterval = setInterval(() => {
      avatar.style.animation = "rotateCommand 1s linear";
      setTimeout(() => {
        avatar.style.animation = "";
      }, 1000);
    }, 3000);
  }
  updateActiveEffectsLabel(avatar);
}

function commandGrowToggle(avatar) {
  if (avatar.dataset.growing === "true") {
    clearInterval(avatar._growInterval);
    avatar.dataset.growing = "false";
    avatar.style.transform = "";
  } else {
    avatar.dataset.growing = "true";
    avatar._growInterval = setInterval(() => {
      avatar.style.transition = "transform 0.3s ease-out";
      avatar.style.transform = "scale(1.5)";
      setTimeout(() => {
        avatar.style.transform = "";
      }, 300);
    }, 1000);
  }
  updateActiveEffectsLabel(avatar);
}

function commandShrinkToggle(avatar) {
  if (avatar.dataset.shrinking === "true") {
    clearInterval(avatar._shrinkInterval);
    avatar.dataset.shrinking = "false";
    avatar.style.transform = "";
  } else {
    avatar.dataset.shrinking = "true";
    avatar._shrinkInterval = setInterval(() => {
      avatar.style.transition = "transform 0.3s ease-out";
      avatar.style.transform = "scale(0.5)";
      setTimeout(() => {
        avatar.style.transform = "";
      }, 300);
    }, 1000);
  }
  updateActiveEffectsLabel(avatar);
}

function commandDance(avatar) {
  if (avatar.dataset.dancing === "true") {
    clearInterval(avatar._danceInterval);
    avatar.dataset.dancing = "false";
  } else {
    avatar.dataset.dancing = "true";
    avatar._danceInterval = setInterval(() => {
      commandJump(avatar);
      commandRotateToggle(avatar);
      commandGrowToggle(avatar);
    }, 1500);
  }
  updateActiveEffectsLabel(avatar);
}

function commandFlip(avatar) {
  if (avatar.dataset.flipping === "true") {
    clearInterval(avatar._flipInterval);
    avatar.dataset.flipping = "false";
  } else {
    avatar.dataset.flipping = "true";
    avatar._flipInterval = setInterval(() => {
      const originalTransform = avatar.style.transform || "";
      avatar.style.transition = "transform 0.3s ease-out";
      avatar.style.transform = originalTransform + " scaleX(-1)";
      setTimeout(() => {
        avatar.style.transform = originalTransform;
      }, 300);
    }, 3000);
  }
  updateActiveEffectsLabel(avatar);
}

function commandBlinkToggle(avatar) {
  if (avatar.dataset.blinking === "true") {
    clearInterval(avatar._blinkInterval);
    avatar.dataset.blinking = "false";
    avatar.style.opacity = "1";
  } else {
    avatar.dataset.blinking = "true";
    avatar._blinkInterval = setInterval(() => {
      avatar.style.opacity = (avatar.style.opacity === "1" ? "0" : "1");
    }, 500);
  }
  updateActiveEffectsLabel(avatar);
}

function commandWiggleToggle(avatar) {
  if (avatar.dataset.wiggling === "true") {
    avatar.classList.remove("wiggle-toggle");
    avatar.dataset.wiggling = "false";
  } else {
    avatar.dataset.wiggling = "true";
    avatar.classList.add("wiggle-toggle");
  }
  updateActiveEffectsLabel(avatar);
}

function commandColor(avatar, param) {
  const img = avatar.querySelector('img');
  img.classList.remove("rainbow-tint");
  
  if (param && param === "rainbow") {
    img.classList.add("rainbow-tint");
    img.style.filter = "";
  } else {
    let hue;
    const mapping = {
      red: 0,
      orange: 30,
      yellow: 60,
      green: 120,
      blue: 240,
      purple: 280,
      pink: 330,
      cyan: 180
    };
    if (param && mapping.hasOwnProperty(param)) {
      hue = mapping[param];
    } else {
      hue = Math.floor(Math.random() * 360);
    }
    img.style.filter = `sepia(100%) saturate(1000%) hue-rotate(${hue}deg)`;
  }
  avatar.dataset.colorEffect = param ? param : "random";
  updateActiveEffectsLabel(avatar);
}

function commandShakeToggle(avatar) {
  if (avatar.dataset.shaking === "true") {
    avatar.classList.remove("shake-toggle");
    avatar.dataset.shaking = "false";
  } else {
    avatar.dataset.shaking = "true";
    avatar.classList.add("shake-toggle");
  }
  updateActiveEffectsLabel(avatar);
}

function commandPulseToggle(avatar) {
  if (avatar.dataset.pulsing === "true") {
    avatar.classList.remove("pulse-toggle");
    avatar.dataset.pulsing = "false";
  } else {
    avatar.dataset.pulsing = "true";
    avatar.classList.add("pulse-toggle");
  }
  updateActiveEffectsLabel(avatar);
}

function commandFlashToggle(avatar) {
  if (avatar.dataset.flashing === "true") {
    avatar.classList.remove("flash-toggle");
    avatar.dataset.flashing = "false";
  } else {
    avatar.dataset.flashing = "true";
    avatar.classList.add("flash-toggle");
  }
  updateActiveEffectsLabel(avatar);
}

function commandSpinToggle(avatar) {
  if (avatar.dataset.spinning === "true") {
    avatar.style.animation = avatar.style.animation.replace(/\bspin\s+\d+s\s+linear\s+infinite\b/, "");
    avatar.dataset.spinning = "false";
  } else {
    avatar.dataset.spinning = "true";
    const currentAnimation = avatar.style.animation;
    avatar.style.animation = (currentAnimation ? currentAnimation + ", " : "") + "spin 2s linear infinite";
  }
  updateActiveEffectsLabel(avatar);
}

function commandBounceToggle(avatar) {
  if (avatar.dataset.bouncing === "true") {
    clearInterval(avatar._bounceInterval);
    avatar.dataset.bouncing = "false";
    avatar.style.transform = "";
  } else {
    avatar.dataset.bouncing = "true";
    let bounceUp = true;
    avatar._bounceInterval = setInterval(() => {
      avatar.style.transition = "transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)";
      avatar.style.transform = bounceUp ? "translateY(-20px)" : "translateY(0)";
      bounceUp = !bounceUp;
    }, 500);
  }
  updateActiveEffectsLabel(avatar);
}

function commandWaveToggle(avatar) {
  if (avatar.dataset.waving === "true") {
    clearInterval(avatar._waveInterval);
    avatar.dataset.waving = "false";
    avatar.style.transform = "";
  } else {
    avatar.dataset.waving = "true";
    let angle = 0;
    avatar._waveInterval = setInterval(() => {
      angle += 5;
      const y = Math.sin(angle * Math.PI / 180) * 10;
      avatar.style.transform = `translateY(${y}px)`;
    }, 50);
  }
  updateActiveEffectsLabel(avatar);
}

function commandDriftToggle(avatar) {
  if (avatar.dataset.drifting === "true") {
    clearInterval(avatar._driftInterval);
    avatar.dataset.drifting = "false";
    avatar.style.transform = "";
  } else {
    avatar.dataset.drifting = "true";
    let angle = 0;
    const startLeft = parseFloat(avatar.style.left);
    const startTop = parseFloat(avatar.style.top);
    avatar._driftInterval = setInterval(() => {
      angle += 2;
      const radius = 30;
      const x = Math.cos(angle * Math.PI / 180) * radius;
      const y = Math.sin(angle * Math.PI / 180) * radius;
      avatar.style.left = (startLeft + x) + 'px';
      avatar.style.top = (startTop + y) + 'px';
    }, 50);
  }
  updateActiveEffectsLabel(avatar);
}

function commandFadeToggle(avatar) {
  if (avatar.dataset.fading === "true") {
    clearInterval(avatar._fadeInterval);
    avatar.dataset.fading = "false";
    avatar.style.opacity = "1";
  } else {
    avatar.dataset.fading = "true";
    let opacity = 1;
    let fadeOut = true;
    avatar._fadeInterval = setInterval(() => {
      opacity = fadeOut ? Math.max(0.2, opacity - 0.1) : Math.min(1, opacity + 0.1);
      avatar.style.opacity = opacity;
      if (opacity <= 0.2 || opacity >= 1) fadeOut = !fadeOut;
    }, 100);
  }
  updateActiveEffectsLabel(avatar);
}

function displayActiveEffects(avatar) {
  const effects = [];
  if (avatar.dataset.dancing === "true") effects.push("dance");
  if (avatar.dataset.blinking === "true") effects.push("blink");
  if (avatar.dataset.wiggling === "true") effects.push("wiggle");
  if (avatar.dataset.colorEffect) effects.push("color: " + avatar.dataset.colorEffect);
  if (avatar.dataset.shaking === "true") effects.push("shake");
  if (avatar.dataset.pulsing === "true") effects.push("pulse");
  if (avatar.dataset.flashing === "true") effects.push("flash");
  if (avatar.dataset.growing === "true") effects.push("grow");
  if (avatar.dataset.shrinking === "true") effects.push("shrink");
  if (avatar.dataset.flipping === "true") effects.push("flip");
  if (avatar.dataset.rotating === "true") effects.push("rotate");
  if (avatar.dataset.spinning === "true") effects.push("spin");
  if (avatar.dataset.bouncing === "true") effects.push("bounce");
  if (avatar.dataset.waving === "true") effects.push("wave");
  if (avatar.dataset.drifting === "true") effects.push("drift");
  if (avatar.dataset.fading === "true") effects.push("fade");
  
  // Get username from the avatar's title attribute (removing @ prefix)
  const username = avatar.querySelector('img').title.substring(1);
  
  const overlay = document.createElement('div');
  overlay.className = 'effect-overlay';
  
  // Create the effects text element
  const effectsText = document.createElement('div');
  effectsText.textContent = effects.length ? 'Active effects: ' + effects.join(', ') : 'No active effects';
  overlay.appendChild(effectsText);
  
  // Create profile link with emoji icon
  const profileLink = document.createElement('a');
  profileLink.href = `https://websim.ai/@${username}`;
  profileLink.className = 'profile-link';
  profileLink.textContent = '👤';
  profileLink.title = `Visit ${username}'s profile`;
  profileLink.onclick = (e) => {
    e.stopPropagation(); 
    window.location.href = profileLink.href;
  };
  overlay.appendChild(profileLink);
  
  const rect = avatar.getBoundingClientRect();
  overlay.style.position = 'absolute';
  overlay.style.left = rect.left + 'px';
  overlay.style.top = (rect.bottom + 5) + 'px';
  overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
  overlay.style.color = 'white';
  overlay.style.padding = '5px 10px';
  overlay.style.borderRadius = '5px';
  overlay.style.fontSize = '0.8rem';
  overlay.style.zIndex = '101';
  
  document.body.appendChild(overlay);
  
  setTimeout(() => {
    overlay.remove();
  }, 2000);
}

function updateActiveEffectsLabel(avatar) {
  // Placeholder for persistent active effects UI updates
}

function animateAlongPath(avatar, points) {
  if (points.length < 2) return Promise.resolve();
  
  return new Promise((resolve) => {
    const states = pauseAnimations(avatar);
    let currentPoint = 0;
    
    function moveToNextPoint() {
      if (currentPoint >= points.length) {
        resumeAnimations(avatar, states);
        resolve();
        return;
      }
      
      const { x, y } = points[currentPoint];
      avatar.style.transition = "left 0.5s ease-out, top 0.5s ease-out";
      avatar.style.left = `${x}px`;
      avatar.style.top = `${y}px`;
      
      currentPoint++;
      setTimeout(moveToNextPoint, 500);
    }
    
    moveToNextPoint();
  });
}

function updateLeaderboard() {
  const leaderboardList = document.querySelector('.leaderboard-list');
  if (!leaderboardList) return;

  // Convert map to array and sort by count
  const sortedUsers = Array.from(userActivityCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10); // Get top 10

  leaderboardList.innerHTML = sortedUsers.map(([username, count], index) => `
    <a href="https://websim.ai/@${username}" class="leaderboard-link">
      <div class="leaderboard-item">
        <span class="leaderboard-rank">${index + 1}</span>
        <img 
          class="leaderboard-avatar" 
          src="https://images.websim.ai/avatar/${username}" 
          alt="${username}"
        />
        <span class="leaderboard-username">@${username}</span>
        <span class="leaderboard-count">${count}</span>
      </div>
    </a>
  `).join('');
}