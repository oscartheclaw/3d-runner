// Neon Runner 3D - Endless Runner Game
// Optimized for mobile performance

class Game {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.scoreElement = document.getElementById('score');
        this.fpsElement = document.getElementById('fps');
        this.menu = document.getElementById('menu');
        this.uiLayer = document.getElementById('ui-layer');
        
        this.isPlaying = false;
        this.isGameOver = false;
        this.score = 0;
        this.speed = 0.3;
        this.baseSpeed = 0.3;
        this.lane = 0; // -1 = left, 0 = center, 1 = right
        this.targetLane = 0;
        this.laneWidth = 3;
        
        this.obstacles = [];
        this.particles = [];
        this.floorSegments = [];
        
        this.lastTime = 0;
        this.frameCount = 0;
        this.fpsTime = 0;
        
        this.init();
    }
    
    init() {
        this.setupRenderer();
        this.setupScene();
        this.setupLights();
        this.setupPlayer();
        this.setupEnvironment();
        this.setupInputs();
        this.setupUI();
        
        // Start render loop
        this.animate();
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: false, // Disabled for mobile performance
            alpha: false,
            powerPreference: 'high-performance'
        });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x050510);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x050510, 20, 60);
        
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            100
        );
        this.camera.position.set(0, 4, 8);
        this.camera.lookAt(0, 0, -5);
    }
    
    setupLights() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);
        
        // Directional light (sun)
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(5, 10, 5);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 1024;
        dirLight.shadow.mapSize.height = 1024;
        this.scene.add(dirLight);
        
        // Neon lights
        this.neonLight1 = new THREE.PointLight(0x00ffff, 1, 20);
        this.neonLight1.position.set(-5, 2, 0);
        this.scene.add(this.neonLight1);
        
        this.neonLight2 = new THREE.PointLight(0xff00ff, 1, 20);
        this.neonLight2.position.set(5, 2, 0);
        this.scene.add(this.neonLight2);
    }
    
    setupPlayer() {
        // Player ship geometry
        const geometry = new THREE.ConeGeometry(0.5, 1.5, 4);
        geometry.rotateX(Math.PI / 2);
        
        const material = new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            emissive: 0x004444,
            roughness: 0.3,
            metalness: 0.8
        });
        
        this.player = new THREE.Mesh(geometry, material);
        this.player.position.y = 0.75;
        this.player.castShadow = true;
        this.scene.add(this.player);
        
        // Engine glow
        const glowGeometry = new THREE.SphereGeometry(0.3, 8, 8);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.5
        });
        this.playerGlow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.playerGlow.position.z = 0.5;
        this.player.add(this.playerGlow);
        
        // Engine trail particles
        this.trailParticles = [];
    }
    
    setupEnvironment() {
        // Create initial floor segments
        for (let i = 0; i < 20; i++) {
            this.createFloorSegment(-i * 5);
        }
        
        // Grid helper for visual effect
        const gridHelper = new THREE.GridHelper(100, 100, 0x00ffff, 0x111122);
        gridHelper.position.y = 0.01;
        gridHelper.position.z = -30;
        this.scene.add(gridHelper);
        this.gridHelper = gridHelper;
    }
    
    createFloorSegment(z) {
        const geometry = new THREE.PlaneGeometry(15, 5);
        const material = new THREE.MeshStandardMaterial({
            color: 0x0a0a1a,
            roughness: 0.8,
            metalness: 0.2
        });
        
        const floor = new THREE.Mesh(geometry, material);
        floor.rotation.x = -Math.PI / 2;
        floor.position.z = z;
        floor.receiveShadow = true;
        
        // Add neon strip
        const stripGeometry = new THREE.PlaneGeometry(0.2, 5);
        const stripMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.5
        });
        
        const strip = new THREE.Mesh(stripGeometry, stripMaterial);
        strip.rotation.x = -Math.PI / 2;
        strip.position.y = 0.02;
        floor.add(strip);
        
        this.scene.add(floor);
        this.floorSegments.push(floor);
    }
    
    createObstacle() {
        const lane = Math.floor(Math.random() * 3) - 1;
        const types = ['box', 'spike', 'barrier'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        let geometry, material;
        
        switch(type) {
            case 'box':
                geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
                material = new THREE.MeshStandardMaterial({
                    color: 0xff0044,
                    emissive: 0x440011,
                    roughness: 0.4,
                    metalness: 0.6
                });
                break;
            case 'spike':
                geometry = new THREE.ConeGeometry(0.8, 2, 4);
                material = new THREE.MeshStandardMaterial({
                    color: 0xff4400,
                    emissive: 0x441100,
                    roughness: 0.3,
                    metalness: 0.7
                });
                break;
            case 'barrier':
                geometry = new THREE.BoxGeometry(4, 0.5, 0.5);
                material = new THREE.MeshStandardMaterial({
                    color: 0xff00ff,
                    emissive: 0x440044,
                    roughness: 0.4,
                    metalness: 0.6
                });
                break;
        }
        
        const obstacle = new THREE.Mesh(geometry, material);
        obstacle.position.x = lane * this.laneWidth;
        obstacle.position.y = type === 'barrier' ? 0.25 : 0.75;
        obstacle.position.z = -50;
        obstacle.castShadow = true;
        obstacle.userData = { type: type, lane: lane };
        
        this.scene.add(obstacle);
        this.obstacles.push(obstacle);
    }
    
    setupInputs() {
        // Keyboard
        document.addEventListener('keydown', (e) => {
            if (!this.isPlaying || this.isGameOver) return;
            
            switch(e.key) {
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    this.moveLeft();
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    this.moveRight();
                    break;
            }
        });
        
        // Touch zones
        const leftZone = document.getElementById('left-zone');
        const rightZone = document.getElementById('right-zone');
        
        leftZone.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.isPlaying && !this.isGameOver) this.moveLeft();
        });
        
        rightZone.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.isPlaying && !this.isGameOver) this.moveRight();
        });
        
        // Swipe detection on canvas
        let touchStartX = 0;
        let touchStartY = 0;
        
        this.canvas.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });
        
        this.canvas.addEventListener('touchend', (e) => {
            if (!this.isPlaying || this.isGameOver) return;
            
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const dx = touchEndX - touchStartX;
            const dy = touchEndY - touchStartY;
            
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
                if (dx > 0) {
                    this.moveRight();
                } else {
                    this.moveLeft();
                }
            }
        }, { passive: true });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
    
    setupUI() {
        document.getElementById('start-btn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.resetGame();
            this.startGame();
        });
    }
    
    moveLeft() {
        if (this.targetLane > -1) {
            this.targetLane--;
        }
    }
    
    moveRight() {
        if (this.targetLane < 1) {
            this.targetLane++;
        }
    }
    
    startGame() {
        this.isPlaying = true;
        this.isGameOver = false;
        this.menu.classList.add('hidden');
        document.getElementById('start-content').style.display = 'block';
        document.getElementById('game-over-content').style.display = 'none';
    }
    
    gameOver() {
        this.isGameOver = true;
        this.isPlaying = false;
        
        // Update high score
        const highScore = localStorage.getItem('neonRunnerHighScore') || 0;
        if (this.score > highScore) {
            localStorage.setItem('neonRunnerHighScore', this.score);
        }
        
        // Show game over menu
        document.getElementById('final-score').textContent = Math.floor(this.score);
        document.getElementById('best-score').textContent = Math.max(highScore, this.score);
        document.getElementById('start-content').style.display = 'none';
        document.getElementById('game-over-content').style.display = 'block';
        this.menu.classList.remove('hidden');
    }
    
    resetGame() {
        this.score = 0;
        this.speed = this.baseSpeed;
        this.lane = 0;
        this.targetLane = 0;
        
        // Reset player
        this.player.position.x = 0;
        this.player.rotation.z = 0;
        
        // Clear obstacles
        this.obstacles.forEach(obs => this.scene.remove(obs));
        this.obstacles = [];
        
        // Reset score display
        this.scoreElement.textContent = '0';
    }
    
    update(deltaTime) {
        if (!this.isPlaying || this.isGameOver) return;
        
        // Smooth lane transition
        const targetX = this.targetLane * this.laneWidth;
        this.player.position.x += (targetX - this.player.position.x) * 10 * deltaTime;
        
        // Tilt effect
        const tilt = (this.targetLane * this.laneWidth - this.player.position.x) * 0.3;
        this.player.rotation.z = -tilt;
        this.player.rotation.y = tilt * 0.5;
        
        // Move forward (illusion by moving world backward)
        const moveDistance = this.speed * 60 * deltaTime;
        this.score += moveDistance * 0.1;
        this.scoreElement.textContent = Math.floor(this.score);
        
        // Increase speed gradually
        this.speed = this.baseSpeed + (this.score * 0.0001);
        
        // Update floor segments
        this.floorSegments.forEach(floor => {
            floor.position.z += moveDistance;
            if (floor.position.z > 10) {
                floor.position.z -= 100;
            }
        });
        
        // Update grid
        this.gridHelper.position.z += moveDistance;
        if (this.gridHelper.position.z > 20) {
            this.gridHelper.position.z -= 20;
        }
        
        // Spawn obstacles
        if (Math.random() < 0.02 + (this.score * 0.00001)) {
            const lastObstacle = this.obstacles[this.obstacles.length - 1];
            if (!lastObstacle || lastObstacle.position.z > -40) {
                this.createObstacle();
            }
        }
        
        // Update obstacles
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.position.z += moveDistance;
            
            // Rotate obstacles for visual effect
            obstacle.rotation.y += deltaTime;
            obstacle.rotation.x += deltaTime * 0.5;
            
            // Check collision
            if (Math.abs(obstacle.position.z - this.player.position.z) < 1.5 &&
                Math.abs(obstacle.position.x - this.player.position.x) < 1.2) {
                this.gameOver();
            }
            
            // Remove if passed
            if (obstacle.position.z > 10) {
                this.scene.remove(obstacle);
                this.obstacles.splice(i, 1);
            }
        }
        
        // Animate neon lights
        const time = Date.now() * 0.001;
        this.neonLight1.intensity = 1 + Math.sin(time * 2) * 0.3;
        this.neonLight2.intensity = 1 + Math.cos(time * 2) * 0.3;
        
        // Engine glow pulse
        this.playerGlow.material.opacity = 0.5 + Math.sin(time * 10) * 0.2;
    }
    
    animate(currentTime = 0) {
        requestAnimationFrame((time) => this.animate(time));
        
        const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.renderer.render(this.scene, this.camera);
        
        // FPS counter
        this.frameCount++;
        this.fpsTime += deltaTime;
        if (this.fpsTime >= 1) {
            this.fpsElement.textContent = `${this.frameCount} FPS`;
            this.frameCount = 0;
            this.fpsTime = 0;
        }
    }
}

// Start game when page loads
window.addEventListener('load', () => {
    new Game();
});
