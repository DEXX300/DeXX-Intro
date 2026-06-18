import * as THREE from 'three';

// Global variables for WebGL layer
let scene, camera, renderer, recordGroup, recordMesh, recordLabel;
let mouseX = 0, mouseY = 0;
let targetTiltX = 0, targetTiltY = 0;
let currentTiltX = 0, currentTiltY = 0;

let baseRotationSpeed = 0.005;
let currentScrollRotation = 0;
let targetScrollRotation = 0;
let lastScrollY = window.scrollY;
let scrollVelocity = 0;

// Initialize WebGL
function init() {
  const canvas = document.getElementById('webgl-canvas');
  if (!canvas) return;

  // Scene
  scene = new THREE.Scene();

  // Camera
  const aspect = window.innerWidth / window.innerHeight;
  camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
  camera.position.z = 12;

  // Renderer
  renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true // Allow showing the CSS grid behind the WebGL meshes
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  // Record Group to handle placement & tilt separately
  recordGroup = new THREE.Group();
  scene.add(recordGroup);

  // Position record based on screen width
  positionRecordForViewport();

  // Build the Vinyl Record Mesh
  createVinylRecord();

  // Add Lights
  addLighting();

  // Event Listeners
  window.addEventListener('resize', onWindowResize);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('scroll', onScroll);

  // Begin Loop
  animate();
}

// Position record layout
function positionRecordForViewport() {
  if (window.innerWidth <= 992) {
    recordGroup.position.set(0, 0, 0); // Center on mobile
    recordGroup.scale.set(0.8, 0.8, 0.8);
  } else {
    recordGroup.position.set(3.2, 0, 0); // Side placement on desktop (Hero right side)
    recordGroup.scale.set(1.0, 1.0, 1.0);
  }
}

// Generate the procedural vinyl textures and construct geometry
function createVinylRecord() {
  // 1. Generate Bump Map for concentric grooves in Canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 1024;
  const bumpCtx = bumpCanvas.getContext('2d');
  
  // Fill black base
  bumpCtx.fillStyle = '#808080'; // Neutral bump height
  bumpCtx.fillRect(0, 0, 1024, 1024);
  
  // Draw concentric rings
  const centerX = 512;
  const centerY = 512;
  bumpCtx.strokeStyle = '#ffffff';
  
  // Outer vinyl groove zone
  for (let r = 180; r < 480; r += 2) {
    bumpCtx.lineWidth = 0.5 + Math.random() * 0.8;
    bumpCtx.beginPath();
    bumpCtx.arc(centerX, centerY, r, 0, Math.PI * 2);
    bumpCtx.stroke();
  }
  
  // Add some larger distinct tracks
  bumpCtx.strokeStyle = '#000000';
  for (let r = 240; r < 450; r += 45) {
    bumpCtx.lineWidth = 2.5;
    bumpCtx.beginPath();
    bumpCtx.arc(centerX, centerY, r, 0, Math.PI * 2);
    bumpCtx.stroke();
  }

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  bumpTexture.wrapS = THREE.RepeatWrapping;
  bumpTexture.wrapT = THREE.RepeatWrapping;

  // 2. Generate center label canvas
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512;
  labelCanvas.height = 512;
  const labelCtx = labelCanvas.getContext('2d');

  // Draw clean Swiss label
  labelCtx.fillStyle = '#F4F4F2'; // Bone White
  labelCtx.fillRect(0, 0, 512, 512);

  // Black circular band
  labelCtx.strokeStyle = '#0A0A0A';
  labelCtx.lineWidth = 6;
  labelCtx.beginPath();
  labelCtx.arc(256, 256, 230, 0, Math.PI * 2);
  labelCtx.stroke();

  // Cross hair lines (Swiss motif)
  labelCtx.strokeStyle = 'rgba(10, 10, 10, 0.15)';
  labelCtx.lineWidth = 2;
  labelCtx.beginPath();
  labelCtx.moveTo(256, 0); labelCtx.lineTo(256, 512);
  labelCtx.moveTo(0, 256); labelCtx.lineTo(512, 256);
  labelCtx.stroke();

  // Monospace Label text
  labelCtx.fillStyle = '#0A0A0A';
  labelCtx.font = 'bold 36px "JetBrains Mono", monospace';
  labelCtx.textAlign = 'center';
  labelCtx.textBaseline = 'middle';
  labelCtx.letterSpacing = '5px';
  labelCtx.fillText('DEXX', 256, 170);

  labelCtx.font = '16px "JetBrains Mono", monospace';
  labelCtx.fillText('SIDE A // VOL. 1', 256, 215);
  labelCtx.fillText('CREATIVE DEVELOPMENT', 256, 240);

  labelCtx.font = 'bold 18px "JetBrains Mono", monospace';
  labelCtx.fillStyle = '#FF5A36'; // Neon orange accents on label
  labelCtx.fillText('33 1/3 RPM', 256, 320);

  // Outer border lines
  labelCtx.strokeStyle = '#0A0A0A';
  labelCtx.lineWidth = 2;
  labelCtx.beginPath();
  labelCtx.arc(256, 256, 150, 0, Math.PI * 2);
  labelCtx.stroke();

  const labelTexture = new THREE.CanvasTexture(labelCanvas);

  // 3. Create geometries & materials
  // Record Disc body (Cylinder)
  const discGeom = new THREE.CylinderGeometry(4.2, 4.2, 0.08, 64);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x0c0c0c,
    roughness: 0.18,
    metalness: 0.85,
    bumpMap: bumpTexture,
    bumpScale: 0.008,
    roughnessMap: bumpTexture
  });

  recordMesh = new THREE.Mesh(discGeom, discMat);
  recordMesh.rotation.x = Math.PI / 2.2; // Angle it slightly toward camera
  recordMesh.castShadow = true;
  recordMesh.receiveShadow = true;
  recordGroup.add(recordMesh);

  // Label cylinder (slightly raised to prevent Z-fighting)
  const labelGeom = new THREE.CylinderGeometry(1.6, 1.6, 0.085, 32);
  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTexture
  });

  recordLabel = new THREE.Mesh(labelGeom, labelMat);
  recordLabel.rotation.x = Math.PI / 2.2;
  recordGroup.add(recordLabel);
}

// Set up lighting mapping B&W tone maps
function addLighting() {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
  scene.add(ambientLight);

  // Primary High-Contrast Key Light (Single source directional)
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(-6, 8, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  scene.add(keyLight);

  // Accent Rim Light (Soft color sync backing)
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.85);
  rimLight.position.set(6, -6, -4);
  scene.add(rimLight);
}

// Window resize handler
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  positionRecordForViewport();
}

// Track mouse positioning for parallax tilts
function onMouseMove(event) {
  // Normalize pointer coords (-1 to +1)
  mouseX = (event.clientX / window.innerWidth) * 2 - 1;
  mouseY = -(event.clientY / window.innerHeight) * 2 + 1;

  targetTiltX = mouseY * 0.18; // Max tilt rotation
  targetTiltY = mouseX * 0.18;
}

// Scroll updates velocity to rotation spin
function onScroll() {
  const currentScrollY = window.scrollY;
  const delta = Math.abs(currentScrollY - lastScrollY);
  scrollVelocity = delta * 0.003;
  lastScrollY = currentScrollY;
}

// Main Frame Loop
function animate() {
  requestAnimationFrame(animate);

  // 1. Calculate rotation velocity (lerp scroll influence back to base)
  scrollVelocity += (0 - scrollVelocity) * 0.08;
  const spinIncrement = baseRotationSpeed + scrollVelocity;

  // Spin both record and its label
  if (recordMesh && recordLabel) {
    recordMesh.rotation.y += spinIncrement;
    recordLabel.rotation.y += spinIncrement;
  }

  // 2. Parallax Lerp for subtle group tilting
  currentTiltX += (targetTiltX - currentTiltX) * 0.05;
  currentTiltY += (targetTiltY - currentTiltY) * 0.05;

  if (recordGroup) {
    recordGroup.rotation.x = currentTiltX;
    recordGroup.rotation.y = currentTiltY;
  }

  // 3. Render frame
  renderer.render(scene, camera);
}

// Run loader
init();
