const s=require('/home/abhishek/projects/portfolio/node_modules/sharp');
Promise.all([[0,'ad1',4560],[4560,'ad2',4560],[9120,'ad3',4680]].map(([l,n,w])=>s('ad.png').extract({left:l,top:0,width:w,height:1500}).resize({width:2000}).toFile(n+'.png'))).then(()=>console.log('ok'));
