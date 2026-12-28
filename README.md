<div align="center">

<h1>Simulador de Patrulhamento</h1>

<p>
  <img src="https://img.shields.io/badge/vers%C3%A3o-1.0.0-18181b?style=flat-square&labelColor=27272a" alt="Versão 1.0.0">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-18181b?style=flat-square&labelColor=27272a" alt="Licença MIT"></a>
</p>

<p>
  Um simulador interativo de patrulhamento e atendimento de ocorrências em uma cidade gerada dinamicamente. Viaturas circulam pelas ruas em ronda e, sempre que um chamado é registrado, a central envia a unidade livre capaz de chegar percorrendo a menor distância pelos caminhos permitidos.
</p>

<p>
  <a href="#telas">Telas</a> ·
  <a href="#como-o-simulador-funciona">Como funciona</a> ·
  <a href="#o-que-você-pode-testar">O que testar</a> ·
  <a href="#como-abrir">Como abrir</a> ·
  <a href="docs/arquitetura.md">Documentação técnica</a>
</p>

<br>

<img src="docs/demo.gif" alt="Demonstração do Simulador de Patrulhamento em execução" width="880">

</div>

<br>

## Telas

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/operacao.png" alt="Aba Operação com rotas ativas e painel da frota"><br>
      <sub><b>Operação em tempo real</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/configuracoes.png" alt="Aba Configurações com controles de operação, frota e malha"><br>
      <sub><b>Painel de configurações</b></sub>
    </td>
  </tr>
</table>

---

## Como o simulador funciona

O mapa mostra uma malha urbana simplificada: cada círculo numerado é um cruzamento, cada linha com seta é uma via com sua distância em metros e os marcadores numerados em movimento são as viaturas.

| Cor | Significado |
| :--- | :--- |
| **Azul** | Viatura em ronda, disponível para receber chamados. |
| **Vermelho** | Ocorrência aberta ou unidade a caminho, acompanhada pela linha tracejada do trajeto escolhido. |
| **Âmbar** | Viatura parada no cruzamento durante o atendimento. |
| **Verde-água / cinza** | Vias verde-água possuem mão dupla (duas faixas paralelas); vias cinzas representam mão única. |

Alguns comportamentos importantes acontecem automaticamente enquanto a simulação roda:

- **Escolha da rota**: estar perto em linha reta nem sempre significa chegar antes. Em qualquer rede de deslocamento, sentidos obrigatórios, acessos indiretos e o trecho que a viatura ainda precisa completar na via atual definem qual unidade tem o menor trajeto viável até o destino.
- **Acesso garantido em toda a cidade**: mesmo aumentando ao máximo a proporção de vias de mão única, o simulador mantém duplo sentido nos gargalos estruturais para que nenhuma viatura fique presa em um setor sem saída.
- **Fila de espera e remanejamento dinâmico**: quando todas as viaturas estão ocupadas, novos chamados entram em fila por ordem de chegada. Se uma unidade distante assume um chamado e, durante o trajeto, outra viatura termina um atendimento muito mais perto daquele destino, o sistema transfere a ocorrência automaticamente e sinaliza a troca no mapa e no histórico.

## O que você pode testar

| Recurso | Como explorar |
| :--- | :--- |
| **Abrir ocorrências** | Clique em qualquer ponto do mapa (o chamado vai para o cruzamento mais próximo), use o botão `+ Ocorrência` ou ative o modo de ocorrências automáticas nas cadências `Baixa`, `Média`, `Alta` e `Estresse`. |
| **Controlar o tempo** | Pause a simulação a qualquer momento ou acelere o relógio entre `0.5×` e `4×`. |
| **Ajustar a operação** | Altere o tamanho da frota (de 2 a 15 viaturas), o tempo de permanência no local (1s a 15s), a aceleração durante o despacho e ligue ou desligue o remanejamento dinâmico. |
| **Criar novas cidades** | Escolha entre os cenários prontos (`Compacta`, `Padrão` e `Densa`) ou personalize a quantidade de cruzamentos, o mínimo de ruas e a proporção de vias de mão única. |
| **Acompanhar detalhes** | Passe o mouse sobre uma viatura no mapa ou sobre um item da barra lateral para destacar somente aquela unidade e sua rota. O botão `?` no canto superior abre a documentação interna com busca rápida. |

---

## Como abrir

Baixe o projeto, abra a pasta no **VS Code** e clique em **Go Live** usando a extensão **Live Server** para rodar direto no navegador.

> [!NOTE]
> Mais detalhes sobre execução local estão em [docs/arquitetura.md](docs/arquitetura.md#execução-local).

## Licença

Consulte [LICENSE](LICENSE) para mais detalhes.
