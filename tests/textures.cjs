const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function checkTextures(page,dir,download){
  const sample=()=>page.evaluate(()=>{
    const canvases=[...document.querySelectorAll('#textures canvas')];
    const keys=[...Textures.names.keys(),'flowX','flowY'];
    const signals=keys.map(key=>{
      const values=[];
      for(let i=0;i<128;i++){
        const x=i*7.25-333.75,y=i*13.5-750.5;
        const n=Textures.sample(key,x,y);
        if(!(n>=0&&n<=1)||n!==Textures.sample(key,x+256,y)||n!==Textures.sample(key,x,y-256))
          throw Error('Non-periodic tile '+key);
        values.push(n);
      }
      if(Math.max(...values)-Math.min(...values)<.4)throw Error('Flat tile '+key);
      return values.join(',');
    });
    if(new Set(signals).size!==keys.length)throw Error('Duplicate texture channel');
    const thumbs=canvases.map((canvas,key)=>{
      const ctx=canvas.getContext('2d');
      const [r,,,alpha]=ctx.getImageData(34,51,1,1).data;
      if(!alpha||r!==Math.round(255*Textures.sample(key,51,76.5)))throw Error('Incorrect swatch '+key);
      return canvas.toDataURL();
    });
    if(new Set(thumbs).size!==4)throw Error('Missing swatch');
    return signals;
  });
  const initial=await sample();
  await page.reload();
  assert.deepEqual(await sample(),initial);
  const buttons=page.locator('#textures button');
  assert.deepEqual(await buttons.allTextContents(),['孔洞','斜纹','云雾','涡纹']);
  for(const i of [0,1,2,3]){
    await buttons.nth(i).click();
    const filename='texture-'+i+'.json';
    await download('#save',filename);
    const file=path.join(dir,filename);
    assert.equal(JSON.parse(fs.readFileSync(file)).recipe.texture,i);
    await buttons.nth((i+1)%4).click();
    await page.setInputFiles('#file',file);
    await page.waitForSelector('#textures button:nth-child('+(i+1)+')[aria-pressed=true]');
  }
  await page.click('#reset');
  console.log('Four periodic textures, paired flow, swatches, reload and recipe round trips passed');
};
