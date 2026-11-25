import {createServer} from '../../frontend/node_modules/vite/dist/node/index.js';
const s=await createServer({configFile:false, cacheDir:'../.cache/4b-acceptance-20261122-213918/vite-cache',server:{host:'127.0.0.1',port:15194,strictPort:true,proxy:{'/api':'http://127.0.0.1:19194'}},esbuild:{jsx:'automatic'}}); await s.listen();

