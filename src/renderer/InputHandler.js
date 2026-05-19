// InputHandler.js — Detecção de Cliques no Canvas via Hitboxes
// Supports: click hitboxes, hover detection, drag-to-pan, custom cursors

import { getSprite } from './AssetLoader.js';

const hitboxes = [];
let canvasRef = null;

// --- Mouse State ---
let mouseX = 0, mouseY = 0;
let mouseDown = false;
let dragging = false;
let dragStartX = 0, dragStartY = 0;

// --- Slider drag state ---
let activeSlider = null; // hitbox being dragged (for fluid sliders)

// --- Cursor State ---
// 'default' | 'click' | 'upgrade' | 'drag' | 'skilltree_node'
let cursorState = 'default';
let cursorSpriteActive = 'CURSOR_POINTER';

export let cursorScale = 0.6;
export function setCursorScale(val) {
    cursorScale = Math.max(0.3, Math.min(1.0, val));
    updateHardwareCursor();
}

// --- Hover State (for tooltips) ---
let hoveredHitboxId = null;

// --- Drag/Pan offset for skill tree ---
export let panOffsetX = 0;
export let panOffsetY = 0;
let panEnabled = false;

export function setPanEnabled(enabled) {
    panEnabled = enabled;
    if (!enabled) {
        dragging = false;
    }
}

export function resetPan() {
    panOffsetX = 0;
    panOffsetY = 0;
}

export function getMousePos() {
    return { x: mouseX, y: mouseY };
}

export function getHoveredId() {
    return hoveredHitboxId;
}

export function isDragging() {
    return dragging;
}

// --- Hybrid Cursor States ---
let hardwareCursorUrl = 'none';
let isEdge = false;

function updateHardwareCursor() {
    const img = getSprite(cursorSpriteActive);
    if (!img || img.width === 0) return;

    const w = Math.max(1, img.width * cursorScale);
    const h = Math.max(1, img.height * cursorScale);

    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const ctx = offscreen.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, w, h);

    hardwareCursorUrl = `url(${offscreen.toDataURL('image/png')}) 0 0, auto`;
    applyCursorStyle();
}

export function applyCursorStyle() {
    if (!canvasRef) return;
    if (isEdge) {
        canvasRef.style.cursor = 'none';
        document.body.style.cursor = 'none';
        document.documentElement.style.cursor = 'none';
    } else {
        canvasRef.style.cursor = hardwareCursorUrl;
        document.body.style.cursor = hardwareCursorUrl;
        document.documentElement.style.cursor = hardwareCursorUrl;
    }
}

function setCursorFromSprite(spriteId) {
    cursorSpriteActive = spriteId;
    updateHardwareCursor();
}

export function drawCustomCursor(ctx) {
    if (!isEdge) return; // Se não for tela limite, Hardware (CSS) cuidará perfeitamente.

    const img = getSprite(cursorSpriteActive);
    if (!img || img.width === 0) return;
    
    const w = img.width * cursorScale;
    const h = img.height * cursorScale;
    ctx.drawImage(img, mouseX, mouseY, w, h);
}

export function setCursor(state) {
    if (cursorState === state) return;
    cursorState = state;
    switch (state) {
        case 'click':
            setCursorFromSprite('CURSOR_CLICK');
            break;
        case 'upgrade':
            setCursorFromSprite('CURSOR_UPGRADE');
            break;
        case 'drag':
            setCursorFromSprite('CURSOR_DRAG');
            break;
        case 'skilltree_node':
            setCursorFromSprite('CURSOR_CLICK');
            break;
        default:
            setCursorFromSprite('CURSOR_POINTER');
            break;
    }
}

// --- Wheel Scroll State ---
let wheelDeltaY = 0;

export function consumeScrollDelta() {
    const val = wheelDeltaY;
    wheelDeltaY = 0;
    return val;
}

export function initInput(canvas) {
    canvasRef = canvas;

    document.addEventListener('contextmenu', e => e.preventDefault());

    // Apply default cursor
    setCursor('default');

    canvas.addEventListener('wheel', (e) => {
        // e.deltaY represent the scroll amount
        wheelDeltaY += e.deltaY;
    }, { passive: true });

    canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;
        mouseDown = true;

        if (panEnabled) {
            dragStartX = mouseX;
            dragStartY = mouseY;
            dragging = false;
        }

        // Process hitbox clicks (only if not currently dragging)
        if (!dragging) {
            for (let i = hitboxes.length - 1; i >= 0; i--) {
                const hb = hitboxes[i];
                if (!hb.active) continue;
                if (mouseX >= hb.x && mouseX <= hb.x + hb.w && mouseY >= hb.y && mouseY <= hb.y + hb.h) {
                    if (hb.onPress) {
                        hb.onPress(hb, mouseX, mouseY);
                        hb.pressed = true;
                        setTimeout(() => { hb.pressed = false; }, 120);

                        // If it's a slider, track for drag
                        if (hb.id.startsWith('slider_')) {
                            activeSlider = hb;
                        }
                        break;
                    }
                }
            }
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;

        // --- Hybrid Cursor Boundary Check ---
        // Se a extremidade inferior/direita da imagem do cursor ultrapassar o 
        // Canvas, o Chrome dropa ela. Então trocamos transparentemente pro Canvas.
        const img = getSprite(cursorSpriteActive);
        const w = img ? img.width * cursorScale : 32;
        const h = img ? img.height * cursorScale : 32;
        let newIsEdge = (mouseX + w >= rect.width - 2) || (mouseY + h >= rect.height - 2);
        if (newIsEdge !== isEdge) {
            isEdge = newIsEdge;
            applyCursorStyle();
        }

        // Fluid slider drag — fire callback continuously while held
        if (mouseDown && activeSlider && activeSlider.onPress) {
            activeSlider.onPress(activeSlider, mouseX, mouseY);
            return; // skip other processing during slider drag
        }

        // Drag-to-pan
        if (mouseDown && panEnabled) {
            const dx = mouseX - dragStartX;
            const dy = mouseY - dragStartY;
            if (!dragging && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                dragging = true;
            }
            if (dragging) {
                panOffsetX += dx;
                panOffsetY += dy;
                dragStartX = mouseX;
                dragStartY = mouseY;
                setCursor('drag');
                return;
            }
        }

        // Hover detection
        let foundHover = null;
        let foundCursor = 'default';

        for (let i = hitboxes.length - 1; i >= 0; i--) {
            const hb = hitboxes[i];
            if (!hb.active) continue;
            if (mouseX >= hb.x && mouseX <= hb.x + hb.w && mouseY >= hb.y && mouseY <= hb.y + hb.h) {
                foundHover = hb.id;
                if (hb.onPress) {
                    if (hb.id === 'settings_backdrop') {
                        foundCursor = 'default';
                    } else if (hb.id.startsWith('upg_')) {
                        foundCursor = 'upgrade';
                    } else if (hb.id.startsWith('skilltree_') && hb.id !== 'skilltree_adulta_hover') {
                        foundCursor = 'skilltree_node';
                    } else if (hb.id === 'avatar_click') {
                        foundCursor = 'click';
                    } else {
                        foundCursor = 'click'; // including sliders and combo cards
                    }
                }
                break; // found topmost hitbox
            }
        }

        hoveredHitboxId = foundHover;
        if (!mouseDown) {
            setCursor(foundCursor);
        }
    });

    canvas.addEventListener('mouseup', () => {
        activeSlider = null; // Stop slider drag
        if (dragging) {
            dragging = false;
            setCursor('default');
        }
        mouseDown = false;
    });

    canvas.addEventListener('mouseleave', () => {
        mouseDown = false;
        dragging = false;
        activeSlider = null;
        hoveredHitboxId = null;
        setCursor('default');
    });
}

export function registerHitbox(id, x, y, w, h, onPress) {
    let hitbox;
    const idx = hitboxes.findIndex(hb => hb.id === id);
    if (idx !== -1) {
        hitbox = hitboxes.splice(idx, 1)[0]; // Remove and put at end (z-order)
        hitbox.x = x; hitbox.y = y; hitbox.w = w; hitbox.h = h;
        if (onPress !== undefined && onPress !== null) hitbox.onPress = onPress;
        hitbox.active = true;
    } else {
        hitbox = { id, x, y, w, h, onPress, active: true, pressed: false };
    }
    hitboxes.push(hitbox);
    return hitbox;
}

export function updateHitbox(id, x, y, w, h) {
    const hb = hitboxes.find(h => h.id === id);
    if (hb) { hb.x = x; hb.y = y; hb.w = w; hb.h = h; }
}

export function clearHitboxes() { hitboxes.length = 0; }

export function getHitbox(id) {
    return hitboxes.find(hb => hb.id === id) || null;
}

export function isPressed(id) {
    const hb = getHitbox(id);
    return hb ? hb.pressed : false;
}
