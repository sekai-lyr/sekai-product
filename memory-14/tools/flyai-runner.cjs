// 官方CLI在Windows上调用process.exit可能触发libuv断言；让网络句柄自然关闭。
const path = require('node:path');
class CliExit extends Error { constructor(code) { super('CLI_EXIT'); this.code = Number(code) || 0; } }
const finish = error => {
  if (error instanceof CliExit) { process.exitCode = error.code; return; }
  console.error('FlyAI runner failed: ' + (error?.name || 'Error'));
  process.exitCode = 1;
};
process.exit = code => { throw new CliExit(code); };
process.on('uncaughtException', finish);
process.on('unhandledRejection', finish);
try {
  require(path.join(__dirname, 'flyai/node_modules/@fly-ai/flyai-cli/dist/flyai-bundle.cjs'));
} catch (error) { finish(error); }
