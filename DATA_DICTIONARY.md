# Dicionário de Termos e Identificadores do Jogo
Este documento lista oficialmente todos os nomes conceituais validados no Game Design Document (GDD) para alimentar a estruturação do código, IDs de banco de dados e Interface do Usuário (UI).

## 1. Nomes das Fases da Vida (Lifecycle Phases)
- **Fase 1:** Espermatozoide
- **Fase 2:** Gravidez (Feto)
- **Fase 3:** Bebê (Infância Inicial)
- **Fase 4:** Criança (Primeira Infância)
- **Fase 5:** Adolescente
- **Fase 6:** Adulto (Rotina e Trabalho)
- **Fase 7:** Velhice (Idoso / Ampulheta Mortal)

## 2. Nomes das Habilidades (Ativas / Cooldowns)
- **Natação / Movimento** (Clique manual contínuo da Fase 1)
- **Chute na Barriga** (Burst pontual da Gravidez)
- **Papinha de Frutas** (Burst inicial de Infância)
- **Energia do Açúcar** (Boost x3 de 30 segundos da Criança)
- **Estudos Madrugada Adentro** (Burst massivo do Adolescente)
- **Promoção de Cargo** (Pico de genéticos do Adulto)
- **Contar Histórias** (Burst baseado % histórico do Idoso)
- **Testamento** (Ativa de Evento Mestre - Aciona o Prestige Forçado)

## 3. Nomes dos Upgrades (Passivos de Evolução)
### Fase 1: Espermatozoide
- Flagelo de Carbono
- Mitocôndrias Turbo
- Sensores Químicos
- Revestimento Hidrodinâmico

### Fase 2: Gravidez
- Divisão Celular Acelerada
- Cordão Umbilical Premium
- Desenvolvimento Neural
- Crescer (Variações: 3 Meses, 6 Meses, 9 Meses)

### Fase 3: Bebê
- Choro Pulmonar
- Reflexo de Agarrar
- Ver TikTok (Sprite narrativo/PPS)
- Crescer (Variações: Primeiras Palavras, Passos, Virar Criança)

### Fase 4: Criança
- Curiosidade Infinita
- Aprender a Ler e Matemática
- Amigo Imaginário

### Fase 5: Adolescente
- Post Viral
- Energéticos
- Fones de Ouvido (Protege/Otimiza contra a mecânica de 'Distrações')

### Fase 6: Adulto
- Cafeína Sistêmica
- Networking (NPCs)
- Investimentos Passivos (Dinâmica de Juros Compostos c/ Teto/Cap)
- Envelhecer (Variação terminal do "Crescer")

### Fase 7: Idoso
- Pensão / Aposentadoria
- Passatempos (Tricô / Jardinagem)

## 4. Nomes dos Upgrades do Testamento (Árvore de Prestige)
### Raízes Comuns (Base)
- Memória Celular (Desbloqueia a "Navegação Temporal")
- Vigor Ancestral
- Herança Dourada
- Semente do Destino

### Rota 1: Nanorobôs (Cibernética)
- Coração Robótico
- Núcleo de Consciência
- Sangue de Nanites
- Mind Uploading

### Rota 2: Orar a Deus (Imortalidade Cristã)
- Pão e Vinho
- Dádiva dos Anjos
- Milagre de Lázaro
- Ascensão Sublime

### Rota 3: Máscara de Pedra (Vampiro)
- Rejeição Solar
- Sede de Sangue
- Rituais Profanos
- Castelo da Noite

## 5. Nomes das Figurinhas (Conquistas / Álbum Permanente)
- Figurinha do Motorista Cego
- Figurinha do Jackpot Primordial
- Figurinha do Chute Ninja
- Figurinha do Terror das Babás
- Figurinha Geração Alpha / TDAH
- Figurinha da Criança Abençoada
- Figurinha do Foco Inabalável
- Figurinha do Lobo de Wall Street
- Figurinha do Workaholic
- Figurinha do Zen-Budista
- Figurinha de Cera

## 6. Nomes dos Status do Jogo (System Variables)
- **Pontos Genéticos:** Moeda / Dinheiro base principal.
- **Pontos de Alma:** Moeda premium de meta-game / Prestige.
- **PPS:** Pontos Por Segundo (Renda Automática).
- **PPC:** Pontos Por Clique (Renda Manual).
- **Consciência:** Sub-status gerado apenas na Gravidez, atuando como multiplicador interno.
- **Cooldown:** O relógio de bloqueio de uso das habilidades Ativas.
- **Distante Temporal / Dias Restantes:** O timer engatilhado apenas na "Velhice". (Ampulheta)
- **Dano Crítico:** O jackpot de chance extra no clique natural.
- **Status Sombrio / Dia e Noite:** Relógio de status da rota vampiresca que confere ou tira poderes.
- **Ghouls:** O status vampírico parasita dos ajudantes "Networking" e "Amigo Imaginário".
