/**
 * Patrol-System/src/js/interface/geometriaDeFaixa.js
 * ---------------------------------------------------------------------------
 * Calcula vetores direcionais, perpendiculares e o deslocamento lateral de
 * faixa para ruas de mão dupla. Compartilhado entre o mapa, as viaturas e as
 * rotas Dijkstra para que todos fiquem perfeitamente alinhados sobre cada via.
 */

export function calcularDeslocamentoDeFaixa(aresta, deslocamentoMaoDupla) {
  const deltaX = aresta.destinoX - aresta.origemX;
  const deltaY = aresta.destinoY - aresta.origemY;
  const comprimentoGeometrico = Math.hypot(deltaX, deltaY) || 1;
  const unidadeX = deltaX / comprimentoGeometrico;
  const unidadeY = deltaY / comprimentoGeometrico;
  const perpendicularX = -unidadeY;
  const perpendicularY = unidadeX;
  const deslocamentoLateral = aresta.ehMaoDupla ? deslocamentoMaoDupla : 0;

  return {
    unidadeX,
    unidadeY,
    perpendicularX,
    perpendicularY,
    deslocamentoX: perpendicularX * deslocamentoLateral,
    deslocamentoY: perpendicularY * deslocamentoLateral,
  };
}
