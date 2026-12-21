import {readFileSync, writeFileSync} from 'node:fs';

const root=new URL('../',import.meta.url);
const url=file=>new URL(file,root);
const text=file=>readFileSync(url(file),'utf8');
const inline=(file,type)=>'data:'+type+';base64,'+readFileSync(url(file)).toString('base64');

const html=text('index.html')
  .replace('<link rel="stylesheet" href="film/cinema.css">',()=>'<style>\n'+text('film/cinema.css')+'\n</style>')
  .replace(/src="(film\/(?:audio|art)\/[^"?]+)(?:\?[^"]*)?"/g,(_,file)=>
    'src="'+inline(file,file.endsWith('.mp3')?'audio/mpeg':'image/webp')+'"')
  .replace(/<script src="(film\/[^"?]+)(?:\?[^"]*)?"><\/script>/g,(_,file)=>{
    let body=text(file);
    if(file==='film/animation.js'){
      const pages=[...new Set([...body.matchAll(/\['([a-z]+)',[01](?:,\d+)?\]/g)].map(m=>m[1]))];
      const data=Object.fromEntries(pages.map(p=>[p,inline('film/art/'+p+'.webp','image/webp')]));
      const src="img.src='film/art/'+name+'.webp';";
      if(!body.includes(src)||!pages.length)throw Error('未找到分镜素材');
      body=body.replace('const art={};',()=> 'const art={};\nconst bundle='+JSON.stringify(data)+';')
               .replace(src,'img.src=bundle[name];');
    }
    return '<script>\n'+body+'\n</script>';
  });
if(html.includes('src="film/'))throw Error('仍有未打包的素材');
writeFileSync(url('白马之盟.html'),html);
console.log('白马之盟.html  '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB');
