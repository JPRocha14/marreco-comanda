const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
// o app da maquineta importa o SDK que mora na pasta ../sdk
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '..', 'sdk')];
module.exports = config;
