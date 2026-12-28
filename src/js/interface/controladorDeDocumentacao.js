/**
 * Patrol-System/src/js/interface/controladorDeDocumentacao.js
 * ---------------------------------------------------------------------------
 * Controla o modal de documentação do sistema: abertura e fechamento,
 * navegação suave pelo sumário com sincronização por rolagem (scroll-spy) e
 * busca instantânea insensível a acentos com destaque visual dos termos.
 */

function normalizarTexto(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export class ControladorDeDocumentacao {
  constructor({
    botaoAbrirAjuda,
    botaoFecharAjuda,
    sobreposicaoAjuda,
    conteudoModalAjuda,
    botoesModoAjuda,
    campoBuscaAjuda,
    botaoLimparBuscaAjuda,
    resumoBuscaAjuda,
    estadoVazioBuscaAjuda,
    botaoResetarBuscaVazia,
    linksSumarioAjuda,
  }) {
    this.botaoAbrirAjuda = botaoAbrirAjuda;
    this.botaoFecharAjuda = botaoFecharAjuda;
    this.sobreposicaoAjuda = sobreposicaoAjuda;
    this.conteudoModalAjuda = conteudoModalAjuda;
    this.botoesModoAjuda = Array.from(botoesModoAjuda);
    this.campoBuscaAjuda = campoBuscaAjuda;
    this.botaoLimparBuscaAjuda = botaoLimparBuscaAjuda;
    this.resumoBuscaAjuda = resumoBuscaAjuda;
    this.estadoVazioBuscaAjuda = estadoVazioBuscaAjuda;
    this.botaoResetarBuscaVazia = botaoResetarBuscaVazia;
    this.linksSumarioAjuda = Array.from(linksSumarioAjuda);

    this.modoAtual = "simples";
    this.secoes = Array.from(this.conteudoModalAjuda.querySelectorAll(".modal-secao"));
    this.htmlOriginalPorSecao = new Map();
    this.textoNormalizadoPorSecao = new Map();
  }

  inicializar() {
    for (const secao of this.secoes) {
      this.htmlOriginalPorSecao.set(secao.id, secao.innerHTML);
      const palavrasChave = secao.dataset.palavrasChave || "";
      this.textoNormalizadoPorSecao.set(
        secao.id,
        normalizarTexto(`${secao.textContent} ${palavrasChave}`)
      );
    }

    this.botaoAbrirAjuda.addEventListener("click", () => {
      this.abrir();
    });

    this.botaoFecharAjuda.addEventListener("click", () => {
      this.fechar();
    });

    this.sobreposicaoAjuda.addEventListener("click", (evento) => {
      if (evento.target === this.sobreposicaoAjuda) {
        this.fechar();
      }
    });

    this.botoesModoAjuda.forEach((botao) => {
      botao.addEventListener("click", () => {
        const novoModo = botao.dataset.modoAjuda || "simples";
        this.definirModo(novoModo);
      });
    });

    this.campoBuscaAjuda.addEventListener("input", () => {
      this.filtrarPorBusca(this.campoBuscaAjuda.value);
    });

    this.botaoLimparBuscaAjuda.addEventListener("click", () => {
      this.limparBusca();
      this.campoBuscaAjuda.focus();
    });

    this.botaoResetarBuscaVazia.addEventListener("click", () => {
      this.limparBusca();
      this.campoBuscaAjuda.focus();
    });

    this.linksSumarioAjuda.forEach((link) => {
      link.addEventListener("click", (evento) => {
        evento.preventDefault();
        const identificadorSecao = link.getAttribute("href").slice(1);
        const secaoAlvo = document.getElementById(identificadorSecao);
        if (secaoAlvo && !secaoAlvo.hidden) {
          secaoAlvo.scrollIntoView({ behavior: "smooth", block: "start" });
          this.marcarItemSumarioAtivo(identificadorSecao);
        }
      });
    });

    this.conteudoModalAjuda.addEventListener("scroll", () => {
      this.sincronizarSumarioComRolagem();
    });

    document.addEventListener("keydown", (evento) => {
      if (this.sobreposicaoAjuda.hidden) {
        return;
      }

      if (evento.key === "Escape") {
        if (this.campoBuscaAjuda.value.trim() !== "") {
          evento.preventDefault();
          this.limparBusca();
        } else {
          this.fechar();
        }
        return;
      }

      if (evento.key === "/" && document.activeElement !== this.campoBuscaAjuda) {
        evento.preventDefault();
        this.campoBuscaAjuda.focus();
      }
    });
    this.definirModo("simples");
  }

  definirModo(modo) {
    this.modoAtual = modo;

    this.botoesModoAjuda.forEach((botao) => {
      const ativo = botao.dataset.modoAjuda === modo;
      botao.classList.toggle("ativa", ativo);
      botao.setAttribute("aria-selected", String(ativo));
    });

    this.filtrarPorBusca(this.campoBuscaAjuda.value);
  }

  abrir() {
    this.sobreposicaoAjuda.hidden = false;
    this.sincronizarSumarioComRolagem();
  }

  fechar() {
    this.sobreposicaoAjuda.hidden = true;
  }

  limparBusca() {
    this.campoBuscaAjuda.value = "";
    this.filtrarPorBusca("");
  }

  filtrarPorBusca(consultaBruta) {
    const termoLimpo = consultaBruta.trim();
    const termos = normalizarTexto(termoLimpo).split(/\s+/).filter(Boolean);
    const possuiBusca = termos.length > 0;

    this.botaoLimparBuscaAjuda.hidden = !possuiBusca;

    let quantidadeVisiveis = 0;
    let primeiroVisivelId = "";

    for (const secao of this.secoes) {
      secao.innerHTML = this.htmlOriginalPorSecao.get(secao.id);

      const pertenceAoModo = secao.dataset.modo === this.modoAtual;
      const textoSecao = this.textoNormalizadoPorSecao.get(secao.id) || "";
      const corresponde =
        pertenceAoModo && (!possuiBusca || termos.every((termo) => textoSecao.includes(termo)));

      secao.hidden = !corresponde;

      const linkCorrespondente = this.linksSumarioAjuda.find(
        (link) => link.getAttribute("href") === `#${secao.id}`
      );
      if (linkCorrespondente) {
        linkCorrespondente.hidden = !corresponde;
      }

      if (corresponde) {
        quantidadeVisiveis++;
        if (!primeiroVisivelId) {
          primeiroVisivelId = secao.id;
        }
        if (possuiBusca) {
          this.destacarTermosNaSecao(secao, termos);
        }
      }
    }

    this.estadoVazioBuscaAjuda.hidden = quantidadeVisiveis > 0;
    this.conteudoModalAjuda.scrollTop = 0;

    if (!possuiBusca) {
      this.resumoBuscaAjuda.textContent = "";
      this.resumoBuscaAjuda.hidden = true;
    } else if (quantidadeVisiveis === 0) {
      this.resumoBuscaAjuda.textContent = "Nenhum tópico encontrado";
      this.resumoBuscaAjuda.hidden = false;
    } else {
      const sufixo = quantidadeVisiveis === 1 ? "tópico encontrado" : "tópicos encontrados";
      this.resumoBuscaAjuda.textContent = `${quantidadeVisiveis} ${sufixo}`;
      this.resumoBuscaAjuda.hidden = false;
    }

    if (primeiroVisivelId) {
      this.marcarItemSumarioAtivo(primeiroVisivelId);
    }
  }

  destacarTermosNaSecao(secao, termosNormalizados) {
    const caminhante = document.createTreeWalker(secao, NodeFilter.SHOW_TEXT);
    const nosDeTexto = [];

    let noAtual = caminhante.nextNode();
    while (noAtual) {
      if (
        noAtual.nodeValue &&
        noAtual.nodeValue.trim().length > 0 &&
        !noAtual.parentElement?.closest("math")
      ) {
        nosDeTexto.push(noAtual);
      }
      noAtual = caminhante.nextNode();
    }

    for (const noTexto of nosDeTexto) {
      const textoOriginal = noTexto.nodeValue.normalize("NFC");
      const textoSemAcento = normalizarTexto(textoOriginal);
      const intervalos = this.encontrarIntervalosDeBusca(textoSemAcento, termosNormalizados);

      if (intervalos.length === 0) {
        continue;
      }

      const fragmento = document.createDocumentFragment();
      let cursor = 0;

      for (const [inicio, fim] of intervalos) {
        if (inicio > cursor) {
          fragmento.appendChild(document.createTextNode(textoOriginal.slice(cursor, inicio)));
        }
        const marca = document.createElement("mark");
        marca.className = "destaque-busca";
        marca.textContent = textoOriginal.slice(inicio, fim);
        fragmento.appendChild(marca);
        cursor = fim;
      }

      if (cursor < textoOriginal.length) {
        fragmento.appendChild(document.createTextNode(textoOriginal.slice(cursor)));
      }

      noTexto.parentNode.replaceChild(fragmento, noTexto);
    }
  }

  encontrarIntervalosDeBusca(textoNormalizado, termos) {
    const intervalos = [];

    for (const termo of termos) {
      if (termo.length < 2) {
        continue;
      }
      let posicao = textoNormalizado.indexOf(termo);
      while (posicao !== -1) {
        intervalos.push([posicao, posicao + termo.length]);
        posicao = textoNormalizado.indexOf(termo, posicao + termo.length);
      }
    }

    if (intervalos.length === 0) {
      return [];
    }

    intervalos.sort((primeiro, segundo) => primeiro[0] - segundo[0] || segundo[1] - primeiro[1]);
    const mesclados = [intervalos[0]];

    for (let indice = 1; indice < intervalos.length; indice++) {
      const ultimo = mesclados[mesclados.length - 1];
      const atual = intervalos[indice];
      if (atual[0] <= ultimo[1]) {
        ultimo[1] = Math.max(ultimo[1], atual[1]);
      } else {
        mesclados.push(atual);
      }
    }

    return mesclados;
  }

  marcarItemSumarioAtivo(identificadorSecao) {
    this.linksSumarioAjuda.forEach((link) => {
      const corresponde = link.getAttribute("href") === `#${identificadorSecao}`;
      link.classList.toggle("ativo", corresponde);
    });
  }

  sincronizarSumarioComRolagem() {
    const secoesVisiveis = this.secoes.filter((secao) => !secao.hidden);
    if (secoesVisiveis.length === 0) {
      return;
    }

    const chegouNoFim =
      this.conteudoModalAjuda.scrollTop + this.conteudoModalAjuda.clientHeight >=
      this.conteudoModalAjuda.scrollHeight - 8;

    if (chegouNoFim) {
      this.marcarItemSumarioAtivo(secoesVisiveis[secoesVisiveis.length - 1].id);
      return;
    }

    const deslocamentoTopo = this.conteudoModalAjuda.scrollTop + 40;
    let idSecaoAtual = secoesVisiveis[0].id;

    for (const secao of secoesVisiveis) {
      if (secao.offsetTop <= deslocamentoTopo) {
        idSecaoAtual = secao.id;
      }
    }

    this.marcarItemSumarioAtivo(idSecaoAtual);
  }
}
