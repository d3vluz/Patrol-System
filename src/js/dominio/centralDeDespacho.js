/**
 * Patrol-System/src/js/dominio/centralDeDespacho.js
 * ---------------------------------------------------------------------------
 * Coordena o registro, a fila FIFO e o atendimento de ocorrências.
 * Impede ocorrências duplicadas no mesmo cruzamento, nunca desvia viaturas já
 * ocupadas e delega a escolha da unidade ideal para a estratégia de despacho
 * injetada, publicando eventos de domínio a cada transição de estado.
 */

import { EVENTOS_SIMULACAO, STATUS_OCORRENCIA } from "./configuracao.js";
import { Ocorrencia } from "./ocorrencia.js";

export class CentralDeDespacho {
  constructor({
    estrategiaDespacho,
    barramentoDeEventos,
    margemMinimaRemanejamentoMetros = 15,
    remanejamentoDinamicoAtivo = true,
  }) {
    this.estrategiaDespacho = estrategiaDespacho;
    this.barramentoDeEventos = barramentoDeEventos;
    this.margemMinimaRemanejamentoMetros = margemMinimaRemanejamentoMetros;
    this.remanejamentoDinamicoAtivo = remanejamentoDinamicoAtivo;
    this.ocorrencias = [];
    this.ultimoIdentificador = 0;
  }

  definirRemanejamentoDinamico(ativo) {
    this.remanejamentoDinamicoAtivo = Boolean(ativo);
  }

  reiniciar() {
    this.ocorrencias = [];
    this.ultimoIdentificador = 0;
  }

  obterTodasOcorrencias() {
    return this.ocorrencias;
  }

  encontrarOcorrenciaPorId(identificadorOcorrencia) {
    return (
      this.ocorrencias.find(
        (ocorrencia) => ocorrencia.identificador === identificadorOcorrencia
      ) || null
    );
  }

  obterCruzamentosLivresParaOcorrencia(malhaViaria) {
    const cruzamentosOcupados = new Set(
      this.ocorrencias
        .filter((ocorrencia) => ocorrencia.estaAtiva())
        .map((ocorrencia) => ocorrencia.identificadorCruzamento)
    );

    return malhaViaria.cruzamentos.filter(
      (cruzamento) => !cruzamentosOcupados.has(cruzamento.identificador)
    );
  }

  registrarOcorrencia({
    identificadorCruzamento,
    instanteSimuladoSegundos,
    viaturas,
    malhaViaria,
    origem = "manual",
  }) {
    const ocorrenciaExistente = this.ocorrencias.find(
      (ocorrencia) =>
        ocorrencia.identificadorCruzamento === identificadorCruzamento &&
        ocorrencia.estaAtiva()
    );

    if (ocorrenciaExistente) {
      this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.OCORRENCIA_DUPLICADA, {
        ocorrencia: ocorrenciaExistente,
      });
      return ocorrenciaExistente;
    }

    this.ultimoIdentificador++;
    const novaOcorrencia = new Ocorrencia({
      identificador: this.ultimoIdentificador,
      identificadorCruzamento,
      instanteCriacaoSegundos: instanteSimuladoSegundos,
    });

    this.ocorrencias.push(novaOcorrencia);
    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.OCORRENCIA_CRIADA, {
      ocorrencia: novaOcorrencia,
      origem,
    });

    this.processarFilaDeEspera({ viaturas, malhaViaria, instanteSimuladoSegundos });
    return novaOcorrencia;
  }

  processarFilaDeEspera({ viaturas, malhaViaria, instanteSimuladoSegundos }) {
    let houveProgresso = true;

    while (houveProgresso) {
      houveProgresso = false;

      const proximaOcorrenciaNaFila = this.ocorrencias.find(
        (ocorrencia) => ocorrencia.status === STATUS_OCORRENCIA.NA_FILA
      );
      if (!proximaOcorrenciaNaFila) {
        break;
      }

      const viaturasDisponiveis = viaturas.filter((viatura) => viatura.estaDisponivel());
      if (viaturasDisponiveis.length === 0) {
        break;
      }

      const selecao = this.estrategiaDespacho.selecionarMelhorViatura(
        viaturasDisponiveis,
        proximaOcorrenciaNaFila,
        malhaViaria
      );

      if (!selecao) {
        proximaOcorrenciaNaFila.marcarSemRota();
        this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.OCORRENCIA_SEM_ROTA, {
          ocorrencia: proximaOcorrenciaNaFila,
        });
        houveProgresso = true;
        continue;
      }

      const rotaEmArestas = malhaViaria.reconstruirRota(
        selecao.cruzamentoInicialDaRota,
        proximaOcorrenciaNaFila.identificadorCruzamento
      );

      selecao.viatura.atribuirOcorrencia({
        identificadorOcorrencia: proximaOcorrenciaNaFila.identificador,
        identificadorCruzamentoDestino: proximaOcorrenciaNaFila.identificadorCruzamento,
        rotaEmArestas,
      });

      proximaOcorrenciaNaFila.atribuirViatura({
        viatura: selecao.viatura,
        distanciaMetros: selecao.distanciaTotal,
        instanteSimuladoSegundos,
      });

      this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.OCORRENCIA_DESPACHADA, {
        ocorrencia: proximaOcorrenciaNaFila,
        viatura: selecao.viatura,
      });

      houveProgresso = true;
    }

    if (this.remanejamentoDinamicoAtivo) {
      this.remanejarDespachosEmAndamento({ viaturas, malhaViaria, instanteSimuladoSegundos });
    }
  }

  remanejarDespachosEmAndamento({ viaturas, malhaViaria, instanteSimuladoSegundos }) {
    if (!this.remanejamentoDinamicoAtivo) {
      return;
    }

    let limiteTrocas = viaturas.length * 2;

    while (limiteTrocas-- > 0) {
      const viaturasLivres = viaturas.filter((viatura) => viatura.estaDisponivel());
      if (viaturasLivres.length === 0) {
        break;
      }

      const ocorrenciasEmDeslocamento = this.ocorrencias.filter(
        (ocorrencia) => ocorrencia.status === STATUS_OCORRENCIA.ATRIBUIDA
      );
      if (ocorrenciasEmDeslocamento.length === 0) {
        break;
      }

      let melhorTroca = null;

      for (const ocorrencia of ocorrenciasEmDeslocamento) {
        const viaturaAtual = viaturas.find(
          (viatura) => viatura.identificador === ocorrencia.identificadorViatura
        );
        if (!viaturaAtual) {
          continue;
        }

        const custoAtual = this.estrategiaDespacho.calcularCustoDeslocamento(
          viaturaAtual,
          ocorrencia.identificadorCruzamento,
          malhaViaria
        );
        if (custoAtual.distanciaTotal === Infinity) {
          continue;
        }

        const selecaoMaisProxima = this.estrategiaDespacho.selecionarMelhorViatura(
          viaturasLivres,
          ocorrencia,
          malhaViaria
        );
        if (!selecaoMaisProxima) {
          continue;
        }

        const economiaMetros = custoAtual.distanciaTotal - selecaoMaisProxima.distanciaTotal;
        if (
          economiaMetros > this.margemMinimaRemanejamentoMetros &&
          (!melhorTroca || economiaMetros > melhorTroca.economiaMetros)
        ) {
          melhorTroca = {
            ocorrencia,
            viaturaAnterior: viaturaAtual,
            distanciaRestanteAnteriorMetros: custoAtual.distanciaTotal,
            distanciaOriginalRegistradaMetros: ocorrencia.distanciaDeslocamentoMetros,
            novaViatura: selecaoMaisProxima.viatura,
            novaDistanciaMetros: selecaoMaisProxima.distanciaTotal,
            cruzamentoInicialDaRota: selecaoMaisProxima.cruzamentoInicialDaRota,
            economiaMetros,
          };
        }
      }

      if (!melhorTroca) {
        break;
      }

      const novaRotaEmArestas = malhaViaria.reconstruirRota(
        melhorTroca.cruzamentoInicialDaRota,
        melhorTroca.ocorrencia.identificadorCruzamento
      );

      melhorTroca.viaturaAnterior.liberarParaPatrulha();
      melhorTroca.novaViatura.atribuirOcorrencia({
        identificadorOcorrencia: melhorTroca.ocorrencia.identificador,
        identificadorCruzamentoDestino: melhorTroca.ocorrencia.identificadorCruzamento,
        rotaEmArestas: novaRotaEmArestas,
      });

      melhorTroca.ocorrencia.remanejarViatura({
        viatura: melhorTroca.novaViatura,
        distanciaAnteriorMetros: melhorTroca.distanciaRestanteAnteriorMetros,
        distanciaMetros: melhorTroca.novaDistanciaMetros,
        instanteSimuladoSegundos,
      });

      this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.OCORRENCIA_REMANEJADA, {
        ocorrencia: melhorTroca.ocorrencia,
        viaturaAnterior: melhorTroca.viaturaAnterior,
        novaViatura: melhorTroca.novaViatura,
        distanciaOriginalRegistradaMetros: melhorTroca.distanciaOriginalRegistradaMetros,
        distanciaRestanteAnteriorMetros: melhorTroca.distanciaRestanteAnteriorMetros,
        novaDistanciaMetros: melhorTroca.novaDistanciaMetros,
      });
    }
  }

  registrarChegadaDaViatura(identificadorOcorrencia, instanteSimuladoSegundos) {
    const ocorrencia = this.encontrarOcorrenciaPorId(identificadorOcorrencia);
    if (!ocorrencia) {
      return;
    }

    ocorrencia.registrarChegada(instanteSimuladoSegundos);
    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.VIATURA_CHEGOU_NO_LOCAL, {
      ocorrencia,
    });
  }

  concluirOcorrencia(identificadorOcorrencia, instanteSimuladoSegundos) {
    const ocorrencia = this.encontrarOcorrenciaPorId(identificadorOcorrencia);
    if (!ocorrencia) {
      return;
    }

    ocorrencia.concluir(instanteSimuladoSegundos);
    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.OCORRENCIA_CONCLUIDA, {
      ocorrencia,
    });
  }

  limparHistoricoFinalizado() {
    const identificadoresRemovidos = [];
    this.ocorrencias = this.ocorrencias.filter((ocorrencia) => {
      if (ocorrencia.estaFinalizada()) {
        identificadoresRemovidos.push(ocorrencia.identificador);
        return false;
      }
      return true;
    });

    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.HISTORICO_LIMPO, {
      identificadoresRemovidos,
    });
  }
}
