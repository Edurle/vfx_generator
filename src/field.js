// Finite-support metaballs share an implicit surface. Water, fire and smoke
// apply their own cel shading to the contours of the same grid.
function celField(c){
  const {abs,min,max,ceil,floor,sin,cos,sqrt}=Math;
  const n=c.canvas.width>=768?232:c.canvas.width>=320?188:132;
  const step=512/n,N=n+1,S=N*N,shift=n/2;
  const field=new Float32Array(S),light=new Float32Array(S);
  function bead(x,y,r,aspect=1,angle=0,cut=false){
    stamp(x,y,r,aspect,angle,field,1,cut);
  }
  function flame(x,y,r,aspect,angle,strength){
    if(strength>0)stamp(x,y,r,aspect,angle,light,strength,false);
  }
  function stamp(x,y,r,aspect,angle,target,strength,cut){
    if(r<.85)return;
    x=x/step+shift;y=y/step+shift;r/=step;
    const a=cos(angle),b=sin(angle);
    const hw=r*1.65*sqrt(a*a*aspect*aspect+b*b),hh=r*1.65*sqrt(b*b*aspect*aspect+a*a);
    const x0=max(1,ceil(x-hw)),x1=min(n-1,floor(x+hw));
    const y0=max(1,ceil(y-hh)),y1=min(n-1,floor(y+hh));
    const ax=a/(r*aspect),ay=b/(r*aspect),bx=-b/r,by=a/r;
    for(let j=y0;j<=y1;j++){
      let u=(x0-x)*ax+(j-y)*ay,v=(x0-x)*bx+(j-y)*by;
      for(let i=x0,k=j*N+i;i<=x1;i++,k++,u+=ax,v+=bx){
        const q=(1-.5*(u*u+v*v))*strength;
        if(q<-.22)continue;
        const h=target[k];
        // Smooth maximum for joining, complementary minimum for punctures.
        const z=cut?1-h:h;
        const blend=max(0,.43*strength-abs(z-q));
        const m=max(z,q)+blend*blend/1.72;
        target[k]=cut?1-m:m;
      }
    }
  }

  // Marching squares. An edge belongs to two cells, so its grid index
  // also identifies the next vertex in a closed, oriented contour.
  const next=new Int32Array(S*2),xy=new Float32Array(S*4);
  const links=new Int32Array(S*2);
  function contour(values,level,color,outline,width){
    let count=0;
    function connect(a,b){next[a]=b;links[count++]=a}
    for(let j=0;j<n;j++){
      let k=j*N;
      for(let i=0;i<n;i++,k++){
        const A=values[k],B=values[k+1],C=values[k+N+1],D=values[k+N];
        const bits=(A>level?1:0)|(B>level?2:0)|(C>level?4:0)|(D>level?8:0);
        if(!bits||bits===15)continue;
        const top=2*k,right=top+3,bottom=top+2*N,left=top+1;
        if((A>level)!==(B>level)){
          xy[2*top]=i+(level-A)/(B-A);xy[2*top+1]=j;
        }
        if((A>level)!==(D>level)){
          xy[2*left]=i;xy[2*left+1]=j+(level-A)/(D-A);
        }
        switch(bits){
          case 1:connect(top,left);break;
          case 2:connect(right,top);break;
          case 3:connect(right,left);break;
          case 4:connect(bottom,right);break;
          case 5:connect(top,left);connect(bottom,right);break;
          case 6:connect(bottom,top);break;
          case 7:connect(bottom,left);break;
          case 8:connect(left,bottom);break;
          case 9:connect(top,bottom);break;
          case 10:connect(right,top);connect(left,bottom);break;
          case 11:connect(right,bottom);break;
          case 12:connect(left,right);break;
          case 13:connect(top,right);break;
          case 14:connect(left,top);break;
        }
      }
    }
    c.beginPath();
    for(let i=0;i<count;i++){
      let a=links[i];
      if(next[a]<0)continue;
      const first=a,second=next[a];
      do{
        const b=next[a];
        const x=xy[2*a],y=xy[2*a+1];
        const midX=(x+xy[2*b])*.5,midY=(y+xy[2*b+1])*.5;
        if(a===first)c.moveTo(midX,midY);
        else c.quadraticCurveTo(x,y,midX,midY);
        next[a]=-1;a=b;
      }while(a!==first);
      c.quadraticCurveTo(xy[2*a],xy[2*a+1],(xy[2*a]+xy[2*second])*.5,(xy[2*a+1]+xy[2*second+1])*.5);
      c.closePath();
    }
    c.fillStyle=color;c.fill();
    if(outline){c.lineWidth=width/step;c.strokeStyle=outline;c.stroke()}
  }

  function layers(palette,cuts,outline,lineWidth){
    c.save();c.translate(-256,-256);c.scale(step,step);c.lineJoin='round';
    contour(field,.5,palette[0],outline,lineWidth);
    c.clip();
    for(let i=0;i<cuts.length;i++)contour(light,cuts[i],palette[i+1]);
    c.restore();
  }
  return {n,N,step,field,light,bead,flame,contour,layers};
}
