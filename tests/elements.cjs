const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function checkElements(page,dir,download,exportAll){
  const results=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=144;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const rows=[];
    for(let type=0;type<FX.names.length;type++)for(let shape=0;shape<3;shape++){
      // Compare alpha silhouettes without bloom at a fixed colour.
      const base={...FX.initial,type,shape,glow:0,color:'#31caff',sustain:FX.supportsLoop(type)};
      const render=(element,frame,sustain=base.sustain)=>{
        FX.draw(c,{...base,element,sustain},frame);
        return ctx.getImageData(0,0,c.width,c.height).data;
      };
      const distance=(a,b)=>{
        let sum=0;
        for(let i=3;i<a.length;i+=4)sum+=Math.abs(a[i]-b[i]);
        return sum/255;
      };
      const shapes=[render(undefined,5)];
      for(const element of ['fire','ice','volt']){
        const image=render(element,5);
        if(shapes.some(other=>distance(image,other)<8))throw Error('matching silhouette '+[type,shape,element]);
        shapes.push(image);
        if(render(element,19,false).some(x=>x))throw Error('non-empty last frame');
        if(distance(image,render(element,5)))throw Error('render depends on playback order');
        if(!base.sustain)continue;
        const first=render(element,0),last=render(element,19);
        if(distance(first,render(element,20)))throw Error('incorrect period');
        const diff=distance(first,last);
        const limit=distance(first,render(element,19.9999));
        rows.push({type,shape,element,diff,ratio:limit/diff});
      }
    }
    return rows;
  });
  for(const result of results)assert.ok(result.diff>0&&result.ratio<.06,JSON.stringify(result));
  const choose=element=>page.click('[data-element="'+element+'"]');
  const read=()=>page.getAttribute('#elements [aria-pressed="true"]','data-element');
  const preset=type=>page.locator('#library button').nth(type).click();
  const color=()=>page.inputValue('.picker input');
  const shot=()=>page.locator('#preview').evaluate(el=>el.toDataURL());
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await preset(1);await settle();
  const original=await shot();
  await choose('fire');await settle();
  const fire=await shot();
  assert.ok(fire!==original);
  await page.click('#undo');await settle();
  assert.equal(await read(),'base');assert.ok(await shot()===original);
  await page.click('#redo');await settle();assert.ok(await shot()===fire);
  await page.check('#keep-color');
  await choose('ice');assert.equal(await color(),'#ff6328');
  await page.uncheck('#keep-color');
  await choose('base');await settle();assert.ok(await shot()===original);
  for(const [type,element,name] of [[1,'fire','slash-fire'],[2,'ice','hit-ice'],[4,'volt','orb-volt-loop']]){
    await preset(type);await choose(element);await settle();
    const before=await shot();
    await download('#save',name+'.json');
    const file=path.join(dir,name+'.json');
    const data=JSON.parse(fs.readFileSync(file));
    assert.equal(data.recipe.element,element);
    await choose('base');
    await page.setInputFiles('#file',file);
    await page.waitForFunction(el=>document.querySelector('#elements [aria-pressed=true]').dataset.element===el,element);
    await settle();assert.ok(await shot()===before);
    await exportAll(name);
  }
  await page.click('#compare');
  assert.ok((await page.textContent('#compare-effect')).includes('雷电'));
  await page.click('#compare-apply');
  assert.equal(await read(),'volt');
  const bad=JSON.parse(fs.readFileSync(path.join(dir,'orb-volt-loop.json')));
  bad.recipe.element='unknown';
  await page.setInputFiles('#file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))});
  await page.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('无法打开'));
  assert.equal(await read(),'volt');
  await page.setInputFiles('#file',path.join(dir,'test.json'));
  await page.waitForFunction(()=>document.querySelector('#elements [aria-pressed=true]').dataset.element==='base');
  const count=await page.evaluate(()=>FX.names.length*3*3);
  console.log(count+' element silhouettes, '+results.length+' loop seams, colour lock, recipes, undo and variants passed');
};
