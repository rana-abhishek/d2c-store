// split a wide board render into readable halves: node crop.cjs name parts
const s=require(process.env.SHARP||'sharp');
(async()=>{for(const a of process.argv.slice(2)){const [n,k]=a.split(':');const m=await s(n+'.png').metadata();const w=Math.floor(m.width/k);await Promise.all([...Array(+k)].map((_,i)=>s(n+'.png').extract({left:i*w,top:0,width:w,height:m.height}).resize({width:2000}).toFile(`${n}-${i+1}.png`)))}})();
