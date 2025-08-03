const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  name: 'saludo',
  description: 'Envía un saludo',
  execute(message, args) {
    message.reply(`👋 ¡Hola ${message.author.username}!`);
  },
  // Para slash commands
  slash(interaction) {
    interaction.reply(`👋 ¡Hola ${interaction.user.username}!`);
  },
  slashData: new SlashCommandBuilder()
    .setName('saludo')
    .setDescription('Envía un saludo'),
};
