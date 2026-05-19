// AudioManager.js — API de Áudio Híbrida (Howler.js + ZzFX)
// Singleton que gerencia trilhas sonoras (BGM) via Howler.js e
// efeitos sonoros procedurais (SFX) via ZzFX.
//
// BGM  → Arquivos de áudio carregados do assets_map.json
// SFX  → Vetores numéricos ZzFX no assets_map.json (sem arquivo necessário)
//
// Uso:
//   import { audioManager } from './AudioManager.js';
//   audioManager.init(assetsMap);
//   audioManager.playBGM('PHASE_1');
//   audioManager.playSFX('CLICK', 0.1);

import { Howl, Howler } from 'howler';
import { zzfx, zzfxSetVolume } from '../utils/zzfx.js';

class AudioManager {
    constructor() {
        // --- BGM State ---
        this.bgmTracks = {};         // key → Howl instance
        this.currentBGM = null;      // key da BGM atualmente tocando
        this.currentBGMHowl = null;  // referência Howl ativa

        // --- SFX Library ---
        this.sfxLibrary = {};        // key → Array de parâmetros ZzFX

        // --- Volumes (0.0 a 1.0) ---
        this.masterVolume = 0.8;
        this.bgmVolume = 0.5;
        this.sfxVolume = 0.7;

        // --- Mute ---
        this.muted = false;

        // --- State ---
        this.initialized = false;

        // --- Crossfade config ---
        this.FADE_IN_MS  = 2000;
        this.FADE_OUT_MS = 1000;

        // --- Settings Panel State ---
        this.settingsOpen = false;
    }

    // =========================================================================
    // INICIALIZAÇÃO
    // =========================================================================

    /**
     * Inicializa o AudioManager lendo a seção "audio" do assets_map.json.
     * Deve ser chamado após o AssetLoader.loadAll().
     * @param {Object} assetsMap - O objeto completo do assets_map.json
     */
    init(assetsMap) {
        const audioConfig = assetsMap?.audio;
        if (!audioConfig) {
            console.warn('[AudioManager] Nenhuma seção "audio" encontrada no assets_map.json.');
            return;
        }

        // Volumes iniciais do JSON
        this.masterVolume = audioConfig.masterVolume ?? 0.8;
        this.bgmVolume    = audioConfig.bgmVolume    ?? 0.5;
        this.sfxVolume    = audioConfig.sfxVolume     ?? 0.7;

        // Pré-carregar trilhas sonoras (BGM)
        if (audioConfig.bgm) {
            for (const [key, path] of Object.entries(audioConfig.bgm)) {
                this.bgmTracks[key] = new Howl({
                    src: ['./' + path],
                    loop: true,
                    volume: 0,      // Começa em 0, faz fade-in ao tocar
                    preload: true,
                    html5: true,    // Streaming para arquivos grandes (BGM)
                    onloaderror: (_id, err) => {
                        console.warn(`[AudioManager] Falha ao carregar BGM "${key}": ${err}`);
                    }
                });
            }
        }

        // Armazenar definições de SFX (vetores ZzFX)
        if (audioConfig.sfx) {
            this.sfxLibrary = { ...audioConfig.sfx };
        }

        // Aplicar volume inicial do ZzFX
        this._syncZzfxVolume();

        this.initialized = true;
        console.log(`[AudioManager] Inicializado — ${Object.keys(this.bgmTracks).length} BGMs, ${Object.keys(this.sfxLibrary).length} SFXs`);
    }

    // =========================================================================
    // BGM — TRILHAS SONORAS
    // =========================================================================

    /**
     * Toca uma trilha sonora. Se já houver uma tocando, faz crossfade automático.
     * @param {string} key - Chave da trilha no assets_map (ex: "PHASE_1")
     */
    playBGM(key) {
        if (!this.initialized) return;
        if (this.currentBGM === key) return; // Já está tocando essa

        const newHowl = this.bgmTracks[key];
        if (!newHowl) {
            console.warn(`[AudioManager] BGM "${key}" não encontrada.`);
            return;
        }

        // ── Crossfade da trilha anterior ──
        if (this.currentBGMHowl && this.currentBGMHowl.playing()) {
            const oldHowl = this.currentBGMHowl;
            oldHowl.fade(oldHowl.volume(), 0, this.FADE_OUT_MS);
            setTimeout(() => oldHowl.stop(), this.FADE_OUT_MS + 100);
        }

        // ── Iniciar nova trilha com fade-in ──
        this.currentBGM = key;
        this.currentBGMHowl = newHowl;

        const targetVol = this.muted ? 0 : this.masterVolume * this.bgmVolume;
        newHowl.volume(0);
        newHowl.play();
        newHowl.fade(0, targetVol, this.FADE_IN_MS);
    }

    /**
     * Para a trilha sonora atual com fade-out.
     */
    stopBGM() {
        if (!this.currentBGMHowl) return;

        const howl = this.currentBGMHowl;
        howl.fade(howl.volume(), 0, this.FADE_OUT_MS);
        setTimeout(() => {
            howl.stop();
            this.currentBGM = null;
            this.currentBGMHowl = null;
        }, this.FADE_OUT_MS + 100);
    }

    // =========================================================================
    // SFX — EFEITOS SONOROS PROCEDURAIS (ZzFX)
    // =========================================================================

    /**
     * Toca um efeito sonoro procedural com variação de pitch opcional.
     * @param {string} key - Chave do som no assets_map (ex: "CLICK", "BUY")
     * @param {number} pitchVariance - Variação aleatória do pitch (0-1). Default: 0.1 = ±10%
     */
    playSFX(key, pitchVariance = 0.1) {
        if (!this.initialized || this.muted) return;

        const params = this.sfxLibrary[key];
        if (!params) return;

        // Clonar o vetor para não modificar o original
        const modified = [...params];

        // Ajustar volume do SFX: (volume base) × master × sfx
        modified[0] = (modified[0] || 1) * this.masterVolume * this.sfxVolume;

        // Adicionar variação aleatória ao pitch (parâmetro 2 = frequência)
        if (pitchVariance > 0 && modified[2]) {
            const variance = 1 + (Math.random() * 2 - 1) * pitchVariance;
            modified[2] *= variance;
        }

        try {
            zzfx(...modified);
        } catch (e) {
            // AudioContext pode precisar de interação do usuário
            console.warn('[AudioManager] SFX bloqueado pelo browser:', e.message);
        }
    }

    // =========================================================================
    // CONTROLE DE VOLUME
    // =========================================================================

    /**
     * Define o volume principal (afeta BGM e SFX juntos).
     * @param {number} v - Volume de 0.0 a 1.0
     */
    setMasterVolume(v) {
        this.masterVolume = Math.max(0, Math.min(1, v));
        this._applyBGMVolume();
        this._syncZzfxVolume();
    }

    /**
     * Define o volume das trilhas sonoras.
     * @param {number} v - Volume de 0.0 a 1.0
     */
    setBGMVolume(v) {
        this.bgmVolume = Math.max(0, Math.min(1, v));
        this._applyBGMVolume();
    }

    /**
     * Define o volume dos efeitos sonoros.
     * @param {number} v - Volume de 0.0 a 1.0
     */
    setSFXVolume(v) {
        this.sfxVolume = Math.max(0, Math.min(1, v));
        this._syncZzfxVolume();
    }

    /**
     * Alterna mute geral (BGM + SFX).
     */
    toggleMute() {
        this.muted = !this.muted;

        if (this.muted) {
            Howler.mute(true);
        } else {
            Howler.mute(false);
            this._applyBGMVolume();
        }
    }

    /**
     * Alterna o painel de configurações.
     */
    toggleSettings() {
        this.settingsOpen = !this.settingsOpen;
    }

    // =========================================================================
    // INTERNOS
    // =========================================================================

    /** Aplica o volume calculado na trilha ativa */
    _applyBGMVolume() {
        if (this.currentBGMHowl && this.currentBGMHowl.playing()) {
            const target = this.muted ? 0 : this.masterVolume * this.bgmVolume;
            this.currentBGMHowl.volume(target);
        }
    }

    /** Sincroniza o volume global do ZzFX */
    _syncZzfxVolume() {
        zzfxSetVolume(this.masterVolume * this.sfxVolume);
    }
}

// Exportar instância singleton
export const audioManager = new AudioManager();
