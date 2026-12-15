import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{rollupOptions:{input:'editor.html'}},server:{open:'/editor.html',port:5173}});
