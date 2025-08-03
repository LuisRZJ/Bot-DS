const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'ping',
  description: 'Responde con Pong usando un Embed',

  // Función auxiliar para construir el Embed
  createEmbed(user) {
    return new EmbedBuilder()
      .setColor('#ffb07a')
      .setTitle('🏓 Pong!')
      .setDescription('El bot está activo y responde correctamente.')
      .setTimestamp()
      .setFooter({ text: `Solicitado por ${user.tag}`, iconURL: user.displayAvatarURL() });
  },

  // Comando con prefijo
  execute(message) {
    const embed = this.createEmbed(message.author);
    message.reply({ embeds: [embed] });
  },

  // Comando tipo slash
  slash(interaction) {
    const embed = this.createEmbed(interaction.user);
    interaction.reply({ embeds: [embed] });
  },

  // Registro del comando slash
  slashData: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Responde con Pong usando un Embed'),
};
