// Slice9Parser.js — Funções de Desenho 9-Slice e Estáticos
// O carregamento agora é feito pelo AssetLoader. Este módulo é puramente de render.

import { getUITexture, getRawTexture, getTintedUITexture } from './AssetLoader.js';

const prebaked9SliceCache = new Map();

/**
 * Desenha painel 9-Slice usando chave do assets_map.json (com render targets em cache)
 */
export function draw9Slice(ctx, uiConfigKey, destX, destY, destW, destH, colorHex = null) {
    if (destW <= 0 || destH <= 0) return;

    // A chave inclui o tamanho exato e cor para reusar o layout final colado
    const cacheKey = `${uiConfigKey}_${destW}_${destH}_${colorHex || 'default'}`;
    
    if (prebaked9SliceCache.has(cacheKey)) {
        ctx.drawImage(prebaked9SliceCache.get(cacheKey), destX, destY);
        return;
    }

    // Gerar o Target Offscreen
    const tex = colorHex ? getTintedUITexture(uiConfigKey, colorHex) : getUITexture(uiConfigKey);
    if (!tex || !tex.atlas) return;

    const offscreen = document.createElement('canvas');
    offscreen.width = destW;
    offscreen.height = destH;
    const octx = offscreen.getContext('2d');

    const atlas = tex.atlas;
    const edge = tex.edge || 6;
    const mw = tex.w - (edge * 2);
    const mh = tex.h - (edge * 2);
    const dmw = destW - (edge * 2);
    const dmh = destH - (edge * 2);
    
    if (dmw <= 0 || dmh <= 0) return;

    const sx = tex.x, sy = tex.y;

    // 4 Cantos fixos
    octx.drawImage(atlas, sx, sy, edge, edge, 0, 0, edge, edge);
    octx.drawImage(atlas, sx + tex.w - edge, sy, edge, edge, destW - edge, 0, edge, edge);
    octx.drawImage(atlas, sx, sy + tex.h - edge, edge, edge, 0, destH - edge, edge, edge);
    octx.drawImage(atlas, sx + tex.w - edge, sy + tex.h - edge, edge, edge, destW - edge, destH - edge, edge, edge);

    // 4 Bordas esticadas
    octx.drawImage(atlas, sx + edge, sy, mw, edge, edge, 0, dmw, edge);
    octx.drawImage(atlas, sx + edge, sy + tex.h - edge, mw, edge, edge, destH - edge, dmw, edge);
    octx.drawImage(atlas, sx, sy + edge, edge, mh, 0, edge, edge, dmh);
    octx.drawImage(atlas, sx + tex.w - edge, sy + edge, edge, mh, destW - edge, edge, edge, dmh);

    // Centro expandido
    octx.drawImage(atlas, sx + edge, sy + edge, mw, mh, edge, edge, dmw, dmh);

    prebaked9SliceCache.set(cacheKey, offscreen);
    // Desenhar a final cacheada no contexto do jogo
    ctx.drawImage(offscreen, destX, destY);
}

/**
 * Desenha textura bruta do spritesheet (sem 9-slice)
 */
export function drawUIStatic(ctx, textureName, destX, destY, destW, destH) {
    const src = getRawTexture(textureName);
    if (!src || !src.atlas) return;
    const atlas = src.atlas;
    ctx.drawImage(atlas, src.x, src.y, src.w, src.h, destX, destY, destW || src.w, destH || src.h);
}

/**
 * Desenha barra horizontal 3-partes (left cap + middle stretch + right cap)
 */
export function drawBar(ctx, leftKey, midKey, rightKey, destX, destY, destW, destH) {
    if (destW <= 0 || destH <= 0) return;
    
    let fillColor = '#e2e8f0';
    let borderColor = '#000000';
    let isBg = false;

    if (leftKey.includes('BAR_BG')) {
        fillColor = '#1e293b'; 
        borderColor = '#0f172a';
        isBg = true;
    } else if (leftKey.includes('BAR_GREEN')) {
        fillColor = '#22c55e';
        borderColor = '#14532d';
    } else if (leftKey.includes('BAR_BLUE')) {
        fillColor = '#3b82f6';
        borderColor = '#1e3a8a';
    } else if (leftKey.includes('BAR_RED')) {
        fillColor = '#ef4444';
        borderColor = '#7f1d1d';
    } else if (leftKey.includes('BAR_YELLOW')) {
        fillColor = '#eab308';
        borderColor = '#713f12';
    }

    const radius = destH / 2;
    
    ctx.beginPath();
    ctx.roundRect(destX, destY, destW, destH, radius);
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Adiciona um brilho sutil em cima para dar impressão de barra "puxada/3D" de ponta a ponta
    if (!isBg && destW > radius * 2) {
        ctx.beginPath();
        // Evitamos falha de roundRect usando um raio menor interno
        const innerRadius = Math.max(0, radius - 2);
        ctx.roundRect(destX + 2, destY + 2, Math.max(0, destW - 4), Math.max(0, destH / 2 - 2), innerRadius);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fill();
    }
}
