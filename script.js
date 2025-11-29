const dino = document.getElementById('dino');
const dinoShadow = document.getElementById('dinoShadow');
const gameContainer = document.querySelector('.game-container');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('highScore');
const errorPopup = document.getElementById('errorPopup');
const startScreen = document.getElementById('startScreen');
const speedIndicator = document.getElementById('speed');
const jumpButton = document.getElementById('jumpButton');

// Harf listesi (images klasöründeki harfler)
const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'ı', 'k', 'l', 'm', 'n', 'o', 'p', 't', 'u', 'y', 'z'];
let currentLetterIndex = 0;

// Oyun değişkenleri
let gameRunning = false;
let score = 0;
let gameSpeed = 4.5; // Başlangıç hızı artırıldı
let baseSpeed = 4.5;
let lettersArray = [];
let clouds = [];
let particles = [];
let animationId;
let highScore = localStorage.getItem('dinoHighScore') || 0;
let lastLetterTime = 0;
let minLetterInterval = 1800; // Minimum 1.8 saniye arayla harf
let lastScoreIncrease = 0;

// Fizik değişkenleri
let dinoY = 0; // Dinozorun Y pozisyonu (0 = yerde)
let dinoVelocity = 0; // Dinozorun dikey hızı
const gravity = 0.8; // Yerçekimi
const jumpPower = -18; // Zıplama gücü
const groundY = 20; // Yer seviyesi
const maxJumpHeight = 120; // Maksimum zıplama yüksekliği

highScoreElement.textContent = highScore;

// Ses efektleri oluşturucu
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playJumpSound() {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function playCrashSound() {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(150, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.3);
    
    gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
}

function playScoreSound() {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.05);
    
    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.05);
}

// Fizik tabanlı zıplama
function jump() {
    if (dinoY === 0 && gameRunning) {
        dinoVelocity = jumpPower;
        playJumpSound();
    }
}

// Dinozor pozisyonunu güncelle
function updateDino() {
    // Yerçekimi uygula
    dinoVelocity += gravity;
    dinoY += dinoVelocity;

    // Yere çarptı mı kontrol et
    if (dinoY > 0) {
        dinoY = 0;
        dinoVelocity = 0;
    }

    // Dinozoru hareket ettir
    const bottomPosition = groundY + dinoY;
    dino.style.bottom = bottomPosition + 'px';

    // Gölge efektini güncelle
    const shadowOpacity = Math.max(0.1, 1 - Math.abs(dinoY) / maxJumpHeight);
    const shadowScale = Math.max(0.5, 1 - Math.abs(dinoY) / maxJumpHeight * 0.5);
    dinoShadow.style.opacity = shadowOpacity;
    dinoShadow.style.transform = `scaleX(${shadowScale})`;

    // Animasyon durumunu güncelle
    if (dinoY < 0) {
        dino.classList.add('jumping');
        dino.classList.remove('falling');
    } else if (dinoVelocity > 0 && dinoY < 0) {
        dino.classList.remove('jumping');
        dino.classList.add('falling');
    } else {
        dino.classList.remove('jumping', 'falling');
    }
}

// Klavye kontrolleri (masaüstü için)
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!gameRunning) {
            startGame();
        } else {
            jump();
        }
    }
});

// Dokunmatik kontroller (mobil için)
let touchStartY = 0;
let touchEndY = 0;

gameContainer.addEventListener('touchstart', (e) => {
    e.preventDefault();
    touchStartY = e.touches[0].clientY;
    
    if (!gameRunning) {
        startGame();
    } else {
        jump();
    }
}, { passive: false });

gameContainer.addEventListener('touchend', (e) => {
    e.preventDefault();
}, { passive: false });

// Zıplama butonu
if (jumpButton) {
    jumpButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gameRunning) {
            startGame();
        } else {
            jump();
        }
    });
    
    jumpButton.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!gameRunning) {
            startGame();
        } else {
            jump();
        }
    }, { passive: false });
}

// Başlangıç ekranına tıklama/dokunma ile başlat
if (startScreen) {
    startScreen.addEventListener('click', () => {
        if (!gameRunning) {
            startGame();
        }
    });
    
    startScreen.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (!gameRunning) {
            startGame();
        }
    }, { passive: false });
}

// Parçacık efekti oluştur
function createParticles(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = x + 'px';
        particle.style.top = y + 'px';
        
        const angle = (Math.PI * 2 * i) / count;
        const velocity = 30 + Math.random() * 20;
        const vx = Math.cos(angle) * velocity;
        const vy = Math.sin(angle) * velocity;
        
        particle.dataset.vx = vx;
        particle.dataset.vy = vy;
        particle.dataset.startTime = Date.now();
        
        gameContainer.appendChild(particle);
        particles.push(particle);
    }
}

// Parçacıkları güncelle
function updateParticles() {
    particles.forEach((particle, index) => {
        const vx = parseFloat(particle.dataset.vx);
        const vy = parseFloat(particle.dataset.vy);
        const startTime = parseFloat(particle.dataset.startTime);
        const elapsed = (Date.now() - startTime) / 1000;
        
        const currentLeft = parseFloat(particle.style.left) || 0;
        const currentTop = parseFloat(particle.style.top) || 0;
        
        particle.style.left = (currentLeft + vx * 0.1) + 'px';
        particle.style.top = (currentTop + vy * 0.1 - 50 * elapsed * elapsed) + 'px';
        
        if (elapsed > 0.8) {
            particle.remove();
            particles.splice(index, 1);
        }
    });
}

// Skor popup göster
function showScorePopup(x, y, points) {
    const popup = document.createElement('div');
    popup.className = 'score-popup';
    popup.textContent = `+${points}`;
    popup.style.left = x + 'px';
    popup.style.top = y + 'px';
    gameContainer.appendChild(popup);
    
    setTimeout(() => {
        popup.remove();
    }, 1000);
}

// Harf oluşturma (sırayla a, b, c, d...)
function createLetter() {
    const now = Date.now();
    if (now - lastLetterTime < minLetterInterval) {
        return;
    }

    // Ekranda zaten harf var mı kontrol et
    const lastLetter = lettersArray[lettersArray.length - 1];
    if (lastLetter) {
        const lastLetterLeft = parseInt(lastLetter.style.left);
        // Son harf ekrandan çıkmadan yeni harf oluşturma (mesafe azaltıldı)
        if (lastLetterLeft > 300) {
            return;
        }
    }

    const letter = document.createElement('div');
    letter.className = 'letter';
    letter.style.left = '800px';
    letter.style.zIndex = '10';
    
    // Harf görselini ekle
    const img = document.createElement('img');
    img.src = `images/${letters[currentLetterIndex]}.png`;
    img.alt = letters[currentLetterIndex];
    img.onerror = function() {
        // Görsel yüklenemezse harf metnini göster
        letter.textContent = letters[currentLetterIndex].toUpperCase();
        letter.style.fontSize = '32px';
    };
    letter.appendChild(img);
    
    gameContainer.appendChild(letter);
    lettersArray.push(letter);
    
    // Sonraki harfe geç
    currentLetterIndex = (currentLetterIndex + 1) % letters.length;
    lastLetterTime = now;
}

// Bulut oluşturma
function createCloud() {
    const cloud = document.createElement('div');
    cloud.className = 'cloud';
    cloud.style.left = '800px';
    cloud.style.top = Math.random() * 60 + 20 + 'px';
    gameContainer.appendChild(cloud);
    clouds.push(cloud);
}

// Çarpışma kontrolü (daha hassas)
function checkCollision() {
    const dinoRect = dino.getBoundingClientRect();
    
    for (let letter of lettersArray) {
        const letterRect = letter.getBoundingClientRect();
        
        // Daha hassas çarpışma kontrolü
        const margin = 5; // Çarpışma toleransı
        if (
            dinoRect.left + margin < letterRect.right - margin &&
            dinoRect.right - margin > letterRect.left + margin &&
            dinoRect.top + margin < letterRect.bottom - margin &&
            dinoRect.bottom - margin > letterRect.top + margin
        ) {
            return true;
        }
    }
    return false;
}

// Error 404 popup göster
function showErrorPopup() {
    errorPopup.classList.add('show');
}

// Error 404 popup kapat
function closeErrorPopup() {
    errorPopup.classList.remove('show');
}

// Oyun döngüsü
function gameLoop() {
    if (!gameRunning) return;

    // Dinozoru güncelle
    updateDino();

    // Parçacıkları güncelle
    updateParticles();

    // Harfleri hareket ettir
    lettersArray.forEach((letter, index) => {
        const currentLeft = parseInt(letter.style.left);
        letter.style.left = (currentLeft - gameSpeed) + 'px';

        // Ekrandan çıkan harfleri kaldır
        if (currentLeft < -50) {
            const letterRect = letter.getBoundingClientRect();
            const containerRect = gameContainer.getBoundingClientRect();
            const x = letterRect.left - containerRect.left + letterRect.width / 2;
            const y = letterRect.top - containerRect.top + letterRect.height / 2;
            
            // Parçacık efekti oluştur
            createParticles(x, y, 12);
            
            // Skor popup göster
            showScorePopup(x, y - 30, 10);
            
            letter.remove();
            lettersArray.splice(index, 1);
            score += 10;
            lastScoreIncrease = score;
            
            // Skor animasyonu
            scoreElement.style.transform = 'scale(1.2)';
            setTimeout(() => {
                scoreElement.style.transform = 'scale(1)';
            }, 200);
            
            scoreElement.textContent = score;
            playScoreSound();
        }
    });

    // Bulutları hareket ettir
    clouds.forEach((cloud, index) => {
        const currentLeft = parseInt(cloud.style.left);
        cloud.style.left = (currentLeft - gameSpeed * 0.5) + 'px';

        // Ekrandan çıkan bulutları kaldır
        if (currentLeft < -100) {
            cloud.remove();
            clouds.splice(index, 1);
        }
    });

    // Çarpışma kontrolü
    if (checkCollision()) {
        playCrashSound();
        endGame();
        return;
    }

    // Oyun hızını artır
    if (score > 0 && score % 100 === 0 && score !== lastScoreIncrease) {
        gameSpeed += 0.3;
        baseSpeed = gameSpeed;
        minLetterInterval = Math.max(1200, minLetterInterval - 50); // Harfler daha sık gelsin
        lastScoreIncrease = score;
        
        // Hız göstergesini güncelle
        const speedMultiplier = (gameSpeed / 4.5).toFixed(1);
        speedIndicator.textContent = `Hız: ${speedMultiplier}x`;
        speedIndicator.style.animation = 'none';
        setTimeout(() => {
            speedIndicator.style.animation = 'pulse 0.5s ease-in-out';
        }, 10);
    }
    
    // Hız göstergesini güncelle
    const speedMultiplier = (gameSpeed / 4.5).toFixed(1);
    speedIndicator.textContent = `Hız: ${speedMultiplier}x`;

    // Yeni harf oluştur (daha sık gelsin)
    if (Math.random() < 0.008) {
        createLetter();
    }

    // Yeni bulut oluştur
    if (Math.random() < 0.002) {
        createCloud();
    }

    animationId = requestAnimationFrame(gameLoop);
}

// Oyunu başlat
function startGame() {
    // Başlangıç ekranını gizle
    if (startScreen) {
        startScreen.classList.add('hide');
    }
    
    gameRunning = true;
    score = 0;
    gameSpeed = 4.5;
    baseSpeed = 4.5;
    dinoY = 0;
    dinoVelocity = 0;
    lettersArray = [];
    clouds = [];
    particles = [];
    currentLetterIndex = 0;
    lastLetterTime = 0;
    lastScoreIncrease = 0;
    minLetterInterval = 1800;
    scoreElement.textContent = score;
    speedIndicator.textContent = 'Hız: 1.0x';
    errorPopup.classList.remove('show');
    dino.classList.remove('jumping', 'falling');
    
    // Mevcut harf, bulut ve parçacıkları temizle
    document.querySelectorAll('.letter, .cloud, .particle, .score-popup').forEach(el => el.remove());
    
    // İlk harfi hemen oluştur
    setTimeout(() => {
        createLetter();
    }, 1000);
    
    gameLoop();
}

// Oyunu bitir
function endGame() {
    gameRunning = false;
    cancelAnimationFrame(animationId);
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('dinoHighScore', highScore);
        highScoreElement.textContent = highScore;
    }
    
    // Error 404 popup göster
    setTimeout(() => {
        showErrorPopup();
    }, 500);
}

// Oyunu yeniden başlat
function restartGame() {
    closeErrorPopup();
    startGame();
}

// İlk bulutları oluştur
for (let i = 0; i < 3; i++) {
    setTimeout(() => {
        const cloud = document.createElement('div');
        cloud.className = 'cloud';
        cloud.style.left = Math.random() * 800 + 'px';
        cloud.style.top = Math.random() * 60 + 20 + 'px';
        gameContainer.appendChild(cloud);
        clouds.push(cloud);
    }, i * 1000);
}

