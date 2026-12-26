/**
 * TinyTorque original procedural scenery. All visual assets are generated locally;
 * no gameplay state, network dependencies or geometry used by collision physics.
 * Themes are forest, alpine, desert, industrial. Caller owns the scene/group.
 */
const THEMES={
  forest:{sky:0xa7c8ce,ground:0x68835b, fleck:0x36563d,road:0x42494e, sun:0xffe6be,hemi:0xd9f0ff,horizon:0x74968e,seed:1871},
  alpine:{sky:0xafcce2,ground:0x7b9274, fleck:0x525e50,road:0x414951, sun:0xfff0d7,hemi:0xe9f3ff,horizon:0x728a9a,seed:9382},
  desert:{sky:0xe3bda0,ground:0xc2a06c, fleck:0x9d7649,road:0x474044, sun:0xffd294,hemi:0xffe5cb,horizon:0xc18a6c,seed:2712},
  industrial:{sky:0x9aa9bf,ground:0x63686b, fleck:0x454947,road:0x353c44, sun:0xffd9a8,hemi:0xc3deff,horizon:0x65768b,seed:6225}
};
const config = theme => THEMES[theme] ?? THEMES.forest;
function random(seed) {
  return () => {seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
}
function texture(THREE,base,fleck,seed,{ground=false}={}) {
  const size=256;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  const a=new THREE.Color(base),b=new THREE.Color(fleck);
  // THREE.Color stores linear colors. Convert back to sRGB before making pixels.
  a.convertLinearToSRGB();b.convertLinearToSRGB();
  const rand=random(seed),image=ctx.createImageData(size,size);
  for(let i=0;i<image.data.length;i+=4) {
    const n=rand(), speck=n>.85?rand()*.65:rand()*.18;
    const jitter=(rand()-.5)*(ground?16:21);
    for(const [j,key] of ['r','g','b'].entries()) {
      image.data[i+j]=Math.round(255*(a[key]*(1-speck)+b[key]*speck)+jitter);
    }
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  // Small marks read as stone, gravel or blades when the follow cam gets close.
  ctx.lineWidth=1;
  for(let i=0;i<(ground?340:170);i++) {
    const x=rand()*size,y=rand()*size;
    ctx.strokeStyle=ground?'rgba(26,35,19,.17)':'rgba(235,240,230,.12)';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*5,y+rand()*3+1);ctx.stroke();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(ground?50:1);
  map.anisotropy=4;
  return map;
}
/** Ground is for the standard 700x700 plane; asphalt expects world-space UV /9. */
export function createSurfaceMaterials(THREE,theme='forest') {
  const c=config(theme),ground=texture(THREE,c.ground,c.fleck,c.seed,{ground:true});
  const asphalt=texture(THREE,c.road,0x20262c,c.seed+1);
  return {
    ground:new THREE.MeshStandardMaterial({color:ground?0xffffff:c.ground,map:ground,roughness:1}),
    asphalt:new THREE.MeshStandardMaterial({color:asphalt?0xffffff:c.road,map:asphalt,roughness:.96,side:THREE.DoubleSide})
  };
}
/** Theme lights are cosmetic. Uses caller's existing lights if provided. */
export function applyAtmosphere(THREE,{scene,sun,hemisphere,theme='forest'}) {
  const c=config(theme);
  scene.background=new THREE.Color(c.sky);
  scene.fog=new THREE.Fog(c.sky,theme==='desert'?175:185,theme==='industrial'?395:440);
  if(sun) {sun.color.setHex(c.sun);sun.intensity=theme==='alpine'?2.55:2.2;
    sun.position.set(-80,85,38);}
  if(hemisphere) {hemisphere.color.setHex(c.hemi);hemisphere.groundColor.setHex(c.ground);hemisphere.intensity=1.65;}
}

/** Squared distance to every segment, not a coarse point subset. */
function distance2(x,z,track) {
  let nearest=Infinity;
  for(let i=0;i<track.length;i++){
    const a=track[i],b=track[(i+1)%track.length],dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
    nearest=Math.min(nearest,(x-a.x-dx*t)**2+(z-a.z-dz*t)**2);
  }
  return nearest;
}
/**
 * Populate distinct miniature race venues. track = sampled {x,z} points.
 * Every foreground object is outside the track, rails and runoff. Decorative
 * backgrounds lie well beyond the course. Instancing keeps draw calls bounded.
 */
export function decorateCircuit(THREE,{group,track,roadWidth=12,theme='forest'}) {
  const c=config(theme),rand=random(c.seed);
  const materials=new Map(), buckets=new Map(), placed=[];
  const shapes={
    box:new THREE.BoxGeometry(1,1,1),
    pine:new THREE.ConeGeometry(1,1,7),
    dome:new THREE.IcosahedronGeometry(1,1),
    trunk:new THREE.CylinderGeometry(.8,1,1,7),
    cylinder:new THREE.CylinderGeometry(1,1,1,12),
    mountain:new THREE.ConeGeometry(1,1,7)
  };
  function add(shape,color,x,y,z,sx,sy,sz,ry=0) {
    const k=shape+'|'+color;
    if(!buckets.has(k))buckets.set(k,{shape,color,items:[]});
    buckets.get(k).items.push({x,y,z,sx,sy,sz,ry});
  }
  const cx=track.reduce((s,p)=>s+p.x,0)/track.length,cz=track.reduce((s,p)=>s+p.z,0)/track.length;
  const extent=Math.max(105,...track.map(p=>Math.hypot(p.x-cx,p.z-cz)));
  function safe(x,z,radius,clearance=6) {
    // Includes 2.5m rail setback and object's footprint plus clearance.
    return distance2(x,z,track)>(roadWidth/2+2.5+radius+clearance)**2 &&
      placed.every(p=>(x-p.x)**2+(z-p.z)**2>(p.r+radius+1)**2);
  }
  function scatter(count,radius,callback) {
    let n=0;
    for(let i=0;i<count*12&&n<count;i++){
      const x=cx+(rand()-.5)*(extent*2.85),z=cz+(rand()-.5)*(extent*2.85);
      if(!safe(x,z,radius))continue;
      placed.push({x,z,r:radius});callback(x,z,rand());n++;
    }
  }
  const pines=theme==='alpine'?[0x27483f,0x375850,0x4c6455]:[0x33583c,0x456840,0x5d8251];
  if(theme==='forest'||theme==='alpine'){
    scatter(125,3.8,(x,z,k)=>{
      const h=7+k*7,color=pines[Math.floor(rand()*pines.length)];
      add('trunk',0x635044,x,1.8,z,.63,3.6,.63);
      add('pine',color,x,h*.45,z,3.4,h*.58,3.4);
      add('pine',color,x,h*.69,z,2.7,h*.52,2.7);
      add('pine',color,x,h*.9,z,1.6,h*.39,1.6);
      if(theme==='alpine'&&rand()>.72)add('pine',0xdce9ea,x,h*.98,z,1.25,h*.28,1.25);
    });
    scatter(38,2.1,(x,z,k)=>add('dome',0x81907c,x,.8,z,1.5+k,.9+k,1.3));
  } else if(theme==='desert'){
    scatter(76,2.8,(x,z,k)=>{
      const color=rand()>.5?0xaa8059:0x9e7350;
      add('dome',color,x,.8+k,z,1.2+k*2,1.1+k*1.6,1.3+k*1.7,rand()*6.28);
      if(rand()>.56){
        add('cylinder',0x52654d,x,3,z,.43,6,.45);
        add('cylinder',0x62744c,x+1.1,2.7,z,.3,2.6,.31);
        add('box',0x62744c,x+.55,1.7,z,1.1,.55,.55);
      }
    });
  } else {
    scatter(22,9,(x,z,k)=>{
      const height=4+k*5,wall=[0x62717a,0x8e8d82,0x7f665b][Math.floor(rand()*3)];
      add('box',wall,x,height/2,z,12,height,7);
      add('box',0x39464d,x,height+.28,z,12.5,.55,7.5);
      for(let j=-1;j<=1;j++){
        add('box',0x243b48,x+j*3.6,height*.65,z+3.52,2.95,1.3,.09);
        add('box',0x617c89,x+j*3.6,height*.7,z+3.57,2.75,.12,.1);
      }
      add('cylinder',0x8a8882,x+3.5,height+1.8,z-1,.55,3.6,.55);
    });
    scatter(24,3,(x,z,k)=>add('box',k>.5?0xa75536:0x53757d,x,1.3,z,5,2.6,2.5,rand()>.5?Math.PI/2:0));
  }
  // Strong silhouette cues on skyline; no huge blockers in track's arena.
  if(theme==='alpine'||theme==='desert'){
    for(let i=0;i<22;i++){
      const angle=i*Math.PI*2/22;
      const r=extent*1.95+20+rand()*28;
      const x=cx+Math.cos(angle)*r,z=cz+Math.sin(angle)*r;
      const h=(theme==='alpine'?47:24)+rand()*(theme==='alpine'?45:25);
      const w=24+rand()*26;
      add('mountain',c.horizon,x,h*.49,z,w,h,w*.85,angle);
      if(theme==='alpine')add('mountain',0xe8eef1,x,h*.82,z,w*.34,h*.36,w*.3,angle);
    }
  }
  // Trackside racing paddock: repeated tire stacks, sponsor-free course boards.
  // Distances refer to true segments, even near hairpins.
  for(let i=0;i<track.length;i+=Math.max(1,Math.floor(track.length/12))){
    const a=track[i],b=track[(i+1)%track.length],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1;
    const side=i%2?1:-1,offset=roadWidth/2+13;
    const x=a.x+side*dz/d*offset,z=a.z-side*dx/d*offset;
    if(!safe(x,z,3,2.5))continue;
    placed.push({x,z,r:3});
    const angle=Math.atan2(dx,dz);
    for(let j=0;j<3;j++)
      add('cylinder',0x252a2b,x+j*1.6*dx/d,.55,z+j*1.6*dz/d,.68,1.1,.68);
    add('box',0xb7bdad,x,2.6,z,3.2,1.7,.19,angle);
    add('box',0x303b43,x,2.85,z,2.9,.26,.23,angle);
    add('box',theme==='desert'?0xc27741:0x4d8c91,x,2.25,z,2.9,.25,.23,angle);
    add('box',0x4c5352,x,1.3,z,.2,2.5,.2,angle);
  }
  const obj=new THREE.Object3D();
  for(const bucket of buckets.values()){
    const color=bucket.color;
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.87}));
    const mesh=new THREE.InstancedMesh(shapes[bucket.shape],materials.get(color),bucket.items.length);
    bucket.items.forEach((v,i)=>{
      obj.position.set(v.x,v.y,v.z);obj.scale.set(v.sx,v.sy,v.sz);
      obj.rotation.set(0,v.ry,0);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  for(const [shape,geometry] of Object.entries(shapes))if(![...buckets.values()].some(b=>b.shape===shape))geometry.dispose();
}
