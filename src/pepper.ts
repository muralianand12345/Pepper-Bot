import discord from 'discord.js';
import { MagmaConnect } from 'magma-connect';
import { Manager, UseNodeOptions, StateStorageType, AutoPlayPlatform, DiscordPacket } from 'magmastream';

import { Command, IConfig } from './types';
import { LocalizationManager } from './core/locales';
import { registerAuthBridge } from './utils/authEmitter';
import { getRadioState } from './core/music/radio/state';
import { Logger, CommandLogger } from './utils/logger';
import { ConfigManager, loadConfig } from './utils/config';

const configManager = ConfigManager.getInstance();

const initializeManager = (config: IConfig, client: discord.Client) => {
	const redisConfig = configManager.getRedisConfig();
	return new Manager({
		stateStorage: redisConfig ? { type: StateStorageType.Redis, redisConfig, deleteDestroyedPlayers: true } : { type: StateStorageType.Memory, deleteDestroyedPlayers: true },
		enablePriorityMode: true,
		playNextOnEnd: true,
		autoPlaySearchPlatforms: [AutoPlayPlatform.Spotify, AutoPlayPlatform.SoundCloud],
		clientName: 'Pepper',
		defaultSearchPlatform: config.music.lavalink.default_search,
		lastFmApiKey: configManager.getLastFmApiKey(),
		nodes: config.music.lavalink.nodes,
		useNode: UseNodeOptions.LeastLoad, // UseNodeOptions.LeastLoad | UseNodeOptions.LeastPlayers
		enabledPlugins: [
			new MagmaConnect({
				debug: configManager.isDebugMode(),
				nodeLocations: {
					'Pepper -1': { region: 'india' },
				},
			}),
		],
		send: (packet: DiscordPacket): void => {
			const guild = client.guilds.cache.get(packet.d?.guild_id);
			if (guild) guild.shard.send(packet);
		},
		getUser: (id: string) => client.users.cache.get(id),
		getGuild: (id: string) => client.guilds.cache.get(id),
	});
};

const createClient = (): discord.Client => {
	const client = new discord.Client({ intents: [discord.GatewayIntentBits.Guilds, discord.GatewayIntentBits.GuildWebhooks, discord.GatewayIntentBits.GuildMessages, discord.GatewayIntentBits.GuildVoiceStates] });

	client.logger = new Logger();
	client.cmdLogger = new CommandLogger();
	client.commands = new discord.Collection<string, Command>();
	client.cooldowns = new discord.Collection<string, number>();
	client.config = loadConfig(client);
	client.manager = initializeManager(client.config, client);
	client.localizationManager = LocalizationManager.getInstance();
	client.radio = { get: getRadioState };
	client.on(discord.Events.Raw, (d) => client.manager.updateVoiceState(d));
	registerAuthBridge(client);

	return client;
};

const client = createClient();

export default client;
