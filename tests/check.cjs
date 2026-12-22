const { chromium }=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'arclight-'));
console.log(dir);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('request',req=>{if(req.url().endsWith('/local-textures.js'))errors.push('Legacy texture requested')});
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.on('console',e=>{if(e.type()==='error')console.log(e.text())});
  page.setDefaultTimeout(4000);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.waitForTimeout(400);
  const shot=async name=>page.screenshot({path:path.join(dir,name+'.png'),fullPage:true});
  await shot('desktop');
  assert.deepEqual(errors,[]);
  const examples=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=2100;c.height=350*Math.ceil(FX.names.length/6);
    const d=c.getContext('2d');d.fillStyle='#0b0b14';d.fillRect(0,0,c.width,c.height);
    const art=document.createElement('canvas');art.width=art.height=512;
    FX.names.forEach((name,i)=>{
      FX.draw(art,{...FX.initial,type:i,color:FX.defaultColors[i],angle:i===3?18:0,sustain:FX.loopsByDefault(i),shieldAction:i===15?'idle':undefined},FX.peak);
      d.drawImage(art,i%6*350,Math.floor(i/6)*350,350,350);
    });
    return c.toDataURL();
  });
  fs.writeFileSync(path.join(dir,'examples.png'),Buffer.from(examples.split(',')[1],'base64'));
  const stats=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const all=[];
    for(let type=0;type<FX.names.length;type++){
      const recipe={...FX.initial,type};
      const counts=[];
      for(let i=0;i<20;i++){
        FX.draw(c,recipe,i);
        const a=ctx.getImageData(0,0,256,256).data;
        let count=0;
        for(let j=3;j<a.length;j+=4)if(a[j]>0)count++;
        if(a[3]||a[4*256*256-1])throw Error('opaque corner');
        counts.push(count);
      }
      all.push(counts);
    }
    return all;
  });
  for(const counts of stats){assert.ok(counts[5]>100);assert.equal(counts[19],0)}
  console.log('frame checks passed');
  const snapshot=()=>page.locator('#preview').evaluate(el=>el.toDataURL());
  const initial=await snapshot();
  await page.click('#random');await page.waitForTimeout(120);
  assert.notEqual(await snapshot()===initial,true);
  await page.click('#undo');await page.waitForTimeout(120);
  assert.equal(await snapshot()===initial,true);
  await page.locator('#shapes button').last().click();
  await page.locator('#colors button').last().click();
  await page.locator('#textures button').first().click();
  await page.selectOption('#fps','12');
  await page.locator('#warp').press('End');
  assert.equal(await page.locator('#v-warp').textContent(),'100%');
  await page.click('#reset');
  await page.waitForTimeout(140);
  assert.equal(await snapshot()===initial,true);
  assert.equal(await page.locator('#library button').count(),22);
  for(let i=0;i<22;i++)await page.locator('#library button').nth(i).click();
  await page.locator('#library button').first().click();
  await page.click('#play');await page.waitForTimeout(135);await page.click('#play');
  await page.locator('#strip button').nth(2).click();
  await page.waitForTimeout(150);
  assert.equal(await snapshot()===initial,true);
  async function download(selector,file){
    const [result]=await Promise.all([
      page.waitForEvent('download',{timeout:60000}),
      page.click(selector,{timeout:15000})
    ]);
    await result.saveAs(path.join(dir,file));
  }
  await require('./textures.cjs')(page,dir,download);
  await download('#save','test.json');
  await page.click('#random');
  await page.setInputFiles('#file',path.join(dir,'test.json'));
  await page.waitForTimeout(120);assert.equal(await snapshot()===initial,true);
  async function exportAll(name=''){
    if(name)fs.mkdirSync(path.join(dir,name));
    for(const mode of ['frame','sheet','zip']){
      await page.click('#export');await page.selectOption('#format',mode);
      await download('#go',path.join(name,mode+(mode==='zip'?'.zip':'.png')));
    }
  }
  await exportAll();
  await page.getByRole('button',{name:'打击',exact:true}).click();
  await download('#save','hit.json');
  await exportAll('hit');
  // Check the six silhouettes and their distinct timing without bloom.
  const effects=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const results=[];
    for(const type of [0,2])for(const shape of [0,1,2]){
      const cfg={...FX.initial,type,shape,color:FX.defaultColors[type],glow:0};
      const render=(f,extra={})=>FX.draw(c,{...cfg,...extra},f);
      const count=f=>{
        render(f);
        const pixels=ctx.getImageData(0,0,256,256).data;
        let solid=0,center=0,radius=0;
        for(let i=0;i<65536;i++){
          if(pixels[4*i+3]<128)continue;
          const r=Math.hypot(i%256-127.5,(i>>8)-127.5);
          if(r<12)center++;
          solid++;radius+=r;
        }
        return {center,solid,radius:radius/solid};
      };
      const before=count(1),contact=count(3),peak=count(5),after=count(8);
      const current=c.toDataURL();
      render(8,{erosion:0});const intact=c.toDataURL();
      render(8,{texture:0});const alternative=c.toDataURL();
      render(12);render(8);
      results.push({type,shape,before,contact,peak,after,repeatable:current===c.toDataURL(),
        breaks:intact!==current,texture:alternative!==current});
    }
    return results;
  });
  for(const row of effects){
    const {type,before,contact,peak,after,repeatable,breaks,texture}=row;
    const info=JSON.stringify(row);
    assert.ok(repeatable&&breaks&&texture,info);
    assert.ok(before.solid<peak.solid && contact.center>350,info);
    if(type===0){
      assert.ok(peak.center<contact.center*.25 && after.radius>peak.radius,info);
    }else{
      assert.ok(peak.center>350 && after.solid<peak.solid*.6,info);
    }
  }
  console.log('Impact and ring: all six motion, texture and repeatability checks passed');
  // Slash uses its own sweep, with no central hit flash or radial debris.
  await page.locator('#library button').nth(1).click();
  await page.waitForTimeout(150);
  const slash=await snapshot();
  await page.check('#reverse');
  await page.waitForTimeout(120);
  const reverse=await snapshot();
  assert.notEqual(slash===reverse,true);
  await download('#save','reverse.json');
  await page.click('#reset');
  await page.waitForTimeout(130);
  assert.ok(await snapshot()===slash);
  await page.setInputFiles('#file',path.join(dir,'reverse.json'));
  await page.waitForTimeout(180);
  assert.ok(await page.isChecked('#reverse') && await snapshot()===reverse);
  await page.click('#reset');
  await exportAll('slash');
  const tracks=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d',{willReadFrequently:true}),tracks=[];
    for(const shape of [0,1,2])for(const reverse of [false,true]){
      const config={...FX.initial,type:1,color:FX.defaultColors[1],shape,reverse,glow:0};
      const path=[];
      for(let i=0;i<=5;i++){
        FX.draw(c,config,i);
        const data=ctx.getImageData(0,0,256,256).data,occupied=new Set();
        let count=0;
        for(let n=0;n<65536;n++){
          if(data[4*n+3]<100)continue;
          const x=(n%256)-127.5,y=(n>>8)-127.5,r=Math.hypot(x,y);
          if(r>96&&r<111)occupied.add(Math.floor(Math.atan2(y,x)*32));
          if(r<16)count++;
        }
        if(count)throw Error('unexpected centre flash');
        path.push(occupied.size);
      }
      tracks.push(path);
    }
    return tracks;
  });
  for(const track of tracks){
    assert.ok(track[2]>track[1] && track[3]>track[2] && track[5]>track[3],String(track));
  }
  console.log('Slash sweep and reverse playback recipe checks passed');
  for(const [type,id] of [[3,'lightning'],[4,'orb-loop'],[5,'vortex-loop'],[6,'explosion'],[7,'smoke-loop'],[8,'liquid'],[9,'ice'],[10,'flame-loop'],[11,'wind-loop'],[12,'missile'],[13,'teleport'],[14,'sigil-loop'],[15,'shield'],[16,'rock'],[17,'nature'],[18,'heal-loop'],[19,'shadow-loop'],[20,'gunfire'],[21,'trail']]){
    await page.locator('#library button').nth(type).click();
    if(type===15)await require('./shield.cjs')(page,dir,download,exportAll);
    const loopable=[4,5,7,8,10,11,13,14,15,17,18,19,21].includes(type);
    assert.equal(await page.isVisible('#sustain'),loopable);
    await download('#save',id+'.json');
    const file=path.join(dir,id+'.json');
    const data=JSON.parse(fs.readFileSync(file,'utf8'));
    assert.equal(data.recipe.sustain,loopable?id.endsWith('-loop'):undefined);
    if(type>=6){
      await page.locator('#library button').first().click();
      await page.setInputFiles('#file',file);
      await page.waitForFunction(n=>document.querySelectorAll('#library button')[n].getAttribute('aria-pressed')==='true',type);
    }
    if(data.recipe.sustain){
      await page.click('#loop'); // Transport repeat is independent of the recipe.
      await page.locator('#strip button').last().click();
      assert.equal(await page.textContent('#counter'),'20');
      await page.uncheck('#sustain');
      await page.click('#undo');
      assert.ok(await page.isChecked('#sustain'));
      await page.click('#redo');
      assert.ok(!await page.isChecked('#sustain'));
      await page.check('#sustain');
      delete data.recipe.sustain;
      await page.setInputFiles('#file',{name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
      await page.waitForFunction(()=>!document.querySelector('#sustain').checked);
      await page.setInputFiles('#file',file);
      await page.waitForFunction(()=>document.querySelector('#sustain').checked);
      assert.equal(await page.textContent('#counter'),'06');
      await page.click('#loop');
    }
    await exportAll(id);
  }
  const motion=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=160;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const results=[];
    // Compare premultiplied colour and alpha. Sample both sides of the
    // wrap, as well as the actual last-to-first transition at 20 frames.
    function diff(a,b){
      let sum=0;
      for(let i=0;i<a.length;i+=4){
        sum+=Math.abs(a[i+3]-b[i+3]);
        for(let j=i;j<i+3;j++)sum+=Math.abs(a[j]*a[i+3]-b[j]*b[i+3])/255;
      }
      return sum/a.length;
    }
    for(let type=3;type<FX.names.length;type++)for(const shape of [0,1,2]){
      const recipe={...FX.initial,type,shape,color:FX.defaultColors[type],glow:0,sustain:FX.supportsLoop(type)};
      function render(i,override={}){
        FX.draw(c,{...recipe,...override},i);
        return ctx.getImageData(0,0,160,160).data;
      }
      const samples=Array.from({length:20},(_,i)=>render(i));
      if(render(19,{sustain:false}).some(x=>x))throw Error('one-shot ending');
      if(type===6||type===7||type===10){
        // Measure single casts without bloom. Track the centre of mass in
        // the direction of travel, so shrinking in place fails the test.
        const [start,peak,late,tail]=[0,5,13,17].map(i=>{
          const pixels=render(i,{sustain:false});
          let total=0,bright=0,position=0;
          for(let j=0;j<pixels.length;j+=4){
            const alpha=pixels[j+3],x=j/4%160,y=Math.floor(j/640);
            total+=alpha;
            if(pixels[j]>220&&pixels[j+1]>190)bright+=alpha;
            position+=alpha*(type===10&&shape===1?x:-y);
          }
          return {total,bright,centre:position/total};
        });
        if(start.total>peak.total*.25||late.total<peak.total*.08||tail.total>peak.total*.2)
          throw Error('Ignition or dispersal timing '+[type,shape]);
        if(type===6&&(!peak.bright||late.bright>peak.bright*.18))
          throw Error('Blast must cool before the ash disperses '+shape);
        if((type===10||type===7&&shape!==0)&&!(late.centre>peak.centre+6))
          throw Error('Smoke or fire stopped in place '+[type,shape]);
      }
      if(type>=13){
        // Single casts must enter and leave even on a looping preset.
        const snapshots=[0,5,12,17].map(i=>{
          const pixels=render(i,{sustain:false});
          let total=0,core=0;
          for(let j=0;j<pixels.length;j+=4){
            const x=j/4%160-80,y=Math.floor(j/640)-80;
            total+=pixels[j+3];
            if(x*x+y*y<16*16)core+=pixels[j+3];
          }
          return {total,core};
        });
        const [start,peak,release,end]=snapshots;
        if(start.total>peak.total*.3||end.total>peak.total*.15)
          throw Error('Unfinished spell envelope '+[type,shape]);
        if(type===15&&shape===2&&(release.core>peak.core*.2||release.total<peak.total*.3))
          throw Error('Shield must break outward from the centre');
      }
      if(type===20){
        // The flash should go out before the last sparks and smoke.
        const bright=data=>{
          let light=0;
          for(let j=0;j<data.length;j+=4)
            if(data[j]>220&&data[j+1]>190)light+=data[j+3];
          return light;
        };
        if(!bright(samples[4])||bright(samples[12])>.32*bright(samples[4])||
           !samples[14].some(x=>x))throw Error('Gunfire pulse or aftermath '+shape);
      }
      if(type===16&&shape===1){
        // Above the ground, columns must first rise and then collapse.
        const area=frame=>{
          let mass=0;
          for(let i=3;i<160*80*4;i+=4)mass+=samples[frame][i];
          return mass;
        };
        if(area(5)<255*400||area(2)>=area(5)||area(16)>=area(5)*.3)
          throw Error('Rock columns did not rise and collapse');
      }
      if(type===12||type===21){
        // A projectile or trail must travel across the frame. A growing sprite
        // with a stationary centre would also pass an area-only test.
        const centers=[2,6,10].map(frame=>{
          let sum=0,mass=0;
          const pixels=render(frame,{sustain:false});
          for(let i=3;i<pixels.length;i+=4){
            const alpha=pixels[i];
            sum+=((i>>2)%c.width)*alpha;
            mass+=alpha;
          }
          return sum/mass;
        });
        if(!(centers[1]>centers[0]+10&&centers[2]>centers[1]+10))
          throw Error('Travel path '+[type,shape]+' failed: '+centers);
      }
      if(type===9){
        // Check actual ice coverage without the halo. A solid growth
        // phase is followed by a reduced silhouette and residual chips.
        const mass=samples.map(data=>{
          let alpha=0;
          for(let j=3;j<data.length;j+=4)alpha+=data[j];
          return alpha;
        });
        const full=mass[FX.peak];
        if(mass[0]>.35*full||mass[2]>=full||mass[13]>=.85*full||
           mass[16]>=.4*full||mass.slice(0,19).some(x=>!x)){
          throw Error('Ice growth or shattering failed for shape '+shape);
        }
      }
      if(type===8){
        // The spray rises above the pool, loses mass in the air and
        // leaves ripples until the penultimate frame of a one-shot.
        const water=Array.from({length:19},(_,i)=>{
          const pixels=render(i,{sustain:false});
          let air=0,pool=0;
          for(let j=3;j<pixels.length;j+=4){
            if(j<pixels.length*.57)air+=pixels[j];
            else pool+=pixels[j];
          }
          return {air,pool};
        });
        const peak=water[FX.peak].air;
        if(!peak||water[0].air>peak*.1||water[14].air>peak*.3||
           water[10].air<peak*.05||water.some(frame=>!frame.pool)){
          throw Error('Water rise, breakup or landing failed for shape '+shape);
        }
      }
      if(diff(samples[8],render(8))!==0)throw Error('out-of-order render');
      for(const opt of [{seed:14},{warp:95},{force:0},{texture:0},{texture:2},{texture:3},{erosion:0}]){
        if(!diff(samples[8],render(8,opt)))throw Error('ineffective control '+JSON.stringify({type,shape,opt}));
      }
      if(!recipe.sustain)continue;
      if(diff(samples[0],render(20))!==0)throw Error('loop period');
      if(samples.some(data=>!data.some(x=>x)))throw Error('blank loop frame');
      const steps=samples.map((a,i)=>diff(a,samples[(i+1)%20]));
      const mean=steps.reduce((a,b)=>a+b)/steps.length;
      results.push({type,shape,min:Math.min(...steps),ratio:steps.at(-1)/mean,
        discontinuity:diff(samples[0],render(19.9999))/mean});
    }
    return results;
  });

  for(const row of motion){
    assert.ok(row.min>0&&row.ratio>.45&&row.ratio<1.65&&row.discontinuity<.06,JSON.stringify(row));
  }
  console.log('Effect controls, recipes, frame order and '+motion.length+' loop seams passed');
  await page.waitForTimeout(200);
  await page.setViewportSize({width:1024,height:710});
  await shot('laptop');
  await page.setViewportSize({width:768,height:760});
  assert.ok(await page.evaluate(()=>{
    const colors=document.querySelector('#colors');
    const widths=Array.from(colors.children,node=>node.getBoundingClientRect().width);
    const library=document.querySelector('#library');
    return library.scrollHeight<=library.clientHeight&&
      colors.scrollWidth<=colors.clientWidth&&Math.max(...widths)-Math.min(...widths)<1;
  }),'presets and colour swatches must fit on a narrow screen');
  await page.setViewportSize({width:375,height:800});
  await shot('mobile');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  await page.setViewportSize({width:1440,height:900});
  await require('./variants.cjs')(page,dir);
  await page.setViewportSize({width:1440,height:900});
  await page.reload();
  await require('./elements.cjs')(page,dir,download,exportAll);
  await require('./ink.cjs')(page,dir,download,exportAll);
  await require('./scene.cjs')(page,dir,download,exportAll);
  assert.deepEqual(errors,[]);
  console.log('UI, export and playback checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
