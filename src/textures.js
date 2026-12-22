// Periodic procedural textures. The order of erosion maps is part of the
// recipe format. A seed changes where an effect samples them, not the tiles.
const Textures=(()=>{
  const names=['孔洞','斜纹','云雾','涡纹'];
  const size=256,mask=size-1;
  const wrap=(n,count)=>n-Math.floor(n/count)*count;
  const index=(x,y)=>(y&mask)*size+(x&mask);
  const lerp=(a,b,t)=>a+(b-a)*t;
  const fade=t=>t*t*t*(t*(t*6-15)+10);
  const byte=v=>Math.round(255*Math.max(0,Math.min(1,v)));

  function sequence(seed){
    return ()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
  }
  // Repeat the gradient lattice itself so both values and slopes meet.
  function lattice(count,seed){
    const random=sequence(seed);
    const gradients=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
    const cells=Array.from({length:count*count},()=>gradients[Math.floor(random()*8)]);
    const at=(x,y)=>cells[wrap(y,count)*count+wrap(x,count)];
    return (x,y)=>{
      x*=count/size;y*=count/size;
      const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
      const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1),f=fade(u);
      return lerp(lerp(a[0]*u+a[1]*v,b[0]*(u-1)+b[1]*v,f),
        lerp(c[0]*u+c[1]*(v-1),d[0]*(u-1)+d[1]*(v-1),f),fade(v));
    };
  }

  // Worley distance to the nearest jittered cell centre on a torus.
  function pores(count){
    const random=sequence(19373);
    const jitter=()=>.1+.8*random();
    const cells=Array.from({length:count*count},()=>[jitter(),jitter()]);
    return (x,y)=>{
      x*=count/size;y*=count/size;
      const i=Math.floor(x),j=Math.floor(y);
      let dist=1;
      for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
        const p=cells[wrap(b,count)*count+wrap(a,count)];
        const dx=x-a-p[0],dy=y-b-p[1];
        dist=Math.min(dist,dx*dx+dy*dy);
      }
      return Math.sqrt(dist);
    };
  }

  const coarse=lattice(4,2531),mid=lattice(8,493),fine=lattice(16,1721),detail=lattice(32,217);
  const hole=pores(11);
  const field=new Float32Array(size*size);
  const tiles=names.map(()=>new Uint8Array(size*size));
  const flowX=new Uint8Array(size*size),flowY=new Uint8Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    field[index(x,y)]=coarse(x,y)+.36*mid(x,y)+.095*fine(x,y);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    // Rotate the gradient of a single potential to get a paired curl field.
    const i=index(x,y);
    const u=field[index(x,y+1)]-field[index(x,y-1)];
    const v=field[index(x-1,y)]-field[index(x+1,y)];
    flowX[i]=byte(.5+6*u);flowY[i]=byte(.5+6*v);
    const a=mid(x,y),b=fine(x,y),c=detail(x,y);
    const d=hole(x+6*a+2*c,y+5*b);
    tiles[0][i]=byte(.96-1.46*d+.12*c);
    // Integer shear keeps streaks aligned across tile borders.
    const slant=x+y+13*a+4*b;
    tiles[1][i]=byte(.48+.8*mid(slant*2,y)+.4*fine(slant*2,y)+.18*detail(slant*2,y));
    tiles[2][i]=byte(.47+.86*(coarse(x,y)+.52*a+.27*b+.14*c));
    const px=x+376*u,py=y+376*v;
    tiles[3][i]=byte(.46+.9*mid(px,py)+.42*fine(px,py)+.12*c);
  }
  function sample(key,x,y){
    const data=key==='flowX'?flowX:key==='flowY'?flowY:tiles[key];
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    return lerp(lerp(data[index(i,j)],data[index(i+1,j)],u),
      lerp(data[index(i,j+1)],data[index(i+1,j+1)],u),v)/255;
  }
  return {names,sample};
})();
