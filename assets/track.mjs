export const TRACK_CONTROL_POINTS = [
  [-3,-75], [34,-73], [69,-58], [87,-31], [81,-2], [55,14],
  [27,9], [13,36], [39,57], [49,78], [22,91], [-14,84],
  [-38,67], [-30,37], [-59,29], [-82,7], [-78,-29], [-53,-57], [-30,-72]
];

// Versioned identities are part of the lap physics contract. Never reuse an ID
// for a different geometry, width, or driving surface.
export const TRACKS = [
  {id:'backyard-circuit-v0.3.1',name:'Backyard Circuit',title:'Le circuit des inventeurs',theme:'forest',
    type:'Polyvalent',description:'Enchaînements techniques et changements de direction.',points:TRACK_CONTROL_POINTS,width:12},
  {id:'copper-speedway-v1',name:'Copper Speedway',title:'Copper Speedway',theme:'desert',
    type:'Vitesse',description:'Deux longues lignes droites, courbes rapides, freinages appuyés.',
    points:[[-65,-49],[-26,-55],[25,-55],[72,-49],[91,-26],[96,5],[81,37],[38,49],[-15,49],[-67,43],[-91,19],[-96,-10],[-87,-32]],width:14},
  {id:'alpine-switchback-v1',name:'Alpine Switchback',title:'Alpine Switchback',theme:'alpine',
    type:'Technique',description:'Virages successifs, relances et chicanes alpines.',
    points:[[-72,-72],[-21,-71],[17,-64],[52,-81],[78,-63],[84,-31],[57,-11],[51,19],[80,41],[65,75],[23,82],[-12,62],[-40,78],[-75,70],[-91,39],[-65,16],[-89,-13],[-91,-48]],width:12},
  {id:'docklands-gp-v1',name:'Docklands GP',title:'Docklands GP',theme:'industrial',
    type:'Freinage',description:'Longues accélérations, chicane et virages à angle droit.',
    points:[[-78,-68],[-10,-68],[57,-68],[84,-49],[86,-11],[53,3],[37,27],[60,51],[51,79],[10,87],[-29,79],[-30,45],[-64,37],[-87,9],[-91,-35]],width:13}
];
export const DEFAULT_TRACK_ID=TRACKS[0].id;
export function getTrack(id){return TRACKS.find(t=>t.id===id)??null;}
export function selectTrack(search){
  const params=new URLSearchParams(search);
  const challengeTrack=params.has('tt_time')&&params.has('tt_car') ? params.get('tt_track')||DEFAULT_TRACK_ID : null;
  return getTrack(challengeTrack)||getTrack(params.get('track'))||TRACKS[0];
}
