const config = require('../config');

function calcularOcupacaoMochila(mochila = []) {
  const grupos = { normal: {}, pesado: {}, leve: {} };
  let espacos = 0;

  for (const entry of mochila) {
    const item = entry.item || entry;
    const peso = item.peso || 'normal';
    if (!grupos[peso][item.nome]) grupos[peso][item.nome] = { qtd: 0, item };
    grupos[peso][item.nome].qtd++;
    if (peso !== 'leve') espacos++;
  }
  return { espacosOcupados: espacos, grupos };
}

function podeComprar(jogador, item) {
  const max = config.mochilaMaxEspacos || 5;
  const { espacosOcupados } = calcularOcupacaoMochila(jogador.mochila || []);
  const peso = item.peso || 'normal';
  if (peso !== 'leve' && espacosOcupados >= max) {
    return { permitido: false, mensagem: `Mochila cheia! (${espacosOcupados}/${max} espaços)` };
  }
  if (jogador.bolsinha < item.preco) {
    return { permitido: false, mensagem: `Saldo insuficiente! Precisa de ${item.preco} RP.` };
  }
  return { permitido: true };
}

module.exports = { calcularOcupacaoMochila, podeComprar };