import {createServer} from '../../frontend/node_modules/vite/dist/node/index.js';
const s=await createServer({configFile:false, cacheDir:'../.cache/4b-recheck-20261126/vite-cache',server:{host:'127.0.0.1',port:15206,strictPort:true,proxy:{'/api':'http://127.0.0.1:19206'}},esbuild:{jsx:'automatic'}}); await s.listen();


