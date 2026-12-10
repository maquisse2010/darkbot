const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');
const app = express();
app.get('/', (req,res)=>res.send('DarkBot online!'));
app.listen(process.env.PORT || 3000);

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

client.on('ready', () => {
  console.log('DarkBot logado como ' + client.user.tag);
});

client.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;
  if (msg.content.startsWith('!inscrever')) {
    msg.reply('✅ Inscrição recebida! Manda teu nome no FF + teu ID do FF. Depois manda o comprovativo do Afrimoney.');
  }
  if (msg.content.startsWith('!pagamento')) {
    msg.reply('💰 Para pagar: Afrimoney para o número que o admin mandar. Depois envia aqui o print do comprovativo.');
  }
  if (msg.content.startsWith('!sala')) {
    msg.reply('🎮 A sala personalizada será enviada aqui quando o admin criar no FF. Fica atento!');
  }
  if (msg.content === '!ajuda') {
    msg.reply('Comandos: !inscrever, !pagamento, !sala, !ajuda');
  }
});

client.login(process.env.DISCORD_TOKEN);
