const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function checkVariants(page,dir){
  const grid=page.locator('#candidates button');
  const read=()=>grid.evaluateAll(cards=>cards.map(c=>({
    name:c.title,shape:c.querySelector('.choice-info span').textContent,
    color:c.querySelector('.choice-info').style.getPropertyValue('--swatch'),
    seed:Number(c.querySelector('small').textContent.slice(1))
  })));
  const display=()=>page.locator('#preview').evaluate(c=>c.toDataURL());
  const visible=()=>page.locator('#variants').isVisible();
  const refresh=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const capture=async name=>page.screenshot({path:path.join(dir,name+'.png')});
  const getRecipe=async()=>{
    const wait=page.waitForEvent('download');
    await page.click('#save');
    const download=await wait;
    return JSON.parse(fs.readFileSync(await download.path(),'utf8')).recipe;
  };
  const rendered=async(recipe,index)=>grid.nth(index).evaluate((btn,p)=>{
    const image=btn.querySelector('canvas');
    const reference=document.createElement('canvas');
    reference.width=reference.height=image.width;
    FX.draw(reference,p,Number(document.querySelector('#compare-scrub').value));
    return reference.toDataURL()===image.toDataURL();
  },recipe);
  // Exercise the complete numeric domain, including an imported custom colour.
  await page.evaluate(()=>{
    for(let type=0;type<FX.names.length;type++)for(const level of [0,100]){
      const base={...FX.initial,type,angle:level?180:-180,force:level,warp:level,erosion:level,
        glow:level,seed:level?999999:1,shape:level?2:0,color:'#DE20FD',fps:60};
      if(type===1)base.reverse=true;
      if(FX.supportsLoop(type))base.sustain=!!level;
      let previous=[];
      for(let i=0;i<100;i++){
        base.texture=i%Textures.names.length;
        const batch=variantBatch(base,previous);
        if(new Set([base,...batch].map(p=>p.texture)).size!==Textures.names.length)
          throw Error('missing texture in variant batch');
        const seeds=new Set([base,...previous,...batch].map(p=>p.seed));
        if(seeds.size!==1+previous.length+5)throw Error('duplicate seed');
        for(const p of batch){
          if(!Number.isInteger(p.texture)||!Textures.names[p.texture])throw Error('invalid texture');
          if(p.type!==type||p.fps!==60||p.sustain!==base.sustain)throw Error('playback changed');
          for(const k of ['force','warp','erosion','glow','angle','seed']){
            const [a,b]=k==='angle'?[-180,180]:k==='seed'?[1,999999]:[0,100];
            if(!Number.isInteger(p[k])||p[k]<a||p[k]>b)throw Error('invalid '+k);
          }
        }
        previous=batch;
      }
    }
  });
  const count=await page.locator('#library button').count();
  for(let type=0;type<count;type++){
    await page.locator('#library button').nth(type).click();
    await refresh();
    const before=await display();
    await page.click('#compare');
    const all=await read();
    assert.equal(all.length,6);
    assert.equal(new Set(all.map(c=>c.seed)).size,6);
    assert.equal(new Set(all.map(c=>c.shape)).size,3);
    assert.equal(new Set(all.map(c=>c.color)).size,6);
    assert.equal(all[0].seed,3);
    if(type===4)await capture('variants');
    await grid.nth(3).click();
    await page.click('#batch-next');
    assert.notDeepEqual(await read(),all);
    await page.click('#batch-back');
    assert.deepEqual(await read(),all);
    await page.check('#lock-shape');
    await page.check('#lock-color');
    const locked=await read();
    assert.ok(locked.every(c=>c.shape===all[0].shape&&c.color===all[0].color));
    assert.deepEqual(locked.map(c=>c.seed),all.map(c=>c.seed));
    await page.uncheck('#lock-shape');await page.uncheck('#lock-color');
    assert.deepEqual(await read(),all);
    await page.keyboard.press('Escape');
    assert.ok(!await visible());
    assert.equal(await display()===before,true);
  }
  await page.locator('#library button').nth(1).click();
  await page.check('#reverse');
  await page.locator('#force').press('End');await page.locator('#angle').press('Home');
  await page.selectOption('#fps','16');
  await page.locator('.picker input').evaluate(el=>{
    el.value='#af55ee';el.dispatchEvent(new Event('change'));
  });
  const original=await getRecipe();
  await page.click('#compare');
  await page.check('#lock-motion');await page.check('#lock-color');
  await page.click('#batch-next');
  const locked=await read();
  assert.ok(locked.every(c=>c.color===original.color));
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.textContent('#compare-counter'),'07');
  assert.equal(await page.textContent('#counter'),'06');
  assert.equal(await rendered(original,0),true);
  await grid.nth(4).click();
  const chosenImage=await grid.nth(4).locator('canvas').evaluate(el=>el.toDataURL());
  await page.click('#compare-apply');
  await refresh();
  const chosen=await getRecipe();
  assert.equal(chosen.seed,locked[4].seed);
  for(const key of ['force','angle','reverse','color','type','fps'])assert.equal(chosen[key],original[key]);
  assert.equal(await page.textContent('#counter'),'07');
  const matching=await page.evaluate(({chosen,chosenImage})=>{
    const c=document.createElement('canvas');c.width=c.height=288;
    FX.draw(c,chosen,6);
    return c.toDataURL()===chosenImage;
  },{chosen,chosenImage});
  assert.ok(matching);
  await page.click('#undo');assert.deepEqual(await getRecipe(),original);
  await page.click('#redo');assert.deepEqual(await getRecipe(),chosen);
  await page.click('#play');await page.click('#compare');
  await page.click('#compare-play');
  await page.waitForFunction(()=>document.querySelector('#compare-counter').textContent!=='01');
  await page.click('#compare-play');
  assert.equal(await rendered(chosen,0),true);
  await page.click('#compare-cancel');
  assert.equal(await page.getAttribute('#play','aria-label'),'暂停');
  await page.click('#play');
  await page.locator('#library button').nth(5).click();
  await page.click('#compare');
  await page.uncheck('#lock-motion');await page.uncheck('#lock-color');
  await page.locator('#compare-scrub').press('End');
  assert.equal(await page.textContent('#compare-counter'),'20');
  await page.click('#compare-apply');
  assert.equal((await getRecipe()).sustain,true);
  assert.equal(await page.textContent('#counter'),'20');
  for(const [width,height] of [[320,650],[375,800],[761,694],[1024,710]]){
    await page.setViewportSize({width,height});
    await page.click('#compare');
    if(width===375)await capture('variants-mobile');
    assert.ok(await page.evaluate(()=>['#variants','.stage-bottom'].every(s=>{
      const el=document.querySelector(s);return el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1;
    })),String(width));
    await page.click('#compare-close');
  }
  console.log('Six-way comparison, locks, playback, batch navigation, undo and responsive layouts passed');
};
