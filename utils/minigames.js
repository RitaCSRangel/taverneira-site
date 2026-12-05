const { db } = require('./db');

const jogos = {
  amiga_lesbica: {
    id: 'amiga_lesbica',
    nome: 'Amiga Lésbica',
    descricao: 'Converse com a amiga e tente dobrar sua aposta!',
    minAposta: 5,
    maxAposta: 200,
    jogar(jogador, aposta) {
      if (aposta < this.minAposta || aposta > this.maxAposta)
        return { erro: `Aposta entre ${this.minAposta} e ${this.maxAposta} RP.` };
      if (jogador.bolsinha < aposta) return { erro: 'Saldo insuficiente.' };

      jogador.removerRP(aposta, `Aposta em ${this.nome}`);
      const ganhou = Math.random() < 0.45;
      if (ganhou) {
        const premio = aposta * 2;
        jogador.adicionarRP(premio, `Prêmio em ${this.nome}`);
        return { ganhou: true, premio, mensagem: `🎉 Você ganhou ${premio} RP!` };
      }
      return { ganhou: false, premio: 0, mensagem: `😢 Você perdeu ${aposta} RP...` };
    }
  }
};

function listar() {
  return Object.values(jogos).map(({ id, nome, descricao, minAposta, maxAposta }) =>
    ({ id, nome, descricao, minAposta, maxAposta }));
}

function jogar(userId, gameId, aposta) {
  const jogo = jogos[gameId];
  if (!jogo) return { erro: 'Minigame não encontrado.' };
  const jogador = db.getJogador(userId);
  if (!jogador) return { erro: 'Jogador não encontrado.' };
  const result = jogo.jogar(jogador, aposta);
  if (!result.erro) {
    db.minigames.push({ userId, gameId, aposta, ...result, data: new Date().toISOString() });
    db.save();
  }
  return result;
}

module.exports = { listar, jogar };