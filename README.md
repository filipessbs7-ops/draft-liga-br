# ⚽ Draft Liga BR — Modo Carreira Online (Série A & Série B)

Jogo de draft multiplayer online e simulação de carreira no futebol brasileiro.

---

## 🚀 Como Executar o Projeto

Precisa só do **Node.js 20+**. No Windows, dê dois cliques em `iniciar.bat`, ou:

```bash
npm install
npm run dev
```

As salas ficam salvas em `.data/rooms`, então o jogo continua de onde parou.

### PostgreSQL (opcional)
Para publicar na internet, copie `.env.example` para `.env`, preencha `DATABASE_URL` e rode `npm run db:push` uma vez.

Abra [http://localhost:3000](http://localhost:3000) no seu navegador. Para testar com amigos ou 2 jogadores no mesmo computador, abra uma aba normal e outra aba anônima (ou envie o código da sala).

---

## 🌟 Principais Funcionalidades

### 1. 👥 Multiplayer Real (2 a 8 Jogadores) ou vs CPU
- Criação de sala com código de 5 caracteres.
- Suporta múltiplos jogadores humanos na mesma liga.
- Opção para completar com técnicos controlados por bots inteligentes (CPU).

### 2. 🛡️ Brasileirão Série A & Série B (40 Clubes)
- 20 clubes na Série A e 20 clubes na Série B.
- Sistema completo com mais de 1000 jogadores cadastrados e determinísticos.
- Filtro de divisão na tela de seleção de clubes.

### 3. 🎲 Draft Dinâmico por Posição com Cronômetro
- Sequência padrão: **2 Goleiros ➔ 7 Defensores ➔ 7 Meio-campos ➔ 7 Atacantes**.
- Lotes de 10 jogadores que se renovam a cada 3 escolhas.
- **Temporizador de escolha** (30s, 60s, 90s ou livre) com escolha automática (**auto-pick**) inteligente caso o jogador demore ou desconecte.
- Distribuição equilibrada do restante dos atletas para os clubes bot.

### 4. 📈 Modo Carreira Multi-Temporada
- **Acesso e Rebaixamento**: Os 4 primeiros da Série B sobem para a Série A; os 4 últimos da Série A caem.
- **Evolução de Jogadores**: Jovens evoluem seu overall com a idade e o tempo de carreira; veteranos perdem rendimento ou se aposentam.
- **Regens e Crias da Base**: Jogadores aposentados dão lugar a novas promessas das categorias de base.

### 5. 📋 Gestão Tática e Eventos de Partida
- Escolha sua formação (4-3-3, 4-4-2, 3-5-2, 5-3-2, etc.) e estilo de jogo (Ofensivo, Equilibrado, Defensivo).
- Penalidade de rendimento para atletas fora de suas posições.
- Simulação de partidas com **gols, assistências, cartões amarelos/vermelhos e lesões com desfalques**.
- Tabela oficial com critérios de desempate do Brasileirão (Pontos, Vitórias, Saldo de Gols, Gols Pró).

### 6. 🔁 Mercado de Agentes Livres
- Troque jogadores do seu elenco por atletas sem clube da mesma posição durante a temporada.

### 7. 💬 Chat em Tempo Real
- Converse, provoque adversários e acompanhe os comunicados do sistema durante o draft e a temporada.
