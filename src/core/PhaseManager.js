import { getBalance, getAssetsMap } from '../renderer/AssetLoader.js';
import { getState } from './GameState.js';

let avatarIndex = 0;

export function cycleAvatar() {
    avatarIndex++;
}

export function checarMetaAlcancada(pontosGeneticos, faseAtual) {
    const balance = getBalance();
    if (!balance) return false;
    const phase = balance.phases[String(faseAtual)];
    if (!phase || !phase.meta) return false;
    return pontosGeneticos >= phase.meta;
}

export function getMetaFase(faseAtual) {
    const balance = getBalance();
    if (!balance) return Infinity;
    const phase = balance.phases[String(faseAtual)];
    return phase && phase.meta ? phase.meta : Infinity;
}

export function getMinigameConfig(faseAtual) {
    const balance = getBalance();
    if (!balance) return null;
    const phase = balance.phases[String(faseAtual)];
    if (!phase || !phase.minigame || !phase.minigame.enabled) return null;
    return phase.minigame;
}

export function getAvatarKey(faseAtual) {
    const assetsMap = getAssetsMap();
    if (assetsMap && assetsMap.avatars && assetsMap.avatars[String(faseAtual)]) {
        const config = assetsMap.avatars[String(faseAtual)];

        if (config.tierBased && config.tiers) {
            // Tier-based avatar (e.g. Phase 2 — driven by CRESCER level)
            const state = getState();
            const upgradeLevel = state.upgrades[config.upgradeKey] || 0;

            // Find the highest tier whose minLevel <= upgradeLevel
            let selectedTier = 0;
            for (let i = config.tiers.length - 1; i >= 0; i--) {
                if (upgradeLevel >= config.tiers[i].minLevel) {
                    selectedTier = i;
                    break;
                }
            }

            const tierImages = config.tiers[selectedTier].images;
            const imgIdx = avatarIndex % tierImages.length;
            return `AVATAR_F${faseAtual}_T${selectedTier}_${imgIdx}`;
        }

        if (Array.isArray(config)) {
            // Simple array format (e.g. Phase 1)
            if (config.length > 0) {
                return `AVATAR_F${faseAtual}_${avatarIndex % config.length}`;
            }
        }
    }

    // Fallback original
    const balance = getBalance();
    if (!balance) return 'AVATAR_SPERM';
    const phase = balance.phases[String(faseAtual)];
    return phase ? phase.avatarKey : 'AVATAR_SPERM';
}

export function getBgKey(faseAtual) {
    const balance = getBalance();
    if (!balance) return 'BG_PHASE_1';
    const phase = balance.phases[String(faseAtual)];
    return phase ? phase.bgKey : 'BG_PHASE_1';
}

export function isPrestigePhase(faseAtual) {
    const balance = getBalance();
    if (!balance || !balance.prestige) return false;
    return (balance.prestige.prestigePhases || []).includes(faseAtual);
}

export function getPrestigeFasesDesbloqueadas(faseAtual) {
    const balance = getBalance();
    if (!balance || !balance.prestige || !balance.prestige.phasesUnlockedOnPrestige) return [];
    return balance.prestige.phasesUnlockedOnPrestige[String(faseAtual)] || [];
}

export function getMinigameButtonKey(faseAtual) {
    if (faseAtual === 5) return 'UI_META_MATURIDADE';
    return 'UI_META_FECUNDACAO';
}

export function getMinigameTitleKey(faseAtual) {
    if (faseAtual === 5) return 'UI_MINIGAME_TITULO_F5';
    return 'UI_MINIGAME_TITULO';
}
