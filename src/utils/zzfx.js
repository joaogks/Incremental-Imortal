// ZzFX - Zuper Zmall Zound Zynth v1.19
// MIT License - Copyright 2019 Frank Force
// https://github.com/KilledByAPixel/ZzFX
//
// Adaptado para uso modular no projeto "O Ciclo da Eternidade"
// Gera sons procedurais a partir de vetores numéricos sem necessidade de arquivos de áudio.

const zzfxR = 44100; // Sample rate
let zzfxV = 0.3;     // Volume global do ZzFX
let zzfxX;           // AudioContext (criado sob demanda)

/**
 * Garante que o AudioContext existe (precisa de interação do usuário no browser)
 */
function ensureContext() {
    if (!zzfxX) {
        zzfxX = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (zzfxX.state === 'suspended') {
        zzfxX.resume();
    }
    return zzfxX;
}

/**
 * Toca um som procedural ZzFX.
 * @param  {...number} params - Parâmetros do som ZzFX
 * @returns {AudioBufferSourceNode} O nó de áudio criado
 */
export function zzfx(...params) {
    return zzfxP(zzfxG(...params));
}

/**
 * Toca um buffer de amostras já gerado.
 * @param  {...Float32Array} samples - Arrays de amostras de áudio
 * @returns {AudioBufferSourceNode}
 */
export function zzfxP(...samples) {
    const ctx = ensureContext();
    const buffer = ctx.createBuffer(samples.length, samples[0].length, zzfxR);
    const source = ctx.createBufferSource();
    samples.forEach((d, i) => buffer.getChannelData(i).set(d));
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start();
    return source;
}

/**
 * Define o volume global do ZzFX (0.0 a 1.0)
 */
export function zzfxSetVolume(v) {
    zzfxV = Math.max(0, Math.min(1, v));
}

/**
 * Retorna o AudioContext do ZzFX para roteamento externo.
 */
export function zzfxGetContext() {
    return ensureContext();
}

/**
 * Gera amostras de áudio PCM a partir de parâmetros numéricos.
 *
 * Parâmetros (na ordem do vetor):
 *  0: volume         - Volume base (1.0 = normal)
 *  1: randomness     - Aleatoriedade de frequência (0.05 = sutil)
 *  2: frequency      - Frequência base em Hz (220 = Lá3)
 *  3: attack         - Tempo de ataque em segundos
 *  4: sustain        - Tempo de sustentação em segundos
 *  5: release        - Tempo de liberação em segundos
 *  6: shape          - Forma de onda (0=sin, 1=tri, 2=saw, 3=tan, 4=noise)
 *  7: shapeCurve     - Curvatura da forma de onda
 *  8: slide          - Deslize de frequência
 *  9: deltaSlide     - Aceleração do deslize
 * 10: pitchJump      - Salto de pitch (em Hz)
 * 11: pitchJumpTime  - Quando o salto ocorre (em segundos)
 * 12: repeatTime     - Tempo de repetição (em segundos)
 * 13: noise          - Quantidade de ruído
 * 14: modulation     - Modulação de frequência
 * 15: bitCrush       - Efeito bitcrush
 * 16: delay          - Delay/eco
 * 17: sustainVolume  - Volume do sustain (0-1)
 * 18: decay          - Tempo de decaimento
 * 19: tremolo        - Intensidade do tremolo
 *
 * @returns {Float32Array} Buffer de amostras PCM
 */
export function zzfxG(
    volume = 1, randomness = 0.05, frequency = 220, attack = 0, sustain = 0,
    release = 0.1, shape = 0, shapeCurve = 1, slide = 0, deltaSlide = 0,
    pitchJump = 0, pitchJumpTime = 0, repeatTime = 0, noise = 0, modulation = 0,
    bitCrush = 0, delay = 0, sustainVolume = 1, decay = 0, tremolo = 0
) {
    const PI2 = Math.PI * 2;
    const sign = v => v < 0 ? -1 : 1;

    let startSlide = slide *= 500 * PI2 / zzfxR / zzfxR;
    let startFrequency = frequency *= (1 + randomness * 2 * Math.random() - randomness) * PI2 / zzfxR;
    let b = [], t = 0, tm = 0, i = 0, j = 1, r = 0, c = 0, s = 0, f;

    attack  = attack  * zzfxR + 9;
    decay   = decay   * zzfxR;
    sustain = sustain * zzfxR;
    release = release * zzfxR + 9;
    delay   = delay   * zzfxR;
    deltaSlide *= 500 * PI2 / zzfxR ** 3;
    pitchJump  *= PI2 / zzfxR;
    pitchJumpTime *= zzfxR;
    repeatTime = repeatTime * zzfxR | 0;

    const length = attack + decay + sustain + release + delay | 0;
    const vol = volume * zzfxV;

    for (; i < length; b[i++] = s * vol) {
        if (!(++c % (bitCrush * 100 | 0))) {
            // Forma de onda
            s = shape ? shape > 1 ? shape > 2 ? shape > 3 ?
                Math.sin((t % PI2) ** 3) :                             // 4: noise-ish
                Math.max(Math.min(Math.tan(t), 1), -1) :               // 3: tan
                1 - (2 * t / PI2 % 2 + 2) % 2 :                       // 2: saw
                1 - 4 * Math.abs(Math.round(t / PI2) - t / PI2) :      // 1: triangle
                Math.sin(t);                                            // 0: sine

            // Envelope ADSR + tremolo + shapeCurve
            s = (repeatTime ?
                    1 - tremolo + tremolo * Math.sin(PI2 * i / repeatTime) : 1) *
                sign(s) * (Math.abs(s) ** shapeCurve) *
                (i < attack ? i / attack :
                 i < attack + decay ? 1 - ((i - attack) / decay) * (1 - sustainVolume) :
                 i < attack + decay + sustain ? sustainVolume :
                 i < length - delay ? (length - i - delay) / release * sustainVolume : 0);

            // Delay/Eco
            s = delay ? s / 2 + (delay > i ? 0 :
                (i < length - delay ? 1 : (length - i) / delay) *
                b[i - delay | 0] / 2) : s;
        }

        // Frequência com slide, modulação e ruído
        f = (frequency += slide += deltaSlide) *
            Math.cos(modulation * tm++);
        t += f - f * noise * (2 * Math.random() - 1);

        // Salto de pitch
        if (j && ++j > pitchJumpTime) {
            frequency += pitchJump;
            startFrequency += pitchJump;
            j = 0;
        }

        // Repetição
        if (repeatTime && !(++r % repeatTime)) {
            frequency = startFrequency;
            slide = startSlide;
            j = j || 1;
        }
    }

    return new Float32Array(b);
}
