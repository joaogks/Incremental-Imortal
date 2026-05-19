import { createStore } from 'zustand/vanilla';
import { calcularCusto, calcularPPS, calcularPPC, calcularCritico, processarClique, calcularBonusPrestige } from './MathEngine.js';

export const gameStore = createStore((set, get) => ({
    // --- Recursos ---
    pontosGeneticos: 0,
    pps: 0,
    ppc: 1,
    idioma: 'pt_br',

    // --- Progressão ---
    faseAtual: 1,
    faseMaxDesbloqueada: 1,

    // --- Upgrade Levels ---
    upgrades: {
        FLAGELO: 0,
        MITOCONDRIA: 0,
        SENSORES: 0,
        HIDRODINAMICO: 0
    },
    
    // --- Combos e Abas ---
    abaAtiva: 'upgrades', // 'upgrades', 'combos', 'figurinhas'
    combosComprados: {},

    // --- Multiplicadores ---
    upgradeMultiplier: 1,

    // --- Crítico ---
    critChance: 0,
    critMultiplier: 1.5,

    // --- Prestige ---
    pontosDeAlma: 0,
    prestigeCount: 0,
    bonusPrestige: 1.0,
    prestigesMarcados: {},
    prestigeOverlay: null, // { almaGanhas: number }

    // --- Skill Tree (Testamento) ---
    telaAtual: 'game', // 'game' | 'skilltree'
    arvoreTestamento: {
        infancia: false,   // +20% PG on Espermatozoide, unlocks phases 2-5
        vidaAdulta: false   // future upgrade
    },

    // --- Minigame ---
    minigameAtivo: false,
    minigameCliques: 0,
    minigameTempoRestante: 0,
    minigameCooldown: 0,
    minigameTargetClicks: 30,

    // --- Phase transition flash ---
    transitionFlash: 0, // countdown in seconds for white flash effect

    // --- Cooldowns ---
    activeCooldowns: {},

    // --- Combo Effects State ---
    consciencia: 0,
    comboReflexoTimer: 0,
    comboFrenzyTimer: 0,
    comboClickCounter: 0,

    // === AÇÕES ===

    setAbaAtiva: (tab) => set({ abaAtiva: tab }),

    setIdioma: (langCode) => set({ idioma: langCode }),

    adicionarPontos: (qtd) => set((s) => ({
        pontosGeneticos: s.pontosGeneticos + (qtd * s.upgradeMultiplier)
    })),

    clicar: (balanceData) => {
        const state = get();

        // Clique no minigame
        if (state.minigameAtivo) {
            set((s) => ({ minigameCliques: s.minigameCliques + 1 }));
            return { valor: 0, isCrit: false, isMinigame: true };
        }

        const resultado = processarClique(state.ppc, state.critChance, state.critMultiplier);
        const valorFinal = Math.floor(resultado.valor * state.upgradeMultiplier);

        let newClickCounter = state.comboClickCounter + 1;
        let extraUpdates = {};

        // COMBO: Hiperplasia Fetal — every 50 clicks triggers PPS frenzy
        if (state.combosComprados['COMBO_HIPERPLASIA'] && newClickCounter >= 50) {
            const comboConfig = balanceData.combos?.COMBO_HIPERPLASIA;
            if (comboConfig) {
                extraUpdates.comboFrenzyTimer = comboConfig.effectDuration || 10;
                newClickCounter = 0;
            }
        }

        let geradoCons = 0;
        // COMBO: Nutrição Sanguínea — 0.5% chance to burst consciousness per click
        if (state.combosComprados['COMBO_NUTRICAO']) {
            const comboConfig = balanceData.combos?.COMBO_NUTRICAO;
            if (comboConfig && Math.random() < comboConfig.effectChance) {
                extraUpdates.consciencia = (state.consciencia || 0) + 1;
                geradoCons = 1;
            }
        }

        set((s) => ({
            pontosGeneticos: s.pontosGeneticos + valorFinal,
            comboClickCounter: newClickCounter,
            ...extraUpdates
        }));
        return { ...resultado, valor: valorFinal, consGain: geradoCons };
    },

    comprarUpgrade: (upgradeId, balanceData) => {
        const state = get();

        // Block purchases during minigame
        if (state.minigameAtivo) return false;

        const config = balanceData.upgrades[upgradeId];
        if (!config) return false;

        const currentLevel = state.upgrades[upgradeId] || 0;
        const custo = calcularCusto(config.baseCost, config.costMultiplier, currentLevel);

        if (state.pontosGeneticos < custo) return false;

        const newUpgrades = { ...state.upgrades, [upgradeId]: currentLevel + 1 };

        set({
            pontosGeneticos: state.pontosGeneticos - custo,
            upgrades: newUpgrades
        });

        // Recalcular stats com novo estado
        get().recalcularStats(balanceData);
        return true;
    },

    comprarCombo: (comboId, balanceData) => {
        const state = get();
        if (state.minigameAtivo) return false;
        
        const comboConfig = balanceData.combos && balanceData.combos[comboId];
        if (!comboConfig) return false;
        if (state.combosComprados[comboId]) return false;
        
        const reqLevel = state.upgrades[comboConfig.reqUpgrade] || 0;
        if (reqLevel < comboConfig.reqLevel) return false;
        
        if (state.pontosGeneticos < comboConfig.cost) return false;

        set({
            pontosGeneticos: state.pontosGeneticos - comboConfig.cost,
            combosComprados: { ...state.combosComprados, [comboId]: true }
        });

        return true;
    },

    ativarHabilidade: (upgId, balanceData) => {
        const state = get();
        if (state.minigameAtivo) return false;

        const config = balanceData.upgrades[upgId];
        if (!config || config.type !== 'ACTIVE_BURST') return false;
        if (state.activeCooldowns[upgId] > 0) return false;

        let valorBurst = config.baseValue * (state.upgrades[upgId] || 1) * state.upgradeMultiplier;
        
        let gainedSoul = false;
        if (config.soulChance > 0) {
            const extraChance = state.arvoreTestamento.sementeDestino ? 0.01 : 0;
            if (Math.random() < (config.soulChance + extraChance)) {
                gainedSoul = true;
            }
        }

        let comboUpdates = {};
        let isCrit = false;
        let isPurple = false;

        // COMBO: Espasmos Espaciais — 10% chance of crit burst on Chute
        if (upgId === 'CHUTE_BARRIGA' && state.combosComprados['COMBO_ESPASMOS']) {
            const espasmoConfig = balanceData.combos?.COMBO_ESPASMOS;
            if (espasmoConfig && Math.random() < espasmoConfig.effectChance) {
                valorBurst = Math.floor(valorBurst * state.critMultiplier * 3);
                isCrit = true;
            }
        }

        // COMBO: Reflexo Neural — activating Chute doubles consciousness for 15s
        if (upgId === 'CHUTE_BARRIGA' && state.combosComprados['COMBO_REFLEXO_NEURAL']) {
            const reflexoConfig = balanceData.combos?.COMBO_REFLEXO_NEURAL;
            if (reflexoConfig) {
                comboUpdates.comboReflexoTimer = reflexoConfig.effectDuration || 15;
                isPurple = true;
            }
        }

        set((s) => ({
            pontosGeneticos: s.pontosGeneticos + valorBurst,
            pontosDeAlma: s.pontosDeAlma + (gainedSoul ? 1 : 0),
            activeCooldowns: { ...s.activeCooldowns, [upgId]: config.baseCooldown },
            ...comboUpdates
        }));

        return { activated: true, valor: Math.floor(valorBurst), gainedSoul, isCrit, isPurple };
    },

    recalcularStats: (balanceData) => {
        const state = get();
        const pps = calcularPPS(state.upgrades, balanceData);
        const ppc = calcularPPC(state.upgrades, balanceData, pps);
        const crit = calcularCritico(state.upgrades, balanceData);
        set({ pps, ppc, critChance: crit.chance, critMultiplier: crit.multiplier });
    },

    // --- Minigame ---
    iniciarMinigame: (config) => {
        set({
            minigameAtivo: true,
            minigameCliques: 0,
            minigameTempoRestante: config.timeLimitSeconds,
            minigameTargetClicks: config.targetClicks
        });
    },

    atualizarMinigame: (dt) => {
        const state = get();
        if (!state.minigameAtivo) {
            if (state.minigameCooldown > 0) {
                set({ minigameCooldown: Math.max(0, state.minigameCooldown - dt) });
            }
            return null;
        }

        if (state.minigameCliques >= state.minigameTargetClicks) {
            set({ minigameAtivo: false, minigameCliques: 0, minigameTempoRestante: 0 });
            return 'SUCCESS';
        }

        const novoTempo = state.minigameTempoRestante - dt;
        if (novoTempo <= 0) {
            set({ minigameAtivo: false, minigameCliques: 0, minigameTempoRestante: 0, minigameCooldown: 15 });
            return 'FAIL';
        }

        set({ minigameTempoRestante: novoTempo });
        return null;
    },

    // --- Phase Advance ---
    avancarFase: () => {
        const state = get();
        const novaFase = state.faseAtual + 1;

        let resetCooldowns = state.activeCooldowns;
        if (!state.arvoreTestamento.memoriaCelular) {
            resetCooldowns = {};
        }

        set({
            faseAtual: novaFase,
            faseMaxDesbloqueada: Math.max(state.faseMaxDesbloqueada, novaFase),
            transitionFlash: 1.5,
            activeCooldowns: resetCooldowns
        });
    },

    // --- Prestige (first-time milestones only) ---
    executarPrestige: (balanceData) => {
        const state = get();
        const almaGanhas = balanceData.prestige?.soulPointsBase || 1;

        // Mark this phase's prestige as done
        const newMarcados = { ...state.prestigesMarcados, [String(state.faseAtual)]: true };

        set({
            // Award soul points immediately (shown in overlay)
            pontosDeAlma: state.pontosDeAlma + almaGanhas,
            prestigesMarcados: newMarcados,

            // Show overlay
            prestigeOverlay: { almaGanhas },

            // Clear minigame state
            minigameAtivo: false,
            minigameCliques: 0,
            minigameTempoRestante: 0,
            minigameCooldown: 0
        });
    },

    // Navigate to skill tree screen
    irParaSkillTree: () => {
        set({ prestigeOverlay: null, telaAtual: 'skilltree' });
    },

    // Buy a skill tree node
    comprarNodeTestamento: (nodeId) => {
        const state = get();
        if (state.pontosDeAlma < 1) return false;
        if (state.arvoreTestamento[nodeId]) return false; // already bought

        const newTree = { ...state.arvoreTestamento, [nodeId]: true };
        set({
            pontosDeAlma: state.pontosDeAlma - 1,
            arvoreTestamento: newTree
        });
        return true;
    },

    // Revive — leave skill tree and restart the game
    executarReviver: (balanceData) => {
        const state = get();
        const isFirstReset = state.prestigeCount === 0;
        const newPrestigeCount = state.prestigeCount + 1;
        const bonusTotal = calcularBonusPrestige(newPrestigeCount);

        // Calculate max phase from skill tree unlocks
        let newMax = state.faseMaxDesbloqueada;
        if (state.arvoreTestamento.infancia) {
            // Unlock phases 2-5
            newMax = Math.max(newMax, 5);
        }

        // First reset: skip to phase 2 (Gravidez). Otherwise: phase 1
        const startPhase = isFirstReset ? 2 : 1;

        if (isFirstReset) {
            // First time is a phase transition, not a full reset
            set({
                faseAtual: startPhase,
                faseMaxDesbloqueada: newMax,
                prestigeCount: newPrestigeCount,
                bonusPrestige: bonusTotal,
                upgradeMultiplier: bonusTotal,
                telaAtual: 'game',
                transitionFlash: 2.0,
                prestigeOverlay: null,
                minigameAtivo: false,
                minigameCliques: 0,
                minigameTempoRestante: 0,
                minigameCooldown: 0
            });

            // Recalculate stats keeping the current upgrades (but with new prestige bonus)
            get().recalcularStats(balanceData);
        } else {
            // Normal reset
            const resetUpgrades = {};
            for (const key of Object.keys(state.upgrades)) {
                resetUpgrades[key] = 0;
            }

            set({
                // Reset resources
                pontosGeneticos: 0,
                pps: 0,
                ppc: balanceData.general?.baseClickValue || 1,
                critChance: 0,
                critMultiplier: 1.5,
                upgrades: resetUpgrades,
                combosComprados: {},
                activeCooldowns: {},
                abaAtiva: 'upgrades',
                consciencia: 0,
                comboReflexoTimer: 0,
                comboFrenzyTimer: 0,
                comboClickCounter: 0,

                // Set starting phase
                faseAtual: startPhase,
                faseMaxDesbloqueada: newMax,

                // Prestige tracking
                prestigeCount: newPrestigeCount,
                bonusPrestige: bonusTotal,
                upgradeMultiplier: bonusTotal,

                // Return to game
                telaAtual: 'game',
                transitionFlash: 2.0,

                // Clear overlays
                prestigeOverlay: null,
                minigameAtivo: false,
                minigameCliques: 0,
                minigameTempoRestante: 0,
                minigameCooldown: 0
            });
        }
    },

    // --- Tick (PPS) ---
    tick: (deltaTime, balanceData) => {
        const state = get();

        // Decay transition flash
        if (state.transitionFlash > 0) {
            set({ transitionFlash: Math.max(0, state.transitionFlash - deltaTime) });
        }

        let hasCooldownDecay = false;
        let updatedCDs = { ...state.activeCooldowns };
        for (const [key, val] of Object.entries(updatedCDs)) {
            if (val > 0) {
                updatedCDs[key] = Math.max(0, val - deltaTime);
                hasCooldownDecay = true;
            }
        }
        if (hasCooldownDecay) {
            set({ activeCooldowns: updatedCDs });
        }

        // Decay combo timers
        let comboTimerUpdates = {};
        if (state.comboReflexoTimer > 0) {
            comboTimerUpdates.comboReflexoTimer = Math.max(0, state.comboReflexoTimer - deltaTime);
        }
        if (state.comboFrenzyTimer > 0) {
            comboTimerUpdates.comboFrenzyTimer = Math.max(0, state.comboFrenzyTimer - deltaTime);
        }
        if (Object.keys(comboTimerUpdates).length > 0) {
            set(comboTimerUpdates);
        }

        if (state.pps > 0) {
            // COMBO: Hiperplasia — frenzy multiplier while timer is active
            const frenzyMult = state.comboFrenzyTimer > 0 ? (balanceData?.combos?.COMBO_HIPERPLASIA?.effectMultiplier || 1.5) : 1;
            const ganho = state.pps * deltaTime * state.upgradeMultiplier * frenzyMult;
            set((s) => ({ pontosGeneticos: s.pontosGeneticos + ganho }));

            // === PASSIVE Consciousness from Desenvolvimento Neural ===
            const neuralLevel = state.upgrades['DESENVOLVIMENTO_NEURAL'] || 0;
            if (neuralLevel > 0) {
                const neuralConfig = balanceData?.upgrades?.['DESENVOLVIMENTO_NEURAL'];
                const baseConsRate = neuralConfig ? neuralConfig.baseValue : 2;
                const reflexoBonus = state.comboReflexoTimer > 0 ? 2 : 1;
                const conscienciaGain = neuralLevel * baseConsRate * 0.01 * deltaTime * reflexoBonus;
                set((s) => ({ consciencia: s.consciencia + conscienciaGain }));
            }

            // COMBO: Homeostase Cognitiva — 1% of PPS becomes additional consciousness
            if (state.combosComprados['COMBO_HOMEOSTASE']) {
                const homeConfig = balanceData?.combos?.COMBO_HOMEOSTASE;
                const pct = homeConfig?.effectPercent || 0.01;
                const conscienciaGain = state.pps * deltaTime * pct;
                const reflexoBonus = state.comboReflexoTimer > 0 ? 2 : 1;
                set((s) => ({ consciencia: s.consciencia + (conscienciaGain * reflexoBonus) }));
            }
        }

        // Apply consciousness as upgradeMultiplier boost
        if (state.consciencia > 0) {
            const conscienciaMultiplier = 1 + (state.consciencia * 0.001);
            if (state.upgradeMultiplier !== state.bonusPrestige * conscienciaMultiplier) {
                set({ upgradeMultiplier: state.bonusPrestige * conscienciaMultiplier });
            }
        }
    },

    // --- Save/Load ---
    loadState: (savedState) => set((state) => ({ ...state, ...savedState }))
}));

export const getState = () => gameStore.getState();
