(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const icon=name=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[name]+'</svg>';
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const palette=['紫电','冰蓝','烈焰','靛蓝','薄荷','蔷薇','琥珀','云灰','海蓝','霜青','焰红','风青','流金','幻紫','晨光','晶蓝','砂金','嫩芽','春泉','幽紫','炽橙','星蓝'];
const labels={force:'力度',warp:'扭曲',erosion:'破碎',glow:'辉光',angle:'方向'};
const bounds={type:[0,FX.names.length-1],shape:[0,2],force:[0,100],warp:[0,100],erosion:[0,100],glow:[0,100],
  angle:[-180,180],texture:[0,1],seed:[1,999999]};
const inkStyles={0:'破浪光环',1:'流光刃面',2:'瞬闪锋芒',3:'分支电弧',4:'流动光核',5:'翻卷旋臂',6:'翻卷爆焰',7:'层叠烟团',8:'翻卷浪花',9:'晶面折光',10:'流动火舌',11:'翻卷风带',12:'疾射尾焰'};
const valid=recipe=>{
  if(!recipe||typeof recipe.color!=='string'||!/^#[0-9a-f]{6}$/i.test(recipe.color)||
     (recipe.element!==undefined&&(typeof recipe.element!=='string'||!Object.hasOwn(Elements.colors,recipe.element)))||
     (recipe.shieldAction!==undefined&&(recipe.type!==15||typeof recipe.shieldAction!=='string'||
       !Object.hasOwn(FX.shieldActions,recipe.shieldAction)))||
     (recipe.sustain!==undefined&&typeof recipe.sustain!=='boolean')||
     (recipe.ink!==undefined&&(typeof recipe.ink!=='boolean'||!inkStyles[recipe.type]))||
     (recipe.fantasy!==undefined&&(typeof recipe.fantasy!=='boolean'||!Fantasy.supports(recipe.type)))||
     (recipe.reverse!==undefined&&typeof recipe.reverse!=='boolean')||
     ![12,16,24,30,60].includes(recipe.fps))return false;
  return Object.entries(bounds).every(([k,[min,max]])=>Number.isInteger(recipe[k])&&recipe[k]>=min&&recipe[k]<=max);
};
let p={...FX.initial},frame=FX.peak,loop=true,playing=false,job=0,scheduled=0,thumbJob=0;
const undo=[],redo=[];
const view=$('#preview'),scrub=$('#scrub'),dialog=$('#dialog');
function makeButton(id,name,content){
  const button=document.createElement('button');button.type='button';button.title=name;
  button.setAttribute('aria-label',name);button.innerHTML=content;$(id).append(button);return button;
}
function canvasIn(btn,size){
  const c=document.createElement('canvas');c.width=c.height=size;btn.prepend(c);return c;
}
const pressed=(btn,on)=>btn.setAttribute('aria-pressed',String(on));
function progress(input){
  input.style.setProperty('--progress',100*(input.value-input.min)/(input.max-input.min)+'%');
}
let timer;
function toast(s){
  clearTimeout(timer);$('#toast').textContent=s;$('#toast').hidden=false;
  timer=setTimeout(()=>$('#toast').hidden=true,2400);
}
function preset(type){return {...FX.initial,type,color:FX.defaultColors[type],angle:type===3?18:0,
  ...(type===15?{shieldAction:'idle',sustain:true}:FX.supportsLoop(type)?{sustain:FX.loopsByDefault(type)}:{})}}
FX.names.forEach((name,i)=>{
  const btn=makeButton('#library',name,'<span>'+name+'</span><i>'+icon('Check')+'</i>');
  FX.draw(canvasIn(btn,210),preset(i),FX.peak);
  btn.onclick=()=>{stop();frame=FX.peak;apply({...preset(i),fps:p.fps})};
});
const shapes=[['锐利','Zap'],['均衡','CircleDashed'],['流线','Waves']];
const outlines=[
  ['裂爆','星轨','涟漪'],['短刃','弦月','回旋'],['交叉','贯穿','重击'],
  ['直击','分岔','雷阵'],['星轨','电浆','日冕'],['双旋','涡眼','龙卷'],
  ['冲天','爆燃','连爆'],['尘浪','升烟','轻缕'],['喷泉','飞溅','卷浪'],['冰封','地刺','霜花'],
  ['燃烧','喷火','火柱'],['风刃','疾风','龙卷风'],['火球','穿刺弹','追踪弹'],
  ['闪现','空间撕裂','传送门'],['符文阵','星芒阵','召唤阵'],['球形屏障','六边形盾','盾徽'],
  ['地裂','岩刺','碎石冲击'],['藤蔓','花瓣','荆棘'],['星光上升','生命绽放','净化'],
  ['黑洞','暗影吞噬','幽魂'],['枪口焰','炮击','散射'],['流星','冲刺','能量丝带']
];
shapes.forEach(([name,glyph],i)=>{
  const btn=makeButton('#shapes',name,'<i>'+icon(glyph)+'</i><span>'+name+'</span>');
  btn.onclick=()=>change('shape',i);
});
function selectShield(action){
  if(action===p.shieldAction)return;
  const next={...p,sustain:action==='idle'};
  if(action)next.shieldAction=action;
  else delete next.shieldAction;
  frame=playing?0:FX.peak;
  apply(next);
}
for(const [action,name] of Object.entries(FX.shieldActions)){
  const btn=makeButton('#shield-actions',name,name);
  btn.dataset.action=action;
  btn.onclick=()=>selectShield(action);
}
$('#shield-legacy').onclick=()=>selectShield();
const elementIcons={base:'Sparkles',fire:'Flame',ice:'Crystal',volt:'Zap'};
Object.entries(Elements.names).forEach(([id,name])=>{
  const btn=makeButton('#elements',name,'<i>'+icon(elementIcons[id])+'</i><span>'+name+'</span>');
  btn.dataset.element=id;
  btn.style.setProperty('--element',Elements.colors[id]||'#c6b4ff');
  btn.onclick=()=>{
    if(id===(p.element||'base'))return;
    const next={...p};
    if(id==='base')delete next.element;
    else next.element=id;
    if(!$('#keep-color').checked)next.color=Elements.colors[id]||FX.defaultColors[p.type];
    if(!playing&&!p.sustain&&(frame<2||frame>12))frame=FX.peak;
    apply(next);
  };
});
FX.defaultColors.forEach((color,i)=>{
  const btn=makeButton('#colors',palette[i],'<i>'+icon('Check')+'</i>');
  btn.style.setProperty('--color',color);
  btn.onclick=()=>change('color',color);
});
$('#colors').insertAdjacentHTML('beforeend','<label class="picker" title="自定义颜色"><input type="color" aria-label="自定义颜色"></label>');
const picker=$('.picker input');
picker.onchange=()=>change('color',picker.value);
// Show the part of the action where breaks first read at preview scale.
function showBreaks(force=false){
  if(playing||p.sustain)return;
  const target=p.type===2?7:p.type===0?8:10;
  if(force||frame<Math.min(8,target)||frame>(p.type===2?10:p.type===0?12:15))frame=target;
}
Object.entries(labels).forEach(([key,name])=>{
  const [min,max]=bounds[key];
  $('#ranges').insertAdjacentHTML('beforeend','<label><span class="field">'+name+'<output id="v-'+key+'"></output></span><input type="range" aria-label="'+name+'" id="'+key+'" min="'+min+'" max="'+max+'"></label>');
  const range=$('#'+key);
  let start=null;
  range.oninput=()=>{
    if(!start)start=p;
    p={...p,[key]:range.valueAsNumber};updateRange(key);
    if(key==='erosion')showBreaks();
    if(!playing&&!p.sustain&&!FX.holdsShield(p)&&frame===19)frame=FX.peak;
    schedule();
  };
  range.onchange=()=>{if(start)remember(start);start=null;refresh()};
});
function updateRange(key){
  const el=$('#'+key);el.value=p[key];progress(el);
  $('#v-'+key).textContent=p[key]+(key==='angle'?'°':'%');
}
['孔洞','斜纹'].forEach((name,i)=>{
  const btn=makeButton('#textures',name,'<span>'+name+'</span>');
  const c=canvasIn(btn,92),ctx=c.getContext('2d');
  const tex=window.localTextures?.[i?'36R':'34R'];
  if(tex){
    const data=atob(tex),img=ctx.createImageData(92,92);
    for(let j=0;j<92*92;j++){
      const v=data.charCodeAt((j%92)*2+Math.floor(j/92)*256);
      img.data.set([v,v,v,255],j*4);
    }
    ctx.putImageData(img,0,0);
  }
  btn.onclick=()=>{showBreaks(true);change('texture',i)};
});
$('#fallback').hidden=FX.hasMaps;
const thumbFrame=i=>i===9&&!p.sustain&&!FX.holdsShield(p)?18:i*2+1;
const thumbnails=Array.from({length:10},(_,i)=>{
  const btn=makeButton('#strip','第 '+(i*2+1)+'–'+(i*2+2)+' 帧','');
  btn.onclick=()=>seek(thumbFrame(i));return canvasIn(btn,144);
});
function schedule(){
  if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;draw()});
  clearTimeout(thumbJob);thumbJob=setTimeout(drawStrip,80);
}
function drawStrip(){thumbnails.forEach((c,i)=>FX.draw(c,p,thumbFrame(i)))}
function draw(){
  FX.draw(view,p,frame);
  scene.draw(p,frame);
  $('#counter').textContent=String(frame+1).padStart(2,'0');
  scrub.value=frame;progress(scrub);
  thumbnails.forEach((c,i)=>pressed(c.parentElement,i===Math.floor(frame/2)));
}
function refresh(){
  $('#art-style').hidden=!Fantasy.supports(p.type);
  pressed($('#bright'),!p.fantasy);
  pressed($('#fantasy'),!!p.fantasy);
  $('#ink-controls').hidden=!inkStyles[p.type];
  $('#ink-controls small').textContent=inkStyles[p.type]||'';
  $('#ink-mode').checked=!!p.ink;
  $('#shield-controls').hidden=p.type!==15;
  pressed($('#shield-legacy'),!p.shieldAction);
  $$('#shield-actions button').forEach(btn=>pressed(btn,btn.dataset.action===p.shieldAction));
  $('#cycle-mode').hidden=!FX.supportsLoop(p.type)||!!p.shieldAction;
  $('#sustain').checked=!!p.sustain;
  $('#slash-direction').hidden=p.type!==1;
  $('#reverse').checked=!!p.reverse;
  $$('#elements button').forEach(btn=>pressed(btn,btn.dataset.element===(p.element||'base')));
  $('#shapes').classList.toggle('long-labels',outlines[p.type].some(name=>name.length>3));
  $$('#shapes button').forEach((btn,i)=>{
    const text=outlines[p.type][i];
    btn.title=text;btn.setAttribute('aria-label',text);btn.querySelector('span').textContent=text;
  });
  for(const [box,key] of [['library','type'],['shapes','shape'],['textures','texture']])
    $$('#'+box+' button').forEach((btn,i)=>pressed(btn,p[key]===i));
  const idx=FX.defaultColors.indexOf(p.color);
  $$('#colors button').forEach((btn,i)=>pressed(btn,idx===i));
  $('.picker').classList.toggle('active',idx===-1);
  $('.picker').style.setProperty('--color',p.color);picker.value=p.color;
  const suggested=p.element&&p.color===Elements.colors[p.element];
  $('#colorName').textContent=(palette[idx]||(suggested?'推荐':'自定义'))+'   '+p.color.toUpperCase();
  $('#title').innerHTML=Elements.label(p)+'<span>'+(p.sustain?'循环 · ':'')+((FX.frames/p.fps).toFixed(2))+' s</span>';
  $('#fps').value=p.fps;$('#seed').value=p.seed;
  Object.keys(labels).forEach(updateRange);
  $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length;
  schedule();
}
function remember(previous){
  if(JSON.stringify(previous)===JSON.stringify(p))return;
  undo.push(previous);if(undo.length>60)undo.shift();redo.length=0;
}
function apply(recipe){
  const before=p;p=recipe;remember(before);refresh();
}
function change(key,val){
  const next={...p,[key]:val};
  if(frame===19&&!playing&&!next.sustain&&!FX.holdsShield(next))frame=FX.peak;
  apply(next);
}
$('#seed').onchange=e=>change('seed',Math.max(1,Math.min(999999,Math.round(Number(e.target.value)||1))));
$('#fps').onchange=e=>change('fps',Number(e.target.value));
$('#sustain').onchange=e=>change('sustain',e.target.checked);
$('#fantasy').onclick=()=>change('fantasy',true);
$('#bright').onclick=()=>{
  const next={...p};delete next.fantasy;apply(next);
};
$('#ink-mode').onchange=e=>{
  const next={...p};
  if(!playing&&!p.sustain&&frame===FX.frames-1)frame=FX.peak;
  if(e.target.checked)next.ink=true;
  else delete next.ink;
  apply(next);
};
$('#reverse').onchange=e=>change('reverse',e.target.checked);
$('#random').onclick=()=>change('seed',1+Math.floor(Math.random()*999999));
$('#reset').onclick=()=>{stop();frame=FX.peak;apply(preset(p.type))};
function back(from,to){if(from.length){to.push(p);p=from.pop();refresh()}}
$('#undo').onclick=()=>back(undo,redo);
$('#redo').onclick=()=>back(redo,undo);
function background(value){
  $('#stage').dataset.bg=value;
  $$('.bg-buttons button').forEach(b=>pressed(b,b.dataset.bg===value));
}
$$('.bg-buttons button').forEach(b=>b.onclick=()=>background(b.dataset.bg));
$('#fullscreen').onclick=()=>{
  const large=document.body.classList.toggle('enlarge');
  $('#fullscreen i').innerHTML=icon(large?'Minimize':'Maximize');
  $('#fullscreen').title=large?'退出放大':'放大预览';
  $('#fullscreen').setAttribute('aria-label',$('#fullscreen').title);
};
function playIcon(){
  $('#play i').innerHTML=icon(playing?'Pause':'Play');
  $('#play').setAttribute('aria-label',playing?'暂停':'播放');
}
function stop(){playing=false;cancelAnimationFrame(job);playIcon()}
function seek(n){stop();frame=(n+FX.frames)%FX.frames;draw()}
function startPlayback(restart){
  playing=true;playIcon();
  if(restart&&(frame===19||(!p.sustain&&frame===FX.peak)))frame=0;
  draw();let last=performance.now();
  function tick(now){
    const dt=1000/p.fps,steps=Math.floor((now-last)/dt);
    if(steps>0){
      last+=dt*steps;frame+=steps;
      if(frame>=FX.frames&&!loop){frame=19;draw();stop();return}
      frame%=FX.frames;draw();
    }
    job=requestAnimationFrame(tick);
  }
  job=requestAnimationFrame(tick);
}
function toggle(){if(playing)stop();else startPlayback(true)}
const scene=createScene({$,view,pressed,progress,toast,toggle,onTry(recipe){
  stop();frame=FX.peak;
  apply({...preset(recipe.type),fps:p.fps,...recipe,fantasy:true});
}});
const openVariants=createVariantPicker({icon,outlines,progress,pressed,compose:scene.compose});
$('#compare').onclick=()=>{
  const resume=playing;
  stop();
  openVariants(p,resume?FX.peak:frame,$('#stage').dataset.bg,(chosen,target)=>{
    if(chosen){
      frame=target;apply(chosen);
    }else if(resume)startPlayback(false);
  });
};
$('#play').onclick=toggle;view.onclick=toggle;
$('#prev').onclick=()=>seek(frame-1);$('#next').onclick=()=>seek(frame+1);
scrub.oninput=()=>seek(scrub.valueAsNumber);
$('#loop').onclick=()=>{loop=!loop;pressed($('#loop'),loop)};
document.addEventListener('keydown',e=>{
  if(dialog.open||$('#variants').open||e.target.matches('input,select,textarea')||e.altKey)return;
  if(e.code==='Escape'&&document.body.classList.contains('enlarge'))$('#fullscreen').click();
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click();return}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();seek(frame+(e.code==='ArrowLeft'?-1:1))}
});
const base=()=>FX.names[p.type]+(p.shieldAction?'-'+FX.shieldActions[p.shieldAction]+'-'+outlines[p.type][p.shape]:'')+(p.element?'-'+Elements.names[p.element]:'')+'-'+p.seed+'-'+p.fps+'fps'+(p.ink?'-ink':'')+(p.fantasy?'-fantasy':'')+(p.sustain?'-loop':'');
$('#save').onclick=()=>Output.download(new Blob([JSON.stringify({version:1,recipe:p},null,2)],{type:'application/json'}),base()+'.json');
$('#load').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>16384)throw Error();
    const {version,recipe}=JSON.parse(await file.text());
    if(version!==1||!valid(recipe))throw Error();
    stop();frame=FX.peak;
    const parsed=Object.fromEntries(Object.keys(FX.initial).map(k=>[k,recipe[k]]));
    if(recipe.ink)parsed.ink=true;
    if(recipe.fantasy)parsed.fantasy=true;
    if(recipe.element)parsed.element=recipe.element;
    if(FX.supportsLoop(parsed.type))parsed.sustain=recipe.sustain??false;
    if(recipe.shieldAction){
      parsed.shieldAction=recipe.shieldAction;
      parsed.sustain=parsed.shieldAction==='idle';
    }
    if(parsed.type===1)parsed.reverse=recipe.reverse??false;
    apply(parsed);
    toast('配方已打开');
  }catch{toast('无法打开，请选择弧光 FX 保存的配方')}
  finally{e.target.value=''}
};
function info(){
  const s=Number($('#res').value),mode=$('#format').value;
  if(mode==='shield-pack'){
    $('#info').textContent='生成、常驻、受击、碎裂 · 4 张透明精灵图 · 每张 20 帧 · '+s*5+' × '+s*4;
    return;
  }
  $('#info').textContent=(p.shieldAction?Elements.label(p)+' · ':'')+'透明背景 · '+(mode==='frame'?'第 '+(frame+1)+' 帧':'20 帧 · '+p.fps+' FPS')+
    (mode!=='frame'&&p.sustain?' · 无缝循环':'')+
    (mode==='sheet'?' · '+s*5+' × '+s*4:'');
}
const packOption=new Option('护盾四段动作 · 精灵图 ZIP','shield-pack');
$('#export').onclick=()=>{
  stop();
  if(p.type===15)$('#format').append(packOption);
  else packOption.remove();
  info();dialog.showModal();
};
$('#format').onchange=$('#res').onchange=info;
$('#close').onclick=()=>dialog.close();
dialog.oncancel=e=>{if($('#go').disabled)e.preventDefault()};
$('#output').onsubmit=async e=>{
  e.preventDefault();const mode=$('#format').value,size=Number($('#res').value),btn=$('#go');
  const controls=$$('#output button,#output select');controls.forEach(c=>c.disabled=true);
  btn.textContent='正在绘制…';
  try{
    const pack=mode==='shield-pack',total=FX.frames*(pack?Object.keys(FX.shieldActions).length:1);
    const blob=await Output.render(p,frame,size,mode,i=>btn.textContent='正在绘制 '+i+' / '+total);
    const suffix=mode==='sheet'?'-5x4.png':mode==='frame'?'-'+(frame+1)+'.png':'.zip';
    const name=pack?'护盾四段-'+outlines[15][p.shape]+'-'+p.seed+'-'+p.fps+'fps':base();
    Output.download(blob,name+suffix);dialog.close();toast('已生成导出文件');
  }catch(err){console.error(err);$('#info').textContent='导出失败，请降低尺寸后重试'}
  finally{controls.forEach(c=>c.disabled=false);btn.textContent='导出文件'}
};
background('grid');refresh();
})();
