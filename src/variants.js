// Generate one balanced batch. Locks are applied separately so that switching
// a lock off restores the same candidates, including their seeds.
function variantBatch(base,previous=[]){
  function shuffle(values){
    for(let i=values.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [values[i],values[j]]=[values[j],values[i]];
    }
    return values;
  }
  const colors=shuffle(FX.defaultColors.filter(c=>c!==base.color.toLowerCase()));
  const other=shuffle([0,1,2].filter(n=>n!==base.shape));
  const shapes=[...other,...shuffle([0,1,2])];
  // Mix quiet, sharp and fragmented silhouettes, with a modest pull towards
  // the artist's settings. Avoid tipping a funnel or a ground strike sideways.
  const styles=shuffle([
    // force, warp, erosion, glow, heading offset
    [46,16,24,44,-36],[92,33,40,88,24],[78,82,76,58,-68],
    [66,52,95,38,59],[97,67,19,74,8]
  ]);
  const textures=shuffle(Textures.names.map((_,i)=>i).filter(i=>i!==base.texture));
  const used=new Set([base.seed,...previous.map(p=>p.seed)]);
  const vary=(value,target)=>Math.min(100,Math.round(value*.28+target*.72+Math.random()*8-4));
  return styles.map(([force,warp,erosion,glow,heading],i)=>{
    let seed=1+Math.floor(Math.random()*999999);
    while(used.has(seed))seed=seed%999999+1;
    used.add(seed);
    const shape=shapes[i];
    const upright=base.type===3||base.type>=7||(base.type===6&&(shape===0||base.shape===0))||([0,5].includes(base.type)&&(shape===2||base.shape===2));
    const turn=Math.round((heading+Math.random()*12-6)*(upright ? .3 : 1));
    const recipe={...base,seed,shape,color:colors[i],texture:i%2?base.texture:textures[(i/2)%textures.length],
      force:vary(base.force,force),warp:vary(base.warp,warp),erosion:vary(base.erosion,erosion),
      glow:vary(base.glow,glow),angle:(base.angle+turn+540)%360-180};
    if(base.type===1)recipe.reverse=i%2?!!base.reverse:!base.reverse;
    return recipe;
  });
}

function createVariantPicker({icon,outlines,progress,pressed,compose}){
  const dialog=document.querySelector('#variants');
  const $=s=>dialog.querySelector(s);
  const play=$('#compare-play'),scrub=$('#compare-scrub'),grid=$('#candidates');
  const apply=$('#compare-apply'),next=$('#batch-next'),back=$('#batch-back');
  const lockShape=$('#lock-shape'),lockColor=$('#lock-color'),lockMotion=$('#lock-motion');
  const size=288;
  let base,batches,index,recipes,selected,frame,done,job=0;
  const cards=Array.from({length:6},(_,i)=>{
    const button=document.createElement('button');
    const name=i?'ABCDE'[i-1]:'原版';
    button.innerHTML='<span class="choice-name">'+name+'</span>'+
      '<canvas width="'+size+'" height="'+size+'"></canvas>'+
      '<span class="choice-info"><i></i><span></span><small></small></span>'+
      '<i class="choice-check">'+icon('Check')+'</i>';
    button.onclick=()=>select(i);
    grid.append(button);
    return {button,name,canvas:button.querySelector('canvas'),info:button.querySelector('.choice-info')};
  });
  function select(i){
    selected=i;
    cards.forEach(({button},j)=>pressed(button,j===i));
    apply.textContent=i?'应用变体 '+cards[i].name:'保留原版';
  }
  function withLocks(candidate){
    const result={...candidate};
    if(lockShape.checked)result.shape=base.shape;
    if(lockColor.checked)result.color=base.color;
    if(lockMotion.checked){
      result.force=base.force;result.angle=base.angle;
      if(base.type===1)result.reverse=!!base.reverse;
    }
    return result;
  }
  // Cache only visited frames of the visible batch. One horizontal strip
  // per frame keeps all six previews in sync without rerendering loops.
  const cache=new Map();
  const tile=document.createElement('canvas');tile.width=tile.height=size;
  function draw(){
    let strip=cache.get(frame);
    if(!strip){
      strip=document.createElement('canvas');strip.width=size*cards.length;strip.height=size;
      const ctx=strip.getContext('2d');
      recipes.forEach((recipe,i)=>{
        FX.draw(tile,recipe,frame);
        if(!compose(ctx,tile,i*size,size,size,recipe,frame))ctx.drawImage(tile,i*size,0);
      });
      cache.set(frame,strip);
    }
    cards.forEach(({canvas},i)=>{
      const ctx=canvas.getContext('2d');
      ctx.clearRect(0,0,size,size);
      ctx.drawImage(strip,i*size,0,size,size,0,0,size,size);
    });
    $('#compare-counter').textContent=String(frame+1).padStart(2,'0');
    scrub.value=frame;progress(scrub);
  }
  function update(){
    recipes=[base,...batches[index].map(withLocks)];
    cards.forEach(({button,name,info},i)=>{
      const p=recipes[i],shape=outlines[p.type][p.shape];
      info.style.setProperty('--swatch',p.color);
      info.querySelector('span').textContent=shape;
      info.querySelector('small').textContent='#'+p.seed;
      button.title=name+' · '+shape+' · '+p.color.toUpperCase()+' · 种子 '+p.seed+
        '\n力度 '+p.force+'% · 扭曲 '+p.warp+'% · 破碎 '+p.erosion+'% · 辉光 '+p.glow+'% · 方向 '+p.angle+'°'+
        (p.reverse?' · 反向挥斩':'');
      button.setAttribute('aria-label',button.title);
    });
    back.disabled=index===0;
    next.lastChild.textContent=index<batches.length-1?'下一组':'换一组';
    select(selected);cache.clear();
    if(!job&&!base.sustain&&frame===FX.frames-1)frame=FX.peak;
    draw();
  }
  function pause(){
    cancelAnimationFrame(job);job=0;
    play.innerHTML=icon('Play');play.setAttribute('aria-label','同步播放');
  }
  function seek(n){
    pause();frame=(n+FX.frames)%FX.frames;draw();
  }
  function toggle(){
    if(job){pause();return}
    play.innerHTML=icon('Pause');play.setAttribute('aria-label','暂停对比');
    if(!base.sustain&&(frame===FX.peak||frame===FX.frames-1)){frame=0;draw()}
    let last=performance.now();
    const dt=1000/base.fps;
    function tick(now){
      const steps=Math.floor((now-last)/dt);
      if(steps>0){
        last+=steps*dt;
        frame=(frame+steps)%FX.frames;draw();
      }
      job=requestAnimationFrame(tick);
    }
    job=requestAnimationFrame(tick);
  }
  for(const input of [lockShape,lockColor,lockMotion])input.onchange=update;
  next.onclick=()=>{
    if(index===batches.length-1)batches.push(variantBatch(base,batches[index]));
    index++;update();
  };
  back.onclick=()=>{index--;update()};
  play.onclick=toggle;
  scrub.oninput=()=>seek(scrub.valueAsNumber);
  dialog.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Space'&&e.target.type!=='checkbox'){
      e.preventDefault();if(!e.repeat)toggle();
    }
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
      e.preventDefault();seek(frame+(e.code==='ArrowRight'?1:-1));
    }
  };
  function finish(accept){
    const chosen=accept&&selected?recipes[selected]:null;
    const target=job||(!base.sustain&&frame===FX.frames-1)?FX.peak:frame;
    pause();cache.clear();batches=[];recipes=[];
    dialog.close();done(chosen,target);
  }
  $('#compare-close').onclick=$('#compare-cancel').onclick=()=>finish(false);
  dialog.oncancel=e=>{e.preventDefault();finish(false)};
  apply.onclick=()=>finish(true);
  return (recipe,start,background,onFinish)=>{
    base=recipe;done=onFinish;
    batches=[variantBatch(base)];index=0;selected=1;frame=start;
    grid.dataset.bg=background;
    $('#compare-effect').textContent=Elements.label(base)+' · '+base.fps+' FPS'+(base.sustain?' · 循环':'');
    lockMotion.parentElement.title=base.type===1?'锁定力度、方向和反向挥斩':'锁定力度和方向';
    update();dialog.showModal();cards[selected].button.focus({preventScroll:true});
  };
}
