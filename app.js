/* ----------------------------------------------------
   DeXX — Brutalist Swiss 3D Portfolio Logic
   Core scripting: interactions, scroll effects, audio,
   Vektor guides, room sync, and cursor rotations.
---------------------------------------------------- */

// ==========================================
// 1. Audio Synth Module (Web Audio API)
// ==========================================
let audioCtx = null;
let isMuted = true;

const muteBtn = document.getElementById('mute-btn');
const soundStatus = document.getElementById('sound-status');

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playBlip(type) {
  initAudio();
  if (isMuted || !audioCtx) return;

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  if (type === 'hover') {
    // High-pitched rapid blip
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.06);

    gainNode.gain.setValueAtTime(0.03, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  } else if (type === 'click') {
    // Slightly lower, punchier blip
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(500, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, audioCtx.currentTime + 0.12);

    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.12);
  }
}

// Sound toggle handler
muteBtn.addEventListener('click', (e) => {
  // Prevent default scroll behaviors
  e.stopPropagation();
  
  isMuted = !isMuted;
  
  if (!isMuted) {
    initAudio();
    soundStatus.textContent = 'ON';
    soundStatus.classList.add('active-status');
    playBlip('click');
  } else {
    soundStatus.textContent = 'OFF';
    soundStatus.classList.remove('active-status');
  }
});


// ==========================================
// 2. Custom Cursor Module
// ==========================================
const cursor = document.getElementById('custom-cursor');
let cursorX = 0, cursorY = 0;
let targetCursorX = 0, targetCursorY = 0;

window.addEventListener('mousemove', (e) => {
  targetCursorX = e.clientX;
  targetCursorY = e.clientY;
});

// Update cursor location with damping
function updateCursorPosition() {
  cursorX += (targetCursorX - cursorX) * 0.15;
  cursorY += (targetCursorY - cursorY) * 0.15;
  cursor.style.left = `${cursorX}px`;
  cursor.style.top = `${cursorY}px`;
}

// Bind hover elements to expand cursor and trigger sound
function setupCursorHovers() {
  const hoverables = document.querySelectorAll('.hover-btn, .nav-item, .record-sleeve, .project-row, .vibe-btn');
  hoverables.forEach(el => {
    el.addEventListener('mouseenter', () => {
      cursor.classList.add('active');
      playBlip('hover');
    });
    el.addEventListener('mouseleave', () => {
      cursor.classList.remove('active');
    });
    el.addEventListener('click', () => {
      playBlip('click');
    });
  });
}


// ==========================================
// 3. Typography Split & Magnetism Module
// ==========================================
function setupTextSplitting() {
  const textSplitElements = document.querySelectorAll('.text-split');
  textSplitElements.forEach(element => {
    const originalText = element.textContent.trim();
    element.textContent = '';
    
    [...originalText].forEach(char => {
      const span = document.createElement('span');
      span.textContent = char === ' ' ? '\u00A0' : char;
      if (char !== ' ') {
        span.classList.add('letter-hover');
        span.addEventListener('mouseenter', () => playBlip('hover'));
      }
      element.appendChild(span);
    });
  });
}

function setupMagneticButtons() {
  const magneticButtons = document.querySelectorAll('.hover-btn');
  magneticButtons.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      // Magnet offset
      btn.style.transform = `translate(${x * 0.35}px, ${y * 0.35}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate(0px, 0px)';
    });
  });
}


// ==========================================
// 4. Intro Overlay Controller
// ==========================================
function runIntroSequence() {
  const introOverlay = document.querySelector('.intro-overlay');
  const loaderBar = document.getElementById('intro-bar');
  
  // Start loading animation immediately
  setTimeout(() => {
    loaderBar.style.width = '100%';
  }, 100);

  // Complete and wipe away
  setTimeout(() => {
    introOverlay.classList.add('dismissed');
    // Allow interactions after wipe
    setTimeout(() => {
      introOverlay.style.display = 'none';
      // Trigger Hero Vektor narrative
      triggerVektor('sec-01');
    }, 1200);
  }, 2600);
}


// ==========================================
// 5. Scroll triggers, Navigation, counter & timeline
// ==========================================
let statsTriggered = false;

function setupScrollObservers() {
  const sections = document.querySelectorAll('.scroll-section');
  const navItems = document.querySelectorAll('.nav-item');

  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -20% 0px', // Trigger slightly inside screen edge
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        
        // Active visual transition
        entry.target.classList.add('section-in-view');

        // Update Nav indicator
        const secIndex = id.replace('sec-', '');
        navItems.forEach(item => {
          if (item.getAttribute('data-sec') === secIndex) {
            item.classList.add('active');
          } else {
            item.classList.remove('active');
          }
        });

        // Trigger Counter Stats in 03
        if (id === 'sec-03' && !statsTriggered) {
          triggerStatsCounter();
        }

        // Trigger VEKTOR guides
        triggerVektor(id);
      }
    });
  }, observerOptions);

  sections.forEach(section => observer.observe(section));
}

// Stats Counter Functionality
function triggerStatsCounter() {
  statsTriggered = true;
  const statNumbers = document.querySelectorAll('.stat-num');
  
  statNumbers.forEach(stat => {
    const target = parseInt(stat.getAttribute('data-target'));
    const duration = 2000;
    const startTime = performance.now();

    function updateCounter(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing out quad
      const easeProgress = progress * (2 - progress);
      const currentVal = Math.floor(easeProgress * target);
      
      stat.textContent = currentVal;
      
      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      } else {
        stat.textContent = target;
      }
    }
    requestAnimationFrame(updateCounter);
  });
}

// Track Scroll-linked values (Timeline fills and speeds)
function trackScrollPositions() {
  const timelineSection = document.getElementById('sec-06');
  const timelineFill = document.getElementById('timeline-progress');
  
  if (!timelineSection || !timelineFill) return;

  const rect = timelineSection.getBoundingClientRect();
  const sectionHeight = rect.height;
  const viewportHeight = window.innerHeight;
  
  // Calculate vertical fill fraction inside Section 06
  const relativeScroll = -rect.top;
  const scrollRange = sectionHeight - viewportHeight;
  
  if (scrollRange > 0) {
    const percent = Math.min(Math.max((relativeScroll / scrollRange) * 100, 0), 100);
    timelineFill.style.height = `${percent}%`;
  }
}


// ==========================================
// 6. VEKTOR Guide System
// ==========================================
let vektorBusy = false;
const triggeredVektor = {};

const vektorNarrations = {
  'sec-01': "VEKTOR: LOG ENTRY [01] — SPIN SPEED LINKED TO VIEWPORT VELOCITY. WELCOME.",
  'sec-02': "VEKTOR: BIO REGISTERED. EXPERIMENTAL MATRICES ACTIVE. HOVER ELEMENTS TO ENGAGE.",
  'sec-04': "VEKTOR: DISC RACKS LOADED. SWISS GRID OVERRIDES STYLINGS. ROTATION COMMITTED.",
  'sec-05': "VEKTOR: PROJECT GRAPHICS ENCODED. FLOATING BUFFERS DETECT MOUSE COORDINATES.",
  'sec-06': "VEKTOR: TIMELINE SCANNER COMMITTING. TIMELINE PROGRESS CORRESPONDS TO DEPTH.",
  'sec-08': "VEKTOR: ENDPOINT ENCOUNTERED. ACTIVATE OPTICAL SYNC TO SAMPLE AMBIENT ENVIRONMENT."
};

function triggerVektor(sectionId) {
  if (vektorBusy || triggeredVektor[sectionId] || !vektorNarrations[sectionId]) return;
  
  triggeredVektor[sectionId] = true;
  vektorBusy = true;

  const text = vektorNarrations[sectionId];
  const container = document.getElementById('vektor-container');
  const textContainer = document.getElementById('vektor-text');

  container.className = 'drawing';
  textContainer.textContent = '';

  // Typewriter sequence
  let charIndex = 0;
  
  function typeCharacter() {
    if (charIndex < text.length) {
      textContainer.textContent += text.charAt(charIndex);
      charIndex++;
      setTimeout(typeCharacter, 25);
    } else {
      // Hold narrator bubble open for 4.5 seconds
      setTimeout(retractVektorGuide, 4500);
    }
  }

  // Delay typing startup to align with vector SVG drawing
  setTimeout(typeCharacter, 600);

  function retractVektorGuide() {
    container.className = 'retracting';
    setTimeout(() => {
      container.className = 'vektor-hidden';
      vektorBusy = false;
    }, 1500); // Wait for retract stroke animation to terminate
  }
}


// ==========================================
// 7. Floating Previews Module (Section 05)
// ==========================================
function setupFloatingPreviews() {
  const previewBox = document.getElementById('floating-preview');
  const previewImg = document.getElementById('preview-img');
  const tableRows = document.querySelectorAll('.project-row');

  tableRows.forEach(row => {
    row.addEventListener('mouseenter', (e) => {
      const src = row.getAttribute('data-preview');
      previewImg.src = src;
      previewBox.classList.add('visible');
    });

    row.addEventListener('mousemove', (e) => {
      // Move preview box near cursor coords
      const x = e.clientX + 20;
      const y = e.clientY + 20;
      previewBox.style.left = `${x}px`;
      previewBox.style.top = `${y}px`;

      // Apply a subtle 3D card rotation/flip tilt
      const rect = row.getBoundingClientRect();
      const relativeX = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
      const tiltY = relativeX * 25; // max tilt
      previewBox.style.transform = `translate(-50%, -50%) rotateY(${tiltY}deg) rotateX(10deg)`;
    });

    row.addEventListener('mouseleave', () => {
      previewBox.classList.remove('visible');
      previewBox.style.transform = 'translate(-50%, -50%) scale(0.6)';
    });
  });
}


// ==========================================
// 8. Interactive Pointing Hand (Footer)
// ==========================================
const handRotator = document.getElementById('hand-rotator');
const handLabel = document.getElementById('hand-target-label');
const contactLinks = document.querySelectorAll('.contact-link');
const contactSection = document.getElementById('sec-08');

let targetAngle = 0;
let currentAngle = 0;

function setupPointingHand() {
  window.addEventListener('mousemove', (e) => {
    // Determine closest contact link to cursor
    let closestLink = null;
    let minDistance = 250; // Max reach boundary (pixels)

    contactLinks.forEach(link => {
      const rect = link.getBoundingClientRect();
      const linkCenterX = rect.left + rect.width / 2;
      const linkCenterY = rect.top + rect.height / 2;
      const dist = Math.hypot(e.clientX - linkCenterX, e.clientY - linkCenterY);
      
      if (dist < minDistance) {
        minDistance = dist;
        closestLink = link;
      }
    });

    // Locate pointing hand center pivot in client view
    const handSvg = document.getElementById('pointing-hand-svg');
    if (!handSvg) return;

    const handRect = handSvg.getBoundingClientRect();
    // Center point of pivot group (offset coords mapped at center 50, 62)
    const pivotX = handRect.left + (handRect.width * 0.5);
    const pivotY = handRect.top + (handRect.height * 0.62);

    let focusX, focusY;

    if (closestLink) {
      // Point directly at closest link center
      const linkRect = closestLink.getBoundingClientRect();
      focusX = linkRect.left + linkRect.width / 2;
      focusY = linkRect.top + linkRect.height / 2;

      const label = closestLink.getAttribute('data-label');
      handLabel.textContent = `POINTING AT: [${label.toUpperCase()}]`;
      handLabel.classList.add('text-accent');
    } else {
      // Check if cursor is in footer viewport, point towards cursor
      const secRect = contactSection.getBoundingClientRect();
      if (secRect.top < window.innerHeight && secRect.bottom > 0) {
        focusX = e.clientX;
        focusY = e.clientY;
        handLabel.textContent = `POINTING DETECTED`;
        handLabel.classList.remove('text-accent');
      } else {
        // Default rest coordinate angle (point straight right: 0 deg)
        targetAngle = 0;
        handLabel.textContent = `[ POINTING IDLE ]`;
        handLabel.classList.remove('text-accent');
        return;
      }
    }

    // Compute angle to point
    const dx = focusX - pivotX;
    const dy = focusY - pivotY;
    const angleRad = Math.atan2(dy, dx);
    targetAngle = angleRad * (180 / Math.PI);
  });
}

function updateHandRotation() {
  // Smoothly lerp rotation
  currentAngle += (targetAngle - currentAngle) * 0.12;
  if (handRotator) {
    handRotator.style.transformOrigin = '50px 62px';
    handRotator.style.transform = `rotate(${currentAngle}deg)`;
  }
}


// ==========================================
// 9. Camera Room Accent Sync & Swatches
// ==========================================
const cameraVideo = document.getElementById('camera-video');
const cameraCanvas = document.getElementById('camera-canvas');
const cameraCtx = cameraCanvas.getContext('2d');
const cameraSyncBtn = document.getElementById('camera-sync-btn');
const syncStatus = document.getElementById('sync-status');
const vibeBtns = document.querySelectorAll('.vibe-btn');

let cameraActive = false;
let cameraInterval = null;

// Starting accent color elements
let currentRGB = { r: 0, g: 229, b: 255 }; // #00E5FF
let targetRGB = { r: 0, g: 229, b: 255 };

cameraSyncBtn.addEventListener('click', () => {
  if (cameraActive) {
    stopCameraSync();
  } else {
    startCameraSync();
  }
});

vibeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    stopCameraSync();
    const hex = btn.getAttribute('data-color');
    const rgb = hexToRgb(hex);
    if (rgb) {
      targetRGB = rgb;
      syncStatus.textContent = `VIBE DETECTED`;
      syncStatus.classList.add('active-sync');
    }
  });
});

function startCameraSync() {
  syncStatus.textContent = 'REQUESTING ACCESS...';
  
  navigator.mediaDevices.getUserMedia({ 
    video: { 
      width: { ideal: 60 }, 
      height: { ideal: 60 },
      facingMode: 'user'
    } 
  })
  .then(stream => {
    cameraVideo.srcObject = stream;
    cameraActive = true;
    cameraSyncBtn.textContent = 'STOP CAMERA SYNC';
    cameraSyncBtn.classList.add('syncing');
    syncStatus.textContent = 'ACTIVE';
    syncStatus.classList.add('active-sync');
    
    // Sample frames every 700ms
    cameraInterval = setInterval(sampleCameraColor, 700);
  })
  .catch(err => {
    console.error("Camera access blocked / error:", err);
    syncStatus.textContent = 'ACCESS BLOCKED / UNAVAILABLE';
    setTimeout(() => {
      syncStatus.textContent = 'OFFLINE';
    }, 3000);
  });
}

function stopCameraSync() {
  if (cameraInterval) clearInterval(cameraInterval);
  if (cameraVideo.srcObject) {
    cameraVideo.srcObject.getTracks().forEach(track => track.stop());
    cameraVideo.srcObject = null;
  }
  cameraActive = false;
  cameraSyncBtn.textContent = 'ACTIVATE CAMERA SYNC';
  cameraSyncBtn.classList.remove('syncing');
  syncStatus.textContent = 'OFFLINE';
  syncStatus.classList.remove('active-sync');
}

function sampleCameraColor() {
  if (!cameraActive) return;
  
  try {
    cameraCtx.drawImage(cameraVideo, 0, 0, 10, 10);
    const frameData = cameraCtx.getImageData(0, 0, 10, 10).data;
    
    let totalR = 0, totalG = 0, totalB = 0, count = 0;
    for (let i = 0; i < frameData.length; i += 4) {
      // Exclude extreme darks/lights to ensure the accent remains visible
      const r = frameData[i];
      const g = frameData[i+1];
      const b = frameData[i+2];
      
      const brightness = (r * 299 + g * 587 + b * 114) / 1000;
      if (brightness > 20 && brightness < 235) {
        totalR += r;
        totalG += g;
        totalB += b;
        count++;
      }
    }
    
    if (count > 0) {
      targetRGB = {
        r: Math.round(totalR / count),
        g: Math.round(totalG / count),
        b: Math.round(totalB / count)
      };
    }
  } catch (e) {
    console.warn("Frame capture skipped:", e);
  }
}

// Convert numbers helpers
function hexToRgb(hex) {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
  const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

const componentToHex = (c) => {
  const hex = c.toString(16);
  return hex.length == 1 ? "0" + hex : hex;
};

const rgbToHex = (r, g, b) => "#" + componentToHex(r) + componentToHex(g) + componentToHex(b);

// Smooth interpolation loop for CSS root accent
function updateAccentInterpolation() {
  currentRGB.r += (targetRGB.r - currentRGB.r) * 0.08;
  currentRGB.g += (targetRGB.g - currentRGB.g) * 0.08;
  currentRGB.b += (targetRGB.b - currentRGB.b) * 0.08;

  const hexVal = rgbToHex(
    Math.round(currentRGB.r),
    Math.round(currentRGB.g),
    Math.round(currentRGB.b)
  );
  document.documentElement.style.setProperty('--accent', hexVal);
}


// ==========================================
// 10. Frame Loop & Initialization
// ==========================================
function loop() {
  updateCursorPosition();
  updateHandRotation();
  updateAccentInterpolation();
  trackScrollPositions();
  requestAnimationFrame(loop);
}

// Kick off scripts on DOM loaded
window.addEventListener('DOMContentLoaded', () => {
  setupTextSplitting();
  setupCursorHovers();
  setupMagneticButtons();
  setupScrollObservers();
  setupFloatingPreviews();
  setupPointingHand();
  runIntroSequence();
  
  // Start constant update loops
  requestAnimationFrame(loop);
});

// Window scroll listener for inline computations
window.addEventListener('scroll', trackScrollPositions);
