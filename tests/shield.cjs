const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function checkShield(page,dir,download,exportAll){
  await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=180;
    const blank=canvas.toDataURL();
    for(const shape of [0,1,2])for(const element of [undefined,'fire','ice','volt']){
      const params={...FX.initial,type:15,color:FX.defaultColors[15],angle:-17,shape,element};
      function pose(shieldAction,frame){
        FX.draw(canvas,{...params,shieldAction,sustain:shieldAction==='idle'},frame);
        return canvas.toDataURL();
      }
      const rest=pose('idle',0);
      if(rest===blank||pose('idle',20)!==rest||pose('idle',5)===rest)
        throw Error('Shield idle clock '+[shape,element]);
      for(const [action,f] of [['spawn',19],['hit',0],['hit',19],['break',0]]){
        if(pose(action,f)!==rest)throw Error('Unmatched shield join '+[shape,element,action,f]);
      }
      if(pose('spawn',0)!==blank||pose('break',19)!==blank)
        throw Error('Shield should enter and leave from transparent');
      const stages=['spawn','idle','hit','break'].map(a=>pose(a,7));
      if(stages.includes(blank)||new Set(stages).size!==4||pose('break',7)!==stages[3])
        throw Error('Shield stage or seek '+[shape,element]);
    }
  });
  const selected=()=>page.getAttribute('#shield-actions [aria-pressed=true]','data-action');
  assert.equal(await selected(),'idle');
  for(const action of ['spawn','idle','hit','break']){
    const id='shield-'+action+(action==='idle'?'-loop':'');
    await page.click('[data-action="'+action+'"]');
    assert.ok(!await page.isVisible('#sustain'));
    await download('#save',id+'.json');
    const file=path.join(dir,id+'.json');
    const {recipe}=JSON.parse(fs.readFileSync(file,'utf8'));
    assert.equal(recipe.shieldAction,action);
    assert.equal(recipe.sustain,action==='idle');
    await page.click('#shield-legacy');
    await page.setInputFiles('#file',file);
    await page.waitForFunction(a=>document.querySelector('#shield-actions [aria-pressed=true]')?.dataset.action===a,action);
    await page.click('#undo');assert.ok(await page.isVisible('#sustain'));
    await page.click('#redo');assert.equal(await selected(),action);
    await exportAll(id);
  }
  await page.click('#export');
  await page.selectOption('#format','shield-pack');
  await download('#go','shield-pack.zip');
  await page.click('#shield-legacy');
  console.log('Shield joins across 3 shapes and 4 styles, recipes, undo and exports passed');
};
