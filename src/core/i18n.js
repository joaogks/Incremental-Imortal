import { getState } from './GameState.js';
import { pt_br } from './locales/pt_br.js';

// Pool de idiomas suportados no projeto
const dictionaries = {
    pt_br
};

/**
 * Traduz uma chave para o idioma atual configurado estritamente no GameState (Zustand).
 * 
 * @param {string} key A chave do dicionário (ex: 'PHASE_1')
 * @returns {string} O texto traduzido ou a chave literal + log de aviso (se faltando).
 */
export function t(key) {
    const currentLang = getState().idioma || 'pt_br';
    const dict = dictionaries[currentLang];
    
    if (dict && dict[key] !== undefined) {
        return dict[key];
    }

    // Se o idioma requisitado existir, mas faltar a tradução nativa daquele id, mostramos console warn no electron.
    console.warn(`[i18n Warning] Chave de tradução ausente/inexistente para [${currentLang}]: ${key}`);
    
    // Tratamento de segurança: retorna a chave na GUI para não bugar o desenho do menu e evidenciar o erro p/ equipe.
    return key; 
}
