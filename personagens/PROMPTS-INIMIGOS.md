# Prompts — novos tipos de inimigos
# HELL DE JANEIRO - SIMULATOR

Três classes novas, cada uma com comportamento próprio. Gere UMA folha por
tipo, no mesmo padrão das outras: grade 3 fileiras x 8 colunas (frente,
perfil, costas), 24 quadros, fundo branco, sem texto.

## PROMPT BASE (cole em todos, trocando [PERSONAGEM] e [AÇÃO])

Sprite sheet de animação de jogo, ilustração cartoon detalhada:
[PERSONAGEM]. Grade organizada de 3 fileiras e 8 colunas, 24 quadros no
total, todos do mesmo tamanho, personagem de corpo inteiro em todos os
quadros, mesma altura e mesma escala em todos, pés alinhados na mesma
linha de base em cada fileira, fundo branco liso, sem texto, sem rótulos,
sem números, sem sombras no chão, sem moldura, espaçamento igual entre os
quadros. Fileira 1: vista de FRENTE, ciclo completo de [AÇÃO] em 8
quadros. Fileira 2: vista de PERFIL (lado direito), ciclo completo de
[AÇÃO] em 8 quadros. Fileira 3: vista de COSTAS, ciclo completo de [AÇÃO]
em 8 quadros. Nos 8 quadros de cada fileira o ciclo avança passo a passo e
fecha em loop perfeito, joelhos dobrando naturalmente, pés saindo do chão
a cada passo, braços balançando ao contrário das pernas. Personagem
idêntico em todos os 24 quadros, só a pose das pernas e braços muda.

## 1. BATEDOR — rápido, rouba e foge
Comportamento no jogo: o mais rápido de todos, pouca vida. Não enfrenta:
chega correndo, arranca um pertence e foge em zigue-zague. Se cair, solta
o pertence no chão como os outros.

[PERSONAGEM] = rapaz magro e ágil de boné virado para trás, camiseta
vermelha, bermuda jeans, tênis de corrida, mochila pequena nas costas,
expressão esperta de quem está fugindo, corpo inclinado para a frente.
[AÇÃO] = CORRIDA muito rápida, joelhos subindo alto, braços bombeando,
pés bem fora do chão a cada passada.

## 2. GRANDÃO — lento e resistente
Comportamento no jogo: o mais lento, muita vida, empurra forte e rouba
com mais força. Aguenta vários golpes antes de cair; a CTPS e a escopeta
são as melhores respostas.

[PERSONAGEM] = homem muito alto e corpulento, ombros largos, camiseta
preta apertada, calça cargo escura, coturno, corrente grossa no pescoço,
braços musculosos balançando pesados, expressão fechada e intimidadora.
[AÇÃO] = caminhada pesada e lenta, passos largos e firmes, tronco
balançando de um lado para o outro, braços balançando pouco.

## 3. ATIRADOR — mantém distância
Comportamento no jogo: para longe e atira de longe, recuando quando o
jogador se aproxima. Pouca vida se encurralado; cobertura e aproximação
rápida vencem ele.

[PERSONAGEM] = homem de jaqueta verde-escura aberta, camiseta branca,
calça jeans, tênis, segurando uma pistola na mão direita em todos os
quadros, postura alerta olhando para a frente, mão esquerda livre
balançando. A pistola nunca sai da mão direita.
[AÇÃO] = caminhada cautelosa e firme, passos curtos e rápidos, tronco
levemente inclinado para a frente.
