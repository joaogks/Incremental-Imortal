// AssetLoader.js — Carregador Dinâmico de Assets via JSON
// Carrega assets_map.json, balance.json, sprites, spritesheet XML

const ASSETS_BASE = './';

let assetsMap = null;
let balanceData = null;
const spriteImages = new Map();
const uiTextures = new Map();
const grayscaleCache = new Map();
const tintedTextureCache = new Map();

export async function loadAll() {
    // 1. assets_map.json
    const mapRes = await fetch(ASSETS_BASE + 'assets_map.json');
    assetsMap = await mapRes.json();

    // 2. balance.json
    const balRes = await fetch(ASSETS_BASE + 'balance.json');
    balanceData = await balRes.json();

    // 3. Carregar sprites e arrays de avatares dinâmicos
    const promises = [];
    if (assetsMap.sprites) {
        for (const [id, relPath] of Object.entries(assetsMap.sprites)) {
            promises.push(loadImage(id, ASSETS_BASE + relPath));
        }
    }
    
    if (assetsMap.avatars) {
        for (const [faseId, config] of Object.entries(assetsMap.avatars)) {
            if (Array.isArray(config)) {
                // Simple array format (e.g. phase 1)
                config.forEach((relPath, idx) => {
                    const id = `AVATAR_F${faseId}_${idx}`;
                    promises.push(loadImage(id, ASSETS_BASE + relPath));
                });
            } else if (config.tierBased && config.tiers) {
                // Tier-based format (e.g. phase 2 with Crescer levels)
                config.tiers.forEach((tier, tierIdx) => {
                    tier.images.forEach((relPath, imgIdx) => {
                        const id = `AVATAR_F${faseId}_T${tierIdx}_${imgIdx}`;
                        promises.push(loadImage(id, ASSETS_BASE + relPath));
                    });
                });
            }
        }
    }
    await Promise.all(promises);

    // 4. Carregar múltiplos spritesheets
    if (assetsMap.spritesheets) {
        for (const sheet of assetsMap.spritesheets) {
            const xmlRes = await fetch(ASSETS_BASE + sheet.xml);
            const xmlText = await xmlRes.text();
            const atlasImg = await loadAtlas(ASSETS_BASE + sheet.image);
            parseXML(xmlText, atlasImg);
        }
    } else if (assetsMap.spritesheet) {
        // Fallback antigo
        const xmlRes = await fetch(ASSETS_BASE + assetsMap.spritesheet.xml);
        const xmlText = await xmlRes.text();
        const atlasImg = await loadAtlas(ASSETS_BASE + assetsMap.spritesheet.image);
        parseXML(xmlText, atlasImg);
    }

    console.log(`[AssetLoader] ${spriteImages.size} sprites, ${uiTextures.size} texturas UI carregadas.`);
}

function loadImage(id, src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { spriteImages.set(id, img); resolve(); };
        img.onerror = () => { console.warn(`[Asset] Falha: ${id} → ${src}`); resolve(); };
        img.src = src;
    });
}

function loadAtlas(src) {
    return new Promise((resolve) => {
        const atlas = new Image();
        atlas.onload = () => resolve(atlas);
        atlas.onerror = () => { console.error(`[Asset] Atlas falhou: ${src}`); resolve(null); };
        atlas.src = src;
    });
}

function parseXML(xmlText, atlasImg) {
    if (!atlasImg) return;
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    for (const node of doc.getElementsByTagName('SubTexture')) {
        uiTextures.set(node.getAttribute('name'), {
            atlas: atlasImg,
            x: parseInt(node.getAttribute('x') || 0),
            y: parseInt(node.getAttribute('y') || 0),
            w: parseInt(node.getAttribute('width') || 0),
            h: parseInt(node.getAttribute('height') || 0)
        });
    }
}

// === API Pública ===

export function getSprite(id) { return spriteImages.get(id) || null; }

export function getGrayscaleSprite(id) {
    if (grayscaleCache.has(id)) return grayscaleCache.get(id);
    
    const original = getSprite(id);
    if (!original) return null;
    
    const canvas = document.createElement('canvas');
    canvas.width = original.width;
    canvas.height = original.height;
    
    const ctx = canvas.getContext('2d');
    ctx.filter = 'grayscale(100%)';
    ctx.drawImage(original, 0, 0);
    
    grayscaleCache.set(id, canvas);
    return canvas;
}

export function getTintedSprite(id, colorHex) {
    const cacheKey = `${id}_${colorHex}`;
    if (tintedTextureCache.has(cacheKey)) return tintedTextureCache.get(cacheKey);

    const original = getSprite(id);
    if (!original) return null;

    const canvas = document.createElement('canvas');
    canvas.width = original.width;
    canvas.height = original.height;
    const ctx = canvas.getContext('2d');

    // 1. Desenha imagem base
    ctx.drawImage(original, 0, 0);

    // 2. Aplica filtro multiply
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, original.width, original.height);

    // 3. Aplica mascara
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(original, 0, 0);

    tintedTextureCache.set(cacheKey, canvas);
    return canvas;
}

export function getUITexture(configKey) {
    if (!assetsMap || !assetsMap.ui[configKey]) return null;
    const cfg = assetsMap.ui[configKey];
    const texName = typeof cfg === 'string' ? cfg : cfg.texture;
    const rect = uiTextures.get(texName);
    if (!rect) return null;
    return { ...rect, edge: cfg.edge || 0 };
}

export function getTintedUITexture(configKey, colorHex) {
    const cacheKey = `${configKey}_${colorHex}`;
    if (tintedTextureCache.has(cacheKey)) return tintedTextureCache.get(cacheKey);

    const tex = getUITexture(configKey);
    if (!tex || !tex.atlas) return null;

    const canvas = document.createElement('canvas');
    canvas.width = tex.w;
    canvas.height = tex.h;
    const ctx = canvas.getContext('2d');

    // 1. Desenha recorte limpo do sprite local (com texturas, bordas, etc)
    ctx.drawImage(tex.atlas, tex.x, tex.y, tex.w, tex.h, 0, 0, tex.w, tex.h);

    // 2. Aplica filtro blend 'multiply' para mesclar a cor sem chapar a pixel art
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, tex.w, tex.h);

    // 3. Aplica a mascara exata novamente pra apagar restos de cor nas areas transparentes e preservar o alpha original da borda
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(tex.atlas, tex.x, tex.y, tex.w, tex.h, 0, 0, tex.w, tex.h);

    const newTex = {
        atlas: canvas,
        x: 0,
        y: 0,
        w: tex.w,
        h: tex.h,
        edge: tex.edge
    };

    tintedTextureCache.set(cacheKey, newTex);
    return newTex;
}

// Retorna rect bruto da textura pelo nome no XML
export function getRawTexture(textureName) {
    return uiTextures.get(textureName) || null;
}

export function getBalance() { return balanceData; }

export function getAssetsMap() { return assetsMap; }
