import fs from 'node:fs'
import sharp from 'sharp'
const root='qa/cinematic'
const groups={scenes:['home','breakdown','web','shop','video','ai','automation','business','assembly','work','about','contact'].map(k=>'site/section-'+k+'.jpg'),screens:['arctic','aurora','midnight','lang-en','lang-fr','no-webgl','width-768','width-1024','width-1366','width-2560','context-loss','completed-flow'].map(k=>'site/'+k+'.jpg'),scroll:[0,10,25,50,75,90,100].map(n=>'site/scroll-'+n+'.jpg'),mobile:[320,360,390,412,430].map(w=>'site/width-'+w+'.jpg').concat(['site/aurora-mobile.jpg','site/arctic-mobile.jpg','site/midnight-mobile.jpg']),admin:['login-1440','overview-1440','upload','editor-phone','security','services-phone'].map(n=>'admin/'+n+'.png')}
for(const [group,items] of Object.entries(groups)){
 const columns=group==='mobile'?4:group==='scroll'?2:3
 const width=group==='mobile'?245:416,height=group==='mobile'?500:260
 const composites=[]
 for(const [i,file] of items.entries()){
  if(!fs.existsSync(root+'/'+file))continue
  const input=await sharp(root+'/'+file).resize(width,height,{fit:'contain',background:'#02050b'}).toBuffer()
  composites.push({input,left:i%columns*(width+5),top:Math.floor(i/columns)*(height+6)})
 }
 if(composites.length)await sharp({create:{width:(width+5)*columns,height:(height+6)*Math.ceil(items.length/columns),channels:3,background:'#182a44'}}).composite(composites).jpeg({quality:89}).toFile(root+'/'+group+'.jpg')
}
