import { defineConfig } from '../../frontend/node_modules/vite/dist/node/index.js';
import react from '../../frontend/node_modules/@vitejs/plugin-react/dist/index.js';
export default defineConfig({root:'C:/DIS-OS/frontend',plugins:[react()],cacheDir:'C:/DIS-OS/.cache/sprint3-review-20261117-152519/vite-cache',server:{host:'127.0.0.1',port:15230,strictPort:true,proxy:{'/api':'http://127.0.0.1:18230'}}});
