class Jogador {
  constructor(data) {
    Object.assign(this, data);
    this.bolsinha       = this.bolsinha ?? 0;
    this.faltas         = this.faltas ?? 0;
    this.isAdmin        = this.isAdmin ?? false;
    this.mochila        = this.mochila || [];
    this.historicoRPs   = this.historicoRPs || [];
    this.historicoItens = this.historicoItens || [];
  }

  getUltimosRPs(n = 10)   { return this.historicoRPs.slice(-n).reverse(); }
  getUltimosItens(n = 10) { return this.historicoItens.slice(-n).reverse(); }
  getItensMochila()       { return [...this.mochila]; }

  adicionarRP(valor, descricao) {
    this.bolsinha += valor;
    this.historicoRPs.push({ data: new Date().toISOString(), tipo: 'add', valor, descricao, saldo: this.bolsinha });
    return this.bolsinha;
  }

  removerRP(valor, descricao) {
    if (valor > this.bolsinha) return null;
    this.bolsinha -= valor;
    this.historicoRPs.push({ data: new Date().toISOString(), tipo: 'remove', valor, descricao: descricao || 'Remocao', saldo: this.bolsinha });
    return this.bolsinha;
  }

  adicionarItem(item, origem) {
    origem = origem || 'presente';
    this.mochila.push({ item, data_compra: new Date().toISOString(), origem });
    this.historicoItens.push({
      data: new Date().toISOString(),
      acao: origem === 'compra própria' ? 'compra' : 'presente',
      item: item.nome, preco: item.preco,
      saldo_rp: this.bolsinha, adicionado_por: origem
    });
  }

  removerItem(nome) {
    const idx = this.mochila.findIndex(e => e.item && e.item.nome === nome);
    if (idx === -1) return null;
    const entry = this.mochila.splice(idx, 1)[0];
    this.historicoItens.push({ data: new Date().toISOString(), acao: 'uso', item: entry.item.nome });
    return entry;
  }

  registrarFalta(descricao) {
    this.faltas++;
    this.historicoRPs.push({ data: new Date().toISOString(), tipo: 'falta', valor: 0, descricao: descricao || '', saldo: this.bolsinha });
  }

  toJSON() {
    return {
      id: this.id, username: this.username, passwordHash: this.passwordHash,
      isAdmin: this.isAdmin, bolsinha: this.bolsinha, faltas: this.faltas,
      mochila: this.mochila, historicoRPs: this.historicoRPs, historicoItens: this.historicoItens
    };
  }
}

module.exports = { Jogador };
