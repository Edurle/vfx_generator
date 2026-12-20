const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function checkInk(page,dir,download,exportAll){
  await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=160;
    const g=c.getContext('2d',{willReadFrequently:true});
    function difference(a,b){
      let total=0;
      for(let i=0;i<a.length;i+=4){
        total+=Math.abs(a[i+3]-b[i+3]);
        for(let k=0;k<3;k++)total+=Math.abs(a[i+k]*a[i+3]-b[i+k]*b[i+3])/255;
      }
      return total;
    }
    for(const type of [1,8,10])for(const shape of [0,1,2]){
      const p={...FX.initial,type,shape,color:FX.defaultColors[type],ink:true,glow:0};
      function render(f,props={}){
        FX.draw(c,{...p,...props},f);
        return g.getImageData(0,0,160,160).data;
      }
      const active=render(5);
      if(!difference(active,render(5,{ink:false})))throw Error('Ink unavailable '+[type,shape]);
      if(render(19).some(v=>v)||difference(active,render(5)))throw Error('Ink end or seek '+[type,shape]);
      for(const element of [undefined,'ice','fire','volt']){
        const style={element,sustain:type!==1,reverse:true,warp:87,force:92,angle:-27};
        const start=render(0,style);
        if(!render(6,style).some(v=>v))throw Error('Missing ink style '+[type,shape,element]);
        if(!style.sustain)continue;
        const seam=difference(start,render(19.9999,style));
        if(difference(start,render(20,style))||seam>difference(start,render(19,style))*.06)
          throw Error('Ink seam '+[type,shape,element]);
      }
    }
  });
  const preset=n=>page.locator('#library button').nth(n).click();
  await preset(0);
  assert.ok(!await page.isVisible('#ink-mode'));
  for(const [type,id] of [[1,'slash-ink'],[8,'liquid-ink'],[10,'flame-ink-loop']]){
    await preset(type);
    assert.ok(!await page.isChecked('#ink-mode'));
    await page.check('#ink-mode');
    await page.click('#undo');assert.ok(!await page.isChecked('#ink-mode'));
    await page.click('#redo');assert.ok(await page.isChecked('#ink-mode'));
    await page.click('#compare');
    assert.ok((await page.textContent('#compare-effect')).includes('手绘'));
    await page.click('#compare-apply');
    assert.ok(await page.isChecked('#ink-mode'));
    await page.click('#undo'); // Save the exact seed and shape shown in the comparison.
    const file=id+'.json';
    await download('#save',file);
    const full=path.join(dir,file);
    const {recipe}=JSON.parse(fs.readFileSync(full,'utf8'));
    assert.ok(recipe.ink&&recipe.seed===3&&recipe.shape===1&&recipe.angle===0);
    await page.click('#reset');
    await page.setInputFiles('#file',full);
    await page.waitForFunction(()=>document.querySelector('#ink-mode').checked);
    await exportAll(id);
  }
  console.log('Nine ink outlines, 24 loop joins, undo, variants, recipes and export passed');
};
