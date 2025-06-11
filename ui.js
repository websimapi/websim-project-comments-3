function createAvatarElement(username, index) {
  const avatarImg = document.createElement('img');
  avatarImg.className = 'floating-avatar';
  avatarImg.src = `https://images.websim.ai/avatar/${username}`;
  avatarImg.alt = username;
  avatarImg.title = `@${username}`;
  avatarImg.style.animationDelay = `${index * -0.3}s`;

  const link = document.createElement('a');
  link.href = `https://websim.ai/@${username}`;
  link.className = 'game-avatar';
  link.appendChild(avatarImg);

  const maxWidth = window.innerWidth - 60;
  let initialLeft = 10 + (index * 60) % (maxWidth > 0 ? maxWidth : 10);
  let initialTop = 10 + Math.floor((index * 60) / (maxWidth > 0 ? maxWidth : 10)) * 60;

  link.style.position = 'absolute';
  link.style.left = initialLeft + 'px';
  link.style.top = initialTop + 'px';

  link.addEventListener('click', (e) => {
    e.preventDefault();
    displayActiveEffects(link);
  });

  return link;
}

async function loadInitialCommenters(projectId, avatarSpace) {
  try {
    for await (const comments of commentPaginator(projectId)) {
      // Comments are already in chronological order from the API
      for (const { comment } of comments) {
        if (comment.author && comment.author.username) {
          try {
            const username = comment.author.username;
            if (!characters[username]) {
              const index = Object.keys(characters).length;
              const avatarLink = await createModifiedAvatarElement(username, index);
              avatarSpace.appendChild(avatarLink);
              characters[username] = {
                avatar: avatarLink,
                pos: {
                  left: parseInt(avatarLink.style.left, 10),
                  top: parseInt(avatarLink.style.top, 10)
                }
              };
            }
            const commandText = comment.raw_content ? comment.raw_content.toLowerCase() : "";
            processCommand(username, commandText);
            processedCommentIds.add(comment.id);
            await new Promise(resolve => setTimeout(resolve, 100)); 
          } catch (error) {
            console.warn('Error processing comment:', error);
            continue;
          }
        }
      }
    }
  } catch (error) {
    console.error('Error loading commenters:', error);
  }
}

async function updateCommenters(projectId, avatarSpace) {
  try {
    const comments = await fetchCommentPage(projectId);
    // Process comments in chronological order
    for (const { comment } of comments.data) {
      if (!processedCommentIds.has(comment.id)) {
        try {
          processedCommentIds.add(comment.id);
          if (comment.author && comment.author.username) {
            const username = comment.author.username;
            if (!characters[username]) {
              const index = Object.keys(characters).length;
              const avatarLink = await createModifiedAvatarElement(username, index);
              avatarSpace.appendChild(avatarLink);
              characters[username] = {
                avatar: avatarLink,
                pos: {
                  left: parseInt(avatarLink.style.left, 10),
                  top: parseInt(avatarLink.style.top, 10)
                }
              };
            }
            const commandText = comment.raw_content ? comment.raw_content.toLowerCase() : "";
            processCommand(username, commandText);
          }
        } catch (error) {
          console.warn('Error processing comment update:', error);
          continue;
        }
      }
    }
  } catch (error) {
    console.error('Error updating commenters:', error);
  }
}

function setupThumbnailMode() {
  const thumbnailUsers = [
    'maxbittker', 'rob', 'kat', 'sean', 
    'astoundingbutterfly24227262', 'OneshotFan123', 'cidy'
  ];
  document.body.classList.add('thumbnail-mode');
  document.body.classList.remove('game-mode');
  const avatarSpace = document.getElementById('avatar-space');
  avatarSpace.innerHTML = '';
  const containerWidth = window.innerWidth;
  const containerHeight = window.innerHeight;
  thumbnailUsers.forEach((username, index) => {
    const avatarLink = createAvatarElement(username, index);
    const size = getRandomSize() * 2;
    const avatarImg = avatarLink.querySelector('img');
    avatarLink.style.position = 'absolute';
    avatarImg.style.position = 'absolute';
    avatarImg.style.left = `${getRandomPosition(containerWidth, size)}px`;
    avatarImg.style.top = `${getRandomPosition(containerHeight, size)}px`;
    avatarImg.style.width = `${size}px`;
    avatarImg.style.height = `${size}px`;
    avatarSpace.appendChild(avatarLink);
  });
}

function getRandomPosition(containerSize, itemSize) {
  return Math.random() * (containerSize - itemSize);
}

function getRandomSize() {
  return Math.random() * (160 - 60) + 60;
}

function setupAudio() {
  const music = document.getElementById('background-music');
  const muteButton = document.getElementById('mute-button');
  const startButton = document.getElementById('start-button');
  let isPlaying = false;

  startButton.addEventListener('click', () => {
    if (!isPlaying) {
      music.play();
      isPlaying = true;
      startButton.textContent = 'Playing...';
      startButton.disabled = true;
    }
  });

  muteButton.addEventListener('click', () => {
    music.muted = !music.muted;
    muteButton.textContent = music.muted ? '🔇' : '🔊';
  });

  document.addEventListener('click', () => {
    if (!isPlaying) {
      music.play();
      isPlaying = true;
      startButton.textContent = 'Playing...';
      startButton.disabled = true;
    }
  });

  music.addEventListener('canplaythrough', () => {
    startButton.disabled = false;
  });
}

function setupCommandHelpToggle() {
  const toggleButton = document.getElementById('toggle-command-help');
  const commandList = document.getElementById('command-list');

  commandList.style.display = 'none';
  toggleButton.textContent = 'Show Commands';

  toggleButton.addEventListener('click', () => {
    if (window.getComputedStyle(commandList).display === 'none') {
      commandList.style.display = 'block';
      toggleButton.textContent = 'Hide Commands';
    } else {
      commandList.style.display = 'none';
      toggleButton.textContent = 'Show Commands';
    }
  });
}

function setupCommentForm() {
  const form = document.getElementById('comment-form');
  const input = document.getElementById('comment-input');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value;
    if (text.trim() === "") return;
    
    try {
      // Use the realtime system instead of manual API calls
      const room = new WebsimSocket();
      const commentCollection = room.collection('comment');
      await commentCollection.create({ message: text });
      input.value = "";
    } catch (error) {
      console.error("Error posting comment:", error);
      // Show user-friendly error message
      input.placeholder = "Error posting comment. Please try again.";
      setTimeout(() => {
        input.placeholder = "Enter command here OR Write a comment!";
      }, 3000);
    }
  });
}

function setupEmojiCommands() {
  const emojiButtons = document.querySelectorAll('.emoji-command');
  emojiButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      const command = button.dataset.command;
      const input = document.getElementById('comment-input');
      const form = document.getElementById('comment-form');
      input.value = command;
      form.dispatchEvent(new Event('submit', {cancelable: true, bubbles: true}));
    });
  });
}

function setupRecordingMode() {
  const points = [];
  let isRecording = false;
  let timerElement = null;
  let overlay = null;
  
  function createPathPoint(x, y) {
    const point = document.createElement('div');
    point.className = 'path-point';
    point.style.left = `${x}px`;
    point.style.top = `${y}px`;
    document.body.appendChild(point);
    return point;
  }
  
  function startRecording() {
    points.length = 0;
    isRecording = true;
    
    // Create overlay
    overlay = document.createElement('div');
    overlay.className = 'recording-overlay';
    document.body.appendChild(overlay);
    
    // Create timer
    timerElement = document.createElement('div');
    timerElement.className = 'timer';
    document.body.appendChild(timerElement);
    
    let timeLeft = 5;
    timerElement.textContent = timeLeft;
    
    const timer = setInterval(() => {
      timeLeft--;
      timerElement.textContent = timeLeft;
      
      if (timeLeft <= 0) {
        clearInterval(timer);
        endRecording();
      }
    }, 1000);
    
    overlay.addEventListener('click', (e) => {
      const x = e.clientX;
      const y = e.clientY;
      points.push({x, y});
      createPathPoint(x, y);
    });
  }
  
  function endRecording() {
    isRecording = false;
    
    // Clean up UI elements
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
    if (timerElement) {
      timerElement.remove();
      timerElement = null;
    }
    
    // Remove path points
    document.querySelectorAll('.path-point').forEach(point => point.remove());
    
    // Format and send command
    if (points.length > 0) {
      const coordsString = points.map(p => `${p.x},${p.y}`).join(',');
      const command = `movement [${coordsString}]`;
      
      const input = document.getElementById('comment-input');
      const form = document.getElementById('comment-form');
      input.value = command;
      form.dispatchEvent(new Event('submit', {cancelable: true, bubbles: true}));
    }
  }
  
  // Add record button to emoji command list
  const emojiList = document.querySelector('.emoji-command-list');
  const recordButton = document.createElement('button');
  recordButton.className = 'emoji-command';
  recordButton.innerHTML = '📍';
  recordButton.title = 'Record Movement Path';
  recordButton.addEventListener('click', (e) => {
    e.preventDefault();
    if (!isRecording) {
      startRecording();
    }
  });
  emojiList.appendChild(recordButton);
}

async function createModifiedAvatarElement(username, index) {
  const { followers, likers } = await getLikesAndFollowers();
  
  const avatarImg = document.createElement('img');
  avatarImg.className = 'floating-avatar';
  avatarImg.src = `https://images.websim.ai/avatar/${username}`;
  avatarImg.alt = username;
  avatarImg.title = `@${username}`;
  avatarImg.style.animationDelay = `${index * -0.3}s`;

  const link = document.createElement('a');
  link.href = `https://websim.ai/@${username}`;
  link.className = 'game-avatar';
  if (followers.has(username)) {
    avatarImg.classList.add('golden-glow');
  }
  if (likers.has(username)) {
    link.classList.add('liker-avatar');
    createHeartTrail(link);
  }
  link.appendChild(avatarImg);

  const maxWidth = window.innerWidth - 60;
  let initialLeft = 10 + (index * 60) % (maxWidth > 0 ? maxWidth : 10);
  let initialTop = 10 + Math.floor((index * 60) / (maxWidth > 0 ? maxWidth : 10)) * 60;

  link.style.position = 'absolute';
  link.style.left = initialLeft + 'px';
  link.style.top = initialTop + 'px';

  link.addEventListener('click', (e) => {
    e.preventDefault();
    displayActiveEffects(link);
  });

  return link;
}

window.addEventListener('resize', () => {
  const isThumbnail = window.innerWidth === window.innerHeight;
  const wasThumbnail = document.body.classList.contains('thumbnail-mode');
  if (isThumbnail && !wasThumbnail) {
    setupThumbnailMode();
  } else if (!isThumbnail && wasThumbnail) {
    document.body.classList.remove('thumbnail-mode');
    init();
  }
});

async function setupCreatorPreview() {
  try {
    const creatorUsername = (await window.websim.getCreatedBy()).username;
    const previewContainer = document.createElement('div');
    previewContainer.className = 'creator-preview';
    
    const iframe = document.createElement('iframe');
    iframe.src = `https://websim.ai/@${creatorUsername}`;
    previewContainer.appendChild(iframe);
    
    // Add the arrow pointing to the preview
    const arrowContainer = document.createElement('div');
    arrowContainer.className = 'creator-preview-arrow';
    
    const text = document.createElement('span');
    text.className = 'text';
    text.textContent = 'Follow Creator for Golden Effect';
    arrowContainer.appendChild(text);
    
    // Add SVG arrow
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrow.setAttribute('viewBox', '0 0 24 24');
    arrow.innerHTML = `
      <path 
        d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" 
        fill="gold"
      />
    `;
    arrowContainer.appendChild(arrow);
    
    document.body.appendChild(previewContainer);
    document.body.appendChild(arrowContainer);
  } catch (error) {
    console.error('Error setting up creator preview:', error);
  }
}

async function init() {
  try {
    const isThumbnail = window.innerWidth === window.innerHeight;
    const avatarSpace = document.getElementById('avatar-space');
    if (isThumbnail) {
      setupThumbnailMode();
    } else {
      document.body.classList.add('game-mode');
      const projectId = await getCurrentProject();
      setupAudio();
      setupRecordingMode();
      setupCreatorPreview(); 
      await loadInitialCommenters(projectId, avatarSpace);
      setInterval(() => {
        updateCommenters(projectId, avatarSpace);
      }, 3000);

      // Refresh followers/likers status periodically
      setInterval(async () => {
        const { followers, likers } = await getLikesAndFollowers();
        document.querySelectorAll('.game-avatar').forEach(avatar => {
          const username = avatar.querySelector('img').title.substring(1);
          avatar.querySelector('img').classList.toggle('golden-glow', followers.has(username));
          avatar.classList.toggle('liker-avatar', likers.has(username));
        });
      }, 10000);
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

init();
setupCommandHelpToggle();
setupCommentForm();
setupEmojiCommands();