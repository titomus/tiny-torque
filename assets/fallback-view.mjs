/** Canvas spectator view for browsers that cannot create a WebGL context.
 * Uses the same track geometry, rails, positions and colors as the 3D view.
 * Does not touch timing, physics, telemetry, controls or records.
 */
const palettes={
  forest:{ground:'#516e4c',dust:'#78926b',rail:'#bac1ba',tree:'#2d513d'},
  alpine:{ground:'#6c8180',dust:'#9aada2',rail:'#e2e7e2',tree:'#365348'},
  desert:{ground:'#a98659',dust:'#d7b783',rail:'#c8c0b3',tree:'#9c704c'},
  industrial:{ground:'#53606b',dust:'#73818a',rail:'#b4c3ce',tree:'#333e46'}
};
export function createFallbackRenderer(getView){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Canvas 2D indisponible');
  let pixelRatio=1,W=1,H=1,decorations=null;
  function setSize(w,h){W=w;H=h;canvas.width=Math.max(1,Math.round(w*pixelRatio));canvas.height=Math.max(1,Math.round(h*pixelRatio));}
  function render(){
    const view=getView(),{track,guardrails,roadWidth,cars,cameraMode,selected,theme}=view;
    const c=palettes[theme]||palettes.forest;
    const minX=Math.min(...track.map(p=>p.x)),maxX=Math.max(...track.map(p=>p.x));
    const minZ=Math.min(...track.map(p=>p.z)),maxZ=Math.max(...track.map(p=>p.z));
    const follow=cameraMode==='follow'?cars[selected]:null;
    const scale=follow?Math.min(W,H)/74:Math.min(W/(maxX-minX+46),H/(maxZ-minZ+46));
    const centerX=follow?follow.position.x:(minX+maxX)/2;
    const centerZ=follow?follow.position.z:(minZ+maxZ)/2;
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);ctx.fillStyle=c.ground;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.translate(W/2,H/2);ctx.scale(scale,scale);ctx.translate(-centerX,-centerZ);
    const loop=(points)=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.z):ctx.moveTo(p.x,p.z));ctx.closePath();};
    // Deterministic decorative marks; omit anything within the full route envelope.
    if(!decorations){
      decorations=[];let seed=1273;
      const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
      for(let i=0;i<200;i++){
        const x=-150+rand()*300,z=-150+rand()*300;
        if(track.some(p=>(p.x-x)**2+(p.z-z)**2<(roadWidth/2+12)**2))continue;
        decorations.push({x,z,r:2+rand()*4,inner:1.3+rand()*1.7});
      }
    }
    for(const {x,z,r,inner} of decorations){
      ctx.fillStyle=c.dust;ctx.globalAlpha=.34;ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=c.tree;ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(x,z,inner,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.lineJoin='round';ctx.lineCap='round';loop(track);
    ctx.strokeStyle=c.dust;ctx.lineWidth=roadWidth+4.4;ctx.stroke();
    ctx.strokeStyle='#e7e4d8';ctx.lineWidth=roadWidth+.85;ctx.stroke();
    ctx.strokeStyle='#3b434b';ctx.lineWidth=roadWidth;ctx.stroke();
    ctx.strokeStyle='#66737a';ctx.lineWidth=roadWidth*.60;ctx.globalAlpha=.22;ctx.stroke();ctx.globalAlpha=1;
    for(const side of guardrails.sides){
      loop(side.points);ctx.strokeStyle='#202c33';ctx.lineWidth=1.6;ctx.stroke();
      ctx.strokeStyle=c.rail;ctx.lineWidth=1.0;ctx.stroke();
      ctx.setLineDash([3.5,3.5]);ctx.strokeStyle='#c95448';ctx.lineWidth=.85;ctx.stroke();ctx.setLineDash([]);
    }
    const first=track[0],next=track[1],prev=track.at(-1),yaw=Math.atan2(next.x-prev.x,next.z-prev.z);
    ctx.save();ctx.translate(first.x,first.z);ctx.rotate(-yaw);
    for(let i=0;i<10;i++)for(let j=0;j<2;j++){ctx.fillStyle=(i+j)%2?'#f3eddb':'#242d34';ctx.fillRect(-roadWidth/2+i*roadWidth/10,j*.75-.75,roadWidth/10,.75);}
    ctx.restore();
    for(const car of cars){
      ctx.save();ctx.translate(car.position.x,car.position.z);ctx.rotate(-car.heading);
      ctx.fillStyle='#19202570';ctx.fillRect(-1.6,-2.5,3.6,5.9);
      ctx.fillStyle='#1b2024';
      for(const x of [-1.6,1.1])for(const z of [-1.85,1.0])ctx.fillRect(x,z,.55,.95);
      ctx.fillStyle=car.color;ctx.beginPath();ctx.roundRect(-1.48,-2.3,2.96,4.6,.5);ctx.fill();
      ctx.fillStyle='#20343f';ctx.beginPath();ctx.roundRect(-1.12,-.9,2.24,2.0,.22);ctx.fill();
      ctx.fillStyle='#e9e4c8';ctx.fillRect(-.14,-2.1,.28,4.2);
      ctx.fillStyle='#dddde2';ctx.fillRect(-1.13,1.98,.65,.16);ctx.fillRect(.48,1.98,.65,.16);
      ctx.fillStyle='#e55a4f';ctx.fillRect(-1.1,-2.1,.6,.16);ctx.fillRect(.5,-2.1,.6,.16);
      if(car.id===selected){ctx.strokeStyle='#fff5cf';ctx.lineWidth=.18;ctx.strokeRect(-1.75,-2.55,3.5,5.1);}
      ctx.restore();
    }
    ctx.restore();
  }
  return {domElement:canvas,setPixelRatio:r=>{pixelRatio=r;},setSize,render,isFallback:true};
}
