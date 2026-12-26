import {mkdir,cp,copyFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url),dist=new URL('dist/',root);
await mkdir(new URL('vendor/',dist),{recursive:true});
for(const item of ['index.html','styles.css','src']) await cp(new URL(item,root),new URL(item,dist),{recursive:true});
await copyFile(new URL('node_modules/pdf-lib/dist/pdf-lib.min.js',root),new URL('vendor/pdf-lib.min.js',dist));
await copyFile(new URL('node_modules/pdf-lib/LICENSE.md',root),new URL('vendor/pdf-lib-LICENSE.md',dist));
console.log('Built static app in dist/');
