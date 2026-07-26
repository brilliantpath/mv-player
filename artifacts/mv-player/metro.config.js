const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Fix: expo-av creates temporary Maven dirs that Metro tries to watch
// but they don't exist, causing ENOENT. Exclude them.
config.resolver.blockList = [
  /expo-av_tmp_\d+/,
  /node_modules\/expo-av\/.*_tmp_\d+/,
];

// Monorepo: add workspace root so Metro can resolve workspace packages
const workspaceRoot = path.resolve(__dirname, '../..');
config.watchFolders = [workspaceRoot];

module.exports = config;
