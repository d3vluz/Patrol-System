# Documentação Técnica e Arquitetura

Este documento descreve a organização do código, o pipeline procedural da malha viária, os algoritmos de roteamento e despacho e a análise de complexidade do **Simulador de Patrulhamento**.

## Sumário

1. [Arquitetura e Camadas](#arquitetura-e-camadas)
2. [Estrutura do projeto](#estrutura-do-projeto)
3. [Geração do grafo](#geração-do-grafo)
4. [Conectividade forte direcionada (Tarjan)](#conectividade-forte-direcionada-tarjan)
5. [Despacho, remanejamento e cinemática](#despacho-remanejamento-e-cinemática)
6. [Complexidade assintótica](#complexidade-assintótica)
7. [Execução local](#execução-local)

---

## Arquitetura e Camadas

A base segue princípios SOLID separando regras de simulação de renderização e interação:

- **Domínio desacoplado**: `src/js/dominio/` não acessa `window` nem `document`, isolando grafo, despacho, cinemática e métricas da camada de tela.
- **Injeção de estratégias**: políticas são injetadas em `src/js/principal.js`, desacoplando a lógica de decisão do motor.
- **Eventos unidirecionais**: o domínio publica eventos no `BarramentoDeEventos`; renderizadores, métricas e histórico apenas assinam esses eventos, evitando acoplamento circular.

## Estrutura do projeto

```text
.
├── index.html
├── docs/                        # documentação técnica e mídias do README
└── src/
    ├── assets/                  # favicons
    ├── css/                     # folhas modulares importadas por estilos.css
    └── js/
        ├── principal.js         # raiz de composição e loop requestAnimationFrame
        ├── dominio/             # regras puras (motor, central, viatura, ocorrência, métricas)
        │   ├── estrategias/     # políticas de ronda e despacho
        │   └── grafo/           # Poisson-disc, Kruskal, Tarjan (pontes/SCC) e Dijkstra
        └── interface/           # renderizadores SVG/DOM, destaque e controladores de UI
```

## Geração do grafo

O pipeline gera um grafo direcionado ponderado $G = (V, E)$, em que $V$ representa o conjunto de cruzamentos (vértices) e $E$ representa o conjunto de trechos viários direcionados (arestas), em quatro etapas:

1. **Amostragem Poisson-disc de Bridson**:
   Distribui os pontos na área útil $W \times H$ com grade espacial de célula $\frac{r_{\min}}{\sqrt{2}}$, $k = 26$ candidatos por ponto ativo e raio mínimo inicial:

   $$r_0 = 0{,}82\sqrt{\frac{W \cdot H}{V}}$$

   Caso o algoritmo produza menos que $V$ pontos, o raio é multiplicado por $0{,}82$ em até 7 tentativas antes de completar aleatoriamente o restante.

2. **Árvore Geradora Mínima**:
   Ordena os $\frac{V(V - 1)}{2}$ pares de cruzamentos por distância euclidiana e constrói a MST via Kruskal com "path halving", assegurando conectividade base com $V - 1$ vias.

3. **Adensamento controlado**:
   Adiciona as ligações excedentes mais curtas até atingir o teto configurado (onde $E_{\min}$ é a quantidade mínima de ruas escolhida), formando ciclos e rotas alternativas sem sobrepor cruzamentos:

   $$E_{\text{alvo}} = \max\left(V - 1,\ \min\left(E_{\min},\ \frac{V(V - 1)}{2}\right)\right)$$

4. **Ponderação simétrica**:
   Cada via física recebe um único comprimento em metros calculado a partir da distância euclidiana $d_E$ e de um fator aleatório $u \sim \mathcal{U}(0{,}85,\ 1{,}40)$:

   $$\ell(e) = \max\left(10,\ \mathrm{round}(d_E \cdot u)\right)$$

   Vias de mão dupla criam duas arestas direcionadas opostas compartilhando exatamente o mesmo peso $\ell(e)$.

## Conectividade forte direcionada (Tarjan)

Orientar aleatoriamente arestas de um grafo conexo não garante que exista caminho direcionado entre todos os pares de vértices. O reparo em `src/js/dominio/grafo/conectividadeGrafo.js` ocorre em duas fases:

1. **Invariante de pontes (Tarjan, 1974)**: uma busca em profundidade (DFS) no grafo não direcionado calcula $\mathrm{disc}(u)$ e $\mathrm{low}(v)$. Toda aresta que satisfaz $\mathrm{low}(v) > \mathrm{disc}(u)$ é uma ponte e recebe mão dupla fixa antes do sorteio de orientação.
2. **Fecho fortemente conexo (Tarjan, 1972)**: após sortear o sentido das demais vias conforme a proporção de mão única, o algoritmo de Componentes Fortemente Conexos (SCC) decompõe o digrafo em $O(V + E)$. Enquanto houver mais de um componente, o algoritmo promove para mão dupla uma aresta unidirecional entre componentes distintos ($\mathrm{scc}(u) \neq \mathrm{scc}(v)$).

> **Trade-off de projeto**: em vez de aplicar uma orientação de Robbins baseada em uma única árvore DFS (que tende a criar grandes corredores unidirecionais e concentrar viaturas em poucos vértices), o sorteio independente seguido de reparo mínimo por SCC mantém o fluxo distribuído e preserva a proporção de mão única definida pelo usuário.

## Despacho, remanejamento e cinemática

### Pré-cálculo de menores caminhos e função de custo

Na geração da malha, `src/js/dominio/grafo/buscadorMenorCaminho.js` executa Dijkstra a partir de todos os vértices ($O(V^3)$ total; para $V \le 40$, conclui em menos de 2 ms). Durante a simulação, cada despacho avalia somente as $F$ viaturas livres em $O(F)$ pela função de custo:

$$\mathrm{custo}(v, t) = (\ell(e_v) - p_v) + d(\mathrm{dest}(e_v),\ t)$$

- $\ell(e_v)$: comprimento total da aresta em que a viatura $v$ se encontra;
- $p_v$: distância já percorrida nessa aresta;
- $d(\mathrm{dest}(e_v), t)$: menor caminho direcionado pré-calculado do próximo cruzamento até o destino $t$.

### Remanejamento dinâmico com histerese

Implementado em `src/js/dominio/centralDeDespacho.js`, o remanejamento roda apenas em eventos discretos (liberação de uma viatura ou ativação do controle nas configurações), nunca por varredura contínua de frames:

- Avalia todos os pares $(v_{\text{livre}},\ o_{\text{atribuída}})$ entre viaturas disponíveis e ocorrências ainda em deslocamento (atendimentos já iniciados no local não são interrompidos).
- Seleciona a troca de maior economia enquanto $c_{\text{atual}} - c_{\text{cand}} > 15\ \text{m}$ (histerese para evitar oscilações marginais), com limite de $2\,|F|$ iterações em cascata.
- Ao emitir `ocorrenciaRemanejada`, `src/js/dominio/coletorDeMetricas.js` ajusta a distância acumulada por $\Delta d = d_{\text{nova}} - d_{\text{orig}}$ sem incrementar o contador de despachos, mantendo a média consistente.

### Cinemática contínua e deslocamento de faixa

- Em `src/js/dominio/viatura.js`, cada passo limita $\Delta t \le 0{,}1\ \text{s}$ para evitar saltos ao alternar de aba do navegador e consome múltiplas arestas curtas no mesmo quadro enquanto o resíduo de deslocamento exceder $10^{-6}$.
- Em vias de mão dupla, `src/js/interface/geometriaDeFaixa.js` aplica o mesmo deslocamento normal $\vec{n} = (-u_y,\ u_x) \cdot 4{,}5\ \text{px}$ ao desenho das faixas, às posições das viaturas e ao traçado SVG das rotas, evitando qualquer desencontro visual.

## Complexidade assintótica

| Etapa / Algoritmo | Complexidade | Módulo | Papel |
| :--- | :--- | :--- | :--- |
| Amostragem Poisson-disc | $O(V)$ | `src/js/dominio/grafo/amostradorPoisson.js` | Checagem local em janela $5 \times 5$ da grade espacial |
| Kruskal (MST) | $O(E \log E)$ | `src/js/dominio/grafo/conectividadeGrafo.js` | Ordenação de pares e Union-Find com path halving |
| Pontes e SCC (Tarjan) | $O(V + E)$ | `src/js/dominio/grafo/conectividadeGrafo.js` | Detecção de pontes e reparo iterativo de conectividade forte |
| Dijkstra (pré-cálculo / despacho) | $O(V^3)$ / $O(F)$ | `src/js/dominio/grafo/buscadorMenorCaminho.js` | Tabela all-pairs na geração e seleção linear na frota livre |

Notação: $V$ = quantidade de cruzamentos (vértices), $E$ = quantidade de trechos viários (arestas) e $F$ = quantidade de viaturas na frota.

## Execução local

Como o projeto utiliza ES Modules, os navegadores exigem que os arquivos sejam servidos por HTTP local (abrir `index.html` diretamente via `file://` é bloqueado por CORS). Para rodar localmente, basta usar a extensão **Live Server** no VS Code ou qualquer servidor estático apontando para a raiz do projeto.
