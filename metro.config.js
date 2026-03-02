const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow Metro to bundle Drizzle's .sql migration files
config.resolver.assetExts.push('sql');

module.exports = config;
