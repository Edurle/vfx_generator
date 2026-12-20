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
    for(const type of [0,1,2,3,4,5,6,7,8,9,10,11,12])for(const shape of [0,1,2]){
      const p={...FX.initial,type,shape,color:FX.defaultColors[type],ink:true,glow:0};
      function render(f,props={}){
        FX.draw(c,{...p,...props},f);
        return g.getImageData(0,0,160,160).data;
      }
      const active=render(5);
      if(!difference(active,render(5,{ink:false})))throw Error('Ink unavailable '+[type,shape]);
      if(render(19).some(v=>v)||difference(active,render(5)))throw Error('Ink end or seek '+[type,shape]);
      if([0,2,3,4,5,6,7,9,11,12].includes(type)){
        const coverage=frame=>{
          const data=render(frame);
          let filled=0,lit=0,center=0,distance=0,xsum=0;
          for(let j=0;j<data.length;j+=4){
            if(data[j+3]<128)continue;
            filled++;
            xsum+=j/4%160;
            const r=Math.hypot(j/4%160-79.5,Math.floor(j/640)-79.5);
            if(r<8)center++;
            distance+=r;
            if(data[j]>232&&data[j+1]>185)lit++;
          }
          return {filled,lit,center,radius:distance/Math.max(1,filled),x:xsum/Math.max(1,filled)};
        };
        const peak=coverage(5),late=coverage(13);
        if(type===0){
          const ignition=coverage(3),spread=coverage(9);
          if(ignition.center<150||spread.center>60||peak.radius<ignition.radius*1.5||
            spread.radius<=peak.radius+3||late.filled>=peak.filled*.38)
            throw Error('Ink ring failed to expand, open or split '+shape);
        }else if(type===2){
          if(coverage(1).filled>=peak.filled*.1||peak.center<170||peak.lit<500||
            coverage(8).lit>=peak.lit*.54||late.center||late.filled<15||
            late.filled>=peak.filled*.2||late.radius<=peak.radius)
            throw Error('Ink strike failed to flash, contract or scatter '+shape);
        }else if(type===3){
          const contact=coverage(4);
          if(contact.lit<150||coverage(2).filled>contact.filled*.5||
            coverage(7).lit>=coverage(8).lit||late.filled>contact.filled*.28)
            throw Error('Ink lightning leader, contact or return stroke '+shape);
        }else if(type===12){
          const launch=coverage(1),flight=coverage(8),impact=coverage(12);
          if(launch.x>=55||peak.x<=launch.x+10||flight.x<=peak.x+10||
            impact.x<=flight.x+13||impact.lit<180||coverage(17).filled>=flight.filled*.2)
            throw Error('Ink projectile launch, travel or impact '+shape);
        }else if(type===4||type===5||type===11){
          if(peak.filled<1800||coverage(0).filled>peak.filled*.15||late.filled<80||
            coverage(17).filled>peak.filled*(type===11 ? .18 : .14)||type===5&&late.radius>=peak.radius*.76)
            throw Error('Ink charge or collapse '+[type,shape]);
          // Check all twenty actual playback steps, including frame 19 to 0.
          const loop=Array.from({length:20},(_,i)=>render(i,{sustain:true}));
          const steps=loop.map((image,i)=>difference(image,loop[(i+1)%20]));
          const mean=steps.reduce((a,b)=>a+b)/20;
          if(!mean||Math.min(...steps)<mean*.26||steps.at(-1)>mean*1.65)
            throw Error('Ink stalled or jumped '+[type,shape,steps.at(-1)/mean]);
        }else if(peak.filled<300||late.filled<50||coverage(18).filled>peak.filled*.24){
          throw Error('Ink growth or dissipation '+[type,shape]);
        }
        if(type===9&&(coverage(0).filled>peak.filled*.35||coverage(7).filled<peak.filled*.6||
          coverage(16).filled>peak.filled*.4))
          throw Error('Ink crystal failed to form, hold or split '+shape);
        if(type===6&&(peak.lit<200||late.lit>peak.lit*.12))
          throw Error('Fire must cool before the smoke clears '+shape);
        for(const option of [{seed:7},{warp:91},{erosion:3},{texture:0},{force:12}]){
          if(!difference(active,render(5,option))&&!difference(render(10),render(10,option)))
            throw Error('Inactive ink control '+[type,shape,Object.keys(option)[0]]);
        }
      }
      if(type===8&&shape===2){
        // In a single break the high crest clears before a smaller fan
        // rebounds on the right. Ignore the permanent ripples at the base.
        function coverage(frame){
          const pixels=render(frame,{sustain:false});
          let crest=0,fan=0;
          for(let y=0;y<101;y++)for(let x=0;x<160;x++){
            if(pixels[4*(160*y+x)+3]<128)continue;
            if(y<72)crest++;
            if(y>=75&&x>88)fan++;
          }
          return {crest,fan};
        }
        const peak=coverage(5),impact=coverage(9),bounce=coverage(11),drain=coverage(16);
        if(peak.crest<1000||impact.crest>peak.crest*.2||
          bounce.fan<peak.crest*.15||drain.fan>bounce.fan*.5)
          throw Error('Hand-drawn wave failed to break, rebound or drain');
      }
      for(const element of [undefined,'ice','fire','volt']){
        const style={element,sustain:FX.supportsLoop(type),reverse:true,warp:87,force:92,angle:-27};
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
  await preset(13);
  assert.ok(!await page.isVisible('#ink-mode'));
  for(const [type,id] of [[0,'ring-ink'],[1,'slash-ink'],[2,'hit-ink'],[3,'lightning-ink'],
    [4,'orb-ink-loop'],[5,'vortex-ink-loop'],[6,'explosion-ink'],[7,'smoke-ink-loop'],
    [8,'liquid-ink'],[9,'ice-ink'],[10,'flame-ink-loop'],[11,'wind-ink-loop'],[12,'missile-ink']]){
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
    assert.ok(recipe.ink&&recipe.seed===3&&recipe.shape===1&&recipe.angle===(type===3?18:0));
    assert.equal(!!recipe.sustain,id.endsWith('-loop'));
    await page.click('#reset');
    await page.setInputFiles('#file',full);
    await page.waitForFunction(()=>document.querySelector('#ink-mode').checked);
    await exportAll(id);
  }
  console.log('Thirty-nine ink outlines, 72 loop joins, undo, variants, recipes and export passed');
};
