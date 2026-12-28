/**
 * Patrol-System/src/js/dominio/motorDeSimulacao.js
 * ---------------------------------------------------------------------------
 * Orquestrador puro da simulação (sem dependências de navegador ou DOM).
 * Controla o relógio simulado, pausa, multiplicador de velocidade, modo de
 * ocorrências automáticas, inicialização da frota e o avanço quadro a quadro
 * das viaturas e da fila de despacho.
 */

import { EVENTOS_SIMULACAO } from "./configuracao.js";
import { Viatura } from "./viatura.js";

export class MotorDeSimulacao {
  constructor({
    configuracao,
    geradorDeMalhaViaria,
    centralDeDespacho,
    estrategiaRonda,
    barramentoDeEventos,
  }) {
    this.configuracao = configuracao;
    this.geradorDeMalhaViaria = geradorDeMalhaViaria;
    this.centralDeDespacho = centralDeDespacho;
    this.estrategiaRonda = estrategiaRonda;
    this.barramentoDeEventos = barramentoDeEventos;

    this.malhaViaria = null;
    this.viaturas = [];
    this.quantidadeViaturas = 5;

    this.pausado = false;
    this.velocidadeSimulacao = 1;
    this.tempoSimuladoSegundos = 0;

    this.ocorrenciasAutomaticasAtivas = false;
    this.intervaloOcorrenciasAutomaticasSegundos = 4.5;
    this.temporizadorOcorrenciaAutomatica = 0;

    this.tempoAtendimentoSegundos = configuracao.TEMPO_ATENDIMENTO_NO_LOCAL_SEGUNDOS;
    this.aceleracaoDespachoAtiva = true;
  }

  gerarNovaMalha({ quantidadeCruzamentos, quantidadeMinimaRuas, proporcaoMaoUnica, registrarMensagem = true }) {
    this.reiniciarEstadoOperacional();
    this.malhaViaria = this.geradorDeMalhaViaria.gerar({
      quantidadeCruzamentos,
      quantidadeMinimaRuas,
      proporcaoMaoUnica,
    });

    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MALHA_GERADA, {
      malhaViaria: this.malhaViaria,
    });

    this.inicializarFrota();

    if (registrarMensagem) {
      this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, {
        tipo: "resolucao",
        texto: `Nova malha gerada: ${this.malhaViaria.cruzamentos.length} cruzamentos e ${this.malhaViaria.arestasDirecionadas.length} trechos.`,
      });
    }
  }

  atualizarTamanhoDaFrota(novaQuantidade) {
    this.quantidadeViaturas = novaQuantidade;
    this.reiniciarEstadoOperacional();
    this.inicializarFrota();

    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, {
      tipo: "resolucao",
      texto: `Frota atualizada para ${this.quantidadeViaturas} viaturas.`,
    });
  }

  reiniciarViaturas() {
    this.reiniciarEstadoOperacional();
    this.inicializarFrota();

    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, {
      tipo: "resolucao",
      texto: "Viaturas reposicionadas e patrulhamento reiniciado.",
    });
  }

  reiniciarEstadoOperacional() {
    this.centralDeDespacho.reiniciar();
    this.tempoSimuladoSegundos = 0;
    this.temporizadorOcorrenciaAutomatica = this.sortearProximoIntervaloAutomatico();
    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.SIMULACAO_REINICIADA);
  }

  inicializarFrota() {
    this.viaturas = [];
    const faixaVelocidade =
      this.configuracao.VELOCIDADE_PATRULHA_MAXIMA - this.configuracao.VELOCIDADE_PATRULHA_MINIMA;

    for (let indiceViatura = 0; indiceViatura < this.quantidadeViaturas; indiceViatura++) {
      const identificadorArestaInicial = this.malhaViaria.obterIdentificadorArestaAleatoria();
      const arestaInicial = this.malhaViaria.obterAresta(identificadorArestaInicial);
      const velocidadePatrulha =
        this.configuracao.VELOCIDADE_PATRULHA_MINIMA + Math.random() * faixaVelocidade;

      const viatura = new Viatura({
        identificador: indiceViatura,
        codigo: this.configuracao.CODIGOS_VIATURAS[indiceViatura],
        identificadorArestaInicial,
        progressoInicial: Math.random() * arestaInicial.comprimentoMetros * 0.3,
        velocidadePatrulha,
        multiplicadorVelocidadeDespacho: this.configuracao.MULTIPLICADOR_VELOCIDADE_DESPACHO,
        aceleracaoDespachoAtiva: this.aceleracaoDespachoAtiva,
        tempoAtendimentoSegundos: this.tempoAtendimentoSegundos,
      });

      this.viaturas.push(viatura);
    }

    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.FROTA_REINICIADA, {
      viaturas: this.viaturas,
    });
  }

  alternarPausa() {
    this.pausado = !this.pausado;
    return this.pausado;
  }

  definirVelocidadeSimulacao(novaVelocidade) {
    this.velocidadeSimulacao = novaVelocidade;
  }

  definirOcorrenciasAutomaticas(ativa) {
    this.ocorrenciasAutomaticasAtivas = ativa;
    if (ativa) {
      this.temporizadorOcorrenciaAutomatica = Math.min(
        1.2,
        this.intervaloOcorrenciasAutomaticasSegundos * 0.4
      );
      this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, {
        tipo: "resolucao",
        texto: `Modo automático ativado (~${this.intervaloOcorrenciasAutomaticasSegundos}s).`,
      });
    } else {
      this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, {
        tipo: "resolucao",
        texto: "Modo automático desativado.",
      });
    }
  }

  definirIntervaloOcorrenciasAutomaticas(intervaloSegundos) {
    this.intervaloOcorrenciasAutomaticasSegundos = intervaloSegundos;
    this.temporizadorOcorrenciaAutomatica = Math.min(
      this.temporizadorOcorrenciaAutomatica,
      intervaloSegundos
    );
  }

  definirRemanejamentoDinamico(ativo) {
    this.centralDeDespacho.definirRemanejamentoDinamico(ativo);

    if (ativo && this.malhaViaria) {
      this.centralDeDespacho.remanejarDespachosEmAndamento({
        viaturas: this.viaturas,
        malhaViaria: this.malhaViaria,
        instanteSimuladoSegundos: this.tempoSimuladoSegundos,
      });
    }

    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, {
      tipo: "resolucao",
      texto: ativo
        ? "Remanejamento dinâmico ativado."
        : "Remanejamento dinâmico desativado (despachos fixos).",
    });
  }

  definirTempoAtendimento(segundos) {
    this.tempoAtendimentoSegundos = segundos;
    for (const viatura of this.viaturas) {
      viatura.definirTempoAtendimento(segundos);
    }
  }

  definirAceleracaoDespachoAtiva(ativa) {
    this.aceleracaoDespachoAtiva = Boolean(ativa);
    for (const viatura of this.viaturas) {
      viatura.definirAceleracaoDespachoAtiva(this.aceleracaoDespachoAtiva);
    }
    this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, {
      tipo: "resolucao",
      texto: this.aceleracaoDespachoAtiva
        ? "Aceleração em despacho ativada (1,5×)."
        : "Aceleração em despacho desativada (velocidade uniforme).",
    });
  }

  sortearProximoIntervaloAutomatico() {
    return this.intervaloOcorrenciasAutomaticasSegundos * (0.75 + Math.random() * 0.5);
  }

  registrarOcorrenciaNoCruzamento(identificadorCruzamento, origem = "manual") {
    return this.centralDeDespacho.registrarOcorrencia({
      identificadorCruzamento,
      instanteSimuladoSegundos: this.tempoSimuladoSegundos,
      viaturas: this.viaturas,
      malhaViaria: this.malhaViaria,
      origem,
    });
  }

  registrarOcorrenciaAleatoria() {
    const cruzamentos = this.malhaViaria.cruzamentos;
    const cruzamentoSorteado = cruzamentos[Math.floor(Math.random() * cruzamentos.length)];
    this.registrarOcorrenciaNoCruzamento(cruzamentoSorteado.identificador, "aleatoria");
    return cruzamentoSorteado;
  }

  registrarOcorrenciaAutomaticaEmCruzamentoLivre() {
    const cruzamentosLivres = this.centralDeDespacho.obterCruzamentosLivresParaOcorrencia(
      this.malhaViaria
    );
    if (cruzamentosLivres.length === 0) {
      return null;
    }

    const cruzamentoSorteado =
      cruzamentosLivres[Math.floor(Math.random() * cruzamentosLivres.length)];
    this.registrarOcorrenciaNoCruzamento(cruzamentoSorteado.identificador, "automatica");
    return cruzamentoSorteado;
  }

  encontrarViaturaPorId(identificadorViatura) {
    return this.viaturas.find((viatura) => viatura.identificador === identificadorViatura) || null;
  }

  avancarQuadro(deltaRealSegundos) {
    if (this.pausado) {
      return false;
    }

    const deltaSimuladoSegundos = deltaRealSegundos * this.velocidadeSimulacao;
    this.tempoSimuladoSegundos += deltaSimuladoSegundos;

    if (this.ocorrenciasAutomaticasAtivas) {
      this.temporizadorOcorrenciaAutomatica -= deltaSimuladoSegundos;
      if (this.temporizadorOcorrenciaAutomatica <= 0) {
        this.registrarOcorrenciaAutomaticaEmCruzamentoLivre();
        this.temporizadorOcorrenciaAutomatica = this.sortearProximoIntervaloAutomatico();
      }
    }

    for (const viatura of this.viaturas) {
      const eventoViatura = viatura.avancarNoTempo(
        deltaSimuladoSegundos,
        this.malhaViaria,
        this.estrategiaRonda
      );

      if (!eventoViatura) {
        continue;
      }

      if (eventoViatura.tipo === "chegouNoLocal") {
        this.centralDeDespacho.registrarChegadaDaViatura(
          eventoViatura.identificadorOcorrencia,
          this.tempoSimuladoSegundos
        );
        this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.VIATURA_ATUALIZADA, { viatura });
      } else if (eventoViatura.tipo === "atendimentoConcluido") {
        this.centralDeDespacho.concluirOcorrencia(
          eventoViatura.identificadorOcorrencia,
          this.tempoSimuladoSegundos
        );
        this.centralDeDespacho.processarFilaDeEspera({
          viaturas: this.viaturas,
          malhaViaria: this.malhaViaria,
          instanteSimuladoSegundos: this.tempoSimuladoSegundos,
        });
        if (viatura.estaDisponivel()) {
          viatura.iniciarProximoTrechoDePatrulha(this.malhaViaria, this.estrategiaRonda);
        }
        this.barramentoDeEventos.publicar(EVENTOS_SIMULACAO.VIATURA_ATUALIZADA, { viatura });
      }
    }

    return true;
  }
}
