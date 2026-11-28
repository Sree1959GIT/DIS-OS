import {build,preview} from '../../frontend/node_modules/vite/dist/node/index.js';
import react from '../../frontend/node_modules/@vitejs/plugin-react/dist/index.js';
const opts={root:'frontend',configFile:false,plugins:[react()],build:{outDir:'../.cache/independent-4c-recheck-bf4b905/bundle',emptyOutDir:false},preview:{host:'127.0.0.1',port:26743,strictPort:true,proxy:{'/api':'http://127.0.0.1:26744'}}};
await build(opts);const server=await preview(opts);
process.on('SIGINT',async()=>{await server.close();process.exit(0)});
