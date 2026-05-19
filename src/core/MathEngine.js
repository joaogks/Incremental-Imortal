// MathEngine.js — Motor Matemático Centralizado

export function calcularCusto(baseCost, costMultiplier, currentLevel) {
    return Math.floor(baseCost * Math.pow(costMultiplier, currentLevel));
}

export function calcularPPS(upgrades, balanceData) {
    let ppsBase = 0;
    let ppsMult = 1;
    let globalMult = 1;

    for (const [upgId, level] of Object.entries(upgrades)) {
        if (!level || level <= 0) continue;
        const config = balanceData.upgrades[upgId];
        if (!config) continue;

        if (config.type === 'PPS_ADDITIVE') {
            ppsBase += (level * config.baseValue);
        } 
        else if (config.type === 'PPS_MULTIPLICATIVE') {
            ppsMult += (level * config.baseValue / 100);
        }
        else if (config.type === 'GLOBAL_MULTIPLIER') {
            globalMult += (level * config.baseValue / 100);
        }
    }

    return ppsBase * ppsMult * globalMult;
}

export function calcularPPC(upgrades, balanceData, currentPPS = 0) {
    let ppcAditivo = 0;

    for (const [upgId, level] of Object.entries(upgrades)) {
        if (!level || level <= 0) continue;
        const config = balanceData.upgrades[upgId];
        if (!config) continue;

        if (config.type === 'PPC_ADDITIVE') {
            ppcAditivo += (level * config.baseValue);
        } 
        else if (config.type === 'SYNERGY_CLICK_PPS') {
            const pct = (level * config.baseValue) / 100;
            ppcAditivo += (currentPPS * pct);
        }
    }

    return balanceData.general.baseClickValue + ppcAditivo;
}

export function calcularCritico(upgrades, balanceData) {
    const sensoresLevel = upgrades.SENSORES || 0;
    const cfg = balanceData.critical;

    const chance = Math.min(
        cfg.baseChance + (sensoresLevel * cfg.chancePerLevel),
        cfg.maxChance
    );
    const multiplier = cfg.baseMultiplier + (sensoresLevel * cfg.multiplierPerLevel);

    return { chance, multiplier };
}

export function processarClique(ppc, critChance, critMultiplier) {
    let valor = ppc;
    let isCrit = false;

    if (critChance > 0 && Math.random() * 100 < critChance) {
        valor = Math.floor(ppc * critMultiplier);
        isCrit = true;
    }

    return { valor, isCrit };
}

export function calcularBonusPrestige(prestigeCount) {
    return 1 + (prestigeCount * 0.20);
}

export function formatarNumero(n) {
    if (n === undefined || n === null) return '0';
    if (n < 0) return '-' + formatarNumero(-n);
    if (n < 1000) return Math.floor(n).toString();

    const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
    const tier = Math.floor(Math.log10(Math.abs(n)) / 3);

    if (tier === 0) return Math.floor(n).toString();
    if (tier >= suffixes.length) return n.toExponential(2);

    const scaled = n / Math.pow(10, tier * 3);
    return scaled.toFixed(1) + suffixes[tier];
}
