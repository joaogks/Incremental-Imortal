# Resumo do Estado do Projeto e Plano para a Fase 2

Fiz a varredura completa da arquitetura atual contra o `GAME_DESIGN.md`. A Fase 1 (Spermatozoa) já está perfeitamente jogável e funcional com seus upgrades nativos. 

O foco deste plano de implementação é atacar a **Fase 2 (Gravidez)** incorporando todas as suas mecânicas exclusivas e as alterações cruciais de design inseridas recentemente.

---

## Proposed Changes: Fase 2 - Gravidez, Menu de Abas e Combos

Abaixo o plano destrinchado do que precisaremos alterar:

### 1. `GAME_DESIGN.md`
**[CONCLUÍDO]** O Documento de Design já foi modificado com sucesso para injetar a mecânica de Abas na esquerda e a explicação do "Sistema de Combos", garantindo o tracking oficial da ideia. Lembrei também do Testamento (**Memória Celular**) garantindo que a base das "Habilidades Ativas" não desative ao pular de fase para fase.

### 2. O Novo Painel Esquerdo: Menu em Abas (`UIManager.js`)
- Alterar a função de desenho do painel lateral esquerdo que hoje suporta a lista de Upgrades fixos para ter um **"TabBar"** no cabeçalho.
- As Abas serão dinâmicas:
  - **Upgrades:** Aba fixa e padrão.
  - **Combos:** Só aparecerá (se torna visível) se o usuário estiver pelo menos na Fase 2.
  - **Figurinhas:** Continuará oculta até chegarmos fisicamente na implementação da Fase 4.
- Adicionar no `InputHandler.js` a rastreabilidade fluída de clicar para alternar o "estado visual da aba atual".

### 3. Matemática e Lógica de "Combos" (`GameState.js` / JSON)
- Vamos precisar plugar dentro do `balance.json` uma nova chave paralela `"combos"` para definir as regras.
- Identificar no core toda vez que você atinge **Nível 10** em um upgrade primário (na engine isso servirá como *destrave/flag* para injetar o botão do Combo recém-nascido na Aba do UIManager).
- Implementar a nova variável Matemática de PPS. Comprar um combo significa dizer à `MathEngine.js`: *"A partir de agora, calcule a força da Mitocôndria (Gerador) multiplicando-a com base no Nível atual do Flagelo (Influenciador)."*

### 4. Desenho e Localização das Habilidades Ativas (`UIManager.js`)
- Habilidades como *"Chute na Barriga"* e o futuro *"Energia do Açúcar"* serão desacopladas da lista da esquerda.
- Passaremos a renderizar uma espécie de **"Action Bar"** (Barra de Ações) flutuante, que ficará fisicamente posicionada e alinhada ao Meio Inferior da Tela (Perto ou um pouco abaixo do texto gigante `"Clique!"`).
- Terão aspecto visual de Magias (ícones redondos/quadrados bem visiveis), equipados com uma máscara escura (*cool-down overlay*) rotativa ou deslizante que trava o botão e bloqueia cliques do mouse enquanto descansa.

---

## Open Questions

- Como deseja gerenciar visualmente a "aba de Upgrades" na esquerda quando passarmos a ter *dezenas* de componentes no futuro (Fase 5~7). Você gostaria de implementar mecânicas de *Scroll* com a rodinha do Mouse ou manter apenas uma lista estática comprimida?

## Verification Plan

1. Vou alterar os arquivos e adicionar um Combo de Teste no balance (Para simular você comprando e upando os itens até NV 10).
2. Entrar na Fase 2. Ver o sumiço do título "Upgrades" convencional dando espaço às guias bonitas "Upgrades | Combos".
3. Validar se uma habilidade ativa (*Chute na Barriga*) renderiza bonitinho logo perto do "Clique!", solta a explosão biológica no cofre e tranca o clique na recarga preta.
4. Testar a matemática do combo, verificando se upar um passivo aleatório começa a subir exorbitantemente o PPS de outro por efeito rebote.
