// UIManager.js — Compositor principal do layout 1024x768 (4:3)

import { getSprite, getBalance, getGrayscaleSprite, getAssetsMap, getTintedSprite } from './AssetLoader.js';
import { getState } from '../core/GameState.js';
import { draw9Slice, drawBar, drawUIStatic } from './Slice9Parser.js';
import { t } from '../core/i18n.js';
import { formatarNumero, calcularCusto } from '../core/MathEngine.js';
import { getPhaseUpgrades } from '../core/UpgradeDatabase.js';
import { checarMetaAlcancada, getMetaFase, getAvatarKey, isPrestigePhase, getMinigameButtonKey, getMinigameTitleKey } from '../core/PhaseManager.js';
import { registerHitbox, isPressed, getHoveredId, getMousePos, panOffsetX, panOffsetY, cursorScale, setCursorScale, consumeScrollDelta } from './InputHandler.js';
import { drawAvatarParticles } from './AvatarParticles.js';
import { audioManager } from '../core/AudioManager.js';
import { spawnFloatingText } from './FloatingText.js';

// Layout State
export let W = window.innerWidth;
export let H = window.innerHeight;

let HUD_H = 52;
let STATUS_H = 36;
let CONTENT_Y = HUD_H + 4;
let CONTENT_H = H - HUD_H - STATUS_H - 8;

let LEFT_W = 430; // wider to avoid text overlap in upgrades
let RIGHT_W = 260; // slightly wider to fit stats nicely
let CENTER_X = LEFT_W + 4;
let CENTER_W = W - LEFT_W - RIGHT_W - 8;

function updateLayout() {
    W = window.innerWidth;
    H = window.innerHeight;
    CONTENT_H = H - HUD_H - STATUS_H - 8;
    CENTER_X = LEFT_W + 4;
    CENTER_W = W - LEFT_W - RIGHT_W - 8;
}

// Fonts
const FONT_TITLE = '18px "Denk One", sans-serif';
const FONT_NORMAL = '14px "Denk One", sans-serif';
const FONT_SMALL = '12px "Denk One", sans-serif';
const FONT_BIG = '24px "Denk One", sans-serif';
const FONT_HUD = '16px "Denk One", sans-serif';
const FONT_HUGE = '40px "Denk One", sans-serif';

let hitboxesRegistered = false;
let listScrollY = 0;
let lastAbaAtiva = '';

const textWrapCache = new Map();
const pendingTooltips = [];
let chuteVFX = { active: false, age: 0, isCrit: false, isPurple: false };
let currentClipBounds = null; // para hitboxes

// Wrapper para hitboxes protegidas de corte visual
function registerClippedHitbox(id, x, y, w, h, onClick) {
    if (currentClipBounds) {
        const cx = Math.max(x, currentClipBounds.x);
        const cy = Math.max(y, currentClipBounds.y);
        const right = Math.min(x + w, currentClipBounds.x + currentClipBounds.w);
        const bottom = Math.min(y + h, currentClipBounds.y + currentClipBounds.h);
        if (right <= cx || bottom <= cy) return; // oculto
        registerHitbox(id, cx, cy, right - cx, bottom - cy, onClick);
    } else {
        registerHitbox(id, x, y, w, h, onClick);
    }
}

function wrapText(ctx, text, tx, ty, maxWidth, lineHeight) {
    const cacheKey = `${text}_${maxWidth}`;
    let lines = textWrapCache.get(cacheKey);

    if (!lines) {
        lines = [];
        const words = text.split(' ');
        let currentLine = '';
        
        for (let n = 0; n < words.length; n++) {
            const testLine = currentLine + words[n] + ' ';
            // measureText custa muito no loop de Canvas
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && n > 0) {
                lines.push(currentLine.trim());
                currentLine = words[n] + ' ';
            } else {
                currentLine = testLine;
            }
        }
        lines.push(currentLine.trim());
        textWrapCache.set(cacheKey, lines);
    }

    let currentY = ty;
    for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], tx, currentY);
        currentY += lineHeight;
    }
}

export function setupCanvas() {
    const canvas = document.getElementById('gameCanvas');
    // 'desynchronized: true' é o segredo no Electron/Chromium para reduzir o input lag
    // Ele pula a fila de composição do navegador desenhando direto na tela,
    // o que faz um cursor criado no canvas ser quase tão rápido quanto o nativo.
    const ctx = canvas.getContext('2d', { desynchronized: true });
    
    function resize() {
        updateLayout();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);
        ctx.imageSmoothingEnabled = true;
    }
    
    window.addEventListener('resize', resize);
    resize();
    
    return { canvas, ctx };
}

export function drawFrame(ctx, state, dt) {
    // Clear
    ctx.clearRect(0, 0, W, H);

    // === Skill Tree Screen (completely different rendering) ===
    if (state.telaAtual === 'skilltree') {
        drawSkillTreeScreen(ctx, state);
        return;
    }

    // === Normal Game Screen ===
    // Background
    drawBackground(ctx, state);

    // HUD
    drawHUD(ctx, state, dt);

    // Left panel: Upgrades
    drawUpgradePanel(ctx, state);

    // Center zone: Avatar + Minigame + Action Bar
    drawCenterZone(ctx, state, dt);

    // Action Bar (Skill Slots)
    drawActionBar(ctx, state);

    // Right panel: Info
    drawInfoPanel(ctx, state);

    // Status bar
    drawStatusBar(ctx, state);

    // Minigame overlay
    if (state.minigameAtivo) {
        drawMinigameOverlay(ctx, state);
    }

    // Prestige overlay
    if (state.prestigeOverlay) {
        drawPrestigeOverlay(ctx, state);
    }

    // Transition flash
    if (state.transitionFlash > 0) {
        drawTransitionFlash(ctx, state.transitionFlash);
    }

    // === Deferred Tooltips (render ABOVE everything) ===
    drawDeferredTooltips(ctx, state);
}

// === Background ===
function drawBackground(ctx, state) {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Tentar desenhar BG da fase (Global)
    const bgSprite = getSprite('BG_PHASE_' + state.faseAtual);
    if (bgSprite) {
        ctx.globalAlpha = 0.15;
        
        const scale = Math.max(W / bgSprite.width, H / bgSprite.height);
        const drawW = bgSprite.width * scale;
        const drawH = bgSprite.height * scale;
        const drawX = (W - drawW) / 2;
        const drawY = (H - drawH) / 2;

        ctx.drawImage(bgSprite, drawX, drawY, drawW, drawH);
        ctx.globalAlpha = 1;
    }
}

// === HUD (Top bar) ===
function drawHUD(ctx, state) {
    const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
    draw9Slice(ctx, 'PANEL_MAIN', 0, 0, W, HUD_H, phaseColors.topHUD || null);

    ctx.textBaseline = 'middle';
    const cy = HUD_H / 2;

    // ==========================================
    // ESQUERDA: PPS e PPC (com margem)
    // ==========================================
    ctx.textAlign = 'left';
    ctx.font = '18px "Denk One", sans-serif';
    
    let startX = 40;

    // PPS
    const ppsIcon = getSprite('ICON_PPS') || getSprite('ICON_ACTIVE_SKILL');
    const ppsFinal = state.pps * state.upgradeMultiplier;
    const ppsText = formatarNumero(ppsFinal);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(ppsText, startX, cy + 2);
    const ppsW = ctx.measureText(ppsText).width;
    if (ppsIcon) ctx.drawImage(ppsIcon, startX + ppsW + 6, cy - 12, 24, 24);
    
    // Registra hitbox para hover
    const ppsZoneW = ppsW + 6 + 24;
    registerHitbox('hud_pps', startX - 4, cy - 16, ppsZoneW + 8, 32, null);
    if (getHoveredId() === 'hud_pps') pendingTooltips.push({ type: 'HUD_PPS' });

    startX += ppsZoneW + 30; // Margem para o próximo item

    // PPC
    const ppcIcon = getSprite('ICON_PPC');
    const ppcFinal = Math.floor(state.ppc * state.upgradeMultiplier);
    const ppcText = formatarNumero(ppcFinal);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(ppcText, startX, cy + 2);
    const ppcW = ctx.measureText(ppcText).width;
    if (ppcIcon) ctx.drawImage(ppcIcon, startX + ppcW + 6, cy - 12, 24, 24);

    const ppcZoneW = ppcW + 6 + 24;
    registerHitbox('hud_ppc', startX - 4, cy - 16, ppcZoneW + 8, 32, null);
    if (getHoveredId() === 'hud_ppc') pendingTooltips.push({ type: 'HUD_PPC' });

    startX += ppcZoneW + 30; // Margem para o próximo item

    // Crit Chance
    if (state.critChance > 0) {
        const critIcon = getSprite('ICON_CRITICO');
        const critText = `${state.critChance.toFixed(0)}%`;
        ctx.fillStyle = '#ef4444';
        ctx.fillText(critText, startX, cy + 2);
        const critW = ctx.measureText(critText).width;
        if (critIcon) ctx.drawImage(critIcon, startX + critW + 6, cy - 14, 28, 28);
        
        const critZoneW = critW + 6 + 28;
        registerHitbox('hud_crit', startX - 4, cy - 16, critZoneW + 8, 32, null);
        if (getHoveredId() === 'hud_crit') pendingTooltips.push({ type: 'HUD_CRIT' });

        startX += critZoneW + 30;
    }

    // Consciousness
    if (state.consciencia > 0) {
        const consIcon = getSprite('ICON_CONSCIENCIA');
        const consText = formatarNumero(state.consciencia);
        ctx.fillStyle = '#c084fc';
        ctx.fillText(consText, startX, cy + 2);
        const consW = ctx.measureText(consText).width;
        
        if (consIcon) {
            if (state.combosComprados['COMBO_HOMEOSTASE']) {
                const glowScale = 1.0 + Math.sin(Date.now() / 200) * 0.25;
                const drawSize = 24 * glowScale;
                const off = (drawSize - 24) / 2;
                ctx.shadowColor = '#c084fc';
                ctx.shadowBlur = 15;
                ctx.drawImage(consIcon, startX + consW + 6 - off, cy - 12 - off, drawSize, drawSize);
                ctx.shadowBlur = 0;
            } else {
                ctx.drawImage(consIcon, startX + consW + 6, cy - 12, 24, 24);
            }
        }

        // Registra hitbox para hover
        const consZoneW = consW + 6 + 24;
        registerHitbox('hud_cons', startX - 4, cy - 16, consZoneW + 8, 32, null);
        if (getHoveredId() === 'hud_cons') pendingTooltips.push({ type: 'HUD_CONS' });
        
        startX += consZoneW + 30;
    }

    // ==========================================
    // CENTRO: Pontos Genéticos
    // ==========================================
    ctx.textAlign = 'left'; // para simplificar as contas junto ao icone
    ctx.font = '30px "Denk One", sans-serif'; 
    ctx.fillStyle = '#4ade80';
    
    const gpText = formatarNumero(state.pontosGeneticos);
    const gpTextW = ctx.measureText(gpText).width;
    const gpIconSize = 40;
    const gpTotalW = gpIconSize + 8 + gpTextW;
    
    const gpStartX = (W / 2) - (gpTotalW / 2);
    const gpIcon = getSprite('ICON_GENETICPOINTS');
    if (gpIcon) ctx.drawImage(gpIcon, gpStartX, cy - gpIconSize/2, gpIconSize, gpIconSize);
    
    ctx.fillText(gpText, gpStartX + gpIconSize + 8, cy + 3);

    // ==========================================
    // DIREITA: Pontos de Alma (Margem direita)
    // ==========================================
    ctx.textAlign = 'right';
    ctx.font = '26px "Denk One", sans-serif'; // Levemente menor que os P.Geneticos
    ctx.fillStyle = '#a78bfa';
    
    const spText = String(state.pontosDeAlma);
    const spTextW = ctx.measureText(spText).width;
    const spIconSize = 32;
    
    const rightMargin = 40;
    const spEndX = W - rightMargin;
    
    ctx.fillText(spText, spEndX, cy + 3);
    
    const spIcon = getSprite('ICON_ALMA');
    if (spIcon) {
        // Ícone próximo ao número
        ctx.drawImage(spIcon, spEndX - spTextW - 6 - spIconSize, cy - spIconSize/2, spIconSize, spIconSize);
    }
    
    ctx.textAlign = 'left'; // reset padrão
}

// === Upgrade Panel (Left) ===
function drawUpgradePanel(ctx, state) {
    const x = 2, y = CONTENT_Y, w = LEFT_W, h = CONTENT_H;
    const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
    draw9Slice(ctx, 'PANEL_MAIN', x, y, w, h, phaseColors.upgradePanel || null);

    const balance = getBalance();
    if (!balance) return;

    let hasComboAvailable = false;
    if (balance.combos) {
        for (const config of Object.values(balance.combos)) {
            if (config.phase === state.faseAtual) {
                const reqLevel = state.upgrades[config.reqUpgrade] || 0;
                if (reqLevel >= config.reqLevel) {
                    hasComboAvailable = true;
                    break;
                }
            }
        }
    }

    const tabs = [{ id: 'upgrades', label: t('UI_UPGRADES') }];
    if (state.faseAtual >= 2 && hasComboAvailable) {
        tabs.push({ id: 'combos', label: 'Combos' }); 
    }

    const tabH = 32;
    const tabW = (w - 12) / tabs.length;
    let tabY = y + 6;

    tabs.forEach((tab, index) => {
        const tabX = x + 6 + (index * tabW);
        const isActive = state.abaAtiva === tab.id;
        const isHover = getHoveredId() === 'tab_' + tab.id;
        
        let sprKey = 'BUTTON_BEIGE';
        if (isActive || isHover) sprKey = 'BUTTON_BEIGE_PRESSED';

        const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
        draw9Slice(ctx, sprKey, tabX, tabY, tabW - 4, tabH, phaseColors.tabButton || null);

        ctx.font = FONT_NORMAL;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = isActive ? '#000000' : '#333333'; // Stroke Preto quando ativo, Cinza Escuro quando inativo
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const textX = tabX + (tabW - 4) / 2;
        const textY = tabY + tabH / 2;
        ctx.strokeText(tab.label, textX, textY);
        ctx.fillText(tab.label, textX, textY);

        registerHitbox('tab_' + tab.id, tabX, tabY, tabW - 4, tabH, () => {
            getState().setAbaAtiva(tab.id);
            audioManager.playSFX('CLICK', 0.05);
        });
    });

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    const listYStart = tabY + tabH + 8;
    const cardH = 152;
    const cardPad = 8;
    
    // Configurações Globais do Scroll da Aba
    if (state.abaAtiva !== lastAbaAtiva) {
        listScrollY = 0;
        lastAbaAtiva = state.abaAtiva;
    }
    
    let renderedItems = [];
    if (state.abaAtiva === 'upgrades') {
        const upgrades = getPhaseUpgrades(state.faseAtual);
        renderedItems = upgrades.filter(u => {
            if (u.reqPreviousUpg && u.reqPreviousLvl) {
                const prevLevel = state.upgrades[u.reqPreviousUpg] || 0;
                return prevLevel >= u.reqPreviousLvl;
            }
            return true;
        });
    } else if (state.abaAtiva === 'combos') {
        renderedItems = Object.entries(balance.combos || {})
            .map(([id, config]) => ({ id, ...config }))
            .filter(c => c.phase === state.faseAtual);
    }
    
    let listContentHeight = renderedItems.length * cardH;
    let listRenderH = h - (listYStart - y) - 6; 
    let maxScroll = Math.max(0, listContentHeight - listRenderH);
    
    // Captura scroll wheel
    const mouse = getMousePos();
    const isHoveringList = (mouse.x >= x && mouse.x <= x + w && mouse.y >= listYStart && mouse.y <= y + h);
    
    const delta = consumeScrollDelta();
    if (isHoveringList && delta !== 0) {
        listScrollY += delta;
    }
    
    // Clamp
    if (listScrollY < 0) listScrollY = 0;
    if (listScrollY > maxScroll) listScrollY = maxScroll;
    
    // Clip para não transbordar nem apagar header
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, listYStart, w - 4, listRenderH);
    ctx.clip();
    
    currentClipBounds = {
        x: x + 2, y: listYStart, w: w - 4, h: listRenderH
    };
    
    const scrolledOffset = listYStart - listScrollY;
    const cardRenderW = w - 12 - (maxScroll > 0 ? 12 : 0); // Ajusta espaço pra barra de rolagem

    renderedItems.forEach((item, i) => {
        const cx = x + 6;
        const cy = scrolledOffset + i * cardH;
        const ch = cardH - cardPad;
        
        // Culling (Otimização e Segurança): so desenha e registra hitboxes dos que estão fisicamente visiveis no clip
        if (cy + cardH < listYStart || cy > listYStart + listRenderH) return;
        
        if (state.abaAtiva === 'upgrades') {
            drawUpgradeCard(ctx, state, item, cx, cy, cardRenderW, ch, i);
        } else if (state.abaAtiva === 'combos') {
            drawComboCard(ctx, state, item, cx, cy, cardRenderW, ch, i);
        }
    });

    ctx.restore();
    currentClipBounds = null;

    // SCROLLBAR VISUAL
    if (maxScroll > 0) {
        const sw = 6;
        const sx = x + w - sw - 4;
        const sh = listRenderH - 8;
        const sy = listYStart + 4;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.roundRect(sx, sy, sw, sh, 3);
        ctx.fill();
        
        const viewRatio = listRenderH / listContentHeight;
        const thumbH = Math.max(30, sh * viewRatio);
        const scrollRatio = listScrollY / maxScroll;
        const thumbY = sy + scrollRatio * (sh - thumbH);
        
        const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
        ctx.fillStyle = phaseColors.buttonBorder || '#4ade80';
        ctx.beginPath();
        ctx.roundRect(sx, thumbY, sw, thumbH, 3);
        ctx.fill();
        
        // Área ativa de arraste para a scrollbar na engine nativa de Input (prefixo slider_ previne repetição)
        // A hitbox contorna todo o background escuro da rolagem
        registerHitbox('slider_upgradescroll', sx - 8, sy, sw + 16, sh, (hb, mx, my) => {
            const dragRange = sh - thumbH;
            if (dragRange <= 0) return;
            
            // Subtraindo metade da miniatura pro mouse ficar com o centro visual ao clicar nela
            let localY = my - sy - (thumbH / 2);
            let dragRatio = localY / dragRange;
            
            if (dragRatio < 0) dragRatio = 0;
            if (dragRatio > 1) dragRatio = 1;
            
            listScrollY = dragRatio * maxScroll;
        });
    }
}

function drawUpgradeCard(ctx, state, upg, x, y, w, h, index) {
    const level = state.upgrades[upg.id] || 0;
    const balance = getBalance();
    const custo = calcularCusto(upg.baseCost, upg.costMultiplier, level);
    const canAfford = state.pontosGeneticos >= custo;
    const pressed = isPressed('upg_' + upg.id);

    // Panel background
    const panelKey = pressed ? 'BUTTON_MAIN_PRESSED' : 'BUTTON_MAIN';
    // Puxa a cor do card da fase atual com fallback para sem-cor (null) caso não configurado
    const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
    draw9Slice(ctx, panelKey, x, y, w, h, phaseColors.upgradeCard || null);

    // Stroke helper
    function drawStrokeText(text, tx, ty, fill, stroke = '#000', lineWidth = 3) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = "round";
        ctx.strokeText(text, tx, ty);
        ctx.fillStyle = fill;
        ctx.fillText(text, tx, ty);
    }


    // Icon Area
    const frameSize = Math.max(56, Math.min(84, h - 16)); 
    const frameY = y + (h - frameSize) / 2;
    const frameX = x + 12;
    
    ctx.globalAlpha = 1.0; 
    
    // Inside frame left
    draw9Slice(ctx, 'UPGRADE_ICON_FRAME', frameX, frameY, frameSize, frameSize);
    
    // Icon with 10px margin
    const iconSize = frameSize - 20;
    const icon = canAfford ? getSprite(upg.iconKey) : getGrayscaleSprite(upg.iconKey);
    
    if (icon) {
        ctx.drawImage(icon, frameX + 10, frameY + 10, iconSize, iconSize);
    }
    ctx.globalAlpha = canAfford ? 1.0 : 0.6;

    ctx.textBaseline = "middle";
    const textX = frameX + frameSize + 16;

    // Title
    ctx.font = '22px "Denk One", sans-serif';
    ctx.textAlign = 'left';
    drawStrokeText(t(upg.nameKey), textX, y + 36, '#ffffff', '#000000', 4);

    // Draw the green upgrade arrow on the right
    const arrowS = Math.min(64, h - 50); // Make space for texts
    const arrX = x + w - arrowS - 24;
    const arrY = y + (h - arrowS) / 2 + 4;
    const arrCenterX = arrX + arrowS / 2;

    // Description text mapped with wrap length inside the bounds
    ctx.font = '14px "Denk One", sans-serif';
    ctx.fillStyle = '#d1d5db';
    const maxDescW = arrX - textX - 8;
    wrapText(ctx, t(upg.descKey), textX, y + 58, maxDescW, 16);

    // Effect / Stat underneath
    ctx.font = '16px "Denk One", sans-serif';
    let effectStr = `+${upg.baseValue}`;
    if (upg.type === 'CRIT' || upg.type.includes('MULTIPLICATIVE')) {
        effectStr += '%';
    }
    drawStrokeText(effectStr, textX, y + h - 28, '#ffffff');

    // Draw corresponding icon next to text
    let statIconKey = null;
    if (upg.type === 'GLOBAL_MULTIPLIER') statIconKey = 'ICON_CONSCIENCIA';
    else if (upg.type === 'ACTIVE_BURST') statIconKey = 'ICON_GENETIC_POINTS';
    else if (upg.type.includes('PPC')) statIconKey = 'ICON_PPC';
    else if (upg.type.includes('PPS')) statIconKey = 'ICON_ACTIVE_SKILL';
    else if (upg.type === 'CRIT') statIconKey = 'ICON_CRITICO';

    if (statIconKey) {
        const statIcon = canAfford ? getSprite(statIconKey) : getGrayscaleSprite(statIconKey);
        if (statIcon) {
            const tempW = ctx.measureText(effectStr).width;
            ctx.drawImage(statIcon, textX + tempW + 6, y + h - 42, 20, 20);
        }
    }

    const arrowSprite = canAfford ? getSprite('UPGRADE_ARROW') : getGrayscaleSprite('UPGRADE_ARROW');
    if (arrowSprite) {
        ctx.drawImage(arrowSprite, arrX, arrY, arrowS, arrowS);
    }

    // Cost - below arrow
    ctx.textAlign = 'center';
    ctx.font = '16px "Denk One", sans-serif';
    drawStrokeText(`Custo: ${formatarNumero(custo)}`, arrCenterX, arrY + arrowS + 18, '#ffffff');

    // Level - above arrow
    ctx.font = '20px "Denk One", sans-serif';
    drawStrokeText(`Nv. ${level < 10 ? '0'+level : level}`, arrCenterX, arrY - 14, '#ffffff');

    ctx.globalAlpha = 1.0;
    ctx.textBaseline = "alphabetic"; 
    
    // Register hitbox for the entire card (blocked during minigame)
    if (!state.minigameAtivo) {
        registerClippedHitbox('upg_' + upg.id, x, y, w, h, null);
    }
}

function drawComboCard(ctx, state, combo, x, y, w, h, index) {
    const isBought = state.combosComprados[combo.id];
    const balance = getBalance();
    const canAfford = state.pontosGeneticos >= combo.cost;
    const pressed = isPressed('combo_' + combo.id);
    const isHovered = getHoveredId() === 'combo_' + combo.id;

    const panelKey = pressed ? 'BUTTON_MAIN_PRESSED' : 'BUTTON_MAIN';
    const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
    const comboColor = isBought ? phaseColors.comboBought : phaseColors.comboCard;
    draw9Slice(ctx, panelKey, x, y, w, h, comboColor || null);

    function drawStrokeText(text, tx, ty, fill, stroke = '#000', lineWidth = 3) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = "round";
        ctx.strokeText(text, tx, ty);
        ctx.fillStyle = fill;
        ctx.fillText(text, tx, ty);
    }

    // Get icon keys from the upgrade configs
    const upgAConfig = balance?.upgrades?.[combo.upgradeA];
    const upgBConfig = balance?.upgrades?.[combo.upgradeB];
    const iconKeyA = upgAConfig?.iconKey || null;
    const iconKeyB = upgBConfig?.iconKey || null;

    ctx.globalAlpha = (canAfford && !isBought) ? 1.0 : (isBought ? 0.8 : 0.6);

    // === Top Row: Name (left) ===
    ctx.textBaseline = 'middle';
    ctx.font = '20px "Denk One", sans-serif';
    ctx.textAlign = 'left';
    drawStrokeText(t(combo.nameKey), x + 14, y + 22, isBought ? '#4ade80' : '#ffffff', '#000', 4);

    // === Dual Icons Area (left side, vertically centered) ===
    const iconFrameSize = 80;
    const iconGap = 6;
    const plusWidth = 18;
    const iconsStartX = x + 14;
    const iconCenterY = y + 42 + (h - 42 - 10) / 2;

    ctx.globalAlpha = 1.0;

    // Frame & Icon A (left) — damaged panel frame
    const frameAX = iconsStartX;
    const frameAY = iconCenterY - iconFrameSize / 2;
    draw9Slice(ctx, 'COMBO_ICON_FRAME', frameAX, frameAY, iconFrameSize, iconFrameSize);
    if (iconKeyA) {
        const iconA = canAfford || isBought ? getSprite(iconKeyA) : getGrayscaleSprite(iconKeyA);
        if (iconA) {
            const margin = 10;
            ctx.drawImage(iconA, frameAX + margin, frameAY + margin, iconFrameSize - margin * 2, iconFrameSize - margin * 2);
        }
    }

    // "+" symbol between icons
    ctx.font = '24px "Denk One", sans-serif';
    ctx.fillStyle = '#f59e0b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const plusX = frameAX + iconFrameSize + iconGap + plusWidth / 2;
    ctx.fillText('+', plusX, iconCenterY);

    // Frame & Icon B (right) — damaged panel frame
    const frameBX = plusX + plusWidth / 2 + iconGap;
    const frameBY = iconCenterY - iconFrameSize / 2;
    draw9Slice(ctx, 'COMBO_ICON_FRAME', frameBX, frameBY, iconFrameSize, iconFrameSize);
    if (iconKeyB) {
        const iconB = canAfford || isBought ? getSprite(iconKeyB) : getGrayscaleSprite(iconKeyB);
        if (iconB) {
            const margin = 10;
            ctx.drawImage(iconB, frameBX + margin, frameBY + margin, iconFrameSize - margin * 2, iconFrameSize - margin * 2);
        }
    }

    ctx.globalAlpha = (canAfford && !isBought) ? 1.0 : (isBought ? 0.8 : 0.6);

    // === Right side: Arrow + Cost (mirroring upgrade card style) ===
    const arrowS = Math.min(56, h - 50);
    const arrX = x + w - arrowS - 24;
    const arrY = y + (h - arrowS) / 2 + 4;
    const arrCenterX = arrX + arrowS / 2;

    if (isBought) {
        ctx.textAlign = 'center';
        ctx.font = '18px "Denk One", sans-serif';
        drawStrokeText('ADQUIRIDO', arrCenterX, arrY + arrowS / 2, '#4ade80');
    } else {
        const reqLevel = state.upgrades[combo.reqUpgrade] || 0;
        let reqColor = reqLevel >= combo.reqLevel ? '#ffffff' : '#ef4444';
        ctx.textAlign = 'center';
        ctx.font = '16px "Denk One", sans-serif';
        drawStrokeText(`Req. Nv ${combo.reqLevel}`, arrCenterX, arrY - 14, reqColor);

        const arrowSprite = canAfford ? getSprite('UPGRADE_ARROW') : getGrayscaleSprite('UPGRADE_ARROW');
        if (arrowSprite) {
            ctx.drawImage(arrowSprite, arrX, arrY, arrowS, arrowS);
        }
        
        ctx.textAlign = 'center';
        ctx.font = '14px "Denk One", sans-serif';
        drawStrokeText(`Custo: ${formatarNumero(combo.cost)}`, arrCenterX, arrY + arrowS + 16, canAfford ? '#ffffff' : '#ef4444');
    }

    ctx.globalAlpha = 1.0;
    ctx.textBaseline = 'alphabetic';

    // Register hitbox for click and hover detection
    if (!state.minigameAtivo && !isBought) {
        registerClippedHitbox('combo_' + combo.id, x, y, w, h, () => {
             getState().comprarCombo(combo.id, getBalance());
        });
    } else {
        // Register passive hitbox for hover tooltip even when bought
        registerClippedHitbox('combo_' + combo.id, x, y, w, h, null);
    }

    // === Deferred Hover Tooltip (pushed to queue, drawn above everything) ===
    if (isHovered) {
        pendingTooltips.push({
            comboId: combo.id,
            descKey: combo.descKey,
            effect: combo.effect,
            comboColor: phaseColors.comboCard || null,
            reqUpgrade: combo.reqUpgrade,
            reqLevel: combo.reqLevel
        });
    }
}

// === Deferred Tooltip Renderer (drawn above all UI) ===
function drawDeferredTooltips(ctx, state) {
    if (pendingTooltips.length === 0) return;

    const tip = pendingTooltips[0]; // Only show one at a time
    pendingTooltips.length = 0;

    const mouse = getMousePos();

    if (tip.comboId) {
        // --- COMBO TOOLTIP ---
        const reqLevel = state.upgrades[tip.reqUpgrade] || 0;
        const reqMet = reqLevel >= tip.reqLevel;

        const tipW = 280;
        const tipH = reqMet ? 90 : 115;
        const tipPad = 12;
        let tipX = mouse.x + 16;
        let tipY = mouse.y - tipH - 8;

        if (tipX + tipW > W) tipX = mouse.x - tipW - 8;
        if (tipY < 0) tipY = mouse.y + 24;

        ctx.globalAlpha = 0.96;
        draw9Slice(ctx, 'PANEL_MAIN', tipX, tipY, tipW, tipH, tip.comboColor);
        ctx.globalAlpha = 1.0;

        ctx.font = '14px "Denk One", sans-serif';
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        wrapText(ctx, t(tip.descKey), tipX + tipPad, tipY + tipPad, tipW - tipPad * 2, 17);

        // Elemento de Requisito Não Atingido
        if (!reqMet) {
            const upgConfig = getBalance()?.upgrades?.[tip.reqUpgrade];
            if (upgConfig) {
                const reqSpr = getSprite(upgConfig.iconKey);
                ctx.textBaseline = 'middle';
                if (reqSpr) {
                    ctx.drawImage(reqSpr, tipX + tipPad, tipY + tipH - 54, 24, 24);
                }
                ctx.fillStyle = '#ef4444';
                ctx.font = '14px "Denk One", sans-serif';
                ctx.fillText(`Requisito: Nv ${tip.reqLevel}`, tipX + tipPad + 30, tipY + tipH - 42);
                ctx.textBaseline = 'top'; // restabelece o comportamento top a proxima section
            }
        }

        const effectLabels = {
            'CONSCIOUSNESS_DOUBLE_ON_KICK': 'Consciência x2',
            'FRENZY_PPS_ON_CLICKS': 'Frenzy PPS',
            'CRIT_BURST_ON_KICK': 'Detonação Crítica',
            'PPS_TO_CONSCIOUSNESS': 'PPS para Consciência',
            'CLICK_CONSCIOUSNESS_BURST': 'Burst de Consciência'
        };
        ctx.font = '12px "Denk One", sans-serif';
        ctx.fillStyle = '#a78bfa';
        ctx.fillText(effectLabels[tip.effect] || 'Sinergia', tipX + tipPad, tipY + tipH - 22);

        ctx.textBaseline = 'alphabetic';

    } else if (tip.type === 'HUD_BUFF_FRENZY') {
        const balance = getBalance();
        const frenzyMult = balance?.combos?.COMBO_HIPERPLASIA?.effectMultiplier || 1.5;

        const tipW = 240;
        const tipH = 65;
        let tipX = mouse.x + 16;
        let tipY = mouse.y - tipH - 8;
        if (tipX + tipW > W) tipX = mouse.x - tipW - 8;
        if (tipY < 0) tipY = mouse.y + 24;

        ctx.globalAlpha = 0.96;
        draw9Slice(ctx, 'PANEL_MAIN', tipX, tipY, tipW, tipH, '#4ade80');
        ctx.globalAlpha = 1.0;

        ctx.font = '16px "Denk One", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        wrapText(ctx, "Hiperplasia Fetal (Ativo)", tipX + 12, tipY + 12, tipW - 24, 18);
        
        ctx.font = '14px "Denk One", sans-serif';
        ctx.fillStyle = '#4ade80';
        wrapText(ctx, `PPS global multiplicado em x${frenzyMult.toFixed(1)}!`, tipX + 12, tipY + 34, tipW - 24, 16);
        ctx.textBaseline = 'alphabetic';

    } else if (tip.type === 'HUD_PPS' || tip.type === 'HUD_PPC' || tip.type === 'HUD_CRIT' || tip.type === 'HUD_CONS') {
        // --- STATUS HUD TOOLTIPS ---
        const balance = getBalance();
        if (!balance) return;

        let title = "";
        let color = "#ffffff";
        let lines = []; 
        let exampleText = null;

        if (tip.type === 'HUD_PPS') {
            title = "Pontos por Segundo";
            color = "#a78bfa";
            
            // Loop para identificar todas as origens de PPS na Build atual do player
            for (const [id, lvl] of Object.entries(state.upgrades)) {
                if (lvl > 0 && balance.upgrades[id]) {
                    if (id === 'DESENVOLVIMENTO_NEURAL') continue; // Foca no HUD de Consciência
                    const upg = balance.upgrades[id];
                    if (upg.type === 'PPS_ADDITIVE') {
                        lines.push({ icon: upg.iconKey, text: `+${formatarNumero(upg.baseValue * lvl)} PPS`, col: '#4ade80' });
                    }
                    if (upg.type === 'PPS_MULTIPLICATIVE') {
                        lines.push({ icon: upg.iconKey, text: `+${upg.baseValue * lvl}% Multiplicativo`, col: '#f59e0b' });
                    }
                    if (upg.type === 'GLOBAL_MULTIPLIER') {
                        lines.push({ icon: upg.iconKey, text: `+${upg.baseValue * lvl}% Global`, col: '#c084fc' });
                    }
                }
            }

            if (state.bonusPrestige > 1) {
                const p = ((state.bonusPrestige - 1) * 100).toFixed(0);
                lines.push({ icon: null, text: `Prestígio: +${p}% Multiplicador`, col: '#bae6fd' });
            }
            if (state.consciencia > 0) {
                const c = (state.consciencia * 0.1).toFixed(2);
                lines.push({ icon: null, text: `Consciência: +${c}% Multiplicador`, col: '#c084fc' });
            }

            if (lines.length === 0) lines.push({ icon: null, text: "Ocioso... Compre Upgrades", col: '#64748b' });
        } 
        else if (tip.type === 'HUD_CONS') {
            title = "Pontos de Consciência";
            color = "#c084fc";
            lines.push({ icon: 'ICON_CONSCIENCIA', text: `Acumulado: ${formatarNumero(state.consciencia)}`, col: '#ffffff' });
            
            const bonusPct = (state.consciencia * 0.1).toFixed(2);
            lines.push({ icon: null, text: `Efeito Global: Multiplica PPS e Cliques em +${bonusPct}%`, col: '#f59e0b' });
            
            const neuralLevel = state.upgrades['DESENVOLVIMENTO_NEURAL'] || 0;
            if (neuralLevel > 0 && balance.upgrades['DESENVOLVIMENTO_NEURAL']) {
                const upg = balance.upgrades['DESENVOLVIMENTO_NEURAL'];
                const baseConsRate = upg.baseValue || 2;
                // O cálculo fixo na tick function
                const gainAmount = neuralLevel * baseConsRate * 0.01;
                lines.push({ icon: upg.iconKey, text: `Geração Base: +${gainAmount.toFixed(2)} por Seg`, col: '#4ade80' });
            }

            // COMBO_HOMEOSTASE is another source
            if (state.combosComprados['COMBO_HOMEOSTASE']) {
                const homeConfig = balance.combos?.COMBO_HOMEOSTASE;
                const pct = homeConfig?.effectPercent || 0.01;
                lines.push({ icon: null, text: `Sinergia Homeostase: +${(pct * 100).toFixed(0)}% do PPS -> Consciência`, col: '#4ade80' });
            }
            if (state.combosComprados['COMBO_NUTRICAO']) {
                lines.push({ icon: null, text: `Sinergia Nutrição: % de chance de +1 no Clique`, col: '#4ade80' });
            }

            // Calculations at the bottom
            const consBonus = 1 + (state.consciencia * 0.001);
            
            const ppcPreCons = Math.floor(state.ppc * state.bonusPrestige);
            const ppcPostCons = Math.floor(state.ppc * state.upgradeMultiplier);
            
            const ppsPreCons = state.pps * state.bonusPrestige;
            const ppsPostCons = state.pps * state.upgradeMultiplier;

            lines.push({ icon: 'ICON_PPC', text: `${formatarNumero(ppcPreCons)} + ${bonusPct}% = ${formatarNumero(ppcPostCons)}`, col: '#cbd5e1' });
            lines.push({ icon: 'ICON_PPS', text: `${formatarNumero(ppsPreCons)} + ${bonusPct}% = ${formatarNumero(ppsPostCons)}`, col: '#cbd5e1' });
            
        }
        else if (tip.type === 'HUD_PPC') {
            title = "Pontos por Click";
            color = "#f59e0b";
            lines.push({ icon: null, text: `Base Bruta: ${balance.general?.baseClickValue || 1} PPC`, col: '#94a3b8' });
            
            for (const [id, lvl] of Object.entries(state.upgrades)) {
                if (lvl > 0 && balance.upgrades[id]) {
                    const upg = balance.upgrades[id];
                    if (upg.type === 'PPC_ADDITIVE') {
                        lines.push({ icon: upg.iconKey, text: `+${formatarNumero(upg.baseValue * lvl)} PPC`, col: '#4ade80' });
                    }
                    if (upg.type === 'SYNERGY_CLICK_PPS') {
                        const pct = upg.baseValue * lvl;
                        lines.push({ icon: upg.iconKey, text: `+${pct}% do Global PPS por Click`, col: '#a78bfa' });
                    }
                }
            }

            if (state.bonusPrestige > 1) {
                const p = ((state.bonusPrestige - 1) * 100).toFixed(0);
                lines.push({ icon: null, text: `Prestígio: +${p}% Multiplicador`, col: '#bae6fd' });
            }
            if (state.consciencia > 0) {
                const c = (state.consciencia * 0.1).toFixed(2);
                lines.push({ icon: null, text: `Consciência: +${c}% Multiplicador`, col: '#c084fc' });
            }
        }
        else if (tip.type === 'HUD_CRIT') {
            title = "Estatísticas de Dano Crítico";
            color = "#ef4444";
            lines.push({ icon: 'ICON_CRITICO', text: `Chance Acerto: ${state.critChance.toFixed(0)}%`, col: '#ffffff' });
            lines.push({ icon: null, text: `Multiplicador de Força: x${state.critMultiplier.toFixed(1)}`, col: '#fcd34d' });
            
            const baseExample = state.ppc;
            const critExample = Math.floor(baseExample * state.critMultiplier);
            exampleText = `Exemplo: ${formatarNumero(baseExample)} Pontos x ${state.critMultiplier.toFixed(1)} = ${formatarNumero(critExample)}`;
        }

        // --- Calcula a largura dinamicamente baseada no maior texto ---
        ctx.font = '14px "Denk One", sans-serif';
        let maxTextW = ctx.measureText(title).width + 32;
        for (const line of lines) {
            let lw = ctx.measureText(line.text).width + 24; 
            if (line.icon) lw += 28; 
            maxTextW = Math.max(maxTextW, lw + 16); 
        }
        
        ctx.font = '12px "Denk One", sans-serif';
        if (exampleText) {
            maxTextW = Math.max(maxTextW, ctx.measureText(exampleText).width + 32);
        }

        // --- Renderização do Menu Dropdown Hover ---
        const tipW = Math.max(280, maxTextW); 
        const rowH = 26;
        const mainH = 34; // Espaço do título
        let tipH = mainH + (lines.length * rowH) + 12;
        if (exampleText) tipH += 30; // Espaço do exmplo

        let tipX = mouse.x + 8;
        let tipY = mouse.y + 16;
        if (tipX + tipW > W) tipX = mouse.x - tipW - 8;
        if (tipY + tipH > H) tipY = mouse.y - tipH - 8;
        if (tipY < 0) tipY = 4;

        const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};

        ctx.globalAlpha = 0.98;
        draw9Slice(ctx, 'PANEL_MAIN', tipX, tipY, tipW, tipH, phaseColors.topHUD || null);
        ctx.globalAlpha = 1.0;

        // Title
        ctx.font = '16px "Denk One", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = color;
        ctx.fillText(title, tipX + tipW/2, tipY + 12);

        // Separator Line
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(tipX + 20, tipY + 34, tipW - 40, 2);

        // Dynamic Line Rows
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        let cy = tipY + 34 + 16;
        ctx.font = '14px "Denk One", sans-serif';

        for (const line of lines) {
            let tx = tipX + 24;
            if (line.icon) {
                const spr = getSprite(line.icon);
                if (spr) {
                    ctx.drawImage(spr, tx, cy - 10, 20, 20);
                }
                tx += 28;
            }
            ctx.fillStyle = line.col || '#ffffff';
            ctx.fillText(line.text, tx, cy);
            cy += rowH;
        }

        if (exampleText) {
            ctx.fillStyle = '#64748b';
            ctx.font = '12px "Denk One", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(exampleText, tipX + tipW/2, cy + 4);
        }

        ctx.textBaseline = 'alphabetic'; // reset safe state
    }
}

function drawCenterZone(ctx, state, dt) {
    const x = CENTER_X, y = CONTENT_Y, w = CENTER_W, h = CONTENT_H;

    const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
    draw9Slice(ctx, 'PANEL_LIGHT', x, y, w, h, phaseColors.centerPanel || null);

    // EFEITO VISUAL DA HIPERPLASIA (Borda Frenzy) - Apenas no primeiro segundo
    const maxHiperTimer = getBalance()?.combos?.COMBO_HIPERPLASIA?.effectDuration || 10;
    if (state.comboFrenzyTimer > 0 && state.comboFrenzyTimer >= maxHiperTimer - 1.0) {
        ctx.save();
        ctx.strokeStyle = '#4ade80'; // Verde Fluorescente
        ctx.lineWidth = 4 + Math.sin(Date.now() / 150) * 2;
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 15;
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
        ctx.restore();
    }

    const bgImg = getSprite('BG_PHASE_' + state.faseAtual);
    if (bgImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        
        // Aplicação de Scale-to-Cover (Preencher sem esticar distorcendo)
        const scale = Math.max(w / bgImg.width, h / bgImg.height);
        const drawW = bgImg.width * scale;
        const drawH = bgImg.height * scale;
        const imgX = x + (w - drawW) / 2;
        const imgY = y + (h - drawH) / 2;

        ctx.drawImage(bgImg, imgX, imgY, drawW, drawH);
        
        ctx.restore();
    }

    // Avatar
    const avatarKey = getAvatarKey(state.faseAtual);
    const avatarImg = getSprite(avatarKey);

    if (avatarImg) {
        const maxAvatarH = h * 0.55;
        const aspect = avatarImg.width / avatarImg.height;
        let aw = maxAvatarH * aspect;
        let ah = maxAvatarH;
        if (aw > w * 0.8) { aw = w * 0.8; ah = aw / aspect; }

        const ax = x + (w - aw) / 2;
        const ay = y + (h - ah) / 2 - 20;

        // Subtle floating animation
        const bobY = Math.sin(Date.now() / 600) * 4;
        ctx.drawImage(avatarImg, ax, ay + bobY, aw, ah);

        // Render Upgrade Particles
        drawAvatarParticles(ctx, ax + aw / 2, ay + ah / 2 + bobY);
    }

    // EFEITO VISUAL DA HIPERPLASIA E OUTROS BUFFS (Alinhados topo-esquerda)
    let bx = x + 16;
    let by = y + 16;
    
    if (state.comboFrenzyTimer > 0) {
        const buffSize = 36;
        const arrowSpr = getSprite('UPGRADE_ARROW'); 
        if (arrowSpr) {
            ctx.save();
            ctx.shadowColor = '#4ade80';
            ctx.shadowBlur = 10;
            ctx.drawImage(arrowSpr, bx, by, buffSize, buffSize);
            ctx.restore();
            // Timer desc
            ctx.fillStyle = '#4ade80';
            ctx.font = '14px "Denk One", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${state.comboFrenzyTimer.toFixed(1)}s`, bx + buffSize/2, by + buffSize + 12);
            ctx.textAlign = 'left';
            
            registerHitbox('buff_hiperplasia', bx, by, buffSize, buffSize, null);
            if (getHoveredId() === 'buff_hiperplasia') {
                pendingTooltips.push({ type: 'HUD_BUFF_FRENZY' });
            }
            bx += buffSize + 16; // prepara espaço lateral p próximo possível buff
        }
    }

    // EFEITO VISUAL DO CHUTE (Desenhado DEPOIS do avatar, fica na FRENTE de tudo)
    if (chuteVFX.active) {
        chuteVFX.age += dt;
        const duration = 0.6; // Rápido pop de acerto
        if (chuteVFX.age >= duration) {
            chuteVFX.active = false;
        } else {
            const progress = chuteVFX.age / duration;
            // Pegamos a texturas registrada do Chute
            const upgConfig = getBalance()?.upgrades?.['CHUTE_BARRIGA'];
            if (upgConfig) {
                const sprBase = getSprite(upgConfig.iconKey); 
                if (sprBase) {
                    const scaleEffect = 1.0 + Math.sin(progress * Math.PI) * 1.5; 
                    const alpha = 1.0 - Math.pow(progress, 2);
                    const cw = 64 * scaleEffect;
                    const ch = 64 * scaleEffect;
                    const cx = x + w/2 - cw/2;
                    const cy = y + h/2 - ch/2;

                    ctx.save();
                    ctx.globalAlpha = alpha;
                    
                    // Aplicar a aura roxa se Reflexo 
                    if (chuteVFX.isPurple) {
                        ctx.shadowColor = '#c084fc';
                        ctx.shadowBlur = 40;
                    }
                    
                    // Aplicar a tintura amarela por dentro se Crit
                    if (chuteVFX.isCrit) {
                        // Blend yellow with custom tint function
                        const tintedSpr = getTintedSprite(upgConfig.iconKey, '#fef08a');
                        if (tintedSpr) ctx.drawImage(tintedSpr, cx, cy, cw, ch);
                    } else {
                        ctx.drawImage(sprBase, cx, cy, cw, ch);
                    }
                    
                    ctx.restore();
                }
            }
        }
    }

    // "Clique!" text
    ctx.font = FONT_BIG;
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.textAlign = 'center';
    ctx.fillText(t('UI_CLIQUE_AQUI'), x + w / 2, y + h - 40);
    ctx.textAlign = 'left';

    // Register avatar click zone (BEFORE minigame button so button has higher z-order)
    registerHitbox('avatar_click', x, y, w, h, null);

    // Minigame button (appears when meta is reached)
    if (checarMetaAlcancada(state.pontosGeneticos, state.faseAtual) && !state.minigameAtivo) {
        const btnLabel = t(getMinigameButtonKey(state.faseAtual));
        if (state.minigameCooldown > 0) {
            // Cooldown visual
            draw9Slice(ctx, 'BUTTON_GREY', x + w / 2 - 120, y + h - 70, 240, 36);
            ctx.font = FONT_TITLE;
            ctx.fillStyle = '#94a3b8';
            ctx.textAlign = 'center';
            ctx.fillText(`${t('UI_MINIGAME_COOLDOWN')} ${state.minigameCooldown.toFixed(0)}s`, x + w / 2, y + h - 47);
            ctx.textAlign = 'left';
        } else {
            // Active button
            const mgBtnPressed = isPressed('minigame_start');
            const mgBtnKey = mgBtnPressed ? 'BUTTON_BLUE_PRESSED' : 'BUTTON_BLUE';
            draw9Slice(ctx, mgBtnKey, x + w / 2 - 120, y + h - 70, 240, 36);
            ctx.font = FONT_TITLE;
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText(btnLabel, x + w / 2, y + h - 47);
            ctx.textAlign = 'left';

            registerHitbox('minigame_start', x + w / 2 - 120, y + h - 70, 240, 36, null);
        }
    }
}

// === Action Bar (Active Skills) ===
function drawActionBar(ctx, state) {
    if (state.telaAtual === 'skilltree') return;

    const balance = getBalance();
    if (!balance || !balance.upgrades) return;

    const activeSkills = [];
    for (const [id, lvl] of Object.entries(state.upgrades)) {
        if (lvl > 0) {
            const config = balance.upgrades[id];
            if (config && config.type === 'ACTIVE_BURST') {
                if (state.arvoreTestamento.memoriaCelular || config.phase === state.faseAtual) {
                    activeSkills.push({ id, ...config });
                }
            }
        }
    }

    if (activeSkills.length === 0) return;

    const iconSize = 64;
    const padding = 12;
    const totalW = activeSkills.length * (iconSize + padding) - padding;
    const startX = CENTER_X + (CENTER_W - totalW) / 2;
    // Position below avatar, above minigame button area
    const y = CONTENT_Y + CONTENT_H - iconSize - 80; 

    activeSkills.forEach((skill, i) => {
        const x = startX + i * (iconSize + padding);
        const cooldown = state.activeCooldowns[skill.id] || 0;
        const isReady = cooldown <= 0;
        
        ctx.globalAlpha = 1.0;
        
        const isPressedBtn = isPressed('skill_' + skill.id);
        const bgKey = isPressedBtn ? 'BUTTON_BLUE_PRESSED' : 'BUTTON_BLUE';
        draw9Slice(ctx, bgKey, x - 6, y - 6, iconSize + 12, iconSize + 12);
        
        const spr = isReady ? getSprite(skill.iconKey) : getGrayscaleSprite(skill.iconKey);
        if (spr) {
            ctx.drawImage(spr, x, y, iconSize, iconSize);
        }

        if (cooldown > 0) {
            const frac = cooldown / skill.baseCooldown;
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(x, y + iconSize * (1 - frac), iconSize, iconSize * frac);

            ctx.fillStyle = '#fff';
            ctx.font = '18px "Denk One", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(Math.ceil(cooldown).toString(), x + iconSize/2, y + iconSize/2);
            ctx.textBaseline = 'alphabetic';
            ctx.textAlign = 'left';
        }

        if (!state.minigameAtivo && isReady) {
            registerHitbox('skill_' + skill.id, x - 6, y - 6, iconSize + 12, iconSize + 12, () => {
                const result = getState().ativarHabilidade(skill.id, getBalance());
                if (result && result.activated) {
                    const mouse = getMousePos();
                    const fx = mouse.x + (Math.random() * 30 - 15);
                    const fy = mouse.y - 20;
                    spawnFloatingText(fx, fy, `+${formatarNumero(result.valor)}`, false);
                    if (result.gainedSoul) {
                        spawnFloatingText(fx + 30, fy - 20, '+1 Alma', true);
                    }
                    if (skill.id === 'CHUTE_BARRIGA') {
                        chuteVFX = { active: true, age: 0, isCrit: result.isCrit, isPurple: result.isPurple };
                    }
                }
            });
        }
    });

    ctx.globalAlpha = 1.0;
}

// === Info Panel (Right) ===
function drawInfoPanel(ctx, state) {
    const x = W - RIGHT_W - 2, y = CONTENT_Y, w = RIGHT_W, h = CONTENT_H;
    const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
    draw9Slice(ctx, 'PANEL_MAIN', x, y, w, h, phaseColors.infoPanel || null);

    ctx.font = FONT_TITLE;
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(t('UI_INFORMACOES'), x + w / 2, y + 20);
    ctx.textAlign = 'left';

    let infoY = y + 44;
    const lineH = 24;

    // Phase name
    ctx.font = FONT_NORMAL;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`${t('UI_PHASE_LABEL')}:`, x + 12, infoY);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = FONT_TITLE;
    ctx.fillText(t(`PHASE_${state.faseAtual}`), x + 70, infoY);
    infoY += lineH + 4;

    // Objective
    const meta = getMetaFase(state.faseAtual);
    ctx.font = FONT_NORMAL;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`${t('UI_OBJETIVO')}:`, x + 12, infoY);
    infoY += lineH - 4;
    ctx.fillStyle = '#f59e0b';
    ctx.font = FONT_TITLE;
    ctx.fillText(formatarNumero(meta), x + 12, infoY);
    infoY += lineH + 8;

    // Progress bar towards meta
    if (meta && meta !== Infinity) {
        const progress = Math.min(state.pontosGeneticos / meta, 1);
        const barX = x + 10, barW = w - 20, barH = 14;

        drawBar(ctx, 'BAR_BG_LEFT', 'BAR_BG_MID', 'BAR_BG_RIGHT', barX, infoY, barW, barH);
        if (progress > 0.01) {
            const fillW = Math.max(18, barW * progress);
            drawBar(ctx, 'BAR_GREEN_LEFT', 'BAR_GREEN_MID', 'BAR_GREEN_RIGHT', barX, infoY, fillW, barH);
        }

        ctx.font = FONT_SMALL;
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(`${(progress * 100).toFixed(1)}%`, x + w / 2, infoY + barH / 2 + 4);
        ctx.textAlign = 'left';

        infoY += barH + 18;
    }

    // Stats detail
    const stats = [
        { label: 'PPS', value: formatarNumero(state.pps), color: '#94a3b8' },
        { label: 'PPC', value: formatarNumero(state.ppc), color: '#f59e0b' },
        { label: 'Crit%', value: state.critChance.toFixed(0) + '%', color: '#ef4444' },
        { label: 'Crit×', value: state.critMultiplier.toFixed(2) + 'x', color: '#ef4444' },
        { label: 'Mult', value: state.upgradeMultiplier.toFixed(2) + 'x', color: '#a78bfa' },
    ];

    ctx.font = FONT_NORMAL;
    stats.forEach(s => {
        ctx.fillStyle = '#64748b';
        ctx.fillText(s.label + ':', x + 12, infoY);
        ctx.fillStyle = s.color;
        ctx.textAlign = 'right';
        ctx.fillText(s.value, x + w - 12, infoY);
        ctx.textAlign = 'left';
        infoY += lineH;
    });

    // Upgrade levels summary
    infoY += 10;
    ctx.font = FONT_SMALL;
    ctx.fillStyle = '#475569';
    ctx.fillText('─── Níveis ───', x + 12, infoY);
    infoY += lineH - 4;

    const upgradeIds = ['FLAGELO', 'MITOCONDRIA', 'SENSORES', 'HIDRODINAMICO'];
    upgradeIds.forEach(id => {
        const lvl = state.upgrades[id] || 0;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`${t('UPG_F1_' + (id === 'FLAGELO' ? 'CARBON_TAIL' : id === 'MITOCONDRIA' ? 'MITOCHONDRIA' : id === 'SENSORES' ? 'SENSORS' : 'HYDRO'))}`, x + 12, infoY);
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'right';
        ctx.fillText(String(lvl), x + w - 12, infoY);
        ctx.textAlign = 'left';
        infoY += lineH - 4;
    });
}

// === Status Bar (Bottom) ===
function drawStatusBar(ctx, state) {
    const y = H - STATUS_H;
    const phaseColors = getAssetsMap().phaseColors?.[state.faseAtual] || {};
    draw9Slice(ctx, 'PANEL_MAIN', 0, y, W, STATUS_H, phaseColors.bottomStatus || null);

    ctx.font = FONT_NORMAL;
    ctx.fillStyle = '#94a3b8';
    ctx.textBaseline = 'middle';
    const cy = y + STATUS_H / 2;

    ctx.fillText(`${t('UI_PHASE_LABEL')}: ${t('PHASE_' + state.faseAtual)}`, 14, cy);

    // Right side — Settings gear button
    const gearSize = 28;
    const gearX = W - 50;
    const gearY = y + (STATUS_H - gearSize) / 2;
    const gearPressed = isPressed('settings_gear');

    // Gear button background
    const gearBtnKey = gearPressed ? 'BUTTON_BEIGE_PRESSED' : 'BUTTON_BEIGE';
    draw9Slice(ctx, gearBtnKey, gearX - 4, gearY - 2, gearSize + 8, gearSize + 4);

    // Draw gear icon (unicode)
    ctx.font = '20px "Denk One", sans-serif';
    ctx.fillStyle = audioManager.muted ? '#ef4444' : '#4a4a4a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(audioManager.muted ? '🔇' : '🔊', gearX + gearSize / 2, gearY + gearSize / 2);
    ctx.textBaseline = 'alphabetic';

    registerHitbox('settings_gear', gearX - 4, gearY - 2, gearSize + 8, gearSize + 4, () => {
        if (getState().telaAtual === 'skilltree') return;
        audioManager.toggleSettings();
        audioManager.playSFX('CLICK', 0.05);
    });

    // Right side — meta achievement indicator (moved left of gear)
    if (checarMetaAlcancada(state.pontosGeneticos, state.faseAtual)) {
        ctx.fillStyle = '#4ade80';
        ctx.textAlign = 'right';
        ctx.font = FONT_NORMAL;
        ctx.fillText(`★ ${t(getMinigameButtonKey(state.faseAtual))} ★`, gearX - 16, cy);
        ctx.textAlign = 'left';
    }
}

// === Minigame Overlay ===
function drawMinigameOverlay(ctx, state) {
    // Darkened overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, W, H);

    const panelW = 400, panelH = 260;
    const px = (W - panelW) / 2, py = (H - panelH) / 2;
    draw9Slice(ctx, 'PANEL_MAIN', px, py, panelW, panelH);

    ctx.textAlign = 'center';

    // Title (phase-specific)
    ctx.font = FONT_BIG;
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(t(getMinigameTitleKey(state.faseAtual)), px + panelW / 2, py + 36);

    // Instruction
    ctx.font = FONT_TITLE;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(t('UI_MINIGAME_INSTRUCAO'), px + panelW / 2, py + 64);

    // Click counter
    ctx.font = FONT_HUGE;
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`${state.minigameCliques} / ${state.minigameTargetClicks}`, px + panelW / 2, py + 130);

    // Timer
    ctx.font = FONT_BIG;
    const timeColor = state.minigameTempoRestante < 3 ? '#ef4444' : '#f59e0b';
    ctx.fillStyle = timeColor;
    ctx.fillText(`${state.minigameTempoRestante.toFixed(1)}s`, px + panelW / 2, py + 180);

    // Progress bar
    const prog = state.minigameCliques / state.minigameTargetClicks;
    const barX = px + 30, barW = panelW - 60, barY = py + 200, barH = 18;
    drawBar(ctx, 'BAR_BG_LEFT', 'BAR_BG_MID', 'BAR_BG_RIGHT', barX, barY, barW, barH);
    if (prog > 0) {
        drawBar(ctx, 'BAR_GREEN_LEFT', 'BAR_GREEN_MID', 'BAR_GREEN_RIGHT', barX, barY, Math.max(18, barW * Math.min(prog, 1)), barH);
    }

    ctx.textAlign = 'left';

    // Register full-screen hitbox for minigame clicks
    registerHitbox('minigame_click', 0, 0, W, H, null);
}

// === Settings Panel ===
export function drawSettingsPanel(ctx) {
    if (!audioManager.settingsOpen) return;

    const panelW = 280;
    const panelH = 325;
    const panelX = W - panelW - 10;
    const panelY = H - STATUS_H - panelH - 10;

    // Full screen backdrop to capture clicks
    registerHitbox('settings_backdrop', 0, 0, W, H, (hb, mx, my) => {
        // Ignora cliques dentro do próprio painel (assim o clique morre no backdrop e não afeta o jogo)
        if (mx >= panelX && mx <= panelX + panelW && my >= panelY && my <= panelY + panelH) {
            return;
        }
        audioManager.settingsOpen = false;
    });

    // Semi-transparent backdrop behind panel
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);

    // Panel background
    draw9Slice(ctx, 'PANEL_MAIN', panelX, panelY, panelW, panelH);

    // Title
    ctx.font = FONT_TITLE;
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText('⚙️ Configurações', panelX + panelW / 2, panelY + 22);
    ctx.textAlign = 'left';

    // --- Sliders ---
    const sliderX = panelX + 20;
    const sliderW = panelW - 40;
    const sliderH = 14;
    let curY = panelY + 44;
    const rowH = 46;

    const cursorNormalized = (cursorScale - 0.3) / 0.7; // Slider maps 0 to 1 -> 0.3 to 1.0

    const sliders = [
        { label: 'Master',     key: 'master',  value: audioManager.masterVolume },
        { label: 'Música',     key: 'bgm',     value: audioManager.bgmVolume },
        { label: 'Efeitos',    key: 'sfx',     value: audioManager.sfxVolume },
        { label: 'Tâm. Cursor',key: 'cursor',  value: cursorNormalized },
    ];

    sliders.forEach(slider => {
        // Label
        ctx.font = FONT_NORMAL;
        ctx.fillStyle = '#c4c9d2';
        ctx.textAlign = 'left';
        ctx.fillText(slider.label, sliderX, curY);

        // Value percentage
        ctx.textAlign = 'right';
        ctx.fillStyle = '#f59e0b';
        ctx.fillText(`${Math.round(slider.value * 100)}%`, sliderX + sliderW, curY);

        // Slider track
        const barY = curY + 8;
        drawBar(ctx, 'BAR_BG_LEFT', 'BAR_BG_MID', 'BAR_BG_RIGHT', sliderX, barY, sliderW, sliderH);

        // Slider fill
        if (slider.value > 0.01) {
            const fillW = Math.max(18, sliderW * slider.value);
            let barColorL = 'BAR_GREEN_LEFT', barColorM = 'BAR_GREEN_MID', barColorR = 'BAR_GREEN_RIGHT';
            if (slider.key === 'bgm') { barColorL = 'BAR_BLUE_LEFT'; barColorM = 'BAR_BLUE_MID'; barColorR = 'BAR_BLUE_RIGHT'; }
            if (slider.key === 'sfx') { barColorL = 'BAR_RED_LEFT'; barColorM = 'BAR_RED_MID'; barColorR = 'BAR_RED_RIGHT'; }
            drawBar(ctx, barColorL, barColorM, barColorR, sliderX, barY, fillW, sliderH);
        }

        // Slider knob (small circle indicator)
        const knobX = sliderX + sliderW * slider.value;
        ctx.beginPath();
        ctx.arc(knobX, barY + sliderH / 2, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#f5f5f5';
        ctx.fill();
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Hitbox for slider click
        registerHitbox('slider_' + slider.key, sliderX, barY - 6, sliderW, sliderH + 12, (hb, mx, _my) => {
            const ratio = Math.max(0, Math.min(1, (mx - sliderX) / sliderW));
            if (slider.key === 'master') {
                audioManager.setMasterVolume(ratio);
            } else if (slider.key === 'bgm') {
                audioManager.setBGMVolume(ratio);
            } else if (slider.key === 'sfx') {
                audioManager.setSFXVolume(ratio);
                audioManager.playSFX('CLICK', 0.05);
            } else if (slider.key === 'cursor') {
                setCursorScale(0.3 + (ratio * 0.7));
            }
        });

        curY += rowH;
    });

    // --- Fullscreen Button ---
    const fsW = panelW - 40;
    const fsH = 34;
    const fsX = panelX + 20;
    const fsY = curY + 4; // Add a little margin after last slider
    
    const isFsHover = getHoveredId() === 'btn_fs';
    const isFsPress = isPressed('btn_fs');
    const isFS = !!document.fullscreenElement;

    ctx.fillStyle = isFsPress ? '#0f172a' : (isFsHover ? '#334155' : '#1e293b');
    ctx.beginPath();
    ctx.roundRect(fsX, fsY, fsW, fsH, 4);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = FONT_NORMAL;
    ctx.fillStyle = isFS ? '#4ade80' : '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(isFS ? '🗗 Sair da Tela Cheia' : '🖵 Tela Cheia', fsX + fsW / 2, fsY + 22);

    registerHitbox('btn_fs', fsX, fsY, fsW, fsH, () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => console.log(err));
        } else {
            document.exitFullscreen().catch(err => console.log(err));
        }
        audioManager.playSFX('CLICK', 0.05);
    });

    // --- Mute Button ---
    const muteW = 140;
    const muteH = 32;
    const muteX = panelX + (panelW - muteW) / 2;
    const muteY = fsY + fsH + 12;
    const mutePressed = isPressed('mute_toggle');

    const muteBtnKey = audioManager.muted
        ? (mutePressed ? 'BUTTON_GREY_PRESSED' : 'BUTTON_GREY')
        : (mutePressed ? 'BUTTON_BLUE_PRESSED' : 'BUTTON_BLUE');
    draw9Slice(ctx, muteBtnKey, muteX, muteY, muteW, muteH);

    ctx.font = FONT_NORMAL;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(audioManager.muted ? '🔇 Som Desligado' : '🔊 Som Ligado', muteX + muteW / 2, muteY + muteH / 2);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    registerHitbox('mute_toggle', muteX, muteY, muteW, muteH, () => {
        audioManager.toggleMute();
    });
}

// === Prestige Overlay (Celebration Screen) ===
export function drawPrestigeOverlay(ctx, state) {
    const overlay = state.prestigeOverlay;
    if (!overlay) return;

    // Dark backdrop
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.fillRect(0, 0, W, H);

    // Animated golden particles
    const now = Date.now() / 1000;
    ctx.save();
    for (let i = 0; i < 20; i++) {
        const px = (W * 0.15) + ((i * 137.5) % (W * 0.7));
        const py = (H * 0.08) + ((i * 97.3 + now * 40) % (H * 0.84));
        const alpha = 0.3 + 0.3 * Math.sin(now * 2 + i);
        const size = 2 + Math.sin(now * 3 + i * 0.5) * 2;
        ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    const panelW = 380, panelH = 220;
    const px = (W - panelW) / 2, py = (H - panelH) / 2;

    // Panel with golden glow
    ctx.save();
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 30;
    draw9Slice(ctx, 'PANEL_MAIN', px, py, panelW, panelH);
    ctx.restore();

    ctx.textAlign = 'center';

    // Title — "Renascimento"
    ctx.font = '32px "Denk One", sans-serif';
    ctx.fillStyle = '#FFD700';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    const titleText = t('UI_PRESTIGE_TITULO');
    ctx.strokeText(titleText, px + panelW / 2, py + 48);
    ctx.fillText(titleText, px + panelW / 2, py + 48);

    // Divider
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 40, py + 66);
    ctx.lineTo(px + panelW - 40, py + 66);
    ctx.stroke();

    // Soul Points — icon + text properly centered
    const almaText = `+${overlay.almaGanhas} ${t('UI_PRESTIGE_ALMA_GANHAS')}`;
    ctx.font = FONT_BIG;
    const textWidth = ctx.measureText(almaText).width;
    const almaIcon = getSprite('ICON_ALMA');
    const iconSize = 28;
    const totalWidth = almaIcon ? (iconSize + 8 + textWidth) : textWidth;
    const startX = px + panelW / 2 - totalWidth / 2;
    const almaY = py + 100;

    if (almaIcon) {
        ctx.drawImage(almaIcon, startX, almaY - iconSize / 2 - 2, iconSize, iconSize);
    }
    ctx.fillStyle = '#a78bfa';
    ctx.textAlign = 'left';
    ctx.fillText(almaText, startX + (almaIcon ? iconSize + 8 : 0), almaY + 6);
    ctx.textAlign = 'center';

    // "Evoluir Alma" button
    const btnW = 200, btnH = 42;
    const btnX = px + (panelW - btnW) / 2;
    const btnY = py + panelH - 64;
    const btnPressed = isPressed('prestige_evolve');
    const btnKey = btnPressed ? 'BUTTON_BLUE_PRESSED' : 'BUTTON_BLUE';
    draw9Slice(ctx, btnKey, btnX, btnY, btnW, btnH);

    ctx.font = FONT_TITLE;
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('UI_PRESTIGE_EVOLUIR'), btnX + btnW / 2, btnY + btnH / 2);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    registerHitbox('prestige_evolve', btnX, btnY, btnW, btnH, null);
}

// === Skill Tree Screen ===
export function drawSkillTreeScreen(ctx, state) {
    const now = Date.now() / 1000;

    // ---- Full dark cosmic background ----
    ctx.fillStyle = '#05050f';
    ctx.fillRect(0, 0, W, H);

    // Falling star particles (not affected by pan)
    ctx.save();
    for (let i = 0; i < 60; i++) {
        const seed = i * 73.7;
        const sx = (seed * 3.7) % W;
        const speed = 12 + (seed % 25);
        const sy = ((seed * 2.3 + now * speed) % (H + 40)) - 20;
        const alpha = 0.12 + 0.22 * Math.sin(now * 1.5 + i * 0.7);
        const size = 0.8 + (seed % 2);
        ctx.fillStyle = `rgba(180, 200, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();
        if (size > 1.3) {
            ctx.fillStyle = `rgba(180, 200, 255, ${alpha * 0.3})`;
            ctx.beginPath();
            ctx.arc(sx, sy - 3, size * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();

    // ---- HUD (fixed, not affected by pan) ----
    ctx.textAlign = 'center';
    ctx.font = '28px "Denk One", sans-serif';
    ctx.fillStyle = '#a78bfa';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeText(t('UI_SKILLTREE_TITULO'), W / 2, 46);
    ctx.fillText(t('UI_SKILLTREE_TITULO'), W / 2, 46);

    // Soul points at top-right
    const almaIcon = getSprite('ICON_ALMA');
    ctx.font = FONT_TITLE;
    ctx.fillStyle = '#a78bfa';
    ctx.textAlign = 'right';
    const almaDisplay = `${state.pontosDeAlma}`;
    ctx.fillText(almaDisplay, W - 20, 42);
    if (almaIcon) {
        const tw = ctx.measureText(almaDisplay).width;
        ctx.drawImage(almaIcon, W - 20 - tw - 28, 24, 24, 24);
    }

    // ---- Pannable content (offset by drag) ----
    // Import pan offset values (they are live module exports)
    const ox = panOffsetX;
    const oy = panOffsetY;

    const nodeSize = 96;          // Square icon node size
    const nodeSpacing = 80;       // Vertical gap between nodes
    const infanciaOwned = state.arvoreTestamento.infancia;
    const canAfford = state.pontosDeAlma >= 1;

    // === NODE 1: Infância ===
    const n1x = (W - nodeSize) / 2 + ox;
    const n1y = 120 + oy;
    const hovered1 = getHoveredId() === 'skilltree_infancia';

    // Background texture
    const bgKey = infanciaOwned ? 'SKILLTREE_BG_UNLOCKED' : 'SKILLTREE_BG_LOCKED';
    const bgImg = getSprite(bgKey);

    // Green glow if purchased
    ctx.save();
    if (infanciaOwned) {
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 22;
    } else if (canAfford && hovered1) {
        ctx.shadowColor = '#a78bfa';
        ctx.shadowBlur = 16;
    }
    if (bgImg) {
        ctx.drawImage(bgImg, n1x, n1y, nodeSize, nodeSize);
    } else {
        ctx.fillStyle = infanciaOwned ? '#1a3a1a' : '#1a1a2e';
        ctx.fillRect(n1x, n1y, nodeSize, nodeSize);
    }
    ctx.restore();

    // Icon
    const iconImg = getSprite('SKILLTREE_ICON_INFANCIA');
    if (iconImg) {
        const iconPad = 12;
        ctx.drawImage(iconImg, n1x + iconPad, n1y + iconPad, nodeSize - iconPad * 2, nodeSize - iconPad * 2);
    }

    // Check mark icon if owned
    if (infanciaOwned) {
        const checkImg = getSprite('ICON_CHECKMARK');
        if (checkImg) {
            const iconS = 24;
            ctx.drawImage(checkImg, n1x + nodeSize / 2 - iconS / 2, n1y + nodeSize + 4, iconS, iconS);
        }
    }

    // Register hitbox (for clicking + hover)
    if (!infanciaOwned && canAfford) {
        registerHitbox('skilltree_infancia', n1x, n1y, nodeSize, nodeSize, null);
    } else if (!infanciaOwned) {
        // Register for hover tooltip only (no onPress, won't trigger cursor change)
        registerHitbox('skilltree_infancia', n1x, n1y, nodeSize, nodeSize, null);
    }

    // === Tooltip on hover (Infância) ===
    if (hovered1 || (getHoveredId() === 'skilltree_infancia')) {
        drawSkillTooltip(ctx, n1x + nodeSize + 12, n1y, {
            title: t('UI_SKILLTREE_INFANCIA'),
            desc: t('UI_SKILLTREE_INFANCIA_DESC'),
            sub: t('UI_SKILLTREE_INFANCIA_SUB'),
            owned: infanciaOwned,
            canAfford,
            cost: 1
        });
    }

    // === Connection line (only if infância owned, since vida adulta only appears then) ===
    if (infanciaOwned) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(n1x + nodeSize / 2, n1y + nodeSize);
        ctx.lineTo(n1x + nodeSize / 2, n1y + nodeSize + nodeSpacing);
        ctx.stroke();
        ctx.setLineDash([]);

        // === NODE 2: Vida Adulta (placeholder, locked) ===
        const n2y = n1y + nodeSize + nodeSpacing;
        const bgLocked = getSprite('SKILLTREE_BG_LOCKED');

        ctx.save();
        ctx.globalAlpha = 0.45;
        if (bgLocked) {
            ctx.drawImage(bgLocked, n1x, n2y, nodeSize, nodeSize);
        } else {
            ctx.fillStyle = '#1a1a2e';
            ctx.fillRect(n1x, n2y, nodeSize, nodeSize);
        }

        // Icon (dimmed)
        const adultaIcon = getSprite('SKILLTREE_ICON_ADULTA');
        if (adultaIcon) {
            const iconPad = 12;
            ctx.drawImage(adultaIcon, n1x + iconPad, n2y + iconPad, nodeSize - iconPad * 2, nodeSize - iconPad * 2);
        }
        ctx.restore();

        // Lock icon (image)
        const lockImg = getSprite('ICON_LOCK');
        if (lockImg) {
            const lockS = 24;
            ctx.drawImage(lockImg, n1x + nodeSize / 2 - lockS / 2, n2y + nodeSize + 4, lockS, lockS);
        }

        // Hover tooltip for locked node
        registerHitbox('skilltree_adulta_hover', n1x, n2y, nodeSize, nodeSize, null);
        if (getHoveredId() === 'skilltree_adulta_hover') {
            drawSkillTooltip(ctx, n1x + nodeSize + 12, n2y, {
                title: t('UI_SKILLTREE_ADULTA'),
                desc: t('UI_SKILLTREE_ADULTA_DESC'),
                sub: '',
                owned: false,
                canAfford: false,
                cost: 1,
                locked: true
            });
        }
    }

    // ---- REVIVER Button (fixed to viewport, not panned) ----
    if (infanciaOwned) {
        const revBtnW = 200, revBtnH = 46;
        const revBtnX = (W - revBtnW) / 2;
        const revBtnY = H - 80;

        const pulse = 0.7 + 0.3 * Math.sin(now * 3);
        ctx.save();
        ctx.shadowColor = `rgba(167, 139, 250, ${pulse})`;
        ctx.shadowBlur = 20;
        const revPressed = isPressed('skilltree_reviver');
        const revKey = revPressed ? 'BUTTON_BLUE_PRESSED' : 'BUTTON_BLUE';
        draw9Slice(ctx, revKey, revBtnX, revBtnY, revBtnW, revBtnH);
        ctx.restore();

        ctx.font = FONT_BIG;
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t('UI_PRESTIGE_REVIVER'), revBtnX + revBtnW / 2, revBtnY + revBtnH / 2);
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';

        registerHitbox('skilltree_reviver', revBtnX, revBtnY, revBtnW, revBtnH, null);
    }

    ctx.textAlign = 'left';
}

// === Skill Tooltip (hover popup) ===
function drawSkillTooltip(ctx, x, y, opts) {
    const pad = 14;
    const lineH = 22;

    // Measure all text widths to determine tooltip width
    ctx.font = FONT_TITLE;
    let maxW = ctx.measureText(opts.title).width;

    ctx.font = FONT_NORMAL;
    maxW = Math.max(maxW, ctx.measureText(opts.desc).width);

    // Status text
    let statusText = '';
    if (opts.owned) {
        statusText = '✓ ' + t('UI_SKILLTREE_DESBLOQUEADO');
    } else if (opts.locked) {
        statusText = t('UI_SKILLTREE_BLOQUEADO');
    } else {
        statusText = `${t('UI_SKILLTREE_CUSTO')}: ${opts.cost} ✦`;
    }
    maxW = Math.max(maxW, ctx.measureText(statusText).width);

    if (opts.sub) {
        ctx.font = '11px "Denk One", sans-serif';
        maxW = Math.max(maxW, ctx.measureText(opts.sub).width);
    }

    const tipW = Math.max(200, maxW + pad * 2);
    // Lines: title, desc, [sub], status
    const numLines = opts.sub ? 4 : 3;
    const tipH = pad + numLines * lineH + pad;

    // Clamp to screen
    if (x + tipW > W - 10) x = x - tipW - 120;
    if (x < 10) x = 10;
    if (y + tipH > H - 10) y = H - tipH - 10;
    if (y < 10) y = 10;

    // Background
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(15, 15, 30, 0.95)';
    ctx.beginPath();
    ctx.roundRect(x, y, tipW, tipH, 6);
    ctx.fill();
    ctx.restore();

    // Border
    ctx.strokeStyle = opts.owned ? '#4ade80' : (opts.locked ? '#475569' : '#a78bfa');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, tipW, tipH, 6);
    ctx.stroke();

    ctx.textAlign = 'left';
    let curY = y + pad + 14;

    // Title
    ctx.font = FONT_TITLE;
    ctx.fillStyle = opts.owned ? '#4ade80' : '#FFD700';
    ctx.fillText(opts.title, x + pad, curY);
    curY += lineH;

    // Description
    ctx.font = FONT_NORMAL;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(opts.desc, x + pad, curY);
    curY += lineH;

    // Sub-text
    if (opts.sub) {
        ctx.font = '11px "Denk One", sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(opts.sub, x + pad, curY);
        curY += lineH;
    }

    // Status line
    ctx.font = FONT_NORMAL;
    if (opts.owned) {
        ctx.fillStyle = '#4ade80';
        ctx.fillText(statusText, x + pad, curY);
    } else if (opts.locked) {
        ctx.fillStyle = '#475569';
        ctx.fillText(statusText, x + pad, curY);
    } else {
        ctx.fillStyle = opts.canAfford ? '#a78bfa' : '#ef4444';
        ctx.fillText(statusText, x + pad, curY);
    }

    ctx.textAlign = 'center';
}

// === Transition Flash Effect ===
function drawTransitionFlash(ctx, flashTime) {
    const maxDuration = 2.0;
    const alpha = Math.min(1, flashTime / maxDuration);
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
    ctx.fillRect(0, 0, W, H);
}
