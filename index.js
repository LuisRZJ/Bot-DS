// El bot se enciende con el comando `node index.js`, desde la terminal.


require('dotenv').config();
const fs = require('fs');
const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, 
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.commands = new Collection();

// Función para cargar comandos recursivamente
function loadCommands(dir) {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const file of files) {
    const fullPath = `${dir}/${file.name}`;
    if (file.isDirectory()) {
      loadCommands(fullPath);
    } else if (file.isFile() && file.name.endsWith('.js')) {
      const command = require(`./${fullPath}`);
      client.commands.set(command.name, command);
    }
  }
}

// Cargar comandos dinámicamente desde la carpeta 'comandos'
loadCommands('./comandos');

// Registrar slash commands al iniciar el bot
client.once('ready', async () => {
  console.log(`✅ Bot operativo como ${client.user.tag}`);

  // Recolectar los datos de los comandos tipo slash
  const slashCommands = client.commands
    .filter(cmd => cmd.slashData)
    .map(cmd => cmd.slashData.toJSON());

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: slashCommands }
    );
    console.log('✅ Slash commands registrados correctamente');
  } catch (error) {
    console.error('❌ Error al registrar slash commands:', error);
  }
});

// Evento mensajes
client.on('messageCreate', (message) => {
  if (message.author.bot) return;

  const args = message.content.trim().split(/ +/);
  const commandName = args.shift().toLowerCase().replace('#', '');

  if (!client.commands.has(commandName)) return;

  try {
    client.commands.get(commandName).execute(message, args);
  } catch (error) {
    console.error(error);
    message.reply('❌ Hubo un error al ejecutar ese comando.');
  }
});

// Evento para comandos de barra diagonal (slash commands)
client.on('interactionCreate', async interaction => {
  if (!interaction.isCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    // Si el comando tiene un método 'slash', úsalo, si no, usa 'execute'
    if (typeof command.slash === 'function') {
      await command.slash(interaction);
    } else {
      await command.execute(interaction, interaction.options);
    }
  } catch (error) {
    console.error(error);
    await interaction.reply({ content: '❌ Hubo un error al ejecutar ese comando.', ephemeral: true });
  }
});

client.login(process.env.DISCORD_TOKEN);
