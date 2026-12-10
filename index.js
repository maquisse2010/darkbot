const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('DarkBot online!'));
app.listen(process.env.PORT || 10000, () => console.log('DarkBot a correr na porta 10000'));
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

const AFRIMONEY = '964225665';

client.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;
  const text = msg.content.trim();
  const lower = text.toLowerCase();

  if (lower === '!ajuda') {
    return msg.reply('**DIARIO ANGOLANO DE FF - COMANDOS:**\n\n`Id TEU_ID` - Ex: `Id 10383041394`\n`!inscrever NOME ID` - Ex: `!inscrever Darkness 10383041394`\n`!pagamento` - Ver como pagar\n`!sacar VALOR` - Ex: `!sacar 5000` para pedir saque\n`!sala` - Ver sala\n`!ajuda` - Ver comandos');
  }

  if (lower.startsWith('id ') || lower.startsWith('id:')) {
    const id = text.split(/[\s:]+/)[1];
    if (!id) return msg.reply('Manda assim: `Id 10383041394`');
    return msg.reply(`✅ **ID RECEBIDO!**\n\n👤 Jogador: **${msg.author.username}**\n🆔 ID FF: **${id}**\n\n💰 **PARA TE INSCREVERES, FAZ O DEPOSITO:**\n**Afrimoney: ${AFRIMONEY}**\nNome: DARK\n\nDepois manda o comprovativo aqui.`);
  }

  if (lower.startsWith('!inscrever')) {
    const partes = text.split(' ');
    const nome = partes[1];
    const id = partes[2];
    if (!nome || !id) return msg.reply('Escreve assim: `!inscrever Darkness 10383041394` ou só `Id 10383041394`');
    return msg.reply(`✅ **INSCRICAO CONFIRMADA!**\n👤 Nome: **${nome}**\n🆔 ID FF: **${id}**\n\n💰 Faz o deposito no **Afrimoney: ${AFRIMONEY}** para confirmar a vaga.`);
  }

  if (lower === '!pagamento') {
    return msg.reply(`💰 **PAGAMENTO - DIARIO ANGOLANO DE FF**\n\n**Afrimoney: ${AFRIMONEY}**\nNome: DARK\n\nFaz o deposito e manda o comprovativo aqui no chat.`);
  }

  if (lower.startsWith('!sacar')) {
    const partes = text.split(' ');
    const valor = partes[1];
    if (!valor) return msg.reply('Escreve assim: `!sacar VALOR`\nExemplo: `!sacar 5000` para sacar 5000 Kz');
    return msg.reply(`💸 **PEDIDO DE SAQUE RECEBIDO!**\n\n👤 Jogador: **${msg.author.username}**\n💰 Quer sacar: **${valor} Kz**\n\n⏳ Aguarda, a staff vai confirmar o teu saque. Manda o teu ID e Afrimoney para receber.`);
  }

  if (lower === '!sala') {
    return msg.reply('🎮 **SALA AINDA NAO CRIADA**\nA sala sera criada 30min antes do torneio. Fica atento!');
  }
});

client.login(process.env.DISCORD_TOKEN);
client.once('ready', () => console.log(`Logged in as ${client.user.tag}`));
