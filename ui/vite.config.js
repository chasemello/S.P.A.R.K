import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
export default defineConfig({
  plugins:[viteSingleFile()],
  build:{outDir:'packaged',emptyOutDir:true,target:'es2020'},
  server:{host:'0.0.0.0',port:5173,strictPort:true,allowedHosts:['.e2b.app','localhost'],proxy:{'/api':{target:'http://127.0.0.1:8001'},'/companion':{target:'http://127.0.0.1:8001',rewrite:p=>p.replace(/^\/companion/,'')}}}
});
