/**
 * Patrol-System/src/js/dominio/estrategias/estrategiaRondaAleatoria.js
 * ---------------------------------------------------------------------------
 * Estratégia de patrulhamento autônomo: a cada cruzamento alcançado, escolhe
 * aleatoriamente uma rua de saída, evitando retornar imediatamente pela via
 * de origem sempre que houver outra opção disponível.
 */

export class EstrategiaRondaAleatoria {
  escolherProximaAresta(viatura, malhaViaria) {
    const arestaAtual = malhaViaria.obterAresta(viatura.identificadorArestaAtual);
    const cruzamentoAtual = arestaAtual ? arestaAtual.destino : 0;
    const arestasDeSaida = malhaViaria.obterArestasDeSaida(cruzamentoAtual);

    if (arestasDeSaida.length === 0) {
      return malhaViaria.obterIdentificadorArestaAleatoria();
    }

    let opcoesDisponiveis = arestasDeSaida;
    if (arestasDeSaida.length > 1 && arestaAtual) {
      const opcoesSemRetorno = arestasDeSaida.filter(
        (identificadorAresta) => malhaViaria.obterAresta(identificadorAresta).destino !== arestaAtual.origem
      );
      if (opcoesSemRetorno.length > 0) {
        opcoesDisponiveis = opcoesSemRetorno;
      }
    }

    const indiceSorteado = Math.floor(Math.random() * opcoesDisponiveis.length);
    return opcoesDisponiveis[indiceSorteado];
  }
}
