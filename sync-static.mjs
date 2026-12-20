// Keep direct static hosting and the Actions artifact on the same build.
import {copyFile,cp} from 'node:fs/promises';
for(const name of ['index.html','tipografia.html']){
 await copyFile('dist/editor.html','dist/'+name);
 if(process.argv.includes('--root'))await copyFile('dist/editor.html',name)
}
if(process.argv.includes('--root')){
 await cp('dist/assets','assets',{recursive:true});
 await copyFile('dist/voice-v9.js','voice-v9.js')
}
