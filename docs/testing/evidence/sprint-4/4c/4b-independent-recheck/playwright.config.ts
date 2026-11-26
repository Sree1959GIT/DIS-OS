import {defineConfig} from '../../frontend/node_modules/@playwright/test';
import path from 'node:path';
const root = path.resolve(__dirname, '../..'), api=19206, web=15206;
export default defineConfig({
  testDir:__dirname,testMatch:'review.spec.ts',outputDir:path.join(__dirname,'browser-results'),workers:1,retries:0,timeout:120000,
  reporter:'list',use:{baseURL:'http://127.0.0.1:'+web,headless:true,viewport:{width:1200,height:900}},
});


