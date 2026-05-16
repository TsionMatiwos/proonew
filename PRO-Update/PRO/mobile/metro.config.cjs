const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Disable watchman on Windows if it causes issues
config.watcher.watchman = {
  enabled: false,
};

module.exports = config;
