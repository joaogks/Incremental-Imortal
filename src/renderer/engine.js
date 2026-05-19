// engine.js — Game Loop Principal

import { setupCanvas, drawFrame, drawSettingsPanel, W, H } from './UIManager.js';
import { loadAll, getBalance, getAssetsMap } from './AssetLoader.js';
import { gameStore, getState } from '../core/GameState.js';
import { initInput, registerHitbox, clearHitboxes, setPanEnabled, resetPan, isDragging, drawCustomCursor } from './InputHandler.js';
import { spawnFloatingText, updateFloatingTexts, drawFloatingTexts } from './FloatingText.js';
import { getPhaseUpgrades } from '../core/UpgradeDatabase.js';
import { getMinigameConfig, cycleAvatar, isPrestigePhase } from '../core/PhaseManager.js';
import { syncParticles } from './AvatarParticles.js';
import { audioManager } from '../core/AudioManager.js';

let lastTime = 0;
let ctx = null;
let canvas = null;

async function bootstrap() {
    // 1. Setup Canvas
    const setup = setupCanvas();
    canvas = setup.canvas;
    ctx = setup.ctx;

    // 2. Load all assets + balance
    await loadAll();

    // 3. Inicializar Audio Manager
    const assetsMap = getAssetsMap();
    if (assetsMap) audioManager.init(assetsMap);

    // 4. Recalcular stats iniciais
    const balance = getBalance();
    if (balance) getState().recalcularStats(balance);

    // 5. Setup Input
    initInput(canvas);
    setupInteractions();

    // 6. Tocar BGM inicial da fase
    audioManager.playBGM('PHASE_1');

    // 7. Start Loop
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);

    console.log('[Engine] O Ciclo da Eternidade — Inicializado');
}

function setupInteractions() {
    const balance = getBalance();

    // Avatar click (gerar pontos)
    registerHitbox('avatar_click', 0, 0, 0, 0, (hb, mx, my) => {
        const state = getState();

        // Block clicks on skill tree screen
        if (state.telaAtual === 'skilltree') return;
        // Block clicks during prestige overlay
        if (state.prestigeOverlay) return;
        // Block if dragging
        if (isDragging()) return;

        cycleAvatar();

        if (state.minigameAtivo) {
            gameStore.getState().clicar(balance);
            audioManager.playSFX('CLICK', 0.15);
            return;
        }

        const result = state.clicar(balance);
        if (result && !result.isMinigame) {
            // SFX com pitch variável
            audioManager.playSFX(result.isCrit ? 'CLICK_CRIT' : 'CLICK', 0.12);

            // Text appears near cursor with random jitter
            const cx = mx + (Math.random() * 40 - 20);
            const cy = my + (Math.random() * 20 - 30);
            const prefix = result.isCrit ? '★ ' : '+';
            spawnFloatingText(cx, cy, `${prefix}${formatarNumeroSimples(result.valor)}`, result.isCrit);
            
            // Text purple extra text if consciousness gained
            if (result.consGain > 0) {
                spawnFloatingText(cx + 25, cy - 25, `+${result.consGain} C`, false, null, '#c084fc');
            }
        }
    });

    // Upgrade cards
    registerUpgradeHitboxes();

    // Minigame start button
    registerHitbox('minigame_start', 0, 0, 0, 0, () => {
        const state = getState();
        if (state.telaAtual === 'skilltree') return;
        if (state.minigameCooldown > 0 || state.minigameAtivo) return;
        if (state.prestigeOverlay) return;

        const mgConfig = getMinigameConfig(state.faseAtual);
        if (mgConfig) {
            gameStore.getState().iniciarMinigame(mgConfig);

            registerHitbox('minigame_click', 0, 0, 0, 0, () => {
                gameStore.getState().clicar(balance);
            });
        }
    });

    // Prestige "Evoluir Alma" button → navigate to skill tree
    registerHitbox('prestige_evolve', 0, 0, 0, 0, () => {
        const state = getState();
        if (!state.prestigeOverlay) return;

        audioManager.settingsOpen = false; // Close settings if open
        gameStore.getState().irParaSkillTree();
        setPanEnabled(true);
        resetPan();
        audioManager.playSFX('PHASE_TRANSITION', 0.05);
        audioManager.stopBGM();
    });

    // Skill tree: buy Infância node
    registerHitbox('skilltree_infancia', 0, 0, 0, 0, () => {
        const bought = gameStore.getState().comprarNodeTestamento('infancia');
        if (bought) {
            audioManager.playSFX('BUY', 0.08);
            console.log('[Engine] Skill Tree: Infância comprada!');
        }
    });

    // Skill tree: Reviver button
    registerHitbox('skilltree_reviver', 0, 0, 0, 0, () => {
        const state = getState();
        if (!state.arvoreTestamento.infancia) return; // safety

        setPanEnabled(false); // Disable drag-to-pan
        resetPan();           // Reset pan offset

        const balance = getBalance();
        gameStore.getState().executarReviver(balance);

        audioManager.playSFX('PRESTIGE', 0.05);
        const newPhase = getState().faseAtual;
        audioManager.playBGM('PHASE_' + newPhase);

        // Re-register upgrade hitboxes for the starting phase
        registerUpgradeHitboxes();

        console.log(`[Engine] Reviver! Começando na fase ${newPhase}`);
    });
}

function registerUpgradeHitboxes() {
    const balance = getBalance();
    const upgrades = getPhaseUpgrades(getState().faseAtual);
    upgrades.forEach((upg, i) => {
        registerHitbox('upg_' + upg.id, 0, 0, 0, 0, (hb, mx, my) => {
            // Block upgrades on skill tree screen
            if (getState().telaAtual === 'skilltree') return;
            const bought = gameStore.getState().comprarUpgrade(upg.id, balance);
            if (bought) {
                audioManager.playSFX('BUY', 0.08);
                // Surge na ponta do mouse!
                spawnFloatingText(mx, my, '', false, 'UPGRADE_ARROW');
            } else {
                audioManager.playSFX('BUY_FAIL', 0.05);
            }
        });
    });
}

function handleMinigameSuccess() {
    const state = getState();
    const balance = getBalance();
    const currentPhase = state.faseAtual;

    const isPrestige = isPrestigePhase(currentPhase);
    const alreadyDonePrestige = state.prestigesMarcados[String(currentPhase)] === true;

    if (isPrestige && !alreadyDonePrestige) {
        // === FIRST-TIME PRESTIGE → show overlay → skill tree ===
        audioManager.playSFX('PRESTIGE', 0.05);
        spawnFloatingText(W / 2, H / 2, '✦ RENASCIMENTO ✦', true);

        // Show prestige overlay (does NOT reset yet — reset happens in Reviver)
        gameStore.getState().executarPrestige(balance);
        audioManager.stopBGM();

        console.log(`[Engine] Prestige na fase ${currentPhase}!`);
    } else {
        // === NORMAL PHASE ADVANCE (subsequent runs) ===
        audioManager.playSFX('SUCCESS', 0.05);
        audioManager.playSFX('PHASE_TRANSITION', 0.05);
        spawnFloatingText(W / 2, H / 2, '★ FECUNDAÇÃO! ★', true);

        gameStore.getState().avancarFase();

        const newPhase = getState().faseAtual;
        audioManager.playBGM('PHASE_' + newPhase);
        registerUpgradeHitboxes();

        console.log(`[Engine] Fase avançada para ${newPhase}`);
    }
}

function gameLoop(currentTime) {
    const deltaTime = (currentTime - lastTime) / 1000;
    lastTime = currentTime;

    // Cap delta to avoid huge jumps
    const dt = Math.min(deltaTime, 0.1);

    // Update game state
    const state = getState();
    state.tick(dt, getBalance());
    syncParticles(state);

    // Update minigame
    const mgResult = state.atualizarMinigame(dt);
    if (mgResult === 'SUCCESS') {
        handleMinigameSuccess();
    } else if (mgResult === 'FAIL') {
        audioManager.playSFX('FAIL', 0.05);
        spawnFloatingText(W / 2, H / 2, 'Tempo esgotado!', false);
    }

    // Update floating texts
    updateFloatingTexts(dt);

    // Draw everything
    drawFrame(ctx, state, dt);
    drawFloatingTexts(ctx);

    // Draw settings overlay (only on game screen)
    if (state.telaAtual !== 'skilltree') {
        drawSettingsPanel(ctx);
    }

    // Draw Custom Hardware-Accelerated Cursor last
    drawCustomCursor(ctx);

    requestAnimationFrame(gameLoop);
}

function formatarNumeroSimples(n) {
    if (n < 1000) return Math.floor(n).toString();
    const suffixes = ['', 'K', 'M', 'B', 'T'];
    const tier = Math.floor(Math.log10(Math.abs(n)) / 3);
    if (tier === 0) return Math.floor(n).toString();
    if (tier >= suffixes.length) return n.toExponential(1);
    return (n / Math.pow(10, tier * 3)).toFixed(1) + suffixes[tier];
}

bootstrap();
