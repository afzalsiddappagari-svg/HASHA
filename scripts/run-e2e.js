const Module = require('module');
const originalRequire = Module.prototype.require;

Module.prototype.require = function (id) {
  if (id === 'react-native') {
    return originalRequire.call(this, 'react-native-web');
  }
  return originalRequire.call(this, id);
};

require('@babel/register')({
  presets: ['babel-preset-expo'],
  extensions: ['.ts', '.tsx', '.js', '.jsx'],
  ignore: [/node_modules/]
});

require('./e2e-multilang-audit.ts');
