# Game Design Document (GDD)

## Nome do Jogo: O Ciclo da Eternidade (The Cycle of Eternity)

## Gênero: Incremental / Idle Game

## Estilo Visual: thick black vector outlines and flat colors

---

### 1. Resumo do Jogo

_(Este documento será expandido conforme as ideias forem discutidas)_

### 2. Core Loop (Ciclo Principal)

- **Mecânica Básica:** O jogo segue um estilo incremental tradicional (como _Cookie Clicker_). O jogador inicia interagindo ativamente (cliques constantes e diretos na tela) para gerar os primeiros recursos.
- **Evolução:** Conforme o jogo avança, esse processo direto de clique servirá de base para a liberação de ferramentas e estruturas que introduzirão a automação da coleta de recursos.

### 3. As Fases da Vida (Progressão)

A progressão do jogo é dividida em etapas cronológicas da evolução humana.

#### Fase 1: O Espermatozoide

- **Recurso Principal:** **Pontos Genéticos**.
- **Como obter:** Através dos cliques do jogador (e posteriores automações).
- **Mecânica de Upgrades:** Ação baseada em uma árvore de upgrades tradicional. O jogador gasta os Pontos Genéticos para comprar melhorias biológicas temáticas que aceleram a coleta de pontos. Exemplos:
  - _Ativos:_ "Cauda mais Rápida" (aumenta o ganho de pontos por clique).
  - _Passivos:_ "Mitocôndrias" (gera Pontos Genéticos automaticamente por segundo, sem necessidade de clique).
- **Objetivo da Fase:** Acumular uma quantia arbitrária e pré-definida de Pontos Genéticos ("A Grande Fecundação"). Ao atingir essa meta e vencer o minigame do óvulo, o jogo realiza o **Prestige** (na primeira vez) — o jogador renascerá como espermatozoide com novas fases desbloqueadas. Nas vezes subsequentes, o minigame simplesmente avança a fase normalmente.

#### Regra Geral de Transição de Etapas (O Prestige Progressivo)

**Diferente de Idles lineares contínuos**, a progressão para as próximas grandes etapas da vida é engatilhada ativamente como um Prestige.

**O gatilho do Prestige acontece através dos Minigames de transição** em fases-chave específicas. Na **primeira vez** que o jogador vence o minigame de uma fase de prestige, o jogo efetuará o Prestige completo: o jogador retornará do ZERO como Espermatozoide, perdendo os pontos genéticos, mas ostentando o desbloqueio universal de um novo bloco de Abas (Fases da Vida) para a sua próxima jornada. Nas vezes seguintes (runs posteriores), vencer o mesmo minigame apenas avança a fase normalmente sem resetar o progresso.

**Os Marcos de Prestige são:**

- **Fim da fase do Espermatozoide:** Realizar o Prestige aqui libera o bloco de desenvolvimento inicial (Gravidez, Bebê, Criança e Adolescente).

- **Fim da fase do Adolescente:** Realizar o Prestige aqui libera o bloco da vida adulta (Adulto e Idoso).

- **Fim da fase do Idoso:** Realizar o Prestige aqui libera o estágio cósmico e transcendental (Semente do Destino).

**Bônus de Varredura (Catch-up):** Para que refazer os blocos de fases antigas repetidamente não cause atrito chato, cada novo Marco de Prestige alcançado lança um Bônus Fixo permanente de +20% que é aplicado estritamente sobre todas as fases dos blocos anteriores à novidade.

**Exemplo:** Realizei o Prestige no fim da fase Adolescente e liberei as abas Adulto e Idoso. Imediatamente, as fases de todas as corridas anteriores (Espermatozoide, Gravidez, Bebê, Criança e Adolescente) ganham +20% de lucro acelerado, tornando a subida inicial até a vida adulta um piscar de olhos. Porém, as novas fases Adulto e Idoso operaram no tempo hostil e natural, sem os bônus, até que o próximo Prestige seja alcançado.

#### As Demais Fases do Ciclo de Vida

Após a Gravidez, o jogador passará cronologicamente pelas seguintes fases:

- **Fase 3:** Bebê
- **Fase 4:** Criança
- **Fase 5:** Adolescente
- **Fase 6:** Adulto
- **Fase 7:** Velhice (Idoso)

### 4. Sistema de Prestige (Renascimento por Fase)

- O Prestige não está restrito apensas ao final do jogo em si. Engatilhar os botões de fim de fase aciona a morte e o re-renascimento.
- A cada vez que você finaliza a fase atual pela primeira vez, o jogo gera e despeja sobre o jogador as universais moedas imperiais do Testamento chamadas **Pontos de Alma**.
- O jogo inteiro zera seus recursos base orgânicos, mas as moedas de Alma e os Bônus estruturais de +20% nas fases antigas são gravadas em chumbo eternamente, tornando cada 'ida e volta' um processo muito mais voraz.

### 5. Catálogo de Abas (Upgrades, Combos e Figurinhas)

A partir da Fase 2 (Gravidez), o painel esquerdo deixa de ser uma estática lista de "Upgrades" e evolui para um layout de **Abas de Navegação**. As abas ficam ocultas inicialmente e só surgem no menu quando a mecânica for de fato desbloqueada na cronologia:
- **Aba de Upgrades:** A aba nativa onde ocorrem as compras diretas de biologia e estruturas.
- **Aba de Combos (Sistema de Evolução Cruzada):** Desbloqueada secretamente sempre que o jogador atinge **10 níveis** (10x) acumulados em upgrades base específicos. Ao comprar um Combo ativado (cujo preço genético é excepcionalmente elevado), é forjada uma Sinergia Matemática entre dois componentes. A quantidade de níveis comprados em um upgrade específico influenciará estruturalmente o multiplicador e a geração de "Pontos por Segundo" (PPS) de um gerador automático. Assim, builds mais antigas e níveis inferiores mantêm uma base vital de crescimento para as engrenagens mais fortes do fim de jogo.
- **Aba de Figurinhas:** Aba de colecionáveis de vida que nascerá oculta e passará a constar no layout só a partir de sua liberação canônica na Fase 4 (Criança).

Abaixo listamos as funcionalidades divididas por fases.

#### Fase 1: Espermatozoide

- **Flagelo de Carbono:** Melhora a propulsão. (Aumenta de forma Estrita e Linear a quantidade de Pontos Por Clique - PPC. O valor do Flagelo funciona isoladamente da sua produção automática).
  > **Nota de Mecânica (PPS no Clique):** O ganho por clique no Espermatozoide provém exclusivamente do aumento Linear (Flagelo) e dos bônus de Crítico. Sinergias atrelando porcentagem do PPS total ao Clique serão desbloqueadas somente nas fases seguintes com o upgrade especial da série **"Crescer"**.
- **Mitocôndrias Turbo:** Aumenta a produção de energia interna. (Aumento _Aditivo_: Adiciona um valor de bônus fixo e plano ao seu PPS).
- **Sensores Químicos:** Ajuda a encontrar o caminho mais rápido. (Mecânica de Acerto Crítico Aleatório exclusivo para cliques manuais: o upgrade aumenta a porcentagem (%) de chance base de realizar um Crítico, assim como aumenta o grande multiplicador bruto gerado por esse clique).
- **Revestimento Hidrodinâmico:** Reduz a resistência do fluido. (Aumento _Multiplicativo_: Aplica uma porcentagem (%) global em cima de todo o seu PPS base, gerando muita sinergia estratégica com as Mitocôndrias).
- **Escalonamento Matemático de Custo:** Crescimento Exponencial Rígido (Padrão Idle). O preço de todas as quatro habilidades estruturais da Fase 1 (Mitocôndrias, Flagelo, etc) sobe a cada nível através de uma fórmula constante e progressiva (ex: `Custo_Atual * 1.15`). Garante o ciclo de balanceamento sem pular etapas com facilidade demasiada.
- **Feedback Visual (Game Feel):** A indicação do acúmulo de poder do personagem não passa despercebida. Visualmente os upgrades são refletidos por:
  1. Um contador numérico fixo na Interface (UI) que mostra claramente o nível quantitativo que você possui daquele upgrade.
  2. Implementação gráfica modular por _Layers_: A compra do upgrade projeta automaticamente uma camada extra (PNG) em cima do sprite inicial do espermatozoide. O retorno visual é percebido na hora, montando "pecinhas" biológicas e adornos dinamicamente no seu personagem à medida que ele é fortalecido.
- **Evento de Transição / Prestige (Boss Event):** Alcançar a meta de "A Grande Fecundação" não dá um "skip" imediato ao jogador. Na verdade, engatilha um evento especial na tela. O obstáculo derradeiro final (o Óvulo) e o jogador é desafiado num reflexo rápido e exigente de "Time Clicker" (ex: dar 30 cliques na tela em menos de 10 segundos para furar a membrana plástica do óvulo). Na **primeira vez** que o jogador vence este minigame, o Prestige é disparado: zera os recursos, desbloqueia as fases Gravidez→Adolescente e concede Pontos de Alma. Nas runs seguintes, vencer o minigame simplesmente avança para a Fase 2 sem prestige.
  > **Penalidade de Derrota (Minigame):** Caso o tempo estoure e o jogador falhe em penetrar o óvulo, **não há perda** ou punição de seus ganhos ou dinheiro. Ocorre apenas um simples _esgotamento_: o botão/instância do minigame resfria num Cooldown temporário (Ex: 15 segundos). Quando zerado, o jogador pode retomar a tentativa da prova de fogo sem estresse excessivo.

#### Fase 2: Gravidez

- **Divisão Celular Acelerada:** Aumenta a velocidade de crescimento. (Amplia o ganho passivo de PPS).
- **Cordão Umbilical Premium:** Maximiza a absorção de nutrientes da mãe. (Aumenta a força dos Pontos Por Clique).
- **Desenvolvimento Neural:** Engatilha uma nova mecânica, começando a gerar pontos secundários de "Consciência" em forma de bônus passivo. (Mecânica: A "Consciência" gerada atua como um _Multiplicador Global Passivo_. O jogador não "gasta" essa moeda, pelo contrário, o acúmulo desses pontos multiplica dinamicamente os ganhos de seus Pontos Genéticos gerando alto retorno).
- **Chute na Barriga:** Funciona como uma Habilidade Ativa (Active Skill). Sob acionamento manual do botão, gera uma explosão (_Burst_) gigante e instantânea de pontos genéticos para sua carteira. É limitado e balanceado pelo uso de um **Cooldown de Tempo Clássico**: o jogador dispara o chute, e automaticamente o botão se apaga entrando em uma contagem regressiva cravada em segundos que ditará o "cast" da próxima tentativa de chute (Recompensa gameplay contínua e ativa).
- **Crescer:** Upgrade especial e dividido em exatamente 3 blocos evolutivos (3 meses, 6 meses, 9 meses). (Mecânica de Sinergia: Como conversado, ele é a grande revolução que atrela a força do seu "Clique" a uma porcentagem direta do seu "PPS Total". **Nota de Transição:** Comprar o final "9 Meses" não encerra a fase por si só, é puramente o ganho do "Buff Supremo". O objetivo da Fase 2 continua sendo acumular uma meta astronômica estratosférica de Pontos Genéticos. O tier '9 meses' funciona no intuito de servir como a engrenagem matemática obrigatória que lhe dará forças numéricas para quebrar essa parede final rumo ao nascimento).
  > **Sinergia Colossal (Math Loop):** O jogo adota intencionalmente um sistema de progressão ilimitada ("Quebrar o jogo"). O bônus de Dano Crítico (gerado nos _Sensores Químicos_ da Fase 1) puxa essa imensa nova base de Clique e a multiplica livremente. Isso possibilita erupções absurdas de números quando um Crítico acerta no ápice do seu ciclo de produção (PPS), caracterizando a Gravidez como um campo de sinergias astronômicas.

**Combos (Sinergia Cruzada da Fase 2):**
- **Reflexo Neural (Desenvolvimento Neural + Chute na Barriga):** O "Chute" se retroalimenta com a mente. Toda vez que a habilidade ativa *Chute na Barriga* entra em cooldown, a geração da moeda "Consciência" trabalha dobrada (x2) nos próximos 15 segundos. Foca o jogador em usar as habilidades ativamente em vez de relaxar apenas no idle.
- **Hiperplasia Fetal (Divisão Celular Acelerada + Cordão Umbilical Premium):** Transforma interações curtas em energia de longo prazo. A cada 50 cliques manuais puros desferidos na tela engatilhando o Cordão, sua habilidade passiva "Divisão Celular" liga um *frenzy* temporário melhorando globalmente todo PPS base.
- **Espasmos Espaciais (Chute na Barriga + Crescer):** A grande sorte. O Chute deixa de estourar um teto fixo cego e engloba matematicamente os ganhos formidáveis da habilidade mãe "Crescer". Com a sinergia, todo uso do Chute possui 10% de chance roletada de ativar detonações equivalentes ao "Sinergia Colossal / Dano Crítico" puro, destruindo bilhares de placares geneticamente.
- **Homeostase Cognitiva (Desenvolvimento Neural + Divisão Celular Acelerada):** Um motor contínuo vital passivo 100% idle. Redireciona de maneira indolor *1%* físico do gigantesco "PPS" coletado livremente pela sua *Divisão Celular* como transferência de "Consciência", transformando o tempo da aba minimizada em engrenagem passiva multiplicadora irreal.
- **Nutrição Sanguínea Aguda (Cordão Umbilical Premium + Desenvolvimento Neural):** Foca diretamente _heavy-clickers_. Toda pancada direta do clique manual terá uma taxa obscura rara fixada em **0,5%** de causar mini-bursts silenciosos gerando blocos puros inteiros de pontos "Consciência". Recompensa interatividade.

#### Fase 3: Bebê

- **Choro Pulmonar:** Quanto mais alto o choro, mais atenção você recebe. (Aumenta a geração passiva - PPS).
- **Reflexo de Agarrar:** Melhora a eficiência do clique. (Aumenta diretamente a força orgânica de clique - PPC).
- **Papinha de Frutas:** Habilidade Ativa que gera um grande bônus instantâneo de pontos (_Burst_). Traz a mecânica revolucionária de possuir uma leve chance (**0,2%**) de gerar no jogador **UM Ponto de Alma (Moeda de Prestige / Renascimento)** diretamente na tentativa. (Mecânica Visual de Recompensa: Acertar esse "Drop Raro" ativa imediatamente a Catarse de "Jackpot Lendário"; o jogo emite uma notificação visual explosiva comemorativa via Interface e Áudio para que a conquista do Ponto de Alma jamais passe despercebida).
- **Ver TikTok:** Surge a miniatura de uma tela de celular nos layouts da fase reproduzindo um minúsculo sprite falso de vídeo. Ao finalizar cada vídeo na tela, provê uma remuneração de pontos. (Engenharia: Apesar do visual interativo na Interface, por baixo do capô age matematicamente sendo estritamente a mesma coisa de um duto PPS básico de gotejamento contínuo. A natureza fracionada dos 'vídeos lidos' é uma estética puramente narrativa "_Lore_" de como o ganho passivo se materializa ali).
- **Crescer:** Upgrade estrutural em 3 estágios (Nível 1: _Primeiras Palavras_, Nível 2: _Passos_, Nível 3: _Virar Criança_).

#### Fase 4: Criança

- **Curiosidade Infinita:** Cada "Por quê?" dispara sabedoria. (Gera pontos biológicos de conhecimento / PPS).
- **Aprender a Ler e Matemática:** Melhora absurda e permanente da eficiência técnica do clique puro (PPC).
- **Coleção de Figurinhas (Sistema de Conquistas de Encarnação):** Em vez de construir uma mecânica pesada de _gacha_ paralela, atua inteligentemente como o painel de **"Álbum de Conquistas"** e marcos da vida atual. Introduzida na Criança, fechar pequenos conjuntos de figurinhas gera bônus multiplicadores estrondosos que vão viajar e funcionar com você por todas as próximas etapas até o Prestige. Contudo, a regra dita que todo Álbum de Figurinhas **reseta** sumariamente toda vez que o jogador realiza o _Prestige_. Isso limpa a mesa e desafia o jogador a caçar os bônus novamente no proximo ciclo, aproveitando a velocidade da nova run.
- **Amigo Imaginário:** Contratação de um ajudante fantasma que clica automaticamente para você. (Mecânica "True Click": O amigo simula cliques completos e repletos de intenção. O toque dele transfere a mesma força base orgânica do seu clique e possui plenos poderes de estourar Multiplicadores de _Dano Crítico_. Adicionalmente, toda vez em que o jogador compra o aumento de Nível desta habilidade tática, ele aumenta a **Frequência e Rapidez (Cliques Por Segundo)** que a entidade desfere no plano do jogo).
- **Energia do Açúcar:** Habilidade Ativa super-poderosa. Inicia um estado temporário (_Boost_) que triplica absolutamente toda a sua produção (x3) por estritos 30 segundos de vigência. Também traz uma chance de drop ainda mais generosa (**0,4%**) de gerar UM Ponto de Alma / Prestige na hora de sua ativação.
- **Crescer:** Evolução baseada no mesmo formato mecânico das fases anteriores (3 estágios limitadores estruturais).

#### Fase 5: Adolescente

- **Post Viral:** Gera pontos massivos baseados diretamente no seu nível atual de "Crescer". (Atua no aumento do PPS interconectando mecânicas).
- **Energéticos:** Melhora dramática e frenética na eficiência e rentabilidade individual do clique (PPC).
- **Fones de Ouvido (Isolamento):** Essa habilidade lida ativamente com a mecânica intrusiva de _"Distrações"_. As distrações operam como pop-ups interativos e narrativos (ex: 'Mãe mandou arrumar o quarto'). Clicar na janela a tempo e fechar o estorvo rende um bônus gordo e isolado de Genéticos. Perder a chance não pune a pessoa financeiramente de forma alguma (sem perdas base), é apenas uma oportunidade não aproveitada. O nível dos _Fones_ ajuda o jogador a ignorarem ou gerenciarem essa ansiedade caótica.
- **Estudos Madrugada Adentro:** Habilidade Ativa profunda. Traz um bônus numérico bruto colossal como recompensa. Mantendo a progressão estabelecida, fornece **0,6%** de chance de gerar UM Ponto de Alma (Moeda de Prestige).
- **Crescer:** Ascensão contínua por estágios de evolução física/mental (3 níveis).
- **Evento de Transição / Prestige (Prova de Maturidade):** Semelhante à Grande Fecundação da Fase 1, ao atingir a meta de pontos o jogador enfrenta um minigame de "Exame Final" (Time Clicker com dificuldade aumentada). Na **primeira vez** que o jogador vence este minigame, o Prestige é disparado: zera os recursos, desbloqueia as fases Adulto e Idoso e concede Pontos de Alma. Nas runs seguintes, vencer o minigame simplesmente avança para a Fase 6 sem prestige.
  > **Penalidade de Derrota:** Idêntica à Fase 1 — cooldown temporário sem punição financeira.

#### Fase 6: Adulto

- **Cafeína Sistêmica:** Fortalece os ligamentos finais da rentabilidade estressante do clique (PPC Supremo).
- **Networking:** Terceirização e Automação (NPCs ativos). Usa a força de contato com outras pessoas que trabalham automaticamente para gerar pontos orgânicos em seu lugar.
- **Investimentos Passivos:** Quebra as leis do ganho bruto para atuar no mercado de Wall Street da vida real. (Mecânica de Juros Compostos: Uma porcentagem calculada em cima de seus "pontos TOTAIS" no banco começa a gerar dividendos eternamente... 📈📊. Contudo, para preservar a jogabilidade e impedir inflação destrutiva em poucas horas, é regido por um _Teto Lógico Rigoroso (Cap)_ limitador que estanca o teto máximo da operação com base em restrições do seu próprio PPS ou Nível).
- **Promoção de Cargo:** A Habilidade Ativa soberana da Vida Adulta. Grande injeção de pontos com pico salarial e com incríveis **0,8%** de chance contínua de farmar Pontos de Alma antes do grande final!
- **Envelhecer:** Uma variante única e definitiva do comando "Crescer". Desbloquear e concluir essa barreira transiciona irrevogavelmente o jogador à última e definitiva fase do jogo: **Velhice** (_O Idoso_).

#### Fase 7: Velhice (Idoso)

- **Contar Histórias:** Habilidade Ativa culminante da jornada. Numa mecânica revolucionária, a explosão de pontos não é mais tirada do "fundo" do PPS, ela gera um _Burst_ instantâneo de absurdos **0,2%** de absolutamente todos os pontos gerados cumulativamente ao longo das eras encarnatórias anteriores! Traz também a maior e definitiva roleta de drop do jogo: **1%** redondo de chance de fornecer UM Ponto de Alma cobiçado a cada ativação.
- **Pensão / Aposentadoria:** A base passiva serena da fase. Um respiro lento de geração de pontos contínua à margem de dor de cabeça.
- **Passatempos (Tricô / Jardinagem):** Upgrades de compra lenta, demorada e custosa, mas que agem infundindo multiplicadores matemáticos imensamente altíssimos, sendo o empurrão final da matemática do seu ciclo.
- **Testamento:** A âncora final do GDD. A habilidade que estipula o comando mestre de **Prestige**. Pode ser ativada deliberadamente pelo jogador a qualquer momento no _end-game_ para resgatar os 'Pontos de Alma' da subida. (Mecânica de Timer Limitador: Existe uma "Ampulheta Mortal" restrita e exclusiva à velhice. Assim que a Fase 7 for pisada, um contador visível no layout de '100 Dias Restantes' começa a ticar regressivamente — ex: 1 dia = 1 minuto de jogo aberto. Se essa contagem natural zerar por puro escoamento de tempo, a Morte age, gerando uma tela implacável de Prestige Forçado. O jogo calcula seus valores, reseta o tabuleiro orgânico, insere seu lucro em Alma e obriga você a recomeçar a roda kármica no vácuo reprodutivo).

---

### Álbum de Figurinhas (Painel de Conquistas de Encarnação)

_Regra de Ouro: Cada Figurinha individual fornece um +% de Multiplicador Acumulativo para a vida atual. Ao dar Prestige (O Testamento), o álbum é integralmente resetado para fomentar o poder de recompra na repetição da roda da vida._

**Set 1: Seleção Natural (Fase 1 e 2)**

- _Figurinha do Motorista Cego:_ Compre e ative upgrades do "Flagelo de Carbono" aos milhares, revelando foco no manual puro e dispensando comodidades iniciais.
- _Figurinha do Jackpot Primordial:_ Engatilhe a "Sinergia Colossal" tirando o seu primeiro Dano Crítico após ter destravado "Crescer" no ventre.
- _Figurinha do Chute Ninja:_ Espanque a UI desferindo a habilidade "Chute na Barriga" 100 vezes dentro da Gravidez de uma única só vez.

**Set 2: Caos da Inocência (Fase 3 e 4)**

- _Figurinha do Terror das Babás:_ Maximize e acumule frotas colossais de PPS engatilhados unicamente pelo "Choro Pulmonar".
- _Figurinha Geração Alpha / TDAH:_ Fature o montante cumulativo de "1 Milhão de Pontos" resgatados unicamente advindos dos "Vídeos do TikTok".
- _Figurinha da Criança Abençoada:_ Atinja a sorte absurda e saque 1 Ponto de Alma cobiçado pelo efeito dos 0,4% da "Energia do Açúcar".

**Set 3: Sobrevivendo à Selva de Pedra (Fase 5 e 6)**

- _Figurinha do Foco Inabalável:_ Feche e recolha o bônus de "Distrações" 50 vezes seguidas no pop-up protegido pelo seu "Fone de Ouvido" na adolescência.
- _Figurinha do Lobo de Wall Street:_ Ousadia máxima. Empurre a restrição lógica de "Teto (Cap)" dos seus Investimentos Passivos ao absoluto limite do algoritmo na Vida Adulta.
- _Figurinha do Workaholic:_ Realize a super ativação sistêmica conjunta (Ative _Estudos Madrugada Adentro_ na F5 e a _Promoção de Cargo_ na F6 num ápice insano).

**Set 4: O Caminho do Legado (Fase 7)**

- _Figurinha do Zen-Budista:_ Resgate a serenidade pura focando seus genéticos maciçamente e estourando o cap dos _Passatempos (Tricô/Jardinagem)_.
- _Figurinha de Cera:_ Fez o Prestige (ativando o "Testamento" ou morrendo) com **exatos "0 Dias Restantes"** cravados na ampulheta mortal do seu vovô.

---

### O Testamento (Árvore de Habilidades de Prestige)

_Acesso ao Meta-Game. Aqui é onde os valiosos "Pontos de Alma" (coletados e garantidos a cada Finalização de Fase/Prestige parcial) firmam o poder ancestral._

#### Raízes Comuns (Para todas as rotas)

_Nota de Liberação de Menu:_ A aba do Testamento (focada nas Raízes Comuns) fica bloqueada nas duas primeiras vidas originais. Ela se destranca interativamente para o jogador **apenas assim que a Fase do Bebê for destravada** na progressão.

- **1. Memória Celular (5 Níveis):** O Nível 1 desta habilidade quebra a linearidade espacial do jogo! Ele desbloqueia permanentemente o sistema de "Navegação Temporal", permitindo que o jogador transite pelo menu e retorne para as abas de Fases Anteriores livremente. Isso garante a compra de upgrades que ficaram para trás e, o mais importante: **Permite utilizar as Habilidades Ativas antigas simultaneamente**, já que cada habilidade instanciada possui seu próprio Cooldown único independente (Transformando o end-game numa verdadeira fazenda de cliques e _drops_ de Pontos de Alma). Do nível 2 em diante, aumenta permanentemente a velocidade de ganho de pontos base (+10% PPS e PPC por nível extra).
- **2. Vigor Ancestral (1 Nível):** Retarda a foice. Adiciona imediatamente 25 dias extras à "Ampulheta da Velhice" da próxima reencarnação, permitindo desfrutar por muito mais tempo as mega-somas do Idoso antes de ser forçado ao Prestige final temporizado.
- **3. Herança Dourada (3 Níveis):** O clássico "Plus" de ínicio de run. Modifica a biologia do Espermatozoide, fazendo com que o jogador já nasça e inicie a próxima vida ostentando uma reserva inicial gorda de pontos genéticos, pulando o atrito da estaca zero.
- **4. Semente do Destino:** A habilidade chave central, que na ordem lógica do jogo **SÓ É POSSÍVEL DE SE ACESSAR E LIBERAR** após atingir fisicamente a fase do Idoso. Além de aumentar globalmente em **+1%** as chances absurdas de qualquer Habilidade Ativa já desenvolvida no jogo dropar mais Pontos de Alma... Ela destrava as **Três Rotas de Transcendência Final** no cume da vida para escolher um caminho de encerramento imortal.

#### Rota 1: Nanorobôs (Árvore Científica - Cibernética)

_Focada eminentemente no poder de processamento automatizado, frieza matemática e automação pesada do cérebro (PPS e Time Reductions)._

1. **Coração Robótico:** Substitui as limitações carnais. Atua drasticamente no aprimoramento dos upgrades "Crescer", convertendo desgaste biológico em bônus absurdo de velocidade de cliques/frames.
2. **Núcleo de Consciência:** Ignora por força bruta os sistemas caóticos. As 'Distrações' adolescentes não são mais ignoradas, elas são auto-coletadas e assimiladas sistemicamente pelo chip cerebral, transformando oportunidades em Renda Passiva constante inquebrável.
3. **Sangue de Nanites:** Mecânica voltada a velocidade cibernética: Os nanorobôs resfriam os circuitos, cortando o famoso "Cooldown" (Tempo de Espera) de todas as Habilidades Ativas da sua vida pela metade! Spammar botões se torna brutal.
4. **Mind Uploading (Fim de Jogo 1):** A carne é fraca. Upar a mente inteira na nuvem central e se tornar estritamente informacional, vivendo como uma IA imortal.

#### Rota 2: Orar a Deus (Árvore Imortalidade Cristã)

_Focada massivamente em multiplicadores divinos irreais, sacrifícios, e interações baseadas puramente na colheita e multiplicação milagrosa de Almas._

1. **Pão e Vinho:** O dízimo do idle. Diminui brutal e misteriosamente o custo monetário genético da compra de Absolutamente todos os Upgrades Passivos e Ativos da sua encarnação inteira. Menos esforço, mais fé.
2. **Dádiva dos Anjos:** Multiplicador Sagrado. Todo o PPS gerado por mecânicas de doação ("Choro", "Amigo Imaginário", "Passatempos") tem seus multiplicadores triplicados na santidade do espírito, recompensando companheirismo sistêmico.
3. **Milagre de Lázaro:** Adiciona o poder absoluto de "Ressurreição de Habilidades". As Habilidades Ativas usadas não entram em espera comum, o Milagre confere uma fortíssima % de "Resetar o cooldown imediatamente e brilhar ouro", permitindo golpes de sorte duplos ou triplos.
4. **Ascensão Sublime (Fim de Jogo 2):** Abandona a roda da matéria e reencarnações sujas. Uma escada luminosa se projeta para alcançar um estado de vida metafísico superior absoluto se tornando a morada do criador.

#### Rota 3: Máscara de Pedra Estranha (Árvore do Vampiro - Referência Jojo)

_Focada no poder de sanguessuga, ativas perigosas e quebra total da regra natural usando roubo de status (Life Steal e PPC Colossal)._

1. **Rejeição Solar:** O poder repousa nas sombras. Nova mecanica da noite, agora um relogio dentro do jogo existe dizendo se é dia ou noite, durante a noite TODOS OS multiplicadores do jogo rendem estritamente o Dobro (Status Sombrio).
2. **Sede de Sangue:** Os ajudantes como o "Amigo Imaginário" (Fase 4) e o "Networking" (Fase 6) viram escravos (Ghouls). Eles não apenas geram passivos de cliques, mas "roubam" uma % do timer da Velhice, devolvendo preciosos Dias Adicionais de sobrevida à contagem toda vez que clicam (maximo de 500 dias)!
3. **Rituais Profanos:** Desumanidade matemática. Sacrifica permanentemente metades da sua capacidade de ganho Base (PPS) para transformar o poder das Habilidades Ativas da Fase (Ex: Energia do Açúcar) em Eventos 10x mais violentos. Agora todas habilidades são 10x mais fortes.
4. **Castelo da Noite (Fim de Jogo 3):** Rejeita a minha humanidade, JoJo! Congela a idade e sela transições na pele imortal do lorde vampírico mais rico do mundo assentado no trono do abismo eterno.

---

### 6. Sistema de Tradução e Localização (i18n)

O jogo deve ser projetado desde o "Dia 1" do código com um dicionário dinâmico de texto (ex: `i18n.js` ou arquivos JSON), desvinculando o texto absoluto da interface (canvas) para suportar a seleção pelo jogador dos seguintes idiomas para alcançar o mercado global do gênero Idle:

- Português (Brasil)
- Inglês
- Alemão
- Espanhol (Espanha)
- Russo
- Chinês Simplificado
- Japonês
- Francês
- Polonês
- Coreano
