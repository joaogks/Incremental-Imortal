// UpgradeDatabase.js — Consulta de configuração de upgrades via balance.json

import { getBalance } from '../renderer/AssetLoader.js';

export function getUpgradeConfig(upgradeId) {
    const balance = getBalance();
    if (!balance || !balance.upgrades[upgradeId]) return null;
    return balance.upgrades[upgradeId];
}

export function getPhaseUpgrades(phaseId) {
    const balance = getBalance();
    if (!balance) return [];
    const phase = balance.phases[String(phaseId)];
    if (!phase || !phase.upgrades) return [];
    return phase.upgrades.map(id => ({ id, ...balance.upgrades[id] }));
}

export function getPhaseConfig(phaseId) {
    const balance = getBalance();
    if (!balance) return null;
    return balance.phases[String(phaseId)] || null;
}

export function getAllUpgradeIds(phaseId) {
    const balance = getBalance();
    if (!balance) return [];
    const phase = balance.phases[String(phaseId)];
    return phase ? (phase.upgrades || []) : [];
}
