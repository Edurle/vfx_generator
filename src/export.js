const Output=(()=>{
  function download(blob,name){
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function png(canvas){
    return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('无法编码 PNG')),'image/png'));
  }
  // Stored ZIP entries. PNG data is compressed already. Names are short ASCII.
  const table=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;
    return n;
  });
  function zip(files){
    const local=[],central=[];let offset=0,total=0;
    for(const [name,data] of files){
      const ascii=new TextEncoder().encode(name);
      let crc=-1;
      for(const b of data)crc=table[(crc^b)&255]^(crc>>>8);
      const header=new DataView(new ArrayBuffer(30));
      header.setUint32(0,0x04034b50,true);header.setUint16(4,20,true);
      header.setUint16(12,33,true);header.setUint32(14,~crc,true);
      header.setUint32(18,data.length,true);header.setUint32(22,data.length,true);
      header.setUint16(26,ascii.length,true);
      const dir=new DataView(new ArrayBuffer(46));
      dir.setUint32(0,0x02014b50,true);dir.setUint16(4,20,true);
      new Uint8Array(dir.buffer).set(new Uint8Array(header.buffer,4),6);
      dir.setUint32(42,offset,true);
      local.push(header,ascii,data);central.push(dir,ascii);
      offset+=30+ascii.length+data.length;total+=46+ascii.length;
    }
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);
    end.setUint16(10,files.length,true);end.setUint32(12,total,true);end.setUint32(16,offset,true);
    return new Blob([...local,...central,end],{type:'application/zip'});
  }
  async function render(p,frame,size,mode,progress){
    if(mode==='shield-pack'){
      const files=[];
      for(const action of Object.keys(FX.shieldActions)){
        const recipe={...p,shieldAction:action,sustain:action==='idle'};
        const blob=await render(recipe,frame,size,'sheet',i=>progress(files.length*FX.frames+i));
        files.push(['shield-'+action+'-5x4.png',new Uint8Array(await blob.arrayBuffer())]);
      }
      return zip(files);
    }
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    if(mode==='frame'){FX.draw(canvas,p,frame);return png(canvas)}
    const sheet=document.createElement('canvas'),files=[];
    if(mode==='sheet'){sheet.width=size*5;sheet.height=size*4}
    for(let i=0;i<FX.frames;i++){
      FX.draw(canvas,p,i);progress(i+1);
      if(mode==='sheet'){
        sheet.getContext('2d').drawImage(canvas,(i%5)*size,Math.floor(i/5)*size);
        await new Promise(r=>setTimeout(r,0));
      }else{
        const data=await png(canvas);
        files.push(['fx_'+String(i).padStart(3,'0')+'.png',new Uint8Array(await data.arrayBuffer())]);
      }
    }
    return mode==='sheet'?png(sheet):zip(files);
  }
  return {render,download};
})();
