// BT-001 offline single-file playtest. No network, no hosting.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const dist=resolve('dist');
let page=readFileSync(join(dist,'index.html'),'utf8');
const scripts=[...page.matchAll(/<script type="module" crossorigin src="\/([^"]+)"><\/script>/g)];
const styles=[...page.matchAll(/<link rel="stylesheet" crossorigin href="\/([^"]+)">/g)];
if(scripts.length!==1||styles.length!==1) throw new Error('Expected single Vite JS and CSS output');
const code=readFileSync(join(dist,scripts[0][1]),'utf8').replace(/<\/script/gi,'<\\/script');
const css=readFileSync(join(dist,styles[0][1]),'utf8').replace(/<\/style/gi,'<\\/style');
page=page.replace(scripts[0][0],()=>'<script type="module">'+code+'</script>').replace(styles[0][0],()=>'<style>'+css+'</style>');
const destination=process.argv[2] ?? join(dist,'BT-001-playtest.html');
writeFileSync(destination,page,'utf8');
console.log(destination);
