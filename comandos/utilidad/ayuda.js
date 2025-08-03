const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  name: 'ayuda',
  description: 'Muestra todos los comandos disponibles',
  execute(message) {
    const comandos = message.client.commands.map(cmd => `#${cmd.name}: ${cmd.description || 'Sin descripción'}`);
    message.reply('📋 Comandos disponibles:\n' + comandos.join('\n'));
  },
  // Para slash commands
  slash(interaction) {
    const comandos = interaction.client.commands.map(cmd => `/${cmd.name}: ${cmd.description || 'Sin descripción'}`);
    interaction.reply('📋 Comandos disponibles:\n' + comandos.join('\n'));
  },
  slashData: new SlashCommandBuilder()
    .setName('ayuda')
    .setDescription('Muestra todos los comandos disponibles'),
};
