const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, PermissionsBitField } = require('discord.js');
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('DarkBot online!'));
app.listen(process.env.PORT || 10000, () => console.log('DarkBot a correr'));

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

const AFRIMONEY = '964225665';
const PRECO_VAGA = 550;
const PRECO_KILL = 100;
const PRECO_BOOYAH = 500;
const jogadores = new Map();
const vagas = new Map();
const salas = new Map();
const emJogo = new Set();
const HORARIOS = ['16:00','17:00','18:00','19:00'];

function getJogador(user){ if(!jogadores.has(user.id)) jogadores.set(user.id,{idFF:'',nick:user.username,carteira:0,kills:0,booyah:0,pago:false,vaga:null,horario:null}); return jogadores.get(user.id); }
function isDono(inter){ return inter.member?.permissions.has(PermissionsBitField.Flags.Administrator); }

function embedDiario(){
  return new EmbedBuilder().setTitle('🏆 DARK FF DIÁRIO - SOLO').setDescription('**DIÁRIO SOLO • ANGOLA • COMUNIDADE FREE FIRE**')
  .addFields(
    {name:'💰 Inscrição', value:'**GRÁTIS - Clica em 📝 Inscrever-se**', inline:true},
    {name:'🎟️ Reserva de Vaga - Para Jogar', value:'**550 Kz**', inline:true},
    {name:'🎯 Kill', value:'**100 Kz**', inline:true},
    {name:'👑 Booyah', value:'**500 Kz + kills**', inline:true},
    {name:'⚠️ Apenas Full Mobile', value:'Emuladores e mobiladores proibidos.'}
  ).setColor(0xFFD700).setFooter({text:'1 Sala - 30 Jogadores • Via Afrimoney'});
}
function embedPagamento(){
  return new EmbedBuilder().setTitle('💰 PAGAMENTO - AFRIMONEY').setDescription(`**Para jogar o diário, reserva a tua vaga:**\n\n**Afrimoney: ${AFRIMONEY}**\nNome: DARK\n**Valor da Reserva: ${PRECO_VAGA} Kz**\n\nDepois manda o comprovativo. Só joga quem o dono confirmar!`).setColor(0x00C853);
}
function embedCarteira(user){
  const j = getJogador(user);
  return new EmbedBuilder().setTitle(`💳 CARTEIRA - ${j.nick}`).setDescription(`**Jogador:** ${user}\n**ID FF:** ${j.idFF || 'Ainda não registado'}\n**Nick:** ${j.nick}`)
  .addFields(
    {name:'💰 Saldo', value:`**${j.carteira} Kz**`, inline:true},
    {name:'🎯 Kills', value:`**${j.kills}**`, inline:true},
    {name:'👑 Booyahs', value:`**${j.booyah}**`, inline:true},
    {name:'🎟️ Vaga', value: j.vaga ? `**${j.horario} - Reservada**` : '**Sem vaga**', inline:true},
    {name:'✅ Pagamento', value: j.pago ? '**CONFIRMADO ✅**' : '**Pendente ⏳**', inline:true}
  ).setColor(0x0091FF);
}
function embedVagas(){
  let txt = '';
  for(const h of HORARIOS){
    const qtd = vagas.get(h)?.size || 0;
    const status = emJogo.has(h) ? '🔴 EM JOGO' : `🟢 ${30-qtd}/30 vagas livres`;
    txt += `**${h}** - ${status}\n`;
  }
  return new EmbedBuilder().setTitle('🎟️ VAGAS - DARK FF DIÁRIO').setDescription(txt + `\n**Reserva para jogar:** ${PRECO_VAGA} Kz por vaga\nUsa \`!reservar 17:00\` para reservar.`).setColor(0xFF6D00);
}
function embedHorarios(){
  const livres = HORARIOS.filter(h=>!emJogo.has(h));
  const ocup = HORARIOS.filter(h=>emJogo.has(h));
  let desc = `**Horários disponíveis (${livres.join(', ') || 'nenhum'})**\n`;
  if(ocup.length) desc += `\nO horário das ${ocup.join(', ')} já está em jogo.`;
  desc += `\n\nHorários: **16:00, 17:00, 18:00, 19:00**`;
  return new EmbedBuilder().setTitle('🕐 HORÁRIOS').setDescription(desc).setColor(0x7C4DFF);
}
function botoesPrincipal(){
  const linha1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('btn_inscrever').setLabel('📝 Inscrever-se').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('btn_horarios').setLabel('🕐 Horários').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('btn_vagas').setLabel('🎟️ Vagas').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('btn_carteira').setLabel('💳 Carteira').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('btn_pagamento').setLabel('💰 Pagamento').setStyle(ButtonStyle.Success)
  );
  const linha2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('btn_sacar').setLabel('💸 Sacar').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('btn_confirmar').setLabel('✅ CONFIRMADO - Só Dono').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('btn_sala').setLabel('🎮 Enviar Sala - Só Dono').setStyle(ButtonStyle.Primary)
  );
  return [linha1, linha2];
}
function botoesConfirmarReserva(discordId){
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`confirmar_${discordId}`).setLabel('✅ CONFIRMAR PAGAMENTO - Só Dono').setStyle(ButtonStyle.Success)
  );
}

client.on('messageCreate', async (msg) => {
  if(msg.author.bot) return;
  const text = msg.content.trim();
  const lower = text.toLowerCase();
  if(lower === '!painel' || lower === '!diario') return msg.channel.send({embeds:[embedDiario()], components:botoesPrincipal()});
  if(lower === '!pagamento') return msg.reply({embeds:[embedPagamento()]});
  if(lower === '!carteira') return msg.reply({embeds:[embedCarteira(msg.author)]});
  if(lower === '!vagas') return msg.reply({embeds:[embedVagas()]});
  if(lower === '!horarios') return msg.reply({embeds:[embedHorarios()]});
  if(lower.startsWith('id ')){
    const partes = text.split(' ');
    const idFF = partes[1];
    const nick = partes.slice(2).join(' ') || msg.author.username;
    const j = getJogador(msg.author); j.idFF = idFF; j.nick = nick;
    return msg.reply(`✅ **INSCRIÇÃO GRÁTIS FEITA!**\n👤 Nick: **${nick}**\n🆔 ID FF: **${idFF}**\n\nAgora reserva para jogar: \`!reservar 17:00\` - **${PRECO_VAGA} Kz**`);
  }
  if(lower.startsWith('!reservar')){
    const h = text.split(' ')[1];
    if(!HORARIOS.includes(h)) return msg.reply('Usa: `!reservar 17:00`');
    if(emJogo.has(h)) return msg.reply(`❌ O horário das **${h}** já está em jogo.\nHorário disponível (${HORARIOS.filter(x=>!emJogo.has(x)).join(', ')})`);
    const j = getJogador(msg.author);
    if(!j.idFF) return msg.reply('Primeiro clica em 📝 Inscrever-se ou manda: `Id 2222222222 TeuNick`');
    if(!vagas.has(h)) vagas.set(h, new Set());
    if(vagas.get(h).size >= 30) return msg.reply(`❌ Sala das ${h} cheia!`);
    vagas.get(h).add(msg.author.id); j.vaga = true; j.horario = h;
    return msg.reply({content:`✅ **VAGA RESERVADA PARA JOGAR!**\n🕐 Horário: **${h}**\n👤 ${j.nick} - ${j.idFF}\n\n💰 Paga **${PRECO_VAGA} Kz** no Afrimoney **${AFRIMONEY}** e manda comprovativo.\n⏳ A espera da confirmação do dono...`, components:[botoesConfirmarReserva(msg.author.id)]});
  }
  if(lower.startsWith('!sacar')){
    const valor = Number(text.split(' ')[1]);
    const j = getJogador(msg.author);
    if(!valor || valor <= 0) return msg.reply('Usa: `!sacar 1000`');
    if(j.carteira < valor) return msg.reply(`❌ Tens só **${j.carteira} Kz**`);
    j.carteira -= valor;
    return msg.channel.send({embeds:[new EmbedBuilder().setTitle('💸 Saque realizado').setDescription(`${msg.author}\n**${j.idFF}**\n\n**${valor} Kz**`).setColor(0xFFD700).setFooter({text:`DARK FF DIÁRIO • ${j.nick}`})]});
  }
  if(lower.startsWith('!placar')){
    const j = getJogador(msg.author);
    return msg.reply({embeds:[new EmbedBuilder().setTitle(`🏆 PLACAR - ${j.nick}`).setDescription(`ID: ${j.idFF}\nKills: **${j.kills}**\nBooyah: **${j.booyah}**\nSaldo: **${j.carteira} Kz**`).setColor(0xFFD700)]});
  }
  const isAdmin = msg.member?.permissions.has(PermissionsBitField.Flags.Administrator);
  if(!isAdmin) return;
  if(lower.startsWith('!confirmar-pagamento')){
    const user = msg.mentions.users.first(); if(!user) return msg.reply('Usa: `!confirmar-pagamento @jogador`');
    const j = getJogador(user); j.pago = true;
    return msg.reply(`✅ **CONFIRMADO!**\n${user} - **${j.nick}** pagou **${PRECO_VAGA} Kz** e já pode jogar o diário!`);
  }
  if(lower.startsWith('!confirmar-sala')){
    const horario = text.split(' ')[1]; const sala = salas.get(horario);
    if(!sala) return msg.reply(`Sem sala para ${horario}`);
    let enviados = 0;
    for(const id of [...(vagas.get(horario) || [])]){
      const j = jogadores.get(id);
      if(j?.pago){
        try{ const u = await client.users.fetch(id); await u.send(`🎮 **CÓDIGO DA SALA - DARK FF ${horario}**\nCódigo: **${sala.codigo}**\nSenha: **${sala.senha}**`); enviados++; }catch(e){}
      }
    }
    return msg.reply(`✅ Código enviado para **${enviados} jogadores** confirmados no ${horario}.`);
  }
  if(lower.startsWith('!sala')){
    const p = text.split(' '); const horario = p[1]; const codigo = p[2]; const senha = p[3] || 'sem senha';
    if(!horario || !codigo) return msg.reply('Usa: `!sala 17:00 CODIGO SENHA`');
    salas.set(horario, {codigo, senha});
    return msg.reply(`✅ **SALA GUARDADA!** ${horario} - Código: **${codigo}** Senha: **${senha}**\nUsa \`!confirmar-sala ${horario}\` para enviar só para confirmados.`);
  }
  if(lower.startsWith('!add-placar')){
    const user = msg.mentions.users.first(); if(!user) return msg.reply('Usa: `!add-placar @jogador 5 booyah`');
    const kills = Number(text.split(' ')[2] || 0); const booyah = text.includes('booyah');
    const j = getJogador(user); j.kills += kills; if(booyah) j.booyah++;
    let ganho = kills*PRECO_KILL + (booyah?PRECO_BOOYAH:0); j.carteira += ganho;
    return msg.reply(`🏆 **PLACAR!** ${user} +${kills} kills ${booyah?'+ Booyah':''} = **${ganho} Kz** - Saldo **${j.carteira} Kz**`);
  }
  if(lower.startsWith('!iniciar')){ const h = text.split(' ')[1]; emJogo.add(h); return msg.reply(`🔴 **${h} já está em jogo!**`); }
  if(lower.startsWith('!liberar')){ const h = text.split(' ')[1]; emJogo.delete(h); return msg.reply(`🟢 **${h} liberado!**`); }
});

client.on('interactionCreate', async (inter) => {
  try{
    if(inter.isButton()){
      if(inter.customId.startsWith('confirmar_')){
        if(!isDono(inter)) return inter.reply({content:'❌ Só o dono pode confirmar! Espera ele confirmar o teu pagamento.', ephemeral:true});
        const discordId = inter.customId.replace('confirmar_','');
        const j = jogadores.get(discordId);
        if(!j) return inter.reply({content:'Jogador não encontrado.', ephemeral:true});
        j.pago = true;
        return inter.update({content:`✅ **CONFIRMADO PELO DONO!**\n👤 ${j.nick} - ${j.idFF} pagou **${PRECO_VAGA} Kz** e já pode jogar o diário!`, components:[]});
      }
      if(inter.customId==='btn_inscrever'){
        const modal = new ModalBuilder().setCustomId('modal_inscrever').setTitle('Inscrever-se no Diário');
        modal.addComponents(
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('idff').setLabel('Teu ID FF - Ex: 2222222222').setStyle(TextInputStyle.Short).setRequired(true)),
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('nick').setLabel('Teu Nick no FF').setStyle(TextInputStyle.Short).setRequired(true))
        );
        return inter.showModal(modal);
      }
      if(inter.customId==='btn_horarios') return inter.reply({embeds:[embedHorarios()], ephemeral:true});
      if(inter.customId==='btn_vagas') return inter.reply({embeds:[embedVagas()], ephemeral:true});
      if(inter.customId==='btn_carteira') return inter.reply({embeds:[embedCarteira(inter.user)], ephemeral:true});
      if(inter.customId==='btn_pagamento') return inter.reply({embeds:[embedPagamento()], ephemeral:true});
      if(inter.customId==='btn_sacar'){
        const j = getJogador(inter.user);
        return inter.reply({content:`💸 Tens **${j.carteira} Kz** na carteira.\nPara sacar usa: \`!sacar 1000\``, ephemeral:true});
      }
      if(inter.customId==='btn_confirmar'){
        if(!isDono(inter)) return inter.reply({content:'❌ Só o dono pode usar isto.', ephemeral:true});
        return inter.reply({content:'Usa: `!confirmar-pagamento @jogador` ou clica no botão ✅ CONFIRMAR na reserva do jogador.', ephemeral:true});
      }
      if(inter.customId==='btn_sala'){
        if(!isDono(inter)) return inter.reply({content:'❌ Só o dono pode usar isto.', ephemeral:true});
        return inter.reply({content:'Usa:\n`!sala 17:00 CODIGO SENHA`\nDepois: `!confirmar-sala 17:00`', ephemeral:true});
      }
    }
    if(inter.isModalSubmit() && inter.customId==='modal_inscrever'){
      const idFF = inter.fields.getTextInputValue('idff');
      const nick = inter.fields.getTextInputValue('nick');
      const j = getJogador(inter.user);
      j.idFF = idFF; j.nick = nick;
      return inter.reply({content:`✅ **INSCRIÇÃO GRÁTIS FEITA!**\n👤 Nick: **${nick}**\n🆔 ID FF: **${idFF}**\n\nAgora reserva para jogar: \`!reservar 17:00\` - **${PRECO_VAGA} Kz**`, ephemeral:true});
    }
  }catch(e){
    console.error(e);
    if(!inter.replied && !inter.deferred) inter.reply({content:'❌ Deu erro, tenta outra vez.', ephemeral:true}).catch(()=>{});
  }
});

client.once('ready', () => console.log(`✅ DarkBot online como ${client.user.tag}`));
client.login(process.env.TOKEN);
