const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow importing Drizzle's generated .sql migration files.
config.resolver.sourceExts.push('sql');

// expo-sqlite on web ships a WebAssembly build (wa-sqlite).
config.resolver.assetExts.push('wasm');

// SharedArrayBuffer (used by the sqlite web worker) needs these headers.
config.server = config.server || {};
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    return middleware(req, res, next);
  };
};

module.exports = config;
