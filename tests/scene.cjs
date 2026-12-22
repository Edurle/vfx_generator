const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function checkScene(page,dir,download,exportAll){
  await page.reload();
  const read=name=>fs.readFileSync(path.join(dir,name));
  const preview=()=>page.$eval('#preview',c=>c.toDataURL());
  await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=160;
    const g=c.getContext('2d',{willReadFrequently:true});
    function difference(a,b){
      let sum=0;
      for(let i=0;i<a.length;i+=4){
        sum+=Math.abs(a[i+3]-b[i+3]);
        for(let k=i;k<i+3;k++)sum+=Math.abs(a[k]*a[i+3]-b[k]*b[i+3])/255;
      }
      return sum;
    }
    for(const type of [0,2,3,6,7,8,9,12,16,17,18,19,20,21])for(const shape of [0,1,2])for(const ink of type>=13?[false]:[false,true]){
      const recipe={...FX.initial,type,shape,ink,fantasy:true,color:FX.defaultColors[type]};
      function draw(f,settings){
        FX.draw(c,{...recipe,...settings},f);
        return g.getImageData(0,0,160,160).data;
      }
      function coverage(f,lit=false){
        const pixels=draw(f);
        let area=0;
        for(let i=0;i<pixels.length;i+=4){
          if(pixels[i+3]>96&&(!lit||Math.min(pixels[i],pixels[i+1],pixels[i+2])>215))area++;
        }
        return area;
      }
      if(type===0){
        const center=4*(80*160+80)+3;
        if(draw(3)[center]<180||draw(8)[center]>64)
          throw Error('Shock front failed to open '+[shape,ink]);
      }
      if(type===2&&(coverage(4,true)<=coverage(8,true)||coverage(12)===0))
        throw Error('Expected a sharp impact followed by falling chips '+[shape,ink]);
      if(type===3&&coverage(4,true)<=coverage(6,true))
        throw Error('Missing lightning flash '+[shape,ink]);
      if(type===6&&coverage(4,true)<=coverage(12,true))
        throw Error('Blast core did not cool '+[shape,ink]);
      if(coverage(5)<=coverage(16)||draw(19).some(x=>x))
        throw Error('Incomplete release '+[type,shape,ink]);
      const a=draw(5),b=draw(10);
      if(type===16&&shape===1){
        const massAboveGround=image=>{
          let mass=0;
          for(let i=3;i<160*80*4;i+=4)mass+=image[i];
          return mass;
        };
        if(massAboveGround(a)<massAboveGround(draw(15))*2)
          throw Error('Rock spires must separate and drop');
      }
      if(type===20&&(coverage(3,true)<=coverage(9,true)*3||coverage(13)===0))
        throw Error('Muzzle core must die before the smoke '+shape);
      if(type===12||type===21){
        const centerX=pixels=>{
          let x=0,mass=0;
          for(let i=3;i<pixels.length;i+=4){
            x+=((i>>2)%160)*pixels[i];mass+=pixels[i];
          }
          return x/mass;
        };
        if(type===21&&!(centerX(a)>centerX(draw(2))+10&&centerX(b)>centerX(a)+10))
          throw Error('Trail must travel along the path '+shape);
        if(type===12&&!(centerX(b)>centerX(a)+18&&centerX(draw(15))>centerX(b)))
          throw Error('Missile and wake should advance toward impact '+[shape,ink]);
      }
      if(type===8){
        let clear=0,solid=0;
        for(let i=3;i<a.length;i+=4){
          if(a[i]>80&&a[i]<206)clear++;
          if(a[i]>240)solid++;
        }
        if(clear<300||solid<40)throw Error('Water needs translucent sheets and bright foam '+[shape,ink]);
      }
      for(const settings of [{texture:0},{erosion:0},{warp:83},{seed:17},{color:'#ff845a'}]){
        if(!difference(a,draw(5,settings))&&!difference(b,draw(10,settings)))
          throw Error('Inactive fantasy control '+[type,shape,ink,Object.keys(settings)]);
      }
    }
    for(const type of [4,5,7,8,10,11,13,15,17,18,19,21])for(const shape of [0,1,2])for(const ink of type>=13?[false]:[false,true]){
      const recipe={...FX.initial,type,shape,ink,fantasy:true,color:FX.defaultColors[type],sustain:true};
      if(type===15)recipe.shieldAction='idle';
      function render(f,extra){
        FX.draw(c,{...recipe,...extra},f);
        return g.getImageData(0,0,160,160).data;
      }
      const peak=render(5);
      if(type===7){
        const smoke=render(5,{glow:0});
        let translucent=0;
        for(let i=3;i<smoke.length;i+=4)if(smoke[i]>50&&smoke[i]<215)translucent++;
        if(translucent<250)throw Error('Missing translucent smoke '+[shape,ink]);
      }
      if(type===4){
        const shell=render(5,{glow:0});
        let translucent=0;
        for(let y=51;y<109;y++)for(let x=51;x<109;x++){
          const d=Math.hypot(x-80,y-80),alpha=shell[4*(y*160+x)+3];
          if(d>17&&d<29&&alpha>100&&alpha<220)translucent++;
        }
        if(translucent<60)throw Error('Missing transparent orb shell '+[shape,ink]);
      }
      for(const option of [{erosion:0},{texture:0},{warp:84},{force:18},{seed:17}]){
        if(!difference(peak,render(5,option)))throw Error('Inactive fantasy control '+[type,shape,ink,Object.keys(option)]);
      }
      for(const element of [undefined,'ice','fire','volt']){
        const extra={element,angle:-23,force:89,warp:84};
        const start=render(0,extra),last=render(19,extra);
        const step=difference(start,last);
        if(!step||difference(start,render(19.9999,extra))>step*.06)
          throw Error('Discontinuous fantasy loop '+[type,shape,ink,element]);
      }
      const single=type===15?{shieldAction:'break',sustain:false}:{sustain:false};
      if(!render(15,single).some(v=>v)||render(19,single).some(v=>v)||difference(peak,render(5)))
        throw Error('Fantasy release or random access failed '+[type,shape,ink]);
    }
  });
  console.log('Fantasy controls, transparency, motion, releases and 216 fantasy loop joins passed');
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=156;
    for(let type=0;type<FX.names.length;type++)for(const shape of [0,1,2]){
      const p={...FX.initial,type,shape,color:FX.defaultColors[type],fantasy:true};
      function render(f,extra={}){
        FX.draw(c,{...p,...extra},f);return c.toDataURL();
      }
      const blank=render(19),image=render(5);
      if(image===blank||image===render(5,{fantasy:false})||image!==render(5))
        throw Error('Paint or seek failed '+[type,shape]);
      for(const element of [undefined,'ice','volt','fire']){
        const settings={element,ink:type<13,sustain:FX.supportsLoop(type)};
        if(render(5,settings)===blank||settings.sustain&&render(0,settings)!==render(20,settings))
          throw Error('Paint or loop failed '+[type,shape,element]);
      }
    }
    c.width=80;c.height=150;
    const g=c.getContext('2d');g.fillStyle='#00ff12';g.fillRect(12,6,55,135);
    return c.toDataURL().split(',')[1];
  });
  assert.ok(await page.isVisible('#art-style'));
  for(const type of [19,20,21]){
    await page.locator('#library button').nth(type).click();
    assert.ok(await page.isVisible('#art-style'));
  }
  await page.locator('#library button').nth(1).click();
  await page.check('#reverse');
  await page.click('#fantasy');
  await page.click('#undo');assert.equal(await page.getAttribute('#bright','aria-pressed'),'true');
  await page.click('#redo');assert.equal(await page.getAttribute('#fantasy','aria-pressed'),'true');
  await download('#save','before.json');
  const original=await preview();
  await page.click('#character-mode');
  const ids=['sigil-loop','wind-loop','flame-loop','slash'];
  async function checkLayout(){
    for(const width of [320,375,480,790,1024,1440]){
      await page.setViewportSize({width,height:900});
      assert.ok(await page.evaluate(()=>{
        const tools=document.querySelector('#scene-tools');
        return tools.scrollWidth<=tools.clientWidth&&document.querySelector('#scene-size').clientWidth>=60;
      }),'Preview controls overflow at '+width);
    }
  }
  if(fs.existsSync('src/local-lineup.png')){
    await page.waitForSelector('#cast button:nth-child(4)');
    await checkLayout();
    for(let i=0;i<4;i++){
      // Keep rapid recipe saves below Chromium's burst download limit.
      if(i)await page.waitForTimeout(1000);
      await page.locator('#cast button').nth(i).click();
      const sixth=['shadow-loop','trail',null,null][i];
      assert.equal(await page.isVisible('#try-sixth'),!!sixth);
      if(sixth){
        await page.click('#try-sixth');
        assert.equal(await page.inputValue('#scene-order'),'front');
        await download('#save','sixth-study.json');
        assert.deepEqual(JSON.parse(read('sixth-study.json')),JSON.parse(fs.readFileSync('examples/fantasy-'+sixth+'.json')));
      }
      const fifth=['heal-loop','nature','gunfire','rock'][i];
      await page.click('#try-fifth');
      assert.equal(await page.inputValue('#scene-order'),i>=2?'front':'back');
      await download('#save','fifth-study.json');
      assert.deepEqual(JSON.parse(read('fifth-study.json')),JSON.parse(fs.readFileSync('examples/fantasy-'+fifth+'.json')));
      const fourth=['missile','teleport-loop','shield-idle-loop','smoke-loop'][i];
      await page.click('#try-fourth');
      assert.equal(await page.inputValue('#scene-order'),i===1?'back':'front');
      await download('#save','fourth-study.json');
      assert.deepEqual(JSON.parse(read('fourth-study.json')),JSON.parse(fs.readFileSync('examples/fantasy-'+fourth+'.json')));
      const third=['ring','vortex-loop','orb-loop','hit'][i];
      await page.click('#try-more');
      assert.equal(await page.inputValue('#scene-order'),i===0?'back':'front');
      await download('#save','third-study.json');
      assert.deepEqual(JSON.parse(read('third-study.json')),JSON.parse(fs.readFileSync('examples/fantasy-'+third+'.json')));
      const alternate=['ice','liquid','lightning','explosion'][i];
      await page.click('#try-alt');
      await download('#save','second-study.json');
      assert.deepEqual(JSON.parse(read('second-study.json')),JSON.parse(fs.readFileSync('examples/fantasy-'+alternate+'.json')));
      await page.click('#try-look');
      await download('#save','study.json');
      assert.deepEqual(JSON.parse(read('study.json')),JSON.parse(fs.readFileSync('examples/fantasy-'+ids[i]+'.json')));
    }
    await page.setInputFiles('#file',path.join(dir,'before.json'));
    await page.waitForFunction(()=>!document.querySelector('#ink-mode').checked);
  }
  await page.setInputFiles('#actor-file',{name:'ref.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.waitForSelector('#cast button[aria-label="导入"]');
  await page.setInputFiles('#actor-file',{name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('invalid')});
  await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('有效的 PNG'));
  assert.equal(await page.getAttribute('#cast button[aria-label="导入"]','aria-pressed'),'true');
  assert.ok(!await page.isVisible('#try-more'));
  await checkLayout();
  await page.click('#move-actor');await page.fill('#scene-size','70');
  await page.click('#move-fx');assert.equal(await page.inputValue('#scene-size'),'97');
  await page.click('#move-actor');assert.equal(await page.inputValue('#scene-size'),'70');
  const shot=()=>page.locator('#scene').screenshot();
  const before=await shot();
  const {x,y,width,height}=await page.locator('#scene').boundingBox();
  await page.mouse.move(x+width/2,y+height/2);await page.mouse.down();
  await page.mouse.move(x+width/2+55,y+height/2+22);await page.mouse.up();
  assert.ok(!before.equals(await shot()));
  await page.selectOption('#scene-order','front');await page.uncheck('#relight');
  assert.equal(await preview(),original);
  await download('#save','after.json');
  assert.deepEqual(JSON.parse(read('after.json')),JSON.parse(read('before.json')));
  await page.click('#compare');
  assert.match(await page.textContent('#compare-effect'),/幻想手绘/);
  await page.click('#compare-apply');
  for(const id of ['shadow-loop','gunfire','trail','rock','nature','heal-loop','teleport-loop','shield-idle-loop','smoke-loop','missile','orb-loop','vortex-loop','ring','hit','liquid','explosion','ice','lightning',...ids]){
    const name='fantasy-'+id,file='examples/'+name+'.json';
    await page.click('#reset');await page.setInputFiles('#file',file);
    await page.waitForFunction(()=>document.querySelector('#fantasy').getAttribute('aria-pressed')==='true');
    if(id==='liquid'){
      const unlit=await shot(),fxOnly=await preview();
      await page.check('#relight');
      assert.ok(!unlit.equals(await shot()));
      assert.equal(await preview(),fxOnly);
      const seed=await page.inputValue('#seed');
      await page.click('#compare');await page.click('#compare-apply');
      // Compare applies a random candidate. Export the original example.
      assert.notEqual(await page.inputValue('#seed'),seed);
      await page.click('#undo');
      await download('#save','restored-liquid.json');
      assert.deepEqual(JSON.parse(read('restored-liquid.json')),JSON.parse(fs.readFileSync(file)));
    }
    await exportAll(name);
    if(id==='shield-idle-loop'){
      for(const action of ['spawn','hit','break']){
        await page.click('[data-action="'+action+'"]');
        assert.equal(await page.getAttribute('#fantasy','aria-pressed'),'true');
        await exportAll('fantasy-shield-'+action);
      }
      await page.click('#export');
      await page.selectOption('#format','shield-pack');
      await download('#go','fantasy-shield-pack.zip');
    }
  }
  await page.click('#character-mode');
  await page.click('#export');await page.selectOption('#format','frame');
  await download('#go','no-actor.png');
  assert.ok(read('no-actor.png').equals(read('fantasy-slash/frame.png')));
  console.log('Fantasy styles, reference PNG, layout, variants, recipes and isolated export passed');
};
