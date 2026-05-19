// AvatarParticles.js - Sistema Dinâmico, Orbital, Responsivo e Mágico de Partículas
import { getSprite, getAssetsMap } from './AssetLoader.js';
import { getMousePos } from './InputHandler.js';

const activeParticles = [];
const currentLevels = {};
let lastPhase = -1;

export function syncParticles(gameState) {
    const assets = getAssetsMap();
    if (!assets || !assets.particlesConfig) return;

    // Clear particles on phase change
    if (gameState.faseAtual !== lastPhase) {
        activeParticles.length = 0;
        for (const key of Object.keys(currentLevels)) {
            delete currentLevels[key];
        }
        lastPhase = gameState.faseAtual;
    }

    const config = assets.particlesConfig;
    
    // Check all upgrades in current state — only spawn for current phase
    for (const [upgId, level] of Object.entries(gameState.upgrades)) {
        const upgConfig = config[upgId];
        if (!upgConfig) continue;

        // Skip particles for upgrades that don't belong to current phase
        if (upgConfig.phase !== undefined && upgConfig.phase !== gameState.faseAtual) continue;
        
        const currentLvl = currentLevels[upgId] || 0;
        
        if (level > currentLvl) {
            const diff = level - currentLvl;
            for (let i = 0; i < diff; i++) {
                spawnParticle(upgConfig);
            }
            currentLevels[upgId] = level;
        }
    }
}

function spawnParticle(config) {
    const bounds = config.bounds || { w: 300, h: 300 };
    const speedMult = config.movementSpeed !== undefined ? config.movementSpeed : 1.0;

    activeParticles.push({
        spriteKey: config.sprite,
        baseScale: config.scale || 1.0,
        pointToCenter: !!config.pointToCenter,
        spawnTime: Date.now(), // Para animação de "Pop" suave
        
        offsetX: bounds.offsetX || 0,
        offsetY: bounds.offsetY || 0,

        // --- Motores Orbitais Matemáticos ---
        // Em vez de "tremer" no lugar, os Upgrades agora orbitam como planetas.
        orbitRadiusX: 60 + Math.random() * (bounds.w / 2),
        orbitRadiusY: 60 + Math.random() * (bounds.h / 2),
        orbitAngle: Math.random() * Math.PI * 2,
        orbitSpeed: (Math.random() < 0.5 ? 1 : -1) * (0.0004 + Math.random() * 0.001) * speedMult,
        
        // --- Motores de Pulso (Respiração Viva) ---
        pulseSpeed: 0.002 + Math.random() * 0.002,
        pulsePhase: Math.random() * Math.PI * 2,
        
        // --- Rotação Individual ---
        rotStart: Math.random() * Math.PI * 2,
        rotSpeed: ((Math.random() - 0.5) * 0.002) * speedMult,
        
        // --- Responsividade Física ---
        repelOffset: { x: 0, y: 0 }
    });
}

export function drawAvatarParticles(ctx, avatarCenterX, avatarCenterY) {
    const now = Date.now();
    const mouse = getMousePos();

    // Mistura Leve global: Faz as cores brilharem muito sem custo adicional
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const repelRadiusSq = 160 * 160;

    for (const p of activeParticles) {
        const age = now - p.spawnTime;
        
        // 1. ANIMAÇÃO DE SPAWN (Ease-Out mais barato)
        const prog = age < 400 ? age / 400 : 1; 
        const introScale = 1 - ((1 - prog) * (1 - prog) * (1 - prog));

        // 2. PULSIFICAÇÃO ORGÂNICA (Respiração)
        const pulse = 1.0 + Math.sin(now * p.pulseSpeed + p.pulsePhase) * 0.15;
        const currentScale = Math.max(0.01, p.baseScale * introScale * pulse);

        // 3. MOVIMENTO ORBITAL
        p.orbitAngle += p.orbitSpeed;
        const orbitCenterDrawX = avatarCenterX + p.offsetX;
        const orbitCenterDrawY = avatarCenterY + p.offsetY;
        const baseDrawX = orbitCenterDrawX + Math.cos(p.orbitAngle) * p.orbitRadiusX;
        const baseDrawY = orbitCenterDrawY + Math.sin(p.orbitAngle) * p.orbitRadiusY;

        // 4. RESPONSIVIDADE AO MOUSE (Fuga Suave)
        const dx = baseDrawX - mouse.x;
        const dy = baseDrawY - mouse.y;
        const distSq = dx*dx + dy*dy;
        
        if (distSq < repelRadiusSq && distSq > 0) {
            const dist = Math.sqrt(distSq); // Só faz raiz quadrada se estiver MUITO perto
            const force = (160 - dist) / 160;
            p.repelOffset.x += (dx / dist) * force * 4;
            p.repelOffset.y += (dy / dist) * force * 4;
        }

        // Física elástica
        p.repelOffset.x *= 0.9;
        p.repelOffset.y *= 0.9;

        const drawX = baseDrawX + p.repelOffset.x;
        const drawY = baseDrawY + p.repelOffset.y;

        // 5. ROTAÇÕES
        let currentRot = p.rotStart + (now * p.rotSpeed);
        if (p.pointToCenter) {
            currentRot = Math.atan2(avatarCenterY - drawY, avatarCenterX - drawX);
        }

        // 6. DRAWING OTIMIZADO
        const sprite = getSprite(p.spriteKey);
        if (sprite) {
            ctx.save();
            ctx.translate(drawX, drawY);
            ctx.rotate(currentRot);
            ctx.scale(currentScale, currentScale);
            ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
            ctx.restore();
        }
    }
    ctx.restore();
}
