/**
 * Patrol-System/src/js/interface/controladorDeControles.js
 * ---------------------------------------------------------------------------
 * Gerencia os controles gerais de interface que não fazem parte da lógica da
 * simulação: acesso e abas do painel lateral, seletores segmentados
 * (velocidade e cadência automática), stepper/slider da frota, presets e
 * sliders sincronizados da malha viária, modal de ajuda e animações CSS.
 */

const DURACOES_BASE_ANIMACAO_SEGUNDOS = Object.freeze({
  piscar: 0.55,
  halo: 1,
  pulsoOcorrencia: 1.4,
  pulsoFila: 1.9,
  fluxoRota: 0.85,
});

export class ControladorDeControles {
  constructor({
    painelLateral,
    gruposDePainel,
    botaoAlternarPainelLateral,
    botaoAlternarControle,
    botaoAlternarVisualizacao,
    botoesVelocidade,
    blocoCadenciaAutomatica,
    rotuloCadenciaAtual,
    botoesCadenciaAutomatica,
    campoTempoAtendimento,
    rotuloTempoAtendimento,
    campoQuantidadeViaturas,
    valorViaturasSelecionado,
    resumoFrotaConfig,
    botaoDiminuirViaturas,
    botaoAumentarViaturas,
    botaoAtualizarFrota,
    botoesPresetMalha,
    campoQuantidadeCruzamentos,
    rotuloQuantidadeCruzamentos,
    campoQuantidadeRuas,
    rotuloQuantidadeRuas,
    campoProporcaoMaoUnica,
    rotuloProporcaoMaoUnica,
  }) {
    this.painelLateral = painelLateral;
    this.gruposDePainel = gruposDePainel;
    this.botaoAlternarPainelLateral = botaoAlternarPainelLateral;
    this.botaoAlternarControle = botaoAlternarControle;
    this.botaoAlternarVisualizacao = botaoAlternarVisualizacao;
    this.botoesVelocidade = botoesVelocidade;
    this.blocoCadenciaAutomatica = blocoCadenciaAutomatica;
    this.rotuloCadenciaAtual = rotuloCadenciaAtual;
    this.botoesCadenciaAutomatica = botoesCadenciaAutomatica;
    this.campoTempoAtendimento = campoTempoAtendimento;
    this.rotuloTempoAtendimento = rotuloTempoAtendimento;
    this.campoQuantidadeViaturas = campoQuantidadeViaturas;
    this.valorViaturasSelecionado = valorViaturasSelecionado;
    this.resumoFrotaConfig = resumoFrotaConfig;
    this.botaoDiminuirViaturas = botaoDiminuirViaturas;
    this.botaoAumentarViaturas = botaoAumentarViaturas;
    this.botaoAtualizarFrota = botaoAtualizarFrota;
    this.botoesPresetMalha = botoesPresetMalha;
    this.campoQuantidadeCruzamentos = campoQuantidadeCruzamentos;
    this.rotuloQuantidadeCruzamentos = rotuloQuantidadeCruzamentos;
    this.campoQuantidadeRuas = campoQuantidadeRuas;
    this.rotuloQuantidadeRuas = rotuloQuantidadeRuas;
    this.campoProporcaoMaoUnica = campoProporcaoMaoUnica;
    this.rotuloProporcaoMaoUnica = rotuloProporcaoMaoUnica;

    this.painelAtivo = "visualizacao";
    this.quantidadeFrotaAtiva = 5;
  }

  inicializar({
    aoAlterarVelocidade,
    aoAlterarCadencia,
    aoAlterarTempoAtendimento,
    aoSelecionarPresetMalha,
  }) {
    this.botaoAlternarVisualizacao.addEventListener("click", () => {
      this.definirPainelAtivo("visualizacao");
    });

    this.botaoAlternarControle.addEventListener("click", () => {
      this.definirPainelAtivo("controle");
    });

    this.botaoAlternarPainelLateral.addEventListener("click", () => {
      const estaRecolhido = this.painelLateral.classList.contains("vazio");
      this.definirPainelRecolhido(!estaRecolhido);
    });

    this.botoesVelocidade.forEach((botao) => {
      botao.addEventListener("click", () => {
        const velocidadeSelecionada = parseFloat(botao.dataset.velocidade) || 1;
        this.marcarVelocidadeAtiva(velocidadeSelecionada);
        if (aoAlterarVelocidade) {
          aoAlterarVelocidade(velocidadeSelecionada);
        }
      });
    });

    this.botoesCadenciaAutomatica.forEach((botao) => {
      botao.addEventListener("click", () => {
        const intervaloSegundos = parseFloat(botao.dataset.intervalo) || 4.5;
        this.marcarCadenciaAtiva(intervaloSegundos, botao.dataset.rotulo || "");
        if (aoAlterarCadencia) {
          aoAlterarCadencia(intervaloSegundos);
        }
      });
    });

    this.campoTempoAtendimento.addEventListener("input", () => {
      const tempoSegundos = this.lerTempoAtendimento();
      this.rotuloTempoAtendimento.textContent = `${tempoSegundos}s`;
      if (aoAlterarTempoAtendimento) {
        aoAlterarTempoAtendimento(tempoSegundos);
      }
    });

    this.botaoDiminuirViaturas.addEventListener("click", () => {
      this.ajustarQuantidadeViaturas(-1);
    });

    this.botaoAumentarViaturas.addEventListener("click", () => {
      this.ajustarQuantidadeViaturas(1);
    });

    this.campoQuantidadeViaturas.addEventListener("input", () => {
      this.sincronizarControleFrota();
    });

    this.campoQuantidadeCruzamentos.addEventListener("input", () => {
      this.sincronizarControlesMalha();
    });

    this.campoQuantidadeRuas.addEventListener("input", () => {
      this.sincronizarControlesMalha();
    });

    this.campoProporcaoMaoUnica.addEventListener("input", () => {
      this.sincronizarControlesMalha();
    });

    this.botoesPresetMalha.forEach((botao) => {
      botao.addEventListener("click", () => {
        this.campoQuantidadeCruzamentos.value = botao.dataset.presetCruzamentos;
        this.campoQuantidadeRuas.value = botao.dataset.presetRuas;
        this.campoProporcaoMaoUnica.value = botao.dataset.presetMaoUnica;
        this.sincronizarControlesMalha();
        if (aoSelecionarPresetMalha) {
          aoSelecionarPresetMalha(this.lerConfiguracaoDaMalha());
        }
      });
    });

    this.rotuloTempoAtendimento.textContent = `${this.lerTempoAtendimento()}s`;
    this.sincronizarFrotaAtiva(this.lerQuantidadeDeViaturas());
    this.sincronizarControlesMalha();
    this.definirPainelAtivo("visualizacao");
  }

  definirPainelRecolhido(recolhido) {
    this.painelLateral.classList.toggle("vazio", recolhido);
    this.botaoAlternarPainelLateral.classList.toggle("ativo", !recolhido);
    this.botaoAlternarPainelLateral.setAttribute("aria-expanded", String(!recolhido));
  }

  definirPainelAtivo(nomePainel) {
    this.painelAtivo = nomePainel;

    this.gruposDePainel.forEach((grupo) => {
      grupo.classList.toggle("ativo", grupo.dataset.grupo === nomePainel);
    });

    const controleAtivo = nomePainel === "controle";
    const visualizacaoAtiva = nomePainel === "visualizacao";

    this.botaoAlternarControle.classList.toggle("ativa", controleAtivo);
    this.botaoAlternarControle.setAttribute("aria-selected", String(controleAtivo));

    this.botaoAlternarVisualizacao.classList.toggle("ativa", visualizacaoAtiva);
    this.botaoAlternarVisualizacao.setAttribute("aria-selected", String(visualizacaoAtiva));
  }

  lerTempoAtendimento() {
    const minimo = parseInt(this.campoTempoAtendimento.min, 10) || 1;
    const maximo = parseInt(this.campoTempoAtendimento.max, 10) || 15;
    let segundos = parseInt(this.campoTempoAtendimento.value, 10);
    if (isNaN(segundos)) {
      segundos = 4;
    }
    segundos = Math.max(minimo, Math.min(maximo, segundos));
    this.campoTempoAtendimento.value = String(segundos);
    return segundos;
  }

  definirVisibilidadeCadencia(visivel) {
    this.blocoCadenciaAutomatica.hidden = !visivel;
  }

  marcarVelocidadeAtiva(velocidade) {
    this.botoesVelocidade.forEach((botao) => {
      const corresponde = parseFloat(botao.dataset.velocidade) === velocidade;
      botao.classList.toggle("ativa", corresponde);
      botao.setAttribute("aria-pressed", String(corresponde));
    });
  }

  marcarCadenciaAtiva(intervaloSegundos, rotulo) {
    this.botoesCadenciaAutomatica.forEach((botao) => {
      const corresponde = parseFloat(botao.dataset.intervalo) === intervaloSegundos;
      botao.classList.toggle("ativa", corresponde);
      botao.setAttribute("aria-pressed", String(corresponde));
    });
    if (rotulo) {
      this.rotuloCadenciaAtual.textContent = rotulo;
    }
  }

  ajustarQuantidadeViaturas(delta) {
    const minimo = parseInt(this.campoQuantidadeViaturas.min, 10) || 2;
    const maximo = parseInt(this.campoQuantidadeViaturas.max, 10) || 15;
    const atual = this.lerQuantidadeDeViaturas();
    const proximo = Math.max(minimo, Math.min(maximo, atual + delta));
    this.campoQuantidadeViaturas.value = String(proximo);
    this.sincronizarControleFrota();
  }

  sincronizarFrotaAtiva(quantidade) {
    this.quantidadeFrotaAtiva = quantidade;
    this.campoQuantidadeViaturas.value = String(quantidade);
    const sufixo = quantidade === 1 ? "ativa" : "ativas";
    this.resumoFrotaConfig.textContent = `${quantidade} ${sufixo}`;
    this.sincronizarControleFrota();
  }

  sincronizarControleFrota() {
    const minimo = parseInt(this.campoQuantidadeViaturas.min, 10) || 2;
    const maximo = parseInt(this.campoQuantidadeViaturas.max, 10) || 15;
    const selecionado = this.lerQuantidadeDeViaturas();

    this.valorViaturasSelecionado.textContent = String(selecionado);
    this.botaoDiminuirViaturas.disabled = selecionado <= minimo;
    this.botaoAumentarViaturas.disabled = selecionado >= maximo;
    this.botaoAtualizarFrota.disabled = selecionado === this.quantidadeFrotaAtiva;
  }

  sincronizarControlesMalha() {
    const { quantidadeCruzamentos, quantidadeMinimaRuas, proporcaoMaoUnica } =
      this.lerConfiguracaoDaMalha();
    const percentualMaoUnica = Math.round(proporcaoMaoUnica * 100);

    this.campoQuantidadeRuas.min = String(quantidadeCruzamentos - 1);
    this.rotuloQuantidadeCruzamentos.textContent = String(quantidadeCruzamentos);
    this.rotuloQuantidadeRuas.textContent = String(quantidadeMinimaRuas);
    this.rotuloProporcaoMaoUnica.textContent = `${percentualMaoUnica}%`;

    this.botoesPresetMalha.forEach((botao) => {
      const corresponde =
        Number(botao.dataset.presetCruzamentos) === quantidadeCruzamentos &&
        Number(botao.dataset.presetRuas) === quantidadeMinimaRuas &&
        Number(botao.dataset.presetMaoUnica) === percentualMaoUnica;
      botao.classList.toggle("ativo", corresponde);
    });
  }

  aplicarVelocidadeDasAnimacoes(velocidadeSimulacao) {
    const estiloRaiz = document.documentElement.style;
    const fatorInverso = 1 / Math.max(velocidadeSimulacao, 0.0001);

    estiloRaiz.setProperty("--duracao-piscar", `${(DURACOES_BASE_ANIMACAO_SEGUNDOS.piscar * fatorInverso).toFixed(3)}s`);
    estiloRaiz.setProperty("--duracao-halo", `${(DURACOES_BASE_ANIMACAO_SEGUNDOS.halo * fatorInverso).toFixed(3)}s`);
    estiloRaiz.setProperty("--duracao-pulso-ocorrencia", `${(DURACOES_BASE_ANIMACAO_SEGUNDOS.pulsoOcorrencia * fatorInverso).toFixed(3)}s`);
    estiloRaiz.setProperty("--duracao-pulso-fila", `${(DURACOES_BASE_ANIMACAO_SEGUNDOS.pulsoFila * fatorInverso).toFixed(3)}s`);
    estiloRaiz.setProperty("--duracao-rota", `${(DURACOES_BASE_ANIMACAO_SEGUNDOS.fluxoRota * fatorInverso).toFixed(3)}s`);
  }

  lerConfiguracaoDaMalha() {
    let quantidadeCruzamentos = parseInt(this.campoQuantidadeCruzamentos.value, 10);
    let quantidadeMinimaRuas = parseInt(this.campoQuantidadeRuas.value, 10);
    let percentualMaoUnica = parseInt(this.campoProporcaoMaoUnica.value, 10);

    if (isNaN(quantidadeCruzamentos)) {
      quantidadeCruzamentos = 18;
    }
    if (isNaN(quantidadeMinimaRuas)) {
      quantidadeMinimaRuas = 30;
    }
    if (isNaN(percentualMaoUnica)) {
      percentualMaoUnica = 55;
    }

    quantidadeCruzamentos = Math.max(6, Math.min(40, quantidadeCruzamentos));
    quantidadeMinimaRuas = Math.max(quantidadeCruzamentos - 1, Math.min(120, quantidadeMinimaRuas));
    percentualMaoUnica = Math.max(0, Math.min(100, percentualMaoUnica));

    this.campoQuantidadeCruzamentos.value = String(quantidadeCruzamentos);
    this.campoQuantidadeRuas.value = String(quantidadeMinimaRuas);

    return {
      quantidadeCruzamentos,
      quantidadeMinimaRuas,
      proporcaoMaoUnica: percentualMaoUnica / 100,
    };
  }

  lerQuantidadeDeViaturas() {
    const minimo = parseInt(this.campoQuantidadeViaturas.min, 10) || 2;
    const maximo = parseInt(this.campoQuantidadeViaturas.max, 10) || 15;
    let quantidade = parseInt(this.campoQuantidadeViaturas.value, 10);

    if (isNaN(quantidade)) {
      quantidade = 5;
    }
    quantidade = Math.max(minimo, Math.min(maximo, quantidade));
    this.campoQuantidadeViaturas.value = String(quantidade);

    return quantidade;
  }
}
