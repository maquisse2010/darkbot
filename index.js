const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');

const registados = new Map();

const app = express();
app.get('/', (req, res) => res.send('DarkBot online!'));
app.listen(process.env.PORT || 10000, () => console.log('DarkBot a correr na porta 10000'));
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers] });

const AFRIMONEY = '964225665';
const PRECO_RESERVA = 200;
const VALOR_POR_KILL = 100;
const pendentes = new Map();
const registados = new Map();
const carteira = new Map();
const kills = new Map();

const horarios = {
  '17h': { total: 12, jogadores: [] },
  '18h': { total: 12, jogadores: [] },
  '19h': { total: 12, jogadores: [] },
  '20h': { total: 12, jogadores: [] },
  '21h': { total: 12, jogadores: [] },
  '22h': { total: 12, jogadores: [] },
};

function saldoDe(id){ return carteira.get(id) || 0; }

client.on('guildMemberAdd', async (member) => {
  const canal = member.guild.systemChannel || member.guild.channels.cache.find(c => c.name.includes('geral') || c.name.includes('chat') || c.name.includes('bem-vindo'));
  if (canal) {
    canal.send(`🎉 **BEM-VINDO AO DIÁRIO ANGOLANO DE FF, ${member}!**\n\n👋 Olá **${member.user.username}**!\n\nPara começares:\n1. \`!inscrever\`\n2. \`Id TEU_ID\`\n3. Depósito no **Afrimoney: ${AFRIMONEY}**\n\nBoa sorte! 🔥`);
  }
});

client.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;
  if (lower === '!confirmar') {
  const text = msg.content.trim();
  const lower = text.toLowerCase();

  if (lower === '!ajuda') {
    return msg.reply('**DIARIO ANGOLANO DE FF:**\n\n`!inscrever` - Começar\n`Id TEU_ID` - Mandar ID\n`!nick TEU_NICK` - Guardar nick do jogo\n`!perfil` - Ver perfil\n`!pagamento` - Ver Afrimoney\n`!saldo` - Ver carteira\n`!sacar VALOR` - Pedir saque\n`!horarios` - Ver horarios e vagas\n`!reservar HORA` - Reservar (200 Kz, tem que pagar!)\n`!placar` - Ver placar de kills\n`!kills` - Ver tuas kills');
  }

  if (lower === '!inscrever') {
    return msg.reply('👋 **BORA TE INSCREVER!**\n1. Manda ID: `Id TEU_ID`\n2. Guarda nick: `!nick TEU_NICK`');
  }

  if (lower.startsWith('!nick ')) {
    const nick = text.split(' ').slice(1).join(' ');
    const dados = registados.get(msg.author.id) || {};
    dados.nickJogo = nick;
    registados.set(msg.author.id, dados);
    return msg.reply(`✅ **NICK GUARDADO!**\n👤 Discord: **${msg.author.username}**\n🎮 Nick do jogo: **${nick}**`);
  }

  if (lower === '!perfil') {
    const dados = registados.get(msg.author.id);
    const s = saldoDe(msg.author.id);
    const k = kills.get(msg.author.id) || 0;
    if (!dados) return msg.reply('Ainda não estás registado! Faz `!inscrever`');
    return msg.reply(`👤 **TEU PERFIL**\n\n💬 Discord: **${msg.author.username}**\n🎮 Nick: **${dados.nickJogo || 'Sem nick'}**\n🆔 ID: **${dados.idFF || 'Sem ID'}**\n💳 Saldo: **${s} Kz**\n🔫 Kills: **${k}** - Ganhaste **${k * VALOR_POR_KILL} Kz** em kills`);
  }

  if (lower.startsWith('id ') || lower.startsWith('id:')) {
    const idFF = text.split(/[\s:]+/)[1];
    if (!idFF) return msg.reply('Manda assim: `Id TEU_ID`');
    const dados = registados.get(msg.author.id) || {};
    dados.idFF = idFF;
    registados.set(msg.author.id, dados);
    pendentes.set(msg.author.id, idFF);
    return msg.reply(`✅ **ID RECEBIDO!**\n👤 ${msg.author.username} - ID: **${idFF}**\n💰 Faz depósito no **Afrimoney: ${AFRIMONEY}**`);
  }

  if (lower.startsWith('!confirmar') || lower.startsWith('!pago')) {
    const alvo = msg.mentions.users.first();
    const partes = text.split(' ');
    const valor = parseInt(partes[2]) || 0;
    if (!alvo) return msg.reply('Marca assim: `!confirmar @jogador VALOR`');
    const idFF = pendentes.get(alvo.id);
    if (!idFF) return msg.reply(`O jogador ${alvo.username} ainda não mandou o ID.`);
    pendentes.delete(alvo.id);
    const dados = registados.get(alvo.id) || {};
    dados.idFF = idFF;
    registados.set(alvo.id, dados);
    const novoSaldo = saldoDe(alvo.id) + valor;
    carteira.set(alvo.id, novoSaldo);
    return msg.reply(`🎉 **PAGAMENTO CONFIRMADO!**\n👤 ${alvo.username} - ID: ${idFF}\n💰 Depositado: **${valor} Kz**\n💳 Saldo: **${novoSaldo} Kz**\n✅ JÁ PODE RESERVAR!`);
  }

  if (lower === '!saldo' || lower === '!carteira') {
    const s = saldoDe(msg.author.id);
    return msg.reply(`💳 **TUA CARTEIRA: ${s} Kz**\n🔫 Kills: ${kills.get(msg.author.id) || 0}`);
  }

  if (lower === '!lista') {
    if (registados.size === 0) return msg.reply('Ainda ninguém registado.');
    let lista = '📋 **JOGADORES:**\n';
    for (const [userId, dados] of registados) {
      lista += `• <@${userId}> - Nick: ${dados.nickJogo || 'Sem nick'} - ID: ${dados.idFF || '?'} - Carteira: ${saldoDe(userId)} Kz - Kills: ${kills.get(userId) || 0}\n`;
    }
    return msg.reply(lista);
  }

  
if (lower === '!pagamento') {
  return msg.reply(
    '💳 **PAGAMENTO — DARK FF DIÁRIO**\n\n' +
    '👑 Modalidade: **SOLO**\n' +
    '💰 Valor anunciado: **600 Kz por vaga**\n\n' +
    '📌 Para informações sobre pagamento,\n' +
    'contacta a organização.\n\n' +
    '⏳ A confirmação é feita pela organização.\n\n' +
    '🏆 **DARK FF DIÁRIO**'
  );
}

  }

  if (lower.startsWith('!sacar')) {
    const valor = parseInt(text.split(' ')[1]);
    if (!valor) return msg.reply('Escreve assim: `!sacar VALOR`');
    const s = saldoDe(msg.author.id);
    if (s < valor) return msg.reply(`❌ **SALDO INSUFICIENTE!** Tens: **${s} Kz**`);
    carteira.set(msg.author.id, s - valor);
    return msg.reply(`💸 **SAQUE APROVADO!** Sacaste: **${valor} Kz**\n💳 Ficou: **${s - valor} Kz**`);
  }

  if (lower.startsWith('!kill')) {
    const alvo = msg.mentions.users.first();
    const partes = text.split(' ');
    const qtd = parseInt(partes[2]) || 1;
    if (!alvo) return msg.reply('Marca assim: `!kill @jogador 3`');
    const total = (kills.get(alvo.id) || 0) + qtd;
    kills.set(alvo.id, total);
    const ganho = qtd * VALOR_POR_KILL;
    const novoSaldo = saldoDe(alvo.id) + ganho;
    carteira.set(alvo.id, novoSaldo);
    const dados = registados.get(alvo.id) || {};
    return msg.reply(`🔫 **KILL REGISTADA!**\n\n🎮 Jogador: **${dados.nickJogo || alvo.username}**\n🔫 +${qtd} kill(s)\n🏆 Total: **${total}**\n💰 Ganhou: **${ganho} Kz**\n💳 Saldo: **${novoSaldo} Kz**`);
  }

  if (lower === '!placar' || lower === '!ranking') {
    if (kills.size === 0) return msg.reply('Ainda não há kills! Faz `!kill @jogador 1`');
    const ordenado = [...kills.entries()].sort((a,b) => b[1] - a[1]).slice(0, 10);
    let txt = '🏆 **PLACAR DE KILLS - LIVE DIÁRIO ANGOLANO DE FF**\n\n';
    let pos = 1;
    for (const [userId, totalKills] of ordenado) {
      const dados = registados.get(userId) || {};
      const nick = dados.nickJogo || `<@${userId}>`;
      const premio = totalKills * VALOR_POR_KILL;
      const medalha = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : `${pos}º`;
      txt += `${medalha} **${nick}** - ${totalKills} kills - **${premio} Kz**\n`;
      pos++;
    }
    txt += `\n💰 Cada kill vale ${VALOR_POR_KILL} Kz`;
    return msg.reply(txt);
  }

  if (lower === '!kills') {
    const k = kills.get(msg.author.id) || 0;
    return msg.reply(`🔫 **TUAS KILLS:** ${k} kills - Ganhaste **${k * VALOR_POR_KILL} Kz**`);
  }

  if (lower === '!reset-placar' || lower === '!zerar-placar') {
    kills.clear();
    return msg.reply('🔄 **PLACAR ZERADO!** Pronto para a próxima live!');
  }

  if (lower === '!horarios' || lower === '!vagas') {
    let txt = '🕐 **HORARIOS DE HOJE**\n\n';
    for (const h of ['17h','18h','19h','20h','21h','22h']) {
      const livres = horarios[h].total - horarios[h].jogadores.length;
      const status = livres > 0 ? `✅ ${livres} vagas livres` : '❌ LOTADO';
      txt += `**${h}** - ${status} (${horarios[h].jogadores.length}/${horarios[h].total})\n`;
    }
    txt += `\n💰 Reserva: ${PRECO_RESERVA} Kz - Tens que pagar primeiro!\nPara reservar: \`!reservar 19h\``;
    return msg.reply(txt);
  }

  if (lower === '!confirmar') {
  
   if (lower.startsWith('!reservar')) {
    let hora = text.split(' ')[1];
    if (!hora) return msg.reply('Escreve assim: `!reservar 19h`');
    hora = hora.toLowerCase().replace('h','') + 'h';
    if (!horarios[hora]) return msg.reply('Horario inválido! Usa: 17h, 18h, 19h, 20h, 21h, 22h');
    const dados = registados.get(msg.author.id);
    if (!dados || !dados.idFF) return msg.reply(`❌ **TENS QUE PAGAR PRIMEIRO PARA RESERVAR!**\nFaz \`!inscrever\`, manda \`Id TEU_ID\` e paga no **Afrimoney: ${AFRIMONEY}**`);
    const s = saldoDe(msg.author.id);
    if (s < PRECO_RESERVA) return msg.reply(`❌ **SALDO INSUFICIENTE!**\nTens: **${s} Kz**\nReserva custa: **${PRECO_RESERVA} Kz**`);
    if (horarios[hora].jogadores.includes(msg.author.id)) return msg.reply(`Já estás reservado nas ${hora}!`);
    if (horarios[hora].jogadores.length >= horarios[hora].total) return msg.reply(`❌ **${hora} ESTÁ LOTADO!**`);
    carteira.set(msg.author.id, s - PRECO_RESERVA);
    horarios[hora].jogadores.push(msg.author.id);
    const livres = horarios[hora].total - horarios[hora].jogadores.length;
    return msg.reply(`✅ **RESERVA CONFIRMADA!**\n\n👤 ${msg.author.username}\n🕐 Horário: **${hora}**\n💰 Pagaste: **${PRECO_RESERVA} Kz**\n💳 Saldo: **${s - PRECO_RESERVA} Kz**\n🎟️ Vagas que faltam: **${livres}**`);
  }

  if (lower.startsWith('!cancelar')) {
    let hora = text.split(' ')[1];
    if (!hora) return msg.reply('Escreve: `!cancelar 19h`');
    hora = hora.toLowerCase().replace('h','') + 'h';
    if (!horarios[hora]) return msg.reply('Horario inválido!');
    horarios[hora].jogadores = horarios[hora].jogadores.filter(id => id !== msg.author.id);
    return msg.reply(`Reserva das ${hora} cancelada.`);
  }


    
if (comando === 'vagas') {
  const LIMITE = 48;

  const confirmados = Object.values(jogadores)
    .filter(j =>
      j.inscrito &&
      j.pagamento === 'Confirmado manualmente'
    );

  const ocupadas = confirmados.length;
  const disponiveis = Math.max(0, LIMITE - ocupadas);

  const embed = new EmbedBuilder()
    .setColor('#00BFFF')
    .setTitle('🎮 DARK FF — VAGAS SOLO')
    .addFields(
      { name: '👥 Vagas ocupadas', value: String(ocupadas), inline: true },
      { name: '🟢 Vagas disponíveis', value: String(disponiveis), inline: true },
      { name: '🎟️ Capacidade', value: String(LIMITE), inline: true }
    )
    .setFooter({ text: 'DARK FF DIÁRIO 🇦🇴' });

  return msg.reply({ embeds: [embed] });
}

    
if (comando === 'pagos') {
  if (!administrador(msg)) {
    return msg.reply('⛔ Apenas a administração pode consultar esta lista.');
  }

  const confirmados = Object.values(jogadores)
    .filter(j =>
      j.inscrito &&
      j.pagamento === 'Confirmado manualmente'
    );

  const embed = new EmbedBuilder()
    .setColor('#00C853')
    .setTitle('✅ JOGADORES CONFIRMADOS')
    .setDescription(
      confirmados.length
        ? confirmados.map((j, i) =>
            `**${i + 1}. ${j.nick}**\n🆔 ID FF: ${j.idFF}`
          ).join('\n\n')
        : 'Ainda não existem inscrições confirmadas.'
    )
    .setFooter({
      text: `Total: ${confirmados.length} jogadores • DARK FF 🇦🇴`
    });

  return msg.reply({ embeds: [embed] });
}


    
if (comando === 'admin') {
  if (!administrador(msg)) {
    return msg.reply('⛔ Apenas administradores podem abrir este painel.');
  }

  const embed = new EmbedBuilder()
    .setColor('#8A2BE2')
    .setTitle('👑 PAINEL ADMIN — DARK FF')
    .setDescription('Central de controlo do diário.')
    .addFields(
      { name: '👥 Inscrições', value: '`!lista`', inline: true },
      { name: '✅ Confirmados', value: '`!pagos`', inline: true },
      { name: '🎟️ Vagas', value: '`!vagas`', inline: true },
      { name: '🕒 Horários', value: '`!horarios`', inline: true },
      { name: '🎮 Publicar sala', value: '`!sala CODIGO SENHA`', inline: true },
      { name: '🏆 Ranking', value: '`!ranking`', inline: true }
    )
    .setFooter({ text: 'DARK FF DIÁRIO 🇦🇴' });

  return msg.reply({ embeds: [embed] });
}

   
if (comando === 'resultado') {
  if (!administrador(msg)) {
    return msg.reply('⛔ Apenas administradores podem publicar resultados.');
  }

  const embed = new EmbedBuilder()
    .setColor('#FFD700')
    .setTitle('🏆 RESULTADOS — DARK FF DIÁRIO')
    .setDescription(
      args.length
        ? args.join(' ')
        : 'A administração ainda não publicou os resultados.'
    )
    .setFooter({ text: 'DARK FF DIÁRIO 🇦🇴' });

  return msg.channel.send({ embeds: [embed] });
}
 



  if (lower === '!sala') {
    return msg.reply('🎮 **SALA AINDA NAO CRIADA**\nA sala sera criada 30min antes.');
  }
});

client.login(process.env.DISCORD_TOKEN);
client.once('ready', () => console.log(`Logged in as ${client.user.tag}`));
