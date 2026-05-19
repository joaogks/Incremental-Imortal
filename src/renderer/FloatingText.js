// FloatingText.js — Sistema de Números e VFX Flutuantes Premium
import { getSprite } from './AssetLoader.js';

const POOL_SIZE = 40;
const FLOAT_DURATION = 1.0;

class FloatingEntry {
    constructor() { this.active = false; }

    spawn(x, y, text, isCrit, iconKey = null, customColor = null) {
        this.active = true;
        this.x = x;
        this.y = y;
        this.text = text;
        this.isCrit = isCrit;
        this.iconKey = iconKey;
        this.age = 0;

        if (iconKey) {
            // Efeito: Seta de Upgrade Premium
            this.vx = (Math.random() - 0.5) * 30; 
            this.vy = -180 - Math.random() * 50; // Salta muito alto
            this.targetScale = 1.5;
            this.rot = (Math.random() - 0.5) * 0.4;
            this.color = '#00ffcc';
        } else if (isCrit) {
            // Efeito: Dano Crítico Bruto
            this.vx = (Math.random() - 0.5) * 120; // Explosão pros lados
            this.vy = -220 - Math.random() * 80;
            this.targetScale = 1.8;
            this.rot = (Math.random() - 0.5) * 0.3;
            this.color = '#FFD700'; // Gold
        } else {
            // Efeito: Dano Padrão mais comportado
            this.vx = (Math.random() - 0.5) * 40; 
            this.vy = -140 - Math.random() * 40;
            this.targetScale = 1.0;
            this.rot = 0;
            this.color = '#00ff88'; // Vibrant Green
        }
        
        if (customColor) {
            this.color = customColor;
        }
        
        this.currentScale = 0.1; // Nasce do zero para Pular (Pop) na tela
    }

    update(dt) {
        if (!this.active) return;
        this.age += dt;

        // Física: Gravidade levemente puxando pra baixo (Arco de chafariz)
        this.vy += 400 * dt; 
        
        // Atrito horizontal
        this.vx *= Math.pow(0.5, dt); 

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Spring Bounce Scale (Efeito borrachudo e macio)
        this.currentScale += (this.targetScale - this.currentScale) * 15 * dt;

        if (this.isCrit) {
            // Tremidinha (Wobble) nos primeiros frames
            const wobble = Math.max(0, 1 - this.age * 3);
            this.rot = Math.sin(this.age * 50) * 0.15 * wobble;
            // Over-scale nos críticos (passa do tamanho alvo e volta)
            this.currentScale = this.targetScale + Math.sin(this.age * 30) * 0.5 * wobble;
        }

        if (this.age >= FLOAT_DURATION) this.active = false;
    }

    draw(ctx) {
        if (!this.active) return;
        
        // Curva de desaparecimento rápida apenas no fim
        const alphaProg = this.age / FLOAT_DURATION;
        const alpha = Math.max(0, 1 - Math.pow(alphaProg, 3)); 
        
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        
        if (this.iconKey) {
            const spr = getSprite(this.iconKey);
            if (spr) {
                // Tamanho Fixo Base! Antes estava puxando a resolução bruta (ex: 128px) e multiplicando por 1.5!
                const baseSize = 36; 
                const s = baseSize * this.currentScale;

                // Trocamos ShadowBlur pesadíssimo por um truque visual GPU-Friendly:
                // Global Composite "screen" já deixa a cor Radiante sem nenhum esforço de CPU.
                ctx.globalCompositeOperation = 'screen';
                
                // Desenha o 'Aura/Glow' por trás (um sprite opaco maior e esticado) para fingir luz!
                ctx.globalAlpha = alpha * 0.3;
                ctx.drawImage(spr, -(s * 1.5) / 2, -(s * 1.5) / 2, s * 1.5, s * 1.5);
                
                // Desenha o Sólido no Centro
                ctx.globalAlpha = alpha;
                ctx.drawImage(spr, -s / 2, -s / 2, s, s);
            }
        }
        
        if (this.text) {
            const fontSize = this.isCrit ? 26 : 18;
            ctx.font = `bold ${Math.floor(fontSize * this.currentScale)}px "Denk One", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            let finalColor = this.color;
            
            // FLASH CORE: No exato instante que o crítico acerta, ele pisca em Branco Radiante!
            // E gera uma sombra Dourada ao invés do contorno preto.
            if (this.isCrit && this.age < 0.1) {
                finalColor = '#FFFFFF';
                // Usamos Glow puro apenas nos gloriosos primeiros 6 frames para não gastar CPU!
                ctx.shadowColor = '#FFD700'; 
                ctx.shadowBlur = 25;
            } else {
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = this.isCrit ? 4 * this.currentScale : 3 * this.currentScale;
                ctx.lineJoin = 'round';
                ctx.strokeText(this.text, 0, 0);
            }

            ctx.fillStyle = finalColor;
            ctx.fillText(this.text, 0, 0);
        }
        ctx.restore();
    }
}

const pool = [];
// Alocando objetos na inicialização
for (let i = 0; i < POOL_SIZE; i++) pool.push(new FloatingEntry());

export function spawnFloatingText(x, y, text, isCrit = false, iconKey = null) {
    for (const e of pool) {
        if (!e.active) { e.spawn(x, y, text, isCrit, iconKey); return; }
    }
    // Loop overwrite (ignora o primeiro em uso se exceder pra nunca crashar)
    pool[0].spawn(x, y, text, isCrit, iconKey);
}

export function updateFloatingTexts(dt) {
    for (const e of pool) e.update(dt);
}

export function drawFloatingTexts(ctx) {
    for (const e of pool) e.draw(ctx);
}
