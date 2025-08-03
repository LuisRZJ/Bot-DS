const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
require('dotenv').config();

const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID;

module.exports = {
  name: 'eliminar-usuario',
  description: 'Expulsa o banea a un usuario del servidor (solo administradores)',
  async execute(message, args) {
    // Verificar permisos de administrador
    if (!message.member.permissions.has('Administrator')) {
            const embed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Permisos Insuficientes')
                .setDescription('No tienes permisos de administrador para usar este comando.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

    if (args.length < 2) {
      const embed = new EmbedBuilder()
          .setColor(0xFF0000)
          .setTitle('❌ Uso Incorrecto')
          .setDescription('Debes especificar el tipo de acción y el usuario.')
          .addFields(
              { name: 'Uso', value: '`#eliminar-usuario [expulsar|banear] @usuario`', inline: false },
              { name: 'Acción', value: '`expulsar` o `banear`', inline: true },
              { name: 'Usuario', value: 'Mención al usuario objetivo o nombre exacto', inline: true }
          )
          .setTimestamp();
      return message.reply({ embeds: [embed] });
    }

    const action = args[0].toLowerCase();
    if (!['expulsar', 'banear'].includes(action)) {
      const embed = new EmbedBuilder()
          .setColor(0xFF0000)
          .setTitle('❌ Acción Inválida')
          .setDescription('La acción debe ser `expulsar` o `banear`.')
          .setTimestamp();
      return message.reply({ embeds: [embed] });
    }

    const userInput = args[1];
    const reason = args.slice(2).join(' ') || 'Sin razón proporcionada';
    let targetMember;

    // Buscar por mención
    if (message.mentions.members.size > 0) {
      targetMember = message.mentions.members.first();
    } else {
      // Buscar por nombre
      targetMember = message.guild.members.cache.find(
        member => member.user.username.toLowerCase() === userInput.toLowerCase() ||
                  member.displayName.toLowerCase() === userInput.toLowerCase()
      );
    }

    if (!targetMember) {
      const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Usuario No Encontrado')
        .setDescription('No se encontró al usuario especificado.')
        .addFields(
          { name: 'Sugerencia', value: 'Asegúrate de mencionar al usuario correctamente o escribir su nombre exacto.', inline: false }
        )
        .setTimestamp();
      return message.reply({ embeds: [embed] });
    }

    // Verificar que no se esté intentando eliminar al propio usuario o al bot
    if (targetMember.id === message.author.id) {
      const embed = new EmbedBuilder()
          .setColor(0xFF0000)
          .setTitle('❌ Auto-eliminación Detectada')
          .setDescription('No puedes eliminarte a ti mismo.')
          .setTimestamp();
      return message.reply({ embeds: [embed] });
    }

    if (targetMember.id === message.client.user.id) {
      const embed = new EmbedBuilder()
          .setColor(0xFF0000)
          .setTitle('❌ Eliminación del Bot')
          .setDescription('No puedes eliminarme usando este comando.')
          .setTimestamp();
      return message.reply({ embeds: [embed] });
    }

    // Verificar jerarquía de roles
    if (targetMember.roles.highest.position >= message.member.roles.highest.position) {
      const embed = new EmbedBuilder()
          .setColor(0xFF0000)
          .setTitle('❌ Jerarquía de Roles')
          .setDescription('No puedes eliminar a alguien con un rol igual o superior al tuyo.')
          .setTimestamp();
      return message.reply({ embeds: [embed] });
    }

    const actionText = action === 'expulsar' ? 'expulsar' : 'banear';
    
    const confirmEmbed = new EmbedBuilder()
        .setColor(0xFFA500)
        .setTitle('⚠️ Confirmación Requerida')
        .setDescription(`¿Estás seguro de que deseas **${actionText}** a ${targetMember.user.tag}?
**Razón:** ${reason}
Esta acción es irreversible.`)
        .addFields(
            { name: 'Usuario', value: targetMember.user.tag, inline: true },
            { name: 'Acción', value: actionText.toUpperCase(), inline: true },
            { name: 'Tiempo límite', value: '30 segundos', inline: true }
        )
        .setTimestamp();
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_yes')
                .setLabel('Sí')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('confirm_no')
                .setLabel('No')
                .setStyle(ButtonStyle.Danger),
        );

    const replyMessage = await message.reply({ embeds: [confirmEmbed], components: [row], flags: MessageFlags.Ephemeral });

    const collector = replyMessage.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: 30000
    });

    collector.on('collect', async i => {
        if (i.customId === 'confirm_yes') {
            try {
              if (action === 'expulsar') {
                await targetMember.kick(reason);
                const successEmbed = new EmbedBuilder()
                     .setColor(0x00FF00)
                     .setTitle('✅ Acción Completada')
                     .setDescription(`${targetMember.user.tag} ha sido expulsado exitosamente.`)
                     .setTimestamp();
                 await i.update({ embeds: [successEmbed], components: [], flags: MessageFlags.Ephemeral });

                try {
                  await message.delete();
                } catch (error) {
                  console.error('Error al eliminar el mensaje original:', error);
                }

                const logChannel = message.client.channels.cache.get(LOG_CHANNEL_ID);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor(0x0099FF)
                        .setTitle('📝 Registro de Acción')
                        .setDescription(`El administrador ${message.author.tag} ha expulsado a ${targetMember.user.tag}.
**Razón:** ${reason}`)
                        .addFields(
                            { name: 'Administrador', value: message.author.tag, inline: true },
                            { name: 'Usuario Expulsado', value: targetMember.user.tag, inline: true },
                            { name: 'Acción', value: 'Expulsión', inline: true }
                        )
                        .setThumbnail(targetMember.user.displayAvatarURL({ dynamic: true }))
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            } else {
                 await targetMember.ban({ reason: reason });
                 const successEmbed = new EmbedBuilder()
                     .setColor(0x00FF00)
                     .setTitle('✅ Acción Completada')
                     .setDescription(`${targetMember.user.tag} ha sido baneado exitosamente.`)
                     .setTimestamp();
                 await i.update({ embeds: [successEmbed], components: [], flags: MessageFlags.Ephemeral });

                 try {
                   await message.delete();
                 } catch (error) {
                   console.error('Error al eliminar el mensaje original:', error);
                 }

                 const logChannel = message.client.channels.cache.get(LOG_CHANNEL_ID);
                  if (logChannel) {
                      const logEmbed = new EmbedBuilder()
                          .setColor(0x0099FF)
                          .setTitle('📝 Registro de Acción')
                          .setDescription(`El administrador ${message.author.tag} ha baneado a ${targetMember.user.tag}.
**Razón:** ${reason}`)
                          .addFields(
                              { name: 'Administrador', value: message.author.tag, inline: true },
                              { name: 'Usuario Baneado', value: targetMember.user.tag, inline: true },
                              { name: 'Acción', value: 'Baneo', inline: true }
                          )
                          .setThumbnail(targetMember.user.displayAvatarURL({ dynamic: true }))
                          .setTimestamp();
                     logChannel.send({ embeds: [logEmbed] });
                 }
              }
            } catch (error) {
              console.error(error);
              const errorEmbed = new EmbedBuilder()
                  .setColor(0xFF0000)
                  .setTitle('❌ Error')
                  .setDescription(`Hubo un error al intentar ${actionText} al usuario.`)
                  .setTimestamp();
              await i.update({ embeds: [errorEmbed], components: [], flags: MessageFlags.Ephemeral });
            }
        } else if (i.customId === 'confirm_no') {
            const cancelEmbed = new EmbedBuilder()
                .setColor(0x0099FF)
                .setTitle('✅ Acción Cancelada')
                .setDescription('La acción ha sido cancelada exitosamente.')
                .setTimestamp();
            await i.update({ embeds: [cancelEmbed], components: [], flags: MessageFlags.Ephemeral });

            try {
              await message.delete();
            } catch (error) {
              console.error('Error al eliminar el mensaje original:', error);
            }
            collector.stop();
        }
    });

    collector.on('end', async collected => {
        if (collected.size === 0) {
            const timeoutEmbed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Tiempo de Espera Agotado')
                .setDescription('La operación ha sido cancelada por inactividad.')
                .setTimestamp();
            await replyMessage.edit({ embeds: [timeoutEmbed], components: [], flags: MessageFlags.Ephemeral });

            try {
              await message.delete();
            } catch (error) {
              console.error('Error al eliminar el mensaje original:', error);
            }
        }
    });
  },

  // Slash command
  slash: async (interaction) => {
    // Verificar permisos de administrador
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const embed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Permisos Insuficientes')
                .setDescription('No tienes permisos de administrador para usar este comando.')
                .setTimestamp();
            return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
        }

    const action = interaction.options.getString('accion');
    const targetUser = interaction.options.getUser('usuario');
    const reason = interaction.options.getString('razon') || 'Sin razón proporcionada';
    const targetMember = interaction.guild.members.cache.get(targetUser.id);

    if (!targetMember) {
      const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Usuario No Encontrado')
        .setDescription('El usuario especificado no está en este servidor.')
        .setTimestamp();
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    // Verificar que no se esté intentando eliminar al propio usuario o al bot
    if (targetUser.id === interaction.user.id) {
      const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Auto-eliminación Detectada')
        .setDescription('No puedes eliminarte a ti mismo.')
        .setTimestamp();
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (targetUser.id === interaction.client.user.id) {
      const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Eliminación del Bot')
        .setDescription('No puedes eliminarme usando este comando.')
        .setTimestamp();
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    // Verificar jerarquía de roles
    if (targetMember.roles.highest.position >= interaction.member.roles.highest.position) {
      const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Jerarquía de Roles')
        .setDescription('No puedes eliminar a alguien con un rol igual o superior al tuyo.')
        .setTimestamp();
      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    const actionText = action === 'expulsar' ? 'expulsar' : 'banear';

    const confirmEmbed = new EmbedBuilder()
        .setColor(0xFFA500)
        .setTitle('⚠️ Confirmación Requerida')
        .setDescription(`¿Estás seguro de que deseas **${actionText}** a ${targetUser.tag}?
**Razón:** ${reason}
Esta acción es irreversible.`)
        .addFields(
            { name: 'Usuario', value: targetUser.tag, inline: true },
            { name: 'Acción', value: actionText.toUpperCase(), inline: true },
            { name: 'Tiempo límite', value: '30 segundos', inline: true }
        )
        .setTimestamp();

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_yes_slash')
                .setLabel('Sí')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('confirm_no_slash')
                .setLabel('No')
                .setStyle(ButtonStyle.Danger),
        );

    const replyMessage = await interaction.reply({ embeds: [confirmEmbed], components: [row], flags: MessageFlags.Ephemeral });

    const collector = replyMessage.createMessageComponentCollector({
        filter: i => i.user.id === interaction.user.id,
        time: 30000
    });

    collector.on('collect', async i => {
        if (i.customId === 'confirm_yes_slash') {
            try {
                if (action === 'expulsar') {
                await targetMember.kick(reason);
                const successEmbed = new EmbedBuilder()
                    .setColor(0x00FF00)
                    .setTitle('✅ Acción Completada')
                    .setDescription(`${targetUser.tag} ha sido expulsado exitosamente.`)
                    .setTimestamp();
                await i.update({ embeds: [successEmbed], components: [], flags: MessageFlags.Ephemeral });

                try {
                  await interaction.deleteReply();
                } catch (error) {
                  console.error('Error al eliminar el mensaje original:', error);
                }

                const logChannel = interaction.client.channels.cache.get(LOG_CHANNEL_ID);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor(0x0099FF)
                        .setTitle('📝 Registro de Acción')
                        .setDescription(`El administrador ${interaction.user.tag} ha expulsado a ${targetUser.tag}.
**Razón:** ${reason}`)
                        .addFields(
                            { name: 'Administrador', value: interaction.user.tag, inline: true },
                            { name: 'Usuario Expulsado', value: targetUser.tag, inline: true },
                            { name: 'Acción', value: 'Expulsión', inline: true }
                        )
                        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            } else {
                await targetMember.ban({ reason: reason });
                const successEmbed = new EmbedBuilder()
                    .setColor(0x00FF00)
                    .setTitle('✅ Acción Completada')
                    .setDescription(`${targetUser.tag} ha sido baneado exitosamente.`)
                    .setTimestamp();
                await i.update({ embeds: [successEmbed], components: [], flags: MessageFlags.Ephemeral });

                try {
                  await interaction.deleteReply();
                } catch (error) {
                  console.error('Error al eliminar el mensaje original:', error);
                }

                const logChannel = interaction.client.channels.cache.get(LOG_CHANNEL_ID);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor(0x0099FF)
                        .setTitle('📝 Registro de Acción')
                        .setDescription(`El administrador ${interaction.user.tag} ha baneado a ${targetUser.tag}.
**Razón:** ${reason}`)
                        .addFields(
                            { name: 'Administrador', value: interaction.user.tag, inline: true },
                            { name: 'Usuario Baneado', value: targetUser.tag, inline: true },
                             { name: 'Acción', value: 'Baneo', inline: true }
                        )
                        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            }
            } catch (error) {
                console.error(error);
                const errorEmbed = new EmbedBuilder()
                    .setColor(0xFF0000)
                    .setTitle('❌ Error')
                    .setDescription(`Hubo un error al intentar ${action === 'expulsar' ? 'expulsar' : 'banear'} al usuario.`)
                    .setTimestamp();
                await i.update({ embeds: [errorEmbed], components: [], flags: MessageFlags.Ephemeral });
            }
        } else if (i.customId === 'confirm_no_slash') {
            const cancelEmbed = new EmbedBuilder()
                .setColor(0x0099FF)
                .setTitle('✅ Acción Cancelada')
                .setDescription('La acción ha sido cancelada exitosamente.')
                .setTimestamp();
            await i.update({ embeds: [cancelEmbed], components: [], flags: MessageFlags.Ephemeral });

            try {
              await interaction.deleteReply();
            } catch (error) {
              console.error('Error al eliminar el mensaje original:', error);
            }
            collector.stop();
        }
    });

    collector.on('end', async collected => {
        if (collected.size === 0) {
            const timeoutEmbed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Tiempo de Espera Agotado')
                .setDescription('La operación ha sido cancelada por inactividad.')
                .setTimestamp();
            await replyMessage.edit({ embeds: [timeoutEmbed], components: [], flags: MessageFlags.Ephemeral });

            try {
              await interaction.deleteReply();
            } catch (error) {
              console.error('Error al eliminar el mensaje original:', error);
            }
        }
    });
  },

  slashData: new SlashCommandBuilder()
    .setName('eliminar-usuario')
    .setDescription('Expulsa o banea a un usuario del servidor (solo administradores)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption(option =>
        option.setName('usuario')
          .setDescription('Usuario a eliminar (expulsar/banear)')
          .setRequired(true)
      )
    .addStringOption(option =>
      option.setName('accion')
        .setDescription('La acción a realizar')
        .setRequired(true)
        .addChoices(
          { name: 'Expulsar', value: 'expulsar' },
          { name: 'Banear', value: 'banear' }
        )
    )
    .addStringOption(option =>
      option.setName('razon')
        .setDescription('Razón para la expulsión o baneo (opcional)')
        .setRequired(false)
    )
};