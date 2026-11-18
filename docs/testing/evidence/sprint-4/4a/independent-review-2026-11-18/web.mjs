import {createServer} from '../../frontend/node_modules/vite/dist/node/index.js';
const server=await createServer({configFile:'C:/DIS-OS/frontend/vite.config.ts',root:'C:/DIS-OS/frontend',cacheDir:'C:/DIS-OS/.cache/stage4a-review-20261118/vite-cache',server:{host:'127.0.0.1',port:15184,strictPort:true,proxy:{'/api':'http://127.0.0.1:18140'}}});
await server.listen();server.printUrls();
