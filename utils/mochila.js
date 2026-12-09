const config = require('../config');

function calcularOcupacaoMochila(mochila = []) {
  const grupos = { normal: {}, pesado: {}, leve: {} };
  let espacos = 0;

  for (const entry of mochila) {
    const item = entry.item || entry;
    const peso = item.peso || 'normal';
    
    // Se o item AINDA NÃO está no grupo, significa que é a primeira unidade dele
    if (!grupos[peso][item.nome]) {
      grupos[peso][item.nome] = { qtd: 0, item };
      
      // Só incrementa o espaço na mochila se for a primeira vez que vê esse item
      // (e se ele não for do tipo 'leve', que não ocupa espaço)
      if (peso !== 'leve') {
        espacos++;
      }
    }
    
    // Soma mais 1 na quantidade do item
    grupos[peso][item.nome].qtd++;
  }
  
  return { espacosOcupados: espacos, grupos };
}

function podeComprar(jogador, item) {
  const max = config.mochilaMaxEspacos || 5;
  const { espacosOcupados, grupos } = calcularOcupacaoMochila(jogador.mochila || []);
  const peso = item.peso || 'normal';
  
  // Verifica se o jogador já tem esse item para ver se ele ocuparia um novo espaço
  let jaTemItem = false;
  for (const cat of ['normal', 'pesado', 'leve']) {
    if (grupos[cat][item.nome]) {
      jaTemItem = true;
      break;
    }
  }

  // Se não for leve, e ele já não tiver o item, e a mochila estiver cheia, bloqueia
  if (peso !== 'leve' && !jaTemItem && espacosOcupados >= max) {
    return { permitido: false, mensagem: `Mochila cheia! (${espacosOcupados}/${max} espaços distintos).` };
  }
  
  if (jogador.bolsinha < item.preco) {
    return { permitido: false, mensagem: `Saldo insuficiente! Precisa de ${item.preco} RP.` };
  }
  
  return { permitido: true };
}

module.exports = { calcularOcupacaoMochila, podeComprar };
