"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = __importDefault(require("discord.js"));
const magma_connect_1 = require("magma-connect");
const magmastream_1 = require("magmastream");
const locales_1 = require("./core/locales");
const authEmitter_1 = require("./utils/authEmitter");
const state_1 = require("./core/music/radio/state");
const logger_1 = require("./utils/logger");
const config_1 = require("./utils/config");
const configManager = config_1.ConfigManager.getInstance();
const initializeManager = (config, client) => {
    const redisConfig = configManager.getRedisConfig();
    return new magmastream_1.Manager({
        stateStorage: redisConfig ? { type: magmastream_1.StateStorageType.Redis, redisConfig, deleteDestroyedPlayers: true } : { type: magmastream_1.StateStorageType.Memory, deleteDestroyedPlayers: true },
        enablePriorityMode: true,
        playNextOnEnd: true,
        autoPlaySearchPlatforms: [magmastream_1.AutoPlayPlatform.Spotify, magmastream_1.AutoPlayPlatform.SoundCloud],
        clientName: 'Pepper',
        defaultSearchPlatform: config.music.lavalink.default_search,
        lastFmApiKey: configManager.getLastFmApiKey(),
        nodes: config.music.lavalink.nodes,
        useNode: magmastream_1.UseNodeOptions.LeastLoad, // UseNodeOptions.LeastLoad | UseNodeOptions.LeastPlayers
        enabledPlugins: [
            new magma_connect_1.MagmaConnect({
                debug: configManager.isDebugMode(),
                nodeLocations: {
                    'Pepper -1': { region: 'india' },
                },
            }),
        ],
        send: (packet) => {
            const guild = client.guilds.cache.get(packet.d?.guild_id);
            if (guild)
                guild.shard.send(packet);
        },
        getUser: (id) => client.users.cache.get(id),
        getGuild: (id) => client.guilds.cache.get(id),
    });
};
const createClient = () => {
    const client = new discord_js_1.default.Client({ intents: [discord_js_1.default.GatewayIntentBits.Guilds, discord_js_1.default.GatewayIntentBits.GuildWebhooks, discord_js_1.default.GatewayIntentBits.GuildMessages, discord_js_1.default.GatewayIntentBits.GuildVoiceStates] });
    client.logger = new logger_1.Logger();
    client.cmdLogger = new logger_1.CommandLogger();
    client.commands = new discord_js_1.default.Collection();
    client.cooldowns = new discord_js_1.default.Collection();
    client.config = (0, config_1.loadConfig)(client);
    client.manager = initializeManager(client.config, client);
    client.localizationManager = locales_1.LocalizationManager.getInstance();
    client.radio = { get: state_1.getRadioState };
    client.on(discord_js_1.default.Events.Raw, (d) => client.manager.updateVoiceState(d));
    (0, authEmitter_1.registerAuthBridge)(client);
    return client;
};
const client = createClient();
exports.default = client;
