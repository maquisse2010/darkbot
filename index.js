
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionsBitField
} = require('discord.js');

const express = require('express');
const Database = require('better-sqlite3');

// =====================================
// DARK FF DIÁRIO - ANGOLA
// =====================================

const app = express();
app.get('/', (req, res) => res.send('🔥 DARK FF DIÁRIO ONLINE'));
app.listen(process.env.PORT || 10000);

if (!process.env.DISCORD_TOKEN) {
  throw new Error('DISCORD_TOKEN não configurado!');
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const db = new Database('darkbot.db');
db.pragma('journal_mode = WAL');

const CONFIG = {
  AFRIMONEY: '964225665',
  NOME_CONTA: 'DARK',
  PRECO_VAGA: 550,
  PRECO_KILL: 100,
  PRECO_BOOYAH: 500,
  LIMITE: 30,
  HORARIOS: ['16:00', '17:00', '18:00', '19:00']
};

// =====================================
// BASE DE DADOS
// =====================================

db.exec(`
CREATE TABLE IF NOT EXISTS jogadores (
  id TEXT PRIMARY KEY,
  idff TEXT DEFAULT '',
  nick TEXT DEFAULT '',
  kills INTEGER DEFAULT 0,
  booyah INTEGER DEFAULT 0,
  pontos INTEGER DEFAULT 0,
  horario TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS reservas (
  user_id TEXT NOT NULL,
  horario TEXT NOT NULL,
  PRIMARY KEY(user_id, horario)
);

CREATE TABLE IF NOT EXISTS pagamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  referencia TEXT NOT NULL,
  comprovativo TEXT DEFAULT '',
  estado TEXT DEFAULT 'PENDENTE',
  criado TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS saques (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  valor INTEGER NOT NULL,
  estado TEXT DEFAULT 'PENDENTE',
  criado TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS salas (
  horario TEXT PRIMARY KEY,
  codigo TEXT NOT NULL,
  senha TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS horarios (
  horario TEXT PRIMARY KEY,
  em_jogo INTEGER DEFAULT 0
);
`);

for (const h of CONFIG.HORARIOS) {
  db.prepare(
    'INSERT OR IGNORE INTO horarios (horario) VALUES (?)'
  ).run(h);
}

// =====================================
// FUNÇÕES GERAIS
// =====================================

function dono(inter) {
  return inter.guild?.ownerId === inter.user.id;
}

function administrador(msg) {
  return msg.guild?.ownerId === msg.author.id;
}

function jogador(user) {
  let j = db.prepare(
    'SELECT * FROM jogadores WHERE id = ?'
  ).get(user.id);

  if (!j) {
    db.prepare(`
      INSERT INTO jogadores (id, nick)
      VALUES (?, ?)
    `).run(user.id, user.username);

    j = db.prepare(
      'SELECT * FROM jogadores WHERE id = ?'
    ).get(user.id);
  }

  return j;
}

function vagas(h) {
  return db.prepare(
    'SELECT COUNT(*) AS total FROM reservas WHERE horario = ?'
  ).get(h).total;
}

function embed(titulo, descricao, cor = 0xFFD700) {
  return new EmbedBuilder()
    .setTitle(titulo)
    .setDescription(descricao)
    .setColor(cor)
    .setFooter({ text: 'DARK FF DIÁRIO • ANGOLA' })
    .setTimestamp();
}

// =====================================
// PAINEL PRINCIPAL
// =====================================

function painel() {
  return embed(
    '🏆 DARK FF DIÁRIO',
    '**COMUNIDADE FREE FIRE • ANGOLA**\n\n' +
    '👤 Inscrição e perfil\n' +
    '🎟️ Consulta e reserva de vagas\n' +
    '🕐 Horários disponíveis\n' +
    '💰 Informação Afrimoney\n' +
    '📸 Envio de comprovativos para análise\n' +
    '🎯 Ranking e pontuação\n' +
    '🎮 Salas personalizadas',
    0xFFD700
  );
}

function botoesPainel() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('perfil')
        .setLabel('👤 Perfil')
        .setStyle(ButtonStyle.Primary),

      new ButtonBuilder()
        .setCustomId('vagas')
        .setLabel('🎟️ Vagas')
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId('horarios')
        .setLabel('🕐 Horários')
        .setStyle(ButtonStyle.Primary),

      new ButtonBuilder()
        .setCustomId('ranking')
        .setLabel('🏆 Ranking')
        .setStyle(ButtonStyle.Success)
    ),

    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('pagamento')
        .setLabel('💰 Afrimoney')
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId('saque')
        .setLabel('💸 Pedir análise')
        .setStyle(ButtonStyle.Danger)
    )
  ];
}

// =====================================
// PAGAMENTO - INFORMAÇÕES
// =====================================

function painelPagamento() {
  return embed(
    '💰 AFRIMONEY',
    `**Conta:** ${CONFIG.AFRIMONEY}\n` +
    `**Nome:** ${CONFIG.NOME_CONTA}\n` +
    `**Valor de referência:** ${CONFIG.PRECO_VAGA} Kz\n\n` +
    'Este painel apresenta os dados da conta e permite enviar referências para análise administrativa.\n\n' +
    'O envio de um comprovativo não significa que o pagamento foi confirmado.',
    0x00C853
  );
}

// =====================================
// PERFIL
// =====================================

function perfil(user) {
  const j = jogador(user);

  return embed(
    `👤 PERFIL - ${j.nick}`,
    `**Jogador:** ${user}\n` +
    `**ID FF:** ${j.idff || 'Não registado'}\n` +
    `**Kills:** ${j.kills}\n` +
    `**Booyahs:** ${j.booyah}\n` +
    `**Pontuação:** ${j.pontos}\n` +
    `**Horário:** ${j.horario || 'Sem reserva'}`,
    0x0091FF
  );
}

// =====================================
// VAGAS
// =====================================

function painelVagas() {
  const texto = CONFIG.HORARIOS.map(h => {
    const total = vagas(h);
    const estado = db.prepare(
      'SELECT em_jogo FROM horarios WHERE horario = ?'
    ).get(h);

    return `**${h}** — ${
      estado.em_jogo
        ? '🔴 EM JOGO'
        : `🟢 ${CONFIG.LIMITE - total}/${CONFIG.LIMITE} livres`
    }`;
  }).join('\n');

  return embed('🎟️ VAGAS DISPONÍVEIS', texto, 0xFF6D00);
}

function painelHorarios() {
  return embed(
    '🕐 HORÁRIOS',
    CONFIG.HORARIOS.map(h => {
      const estado = db.prepare(
        'SELECT em_jogo FROM horarios WHERE horario = ?'
      ).get(h);

      return `${h} — ${estado.em_jogo ? '🔴 Em jogo' : '🟢 Disponível'}`;
    }).join('\n'),
    0x7C4DFF
  );
}

// =====================================
// RANKING
// =====================================

function ranking() {
  const lista = db.prepare(`
    SELECT nick, kills, booyah, pontos
    FROM jogadores
    ORDER BY pontos DESC, kills DESC
    LIMIT 10
  `).all();

  const texto = lista.length
    ? lista.map((j, i) =>
        `**${i + 1}. ${j.nick}**\n` +
        `🎯 ${j.kills} kills | 👑 ${j.booyah} Booyahs | ⭐ ${j.pontos} pontos`
      ).join('\n\n')
    : 'Ainda não existem jogadores classificados.';

  return embed('🏆 TOP 10 DARK FF', texto);
}

// =====================================
// COMPROVATIVOS
// =====================================

function modalComprovativo() {
  const modal = new ModalBuilder()
    .setCustomId('modal_comprovativo')
    .setTitle('Enviar referência');

  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('referencia')
        .setLabel('Referência ou descrição')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(100)
    )
  );

  return modal;
}

// =====================================
// PEDIDOS DE ANÁLISE DE SAQUE
// =====================================

function modalSaque() {
  const modal = new ModalBuilder()
    .setCustomId('modal_saque')
    .setTitle('Pedido de análise');

  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('valor')
        .setLabel('Valor solicitado para análise')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(10)
    )
  );

  return modal;
}

// =====================================
// COMANDOS
// =====================================

client.on('messageCreate', async msg => {
  if (msg.author.bot || !msg.guild) return;

  const texto = msg.content.trim();
  const lower = texto.toLowerCase();

  if (lower === '!painel' || lower === '!diario') {
    return msg.channel.send({
      embeds: [painel()],
      components: botoesPainel()
    });
  }

  if (lower === '!perfil') {
    return msg.reply({ embeds: [perfil(msg.author)] });
  }

  if (lower === '!vagas') {
    return msg.reply({ embeds: [painelVagas()] });
  }

  if (lower === '!horarios') {
    return msg.reply({ embeds: [painelHorarios()] });
  }

  if (lower === '!ranking' || lower === '!placar') {
    return msg.reply({ embeds: [ranking()] });
  }

  if (lower === '!pagamento') {
    return msg.reply({ embeds: [painelPagamento()] });
  }

  // INSCRIÇÃO
  if (lower.startsWith('id ')) {
    const partes = texto.split(/\s+/);
    const idff = partes[1];

    if (!/^\d{5,15}$/.test(idff || '')) {
      return msg.reply('❌ ID FF inválido.');
    }

    const nick = partes.slice(2).join(' ') || msg.author.username;

    db.prepare(`
      UPDATE jogadores SET idff = ?, nick = ?
      WHERE id = ?
    `).run(idff, nick, msg.author.id);

    jogador(msg.author);

    return msg.reply(
      `✅ **INSCRIÇÃO CONCLUÍDA**\n` +
      `👤 ${nick}\n🆔 ${idff}`
    );
  }

  // RESERVA GRATUITA
  if (lower.startsWith('!reservar')) {
    const h = texto.split(/\s+/)[1];
    const j = jogador(msg.author);

    if (!CONFIG.HORARIOS.includes(h))
      return msg.reply('Usa: `!reservar 17:00`');

    if (!j.idff)
      return msg.reply('Primeiro regista o teu ID FF.');

    if (j.horario)
      return msg.reply(`Já tens uma reserva para ${j.horario}.`);

    const estado = db.prepare(
      'SELECT em_jogo FROM horarios WHERE horario = ?'
    ).get(h);

    if (estado.em_jogo)
      return msg.reply('🔴 Horário em jogo.');

    if (vagas(h) >= CONFIG.LIMITE)
      return msg.reply('❌ Sala cheia.');

    db.prepare(
      'INSERT INTO reservas (user_id, horario) VALUES (?, ?)'
    ).run(msg.author.id, h);

    db.prepare(
      'UPDATE jogadores SET horario = ? WHERE id = ?'
    ).run(h, msg.author.id);

    return msg.reply(`✅ Vaga registada para ${h}.`);
  }

  // COMANDOS EXCLUSIVOS DO DONO
  if (!administrador(msg)) return;

  // ADICIONAR RESULTADOS
  if (lower.startsWith('!add-placar')) {
    const user = msg.mentions.users.first();
    const partes = texto.split(/\s+/);
    const kills = Number(partes[2]);
    const booyah = lower.includes('booyah');

    if (!user)
      return msg.reply('Usa: `!add-placar @jogador 5`');

    if (!Number.isInteger(kills) || kills < 0 || kills > 100)
      return msg.reply('Quantidade de kills inválida.');

    jogador(user);

    const pontos = kills * CONFIG.PRECO_KILL +
      (booyah ? CONFIG.PRECO_BOOYAH : 0);

    db.prepare(`
      UPDATE jogadores
      SET kills = kills + ?,
          booyah = booyah + ?,
          pontos = pontos + ?
      WHERE id = ?
    `).run(kills, booyah ? 1 : 0, pontos, user.id);

    return msg.reply(
      `🏆 ${user} recebeu ${kills} kills e ${booyah ? '1 Booyah' : '0 Booyahs'}.\n` +
      `⭐ Pontos adicionados: ${pontos}`
    );
  }

  // SALA
  if (lower.startsWith('!sala')) {
    const p = texto.split(/\s+/);
    const h = p[1];
    const codigo = p[2];
    const senha = p[3];

    if (!CONFIG.HORARIOS.includes(h) || !codigo || !senha)
      return msg.reply('Usa: `!sala 17:00 CODIGO SENHA`');

    db.prepare(`
      INSERT OR REPLACE INTO salas (horario, codigo, senha)
      VALUES (?, ?, ?)
    `).run(h, codigo, senha);

    return msg.reply(`✅ Sala ${h} registada.`);
  }

  // ENVIAR SALA
  if (lower.startsWith('!confirmar-sala')) {
    const h = texto.split(/\s+/)[1];

    const sala = db.prepare(
      'SELECT * FROM salas WHERE horario = ?'
    ).get(h);

    if (!sala) return msg.reply('Sala não encontrada.');

    const lista = db.prepare(
      'SELECT user_id FROM reservas WHERE horario = ?'
    ).all(h);

    let enviados = 0;

    for (const item of lista) {
      try {
        const user = await client.users.fetch(item.user_id);

        await user.send(
          `🎮 **DARK FF DIÁRIO**\n` +
          `🕐 Horário: ${h}\n` +
          `Código: ${sala.codigo}\n` +
          `Senha: ${sala.senha}`
        );

        enviados++;
      } catch {}
    }

    return msg.reply(`✅ Enviado para ${enviados} jogadores.`);
  }

  // INICIAR
  if (lower.startsWith('!iniciar')) {
    const h = texto.split(/\s+/)[1];

    if (!CONFIG.HORARIOS.includes(h))
      return msg.reply('Horário inválido.');

    db.prepare(
      'UPDATE horarios SET em_jogo = 1 WHERE horario = ?'
    ).run(h);

    return msg.reply(`🔴 ${h} iniciado.`);
  }

  // LIBERAR
  if (lower.startsWith('!liberar')) {
    const h = texto.split(/\s+/)[1];

    if (!CONFIG.HORARIOS.includes(h))
      return msg.reply('Horário inválido.');

    db.prepare(
      'UPDATE horarios SET em_jogo = 0 WHERE horario = ?'
    ).run(h);

    return msg.reply(`🟢 ${h} liberado.`);
  }

  // CONSULTAR COMPROVATIVOS
  if (lower === '!comprovativos') {
    const lista = db.prepare(`
      SELECT * FROM pagamentos
      WHERE estado = 'PENDENTE'
      ORDER BY id DESC LIMIT 15
    `).all();

    const descricao = lista.length
      ? lista.map(p =>
          `**#${p.id}** — <@${p.user_id}>\n` +
          `Referência: ${p.referencia}\nEstado: ${p.estado}`
        ).join('\n\n')
      : 'Não existem pedidos pendentes.';

    return msg.reply({
      embeds: [embed('📋 COMPROVATIVOS PENDENTES', descricao)]
    });
  }

  // ANALISAR REGISTO
  if (lower.startsWith('!analisar')) {
    const p = texto.split(/\s+/);
    const id = Number(p[1]);
    const estado = p[2]?.toUpperCase();

    if (!Number.isInteger(id) ||
        !['APROVADO', 'REJEITADO'].includes(estado)) {
      return msg.reply('Usa: `!analisar 1 APROVADO` ou `!analisar 1 REJEITADO`');
    }

    const resultado = db.prepare(`
      UPDATE pagamentos SET estado = ?
      WHERE id = ? AND estado = 'PENDENTE'
    `).run(estado, id);

    if (!resultado.changes)
      return msg.reply('Pedido inexistente ou já analisado.');

    return msg.reply(`📋 Registo #${id}: ${estado}.`);
  }

  // CONSULTAR PEDIDOS DE SAQUE
  if (lower === '!pedidos-saque') {
    const lista = db.prepare(`
      SELECT * FROM saques
      WHERE estado = 'PENDENTE'
      ORDER BY id DESC
    `).all();

    const descricao = lista.length
      ? lista.map(s =>
          `**#${s.id}** — <@${s.user_id}>\n` +
          `Valor solicitado: ${s.valor} Kz\nEstado: ${s.estado}`
        ).join('\n\n')
      : 'Sem pedidos pendentes.';

    return msg.reply({
      embeds: [embed('💸 PEDIDOS DE ANÁLISE', descricao)]
    });
  }

  // ANALISAR PEDIDO DE SAQUE
  if (lower.startsWith('!analisar-saque')) {
    const p = texto.split(/\s+/);
    const id = Number(p[1]);
    const estado = p[2]?.toUpperCase();

    if (!Number.isInteger(id) ||
        !['APROVADO', 'REJEITADO'].includes(estado)) {
      return msg.reply('Usa: `!analisar-saque 1 APROVADO`');
    }

    const resultado = db.prepare(`
      UPDATE saques SET estado = ?
      WHERE id = ? AND estado = 'PENDENTE'
    `).run(estado, id);

    if (!resultado.changes)
      return msg.reply('Pedido inexistente ou já analisado.');

    return msg.reply(`💸 Pedido #${id}: ${estado}.`);
  }

  // LIMPAR VAGAS
  if (lower.startsWith('!limpar-vagas')) {
    const h = texto.split(/\s+/)[1];

    if (!CONFIG.HORARIOS.includes(h))
      return msg.reply('Horário inválido.');

    const limpar = db.transaction(() => {
      const lista = db.prepare(
        'SELECT user_id FROM reservas WHERE horario = ?'
      ).all(h);

      for (const item of lista) {
        db.prepare(
          'UPDATE jogadores SET horario = NULL WHERE id = ?'
        ).run(item.user_id);
      }

      db.prepare(
        'DELETE FROM reservas WHERE horario = ?'
      ).run(h);

      db.prepare(
        'DELETE FROM salas WHERE horario = ?'
      ).run(h);

      db.prepare(
        'UPDATE horarios SET em_jogo = 0 WHERE horario = ?'
      ).run(h);
    });

    limpar();

    return msg.reply(`✅ Reservas de ${h} limpas.`);
  }
});

// =====================================
// BOTÕES E MODAIS
// =====================================

client.on('interactionCreate', async inter => {

  if (inter.isButton()) {

    if (inter.customId === 'perfil')
      return inter.reply({
        embeds: [perfil(inter.user)],
        ephemeral: true
      });

    if (inter.customId === 'vagas')
      return inter.reply({
        embeds: [painelVagas()],
        ephemeral: true
      });

    if (inter.customId === 'horarios')
      return inter.reply({
        embeds: [painelHorarios()],
        ephemeral: true
      });

    if (inter.customId === 'ranking')
      return inter.reply({
        embeds: [ranking()],
        ephemeral: true
      });

    if (inter.customId === 'pagamento')
      return inter.reply({
        embeds: [painelPagamento()],
        ephemeral: true
      });

    if (inter.customId === 'saque')
      return inter.showModal(modalSaque());

  }

  if (inter.isModalSubmit()) {

    if (inter.customId === 'modal_comprovativo') {
      const referencia =
        inter.fields.getTextInputValue('referencia').trim();

      const resultado = db.prepare(`
        INSERT INTO pagamentos (user_id, referencia)
        VALUES (?, ?)
      `).run(inter.user.id, referencia);

      return inter.reply({
        content: `📋 Registo #${resultado.lastInsertRowid} recebido para análise. Não representa confirmação de pagamento.`,
        ephemeral: true
      });
    }

    if (inter.customId === 'modal_saque') {
      const valor = Number(
        inter.fields.getTextInputValue('valor')
      );

      if (!Number.isInteger(valor) || valor <= 0)
        return inter.reply({
          content: '❌ Valor inválido.',
          ephemeral: true
        });

      const resultado = db.prepare(`
        INSERT INTO saques (user_id, valor)
        VALUES (?, ?)
      `).run(inter.user.id, valor);

      return inter.reply({
        content: `📋 Pedido de análise #${resultado.lastInsertRowid} recebido. Nenhuma transferência foi realizada.`,
        ephemeral: true
      });
    }
  }
});

// =====================================
// INICIAR BOT
// =====================================

client.once('ready', () => {
  console.log('🔥 DARK FF DIÁRIO ONLINE!');
  console.log(`Bot: ${client.user.tag}`);
});

client.login(process.env.DISCORD_TOKEN);
