import test from 'node:test';
import assert from 'node:assert/strict';
import {createFallbackRenderer} from '../assets/fallback-view.mjs';
import {createGuardrailTrack} from '../assets/guardrails.mjs';

test('2D spectator view can render overview and follow camera without modifying physical state',()=>{
  let operations=0;
  const ctx=new Proxy({},{
    get(target,key){return key in target?target[key]:()=>{operations++;};}
  });
  const canvas={getContext:()=>ctx};
  const old=globalThis.document;globalThis.document={createElement:()=>canvas};
  try{
    const track=Array.from({length:80},(_,i)=>({x:60*Math.cos(i/80*Math.PI*2),z:60*Math.sin(i/80*Math.PI*2)}));
    const cars=[{id:0,position:{x:50,z:5},heading:.3,color:'#ff0000'}];
    const view={track,cars,roadWidth:12,guardrails:createGuardrailTrack(track,12),cameraMode:'tv',selected:0,theme:'desert'};
    const expected=JSON.stringify(view);
    const renderer=createFallbackRenderer(()=>view);
    renderer.setPixelRatio(2);renderer.setSize(400,300);renderer.render();
    assert.equal(canvas.width,800);assert.equal(canvas.height,600);assert.ok(operations>100);
    assert.equal(JSON.stringify(view),expected);
    view.cameraMode='follow';renderer.render();assert.equal(cars[0].position.x,50);
  }finally{globalThis.document=old;}
});
