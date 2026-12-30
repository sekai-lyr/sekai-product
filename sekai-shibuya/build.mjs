import {build} from 'esbuild';
await build({entryPoints:['app.mjs'],bundle:true,minify:true,format:'esm',platform:'browser',outfile:'public/shibuya-app.js',legalComments:'eof'});
