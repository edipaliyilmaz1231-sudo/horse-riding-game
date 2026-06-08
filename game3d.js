// Three.js 3D Horse Quest Game
let scene, camera, renderer;
let horse, gameManager;
let gameState = {
    totalGold: localStorage.getItem('totalGold') ? parseInt(localStorage.getItem('totalGold')) : 0,
    currentLevel: 1,
    completedLevels: localStorage.getItem('completedLevels') ? JSON.parse(localStorage.getItem('completedLevels')) : [],
    isPaused: false,
    isGameRunning: false
};

// Level Configuration
const levels = [
    {
        name: 'Forest Path',
        distance: 200,
        obstacles: 5,
        difficulty: 1,
        reward: 100,
        timeLimit: 40,
        description: 'Ride through the enchanted forest',
        environment: 'forest'
    },
    {
        name: 'Mountain Trail',
        distance: 300,
        obstacles: 8,
        difficulty: 1.5,
        reward: 250,
        timeLimit: 50,
        description: 'Climb the dangerous mountain',
        environment: 'mountain'
    },
    {
        name: 'Desert Storm',
        distance: 350,
        obstacles: 10,
        difficulty: 2,
        reward: 500,
        timeLimit: 55,
        description: 'Cross the vast desert',
        environment: 'desert'
    },
    {
        name: 'Dark Castle Road',
        distance: 400,
        obstacles: 12,
        difficulty: 2.5,
        reward: 1000,
        timeLimit: 60,
        description: 'Journey to the dark castle',
        environment: 'castle'
    },
    {
        name: 'Dragon\'s Peak',
        distance: 450,
        obstacles: 15,
        difficulty: 3,
        reward: 2000,
        timeLimit: 70,
        description: 'Reach the dragon\'s mountain peak',
        environment: 'mountain'
    },
    {
        name: 'Kingdom Finale',
        distance: 500,
        obstacles: 20,
        difficulty: 3.5,
        reward: 5000,
        timeLimit: 80,
        description: 'Save the kingdom from darkness',
        environment: 'forest'
    }
];

// Initialize Three.js Scene
function initScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 500, 1000);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000);
    camera.position.set(0, 3, -15);
    camera.lookAt(0, 2, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, canvas: document.getElementById('canvas') });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(100, 100, 100);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Horse Class
class Horse {
    constructor() {
        this.group = new THREE.Group();
        this.createMesh();
        scene.add(this.group);

        this.position = new THREE.Vector3(0, 0, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.acceleration = new THREE.Vector3(0, 0, 0);

        this.speed = 0;
        this.maxSpeed = 2;
        this.acceleration_value = 0.1;
        this.isJumping = false;
        this.jumpPower = 0;

        this.keys = {};
        this.setupControls();
    }

    createMesh() {
        // Body
        const bodyGeom = new THREE.BoxGeometry(0.8, 0.6, 2);
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
        const body = new THREE.Mesh(bodyGeom, bodyMat);
        body.position.y = 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        this.group.add(body);

        // Head
        const headGeom = new THREE.BoxGeometry(0.5, 0.6, 0.6);
        const headMat = new THREE.MeshStandardMaterial({ color: 0xA0522D });
        const head = new THREE.Mesh(headGeom, headMat);
        head.position.set(0, 0.8, 1);
        head.castShadow = true;
        head.receiveShadow = true;
        this.group.add(head);

        // Legs
        const legGeom = new THREE.CylinderGeometry(0.15, 0.15, 1, 8);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x654321 });
        
        const legPositions = [
            [-0.3, 0.25, -0.3],
            [0.3, 0.25, -0.3],
            [-0.3, 0.25, 0.3],
            [0.3, 0.25, 0.3]
        ];

        legPositions.forEach(pos => {
            const leg = new THREE.Mesh(legGeom, legMat);
            leg.position.set(...pos);
            leg.castShadow = true;
            leg.receiveShadow = true;
            this.group.add(leg);
        });

        // Tail
        const tailGeom = new THREE.BoxGeometry(0.1, 0.3, 1.5);
        const tailMat = new THREE.MeshStandardMaterial({ color: 0x654321 });
        const tail = new THREE.Mesh(tailGeom, tailMat);
        tail.position.set(0, 0.4, -1.5);
        tail.castShadow = true;
        this.group.add(tail);
    }

    setupControls() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === ' ') {
                e.preventDefault();
                this.jump();
            }
            if (e.key === 'p' || e.key === 'P') {
                togglePause();
            }
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
    }

    update() {
        // Input handling
        let moveX = 0;
        let moveZ = 0;

        if (this.keys['w'] || this.keys['arrowup']) moveZ += 1;
        if (this.keys['s'] || this.keys['arrowdown']) moveZ -= 1;
        if (this.keys['a'] || this.keys['arrowleft']) moveX -= 1;
        if (this.keys['d'] || this.keys['arrowright']) moveX += 1;

        if (moveZ > 0) {
            this.speed = Math.min(this.speed + this.acceleration_value, this.maxSpeed);
        } else if (moveZ < 0) {
            this.speed = Math.max(this.speed - this.acceleration_value, 0);
        } else {
            this.speed *= 0.95;
        }

        // Movement
        this.velocity.z = moveZ > 0 ? this.speed : 0;
        this.velocity.x = moveX * 0.15;

        this.position.add(this.velocity);
        this.group.position.copy(this.position);

        // Gravity
        if (this.position.y > 0) {
            this.position.y -= 0.15;
            this.isJumping = true;
        } else {
            this.position.y = 0;
            this.isJumping = false;
        }

        // Camera follow
        const targetCamPos = new THREE.Vector3(
            this.position.x + 2,
            this.position.y + 3,
            this.position.z - 12
        );
        camera.position.lerp(targetCamPos, 0.05);
        camera.lookAt(this.position.x, this.position.y + 2, this.position.z + 5);
    }

    jump() {
        if (!this.isJumping) {
            this.position.y = 0.5;
            this.isJumping = true;
        }
    }

    constrainPosition(minX, maxX, minZ, maxZ) {
        this.position.x = Math.max(minX, Math.min(maxX, this.position.x));
        this.position.z = Math.max(minZ, Math.min(maxZ, this.position.z));
    }
}

// Obstacle Class
class Obstacle {
    constructor(x, z, difficulty, type = 'rock') {
        this.type = type;
        this.group = new THREE.Group();
        this.group.position.set(x, 0, z);

        if (type === 'rock') {
            this.createRock(difficulty);
        } else {
            this.createTree(difficulty);
        }

        scene.add(this.group);
    }

    createRock(difficulty) {
        const size = 0.8 + difficulty * 0.3;
        const geom = new THREE.BoxGeometry(size, size * 0.7, size);
        const mat = new THREE.MeshStandardMaterial({ color: 0x505050, roughness: 0.8 });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.group.add(mesh);
    }

    createTree(difficulty) {
        // Trunk
        const trunkGeom = new THREE.CylinderGeometry(0.3, 0.4, 3, 8);
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
        const trunk = new THREE.Mesh(trunkGeom, trunkMat);
        trunk.position.y = 1.5;
        trunk.castShadow = true;
        this.group.add(trunk);

        // Foliage
        const foliageGeom = new THREE.ConeGeometry(1.5, 3, 8);
        const foliageMat = new THREE.MeshStandardMaterial({ color: 0x228B22 });
        const foliage = new THREE.Mesh(foliageGeom, foliageMat);
        foliage.position.y = 4;
        foliage.castShadow = true;
        this.group.add(foliage);
    }

    checkCollision(horse) {
        const distance = this.group.position.distanceTo(horse.position);
        return distance < 1.5;
    }
}

// Game Manager Class
class GameManager {
    constructor(level) {
        this.level = level;
        this.obstacles = [];
        this.distance = 0;
        this.maxDistance = level.distance;
        this.time = 0;
        this.maxTime = level.timeLimit;
        this.completed = false;
        this.gameOver = false;

        this.setupEnvironment();
        this.generateObstacles();
    }

    setupEnvironment() {
        // Clear scene
        const objectsToRemove = [];
        scene.traverse(obj => {
            if (obj !== scene && obj !== camera && obj !== horse.group) {
                if (obj.parent === scene) {
                    objectsToRemove.push(obj);
                }
            }
        });
        objectsToRemove.forEach(obj => scene.remove(obj));

        // Create ground
        const groundGeom = new THREE.PlaneGeometry(50, 1000);
        const groundMat = new THREE.MeshStandardMaterial({
            color: this.level.environment === 'desert' ? 0xDEB887 : 0x90EE90
        });
        const ground = new THREE.Mesh(groundGeom, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        scene.add(ground);

        // Decorative trees or rocks (background)
        for (let i = 0; i < 10; i++) {
            const x = (Math.random() - 0.5) * 80;
            const z = Math.random() * 500;
            const decorator = new Obstacle(x, z, 1, Math.random() > 0.5 ? 'tree' : 'rock');
            decorator.group.scale.set(0.5, 0.5, 0.5);
            decorator.group.position.y = 0;
        }

        // Finish line
        const finishGeom = new THREE.BoxGeometry(50, 3, 2);
        const finishMat = new THREE.MeshStandardMaterial({ color: 0xFF0000, emissive: 0xFF0000 });
        const finish = new THREE.Mesh(finishGeom, finishMat);
        finish.position.set(0, 1.5, this.maxDistance + 10);
        finish.receiveShadow = true;
        scene.add(finish);
    }

    generateObstacles() {
        this.obstacles = [];
        const obstacleCount = this.level.obstacles;
        const spacing = this.maxDistance / (obstacleCount + 1);

        for (let i = 1; i <= obstacleCount; i++) {
            const z = spacing * i + (Math.random() - 0.5) * spacing * 0.3;
            const x = (Math.random() - 0.5) * 8;
            const type = Math.random() > 0.5 ? 'tree' : 'rock';
            this.obstacles.push(new Obstacle(x, z, this.level.difficulty, type));
        }
    }

    update(horseDist) {
        if (!gameState.isPaused) {
            this.time += 1 / 60;
            this.distance = horseDist;

            // Check collisions
            this.obstacles.forEach(obs => {
                if (obs.checkCollision(horse)) {
                    horse.speed *= 0.5;
                }
            });

            // Check completion
            if (this.distance >= this.maxDistance) {
                this.completed = true;
                this.gameOver = true;
            }

            // Check time limit
            if (this.time >= this.maxTime) {
                this.gameOver = true;
            }
        }
    }
}

// UI Functions
function goToMenu() {
    document.getElementById('menuScreen').style.display = 'flex';
    document.getElementById('levelScreen').style.display = 'none';
    document.getElementById('completeScreen').style.display = 'none';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('progressContainer').style.display = 'none';
    document.getElementById('controlsInfo').style.display = 'none';
    gameState.isGameRunning = false;
}

function goToLevels() {
    document.getElementById('menuScreen').style.display = 'none';
    document.getElementById('levelScreen').style.display = 'flex';
    document.getElementById('completeScreen').style.display = 'none';
    document.getElementById('pauseScreen').style.display = 'none';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('progressContainer').style.display = 'none';
    document.getElementById('controlsInfo').style.display = 'none';
    renderLevels();
}

function renderLevels() {
    const grid = document.getElementById('levelsGrid');
    grid.innerHTML = '';

    levels.forEach((level, index) => {
        const isLocked = index > 0 && !gameState.completedLevels.includes(index - 1);
        const card = document.createElement('div');
        card.className = `level-card ${isLocked ? 'locked' : ''}`;
        card.innerHTML = `
            <h3>Level ${index + 1}</h3>
            <p>${level.name}</p>
            <p style="font-size: 0.85em; margin: 10px 0;">${level.description}</p>
            <div class="reward">${level.reward} 🪙</div>
            ${isLocked ? '<div class="lock-icon">🔒</div>' : ''}
        `;
        if (!isLocked) {
            card.onclick = () => startGame(index);
        }
        grid.appendChild(card);
    });
}

function startGame(levelIndex) {
    gameState.currentLevel = levelIndex + 1;
    gameManager = new GameManager(levels[levelIndex]);
    gameState.isGameRunning = true;
    gameState.isPaused = false;

    // Reset horse
    if (horse) {
        scene.remove(horse.group);
    }
    horse = new Horse();

    // Update UI
    document.getElementById('missionName').textContent = levels[levelIndex].name;
    document.getElementById('menuScreen').style.display = 'none';
    document.getElementById('levelScreen').style.display = 'none';
    document.getElementById('completeScreen').style.display = 'none';
    document.getElementById('pauseScreen').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    document.getElementById('progressContainer').style.display = 'block';
    document.getElementById('controlsInfo').style.display = 'block';

    gameLoop();
}

function updateHUD() {
    const distLeft = Math.max(0, gameManager.maxDistance - gameManager.distance);
    document.getElementById('distanceLeft').textContent = Math.floor(distLeft);
    document.getElementById('speedDisplay').textContent = Math.floor(horse.speed * 10);
    document.getElementById('timeDisplay').textContent = Math.floor(gameManager.time);
    document.getElementById('totalGold').textContent = gameState.totalGold;
    document.getElementById('currentLevel').textContent = gameState.currentLevel;

    const progress = (gameManager.distance / gameManager.maxDistance) * 100;
    const progressBar = document.getElementById('progressBar');
    progressBar.style.width = Math.min(progress, 100) + '%';
    progressBar.textContent = Math.floor(Math.min(progress, 100)) + '%';
}

function togglePause() {
    if (!gameState.isGameRunning) return;

    gameState.isPaused = !gameState.isPaused;
    document.getElementById('pauseScreen').style.display = gameState.isPaused ? 'flex' : 'none';
    
    if (!gameState.isPaused) {
        gameLoop();
    }
}

function gameLoop() {
    if (!gameState.isGameRunning) return;

    horse.update();
    horse.constrainPosition(-10, 10, 0, gameManager.maxDistance + 50);
    gameManager.update(horse.position.z);

    updateHUD();

    if (gameManager.gameOver) {
        endGame(gameManager.completed);
    } else if (!gameState.isPaused) {
        requestAnimationFrame(gameLoop);
    }

    renderer.render(scene, camera);
}

function endGame(completed) {
    gameState.isGameRunning = false;

    if (completed) {
        const level = levels[gameState.currentLevel - 1];
        const reward = level.reward;

        if (!gameState.completedLevels.includes(gameState.currentLevel - 1)) {
            gameState.completedLevels.push(gameState.currentLevel - 1);
            localStorage.setItem('completedLevels', JSON.stringify(gameState.completedLevels));
        }

        gameState.totalGold += reward;
        localStorage.setItem('totalGold', gameState.totalGold);

        document.getElementById('rewardAmount').textContent = reward;
        document.getElementById('hud').style.display = 'none';
        document.getElementById('progressContainer').style.display = 'none';
        document.getElementById('controlsInfo').style.display = 'none';
        document.getElementById('completeScreen').style.display = 'flex';
    } else {
        alert('⏱️ Time\'s up! Try again!');
        goToLevels();
    }
}

function nextLevel() {
    if (gameState.currentLevel < levels.length) {
        startGame(gameState.currentLevel);
    } else {
        alert('🎉 Congratulations! You completed all levels!');
        goToMenu();
    }
}

// Initialize
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('totalGold').textContent = gameState.totalGold;
    initScene();
});

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    if (gameState.isGameRunning && !gameState.isPaused) {
        gameLoop();
    } else {
        renderer.render(scene, camera);
    }
}

animate();
