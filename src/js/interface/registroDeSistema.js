/**
 * Patrol-System/src/js/interface/registroDeSistema.js
 * ---------------------------------------------------------------------------
 * Adiciona mensagens operacionais de sistema (geração de mapa, alteração de
 * frota, modo automático) ao topo do painel de registro, carimbadas com o
 * horário atual da simulação.
 */

import { formatarTempoSimulado } from "./utilitariosSvg.js";

export class RegistroDeSistema {
  constructor({ listaRegistro, limiteItensRegistro }) {
    this.listaRegistro = listaRegistro;
    this.limiteItensRegistro = limiteItensRegistro;
  }

  adicionarMensagem({ tipo, texto, tempoSimuladoSegundos }) {
    const estadoVazio = this.listaRegistro.querySelector(".estado-vazio-registro");
    if (estadoVazio) {
      estadoVazio.remove();
    }

    const entrada = document.createElement("div");
    entrada.className = `entrada-registro ${tipo}`;
    const horarioFormatado = formatarTempoSimulado(tempoSimuladoSegundos);
    entrada.innerHTML = `<span class="horario-registro">${horarioFormatado}</span>${texto}`;

    this.listaRegistro.prepend(entrada);
    while (this.listaRegistro.children.length > this.limiteItensRegistro) {
      this.listaRegistro.removeChild(this.listaRegistro.lastChild);
    }
  }
}
