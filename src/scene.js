// The reference image and all placement/lighting settings are session-only.
// Never draw a reference into the FX surface, thumbnail strip, or export.
function createScene({$,view,pressed,progress,toast,toggle,onTry}){
  const mode=$('#character-mode'),canvas=$('#scene'),tools=$('#scene-tools');
  const order=$('#scene-order'),size=$('#scene-size'),light=$('#relight');
  const file=$('#actor-file'),cast=$('#cast');
  const looks=[...document.querySelectorAll('.looks button')];
  const examples=[
    {name:'魔女',crop:[74,175,570,1194],face:[364,363],looks:[
       {recipe:{type:14,shape:1,angle:-10,color:'#9967c0'},layout:[0,.03,87,0,-.045,96,'back']},
       {recipe:{type:9,shape:1,color:'#65c5e7',ink:true},layout:[-.12,0,87,.12,.17,76,'front']},
       {recipe:{type:0,shape:1,color:'#a073cf',ink:true},layout:[0,0,87,0,.015,104,'back']},
       {recipe:{type:12,shape:2,color:'#a468d7',ink:true},layout:[-.22,0,87,.155,-.03,69,'front']},
       {recipe:{type:18,shape:2,color:'#45cfa0'},layout:[0,.029,71,0,-.014,119,'back']},
       {recipe:{type:19,shape:1,color:'#9966c7'},layout:[-.19,0,84,.147,-.02,85,'front']}
     ]},
    {name:'游侠',crop:[716,136,458,1241],face:[939,301],looks:[
       {recipe:{type:11,shape:1,angle:-18,color:'#499471',ink:true},layout:[-.06,0,89,.035,.09,91,'front']},
       {recipe:{type:8,shape:2,color:'#39b8cf',ink:true},layout:[-.084,0,89,.056,.17,88,'front']},
       {recipe:{type:5,shape:1,color:'#38ac94',ink:true},layout:[-.145,0,87,.166,.015,67,'front']},
       {recipe:{type:13,shape:2,color:'#9568ce',sustain:true},layout:[0,.014,72,0,0,117,'back']},
       {recipe:{type:17,shape:0,color:'#75ad52'},layout:[0,0,80,0,.06,116,'back']},
       {recipe:{type:21,shape:2,color:'#50bccc',angle:-14},layout:[-.207,0,85,.166,-.065,84,'front']}
     ]},
    {name:'机械师',crop:[1250,150,526,1218],face:[1556,284],looks:[
       {recipe:{type:10,shape:0,color:'#d96429',ink:true},layout:[-.08,0,89,.09,-.145,45,'front']},
       {recipe:{type:3,shape:1,angle:14,color:'#9762da',ink:true},layout:[-.12,0,89,.08,-.16,67,'front']},
       {recipe:{type:4,shape:0,color:'#e49a3c',ink:true},layout:[-.085,0,89,.173,-.045,41,'front']},
       {recipe:{type:15,shape:0,color:'#47b9ce',shieldAction:'idle'},layout:[0,.011,70,0,0,120,'front']},
       {recipe:{type:20,shape:1,color:'#f29037',angle:-14},layout:[-.189,0,88,.184,-.066,81,'front']}
     ]},
    {name:'战士',crop:[1848,113,643,1257],face:[2114,251],looks:[
       {recipe:{type:1,shape:1,angle:15,color:'#bc3741',ink:true},layout:[-.04,0,88,.05,.045,90,'front']},
       {recipe:{type:6,shape:1,color:'#ef592a',ink:true},layout:[-.056,0,87,.05,.01,108,'back']},
       {recipe:{type:2,shape:0,color:'#dd5831',ink:true},layout:[-.084,0,87,.055,.128,60,'front']},
       {recipe:{type:7,shape:0,color:'#c59571',ink:true},layout:[0,0,84,0,.294,95,'front']},
       {recipe:{type:16,shape:1,color:'#ca8243'},layout:[-.21,0,84,.155,.16,86,'front']}
     ]}
  ];
  const actor={},fx={},glow=document.createElement('canvas');
  glow.width=glow.height=144;
  let selected=fx,hero,custom,requested=false,drag;
  function select(layer){
    selected=layer;
    pressed($('#move-actor'),layer===actor);pressed($('#move-fx'),layer===fx);
    size.value=layer.size;progress(size);
    $('#scene-value').textContent=size.value+'%';
    canvas.title='拖动'+(layer===actor?'角色':'特效')+' · 点击播放或暂停';
  }
  function place(layout=[0,0,88,0,0,97,'back']){
    [actor.x,actor.y,actor.size,fx.x,fx.y,fx.size,order.value]=layout;
    select(fx);
  }
  // Only the portion of the character covered by water is displaced.
  // Keep this preview-only canvas separate from the transparent FX surface.
  const glass=document.createElement('canvas');
  glass.width=glass.height=384;
  function refract(c,source,x,y,s,ax,ay,aw,ah,recipe,frame){
    const g=glass.getContext('2d'),n=glass.width,scale=n/s;
    const phase=2*Math.PI*frame/FX.frames;
    const [cx,cy,cw,ch]=hero.crop;
    g.clearRect(0,0,n,n);
    for(let row=0;row<n;row+=2){
      const v=((y-ay)+row/scale)/ah;
      if(v>=1||v+2/scale/ah<=0)continue;
      const start=Math.max(0,v),end=Math.min(1,v+2/scale/ah);
      const shift=(2+recipe.warp*.08)*(Math.sin(row*.073-phase)+.44*Math.sin(row*.16+phase*2));
      g.drawImage(hero.image,cx,cy+start*ch,cw,(end-start)*ch,
        (ax-x)*scale+shift,row+(start-v)*ah*scale,aw*scale,(end-start)*ah*scale);
    }
    g.save();g.globalCompositeOperation='destination-in';g.drawImage(source,0,0,n,n);g.restore();
    c.save();c.globalCompositeOperation='destination-out';c.drawImage(source,x,y,s,s);
    c.globalCompositeOperation='lighter';c.drawImage(glass,x,y,s,s);c.restore();
  }
  let recipe,frame;
  function compose(c,source,left,w,h,settings=recipe,pose=frame){
    if(canvas.hidden||!hero)return false;
    const u=Math.min(w,h),s=fx.size*u/100,x=w/2+fx.x*u-s/2,y=h/2+fx.y*u-s/2;
    const [, ,cw,ch]=hero.crop,ratio=actor.size*u/(100*Math.max(cw,ch));
    const aw=cw*ratio,ah=ch*ratio;
    c.save();c.translate(left,0);c.beginPath();c.rect(0,0,w,h);c.clip();
    c.imageSmoothingQuality='high';
    const ax=(w-aw)/2+actor.x*u,ay=(h-ah)/2+actor.y*u;
    c.drawImage(hero.image,...hero.crop,ax,ay,aw,ah);
    if(light.checked){
      if(settings?.type===8&&settings.fantasy&&order.value==='front')
        refract(c,source,x,y,s,ax,ay,aw,ah,settings,pose);
      // A small blurred copy tints only opaque character pixels.
      const g=glow.getContext('2d');
      g.clearRect(0,0,144,144);g.filter='blur(6px)';g.drawImage(source,12,12,120,120);
      c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=.24;
      c.drawImage(glow,x-.1*s,y-.1*s,s*1.2,s*1.2);c.restore();
    }
    if(order.value==='back')c.globalCompositeOperation='destination-over';
    c.drawImage(source,x,y,s,s);c.restore();
    return true;
  }
  function draw(){
    if(canvas.hidden)return;
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);
    if(!compose(c,view,0,w,h)){
      const d=Math.min(w,h);c.drawImage(view,(w-d)/2,(h-d)/2,d,d);
    }
  }
  function resize(){
    if(canvas.hidden)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr);
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  function choose(person){
    hero=person;
    for(const button of cast.children)pressed(button,button===person.button);
    looks.forEach((button,i)=>{
      const look=person.looks?.[i];
      button.hidden=!look;
      if(look){
        const name=FX.names[look.recipe.type];
        button.setAttribute('aria-label','试搭'+name);
        button.querySelector('span').textContent=name;
      }
    });
    draw();
  }
  function portrait(person){
    const button=person.button=document.createElement('button');
    button.title=person.name;button.setAttribute('aria-label',person.name);
    const thumb=document.createElement('canvas'),label=document.createElement('span');
    thumb.width=thumb.height=64;label.textContent=person.name;
    const [x,y]=person.face||[0,0];
    thumb.getContext('2d').drawImage(person.image,...(person.face?[x-128,y-128,256,256]:person.crop),0,0,64,64);
    button.append(thumb,label);button.onclick=()=>choose(person);cast.append(button);
  }
  function loadLocal(){
    requested=true;
    const image=new Image();
    image.onload=()=>{
      if(image.naturalWidth!==2560||image.naturalHeight!==1440)return image.onerror();
      for(const person of examples){person.image=image;portrait(person)}
      if(!hero)choose(examples[0]);
    };
    image.onerror=()=>{if(!hero&&!canvas.hidden)toast('请导入一张透明 PNG 立绘')};
    image.src='src/local-lineup.png';
  }
  mode.onclick=()=>{
    const active=canvas.hidden;
    pressed(mode,active);view.hidden=active;tools.hidden=canvas.hidden=!active;
    if(active&&!requested)loadLocal();
    resize();
  };
  looks.forEach((button,i)=>{
    button.onclick=()=>{
      const look=hero.looks[i];
      place(look.layout);onTry(look.recipe);
    };
  });
  $('#import-actor').onclick=()=>file.click();
  file.onchange=async()=>{
    const png=file.files[0];if(!png)return;
    file.value='';
    const image=new Image(),url=URL.createObjectURL(png);
    $('#import-actor').disabled=true;
    try{
      const header=new DataView(await png.slice(0,24).arrayBuffer());
      if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||
         header.getUint32(16)*header.getUint32(20)>32e6)throw Error();
      image.src=url;await image.decode();
      custom?.button.remove();
      custom={name:'导入',image,crop:[0,0,image.naturalWidth,image.naturalHeight]};
      portrait(custom);place();choose(custom);
    }catch{toast('请选择有效的 PNG 立绘，最多 3200 万像素')}
    finally{URL.revokeObjectURL(url);$('#import-actor').disabled=false}
  };
  $('#move-actor').onclick=()=>select(actor);
  $('#move-fx').onclick=()=>select(fx);
  size.oninput=()=>{selected.size=size.valueAsNumber;select(selected);draw()};
  order.onchange=light.onchange=draw;
  $('#scene-reset').onclick=()=>{place();draw()};
  const clamp=n=>Math.max(-.5,Math.min(.5,n));
  canvas.onpointerdown=e=>{
    if(!hero||!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...selected}};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,u=Math.min(canvas.clientWidth,canvas.clientHeight);
    if(!drag.moved&&Math.hypot(dx,dy)<3)return;
    drag.moved=true;
    selected.x=clamp(drag.start.x+dx/u);selected.y=clamp(drag.start.y+dy/u);
    draw();
  };
  canvas.onpointerup=e=>{
    if(e.isPrimary&&e.button===0&&!drag?.moved)toggle();
    drag=null;
  };
  canvas.onlostpointercapture=()=>drag=null;
  place();
  return {draw(p,f){recipe=p;frame=f;draw()},compose};
}
