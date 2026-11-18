import {defineConfig} from '../../frontend/node_modules/vite/dist/node/index.js';
import react from '../../frontend/node_modules/@vitejs/plugin-react/dist/index.js';
export default defineConfig({root:'C:/DIS-OS/frontend',cacheDir:'C:/DIS-OS/.cache/stage4a-review-20261118/vite-cache',plugins:[react()],server:{host:'127.0.0.1',port:15184,strictPort:true,proxy:{'/api':'http://127.0.0.1:18140'}}});
