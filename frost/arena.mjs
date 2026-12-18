import { HEROES, modelHeroes, playerHero } from './heroes.mjs';

const box = (x, z, w, d, h, kind, extra) => ({ x, z, w, d, h, kind, ...extra });

// Lamp posts are real obstacles now. A map can drop any post that would sit inside another prop.
const LAMP_POSTS = [[-14,-13],[14,-13],[-14,11],[14,11],[0,-13],[0,12]];

export const MAPS = {
  square: {
    title: 'Ялинкова площа', label: 'SNOW SQUARE', size: 25,
    tagline: 'Ярмарок, кіоск перепічки й засніжені провулки.',
    sky: [0.047, 0.095, 0.15],
    spawns: [[-14, 13, 0.65], [14, 13, -0.65], [14, -14, -2.4], [-14, -14, 2.4], [0, 15, 0], [0, -15, 3.14], [-15, 0, 1.57], [15, 0, -1.57]],
    solids: [
      box(0, 0, 5, 5, 1.05, 'tree'),
      box(-9.8, -7.5, 5.5, 4, 3.0, 'stall'), box(9.8, -7.5, 5.5, 4, 3.0, 'stall'),
      box(-8, 5.8, 4.6, 3.6, 3.0, 'stall'), box(8, 6.5, 4.6, 3.6, 3.0, 'stall'),
      box(-11.5, 0, 2.6, 1.8, 1.7, 'gifts'), box(11.6, 0, 2.6, 1.8, 1.7, 'gifts'),
      box(-4.5, 11, 2.2, 1.7, 1.4, 'gifts'), box(4.7, 11, 2.2, 1.7, 1.4, 'gifts'),
      box(0, -9, 3.8, 1.7, 1.5, 'gifts'), box(0, -17, 5, 1.6, 2.5, 'arch'),
      box(-17, -15, 7.4, 4.1, 3.2, 'stall'), box(14, -18.3, 5.5, 4.3, 3.3, 'stall'),
      box(18.5, -4.4, 4.9, 8.7, 3.05, 'train'), box(-19.1, 3.4, 4.5, 7.6, 3.05, 'train'),
      box(-17.5, 15.8, 4.6, 4.3, 3.0, 'stall'), box(17.6, 16.8, 5.6, 4.2, 3.0, 'stall'),
      box(-9, 19.8, 4, 2.4, 1.6, 'gifts'), box(8, 19, 4, 2.2, 1.75, 'gifts'),
      box(6, -22, 3.5, 1.6, 1.5, 'gifts'), box(-7, -19.6, 2.5, 2.6, 1.7, 'gifts'),
      box(21.6, 8, 3.1, 2.6, 1.75, 'gifts'), box(-22, -6.3, 2.6, 3.4, 1.7, 'gifts'),
      box(4.6, -4.4, .9, .9, 1.85, 'snowman'), box(-4.8, 4.2, .9, .9, 1.85, 'snowman'),
      box(-13.4, 9.6, .9, .9, 1.85, 'snowman'),
    ],
    signs:[[-17,3.15,-12.76,'ПЕРЕПІЧКА'],[17.6,3.03,19.23,'ПАМПУХИ']],
    ice:[[-13.2,-2.4,3.4,4.6],[12.4,12.2,4.2,3]],
    pickups:[[0,7.6,'tea'],[-15,-6,'tea'],[15,-11.2,'tea'],[-7,-13,'gift'],[12.2,12,'gift']],
  },
  depot: {
    title: 'Полярне депо', label: 'POLAR DEPOT', size: 19,
    tagline: 'Замерзлі вагони, вузькі проходи й короткі сутички.',
    sky: [0.055, 0.105, 0.16],
    spawns: [[-15, 15, 0.7], [15, 15, -0.7], [15, -15, -2.5], [-15, -15, 2.5], [0, 15, 0], [0, -15, 3.14], [-15, 0, 1.57], [15, 0, -1.57]],
    solids: [
      box(-7, -6, 3.4, 12, 3.05, 'train'), box(7, 6, 3.4, 12, 3.05, 'train'),
      box(-7, 8, 3.2, 5.4, 2.8, 'train'), box(7, -8, 3.2, 5.4, 2.8, 'train'),
      box(0, 0, 3.4, 2.2, 1.8, 'gifts'), box(0, -7, 2.0, 2.0, 1.4, 'gifts'),
      box(0, 8, 2.2, 2.5, 1.55, 'gifts'), box(-13.8, -6, 2, 3.0, 1.7, 'gifts'),
      box(13.8, 6, 2, 3.0, 1.7, 'gifts'), box(-13.2, 4.5, 3.7, 4, 3, 'stall'),
      box(13.2, -4.5, 3.7, 4, 3, 'stall'), box(0, -17, 5, 2.4, 2.5, 'stall'),
      box(-12.6, -13.4, .9, .9, 1.85, 'snowman'), box(12.4, 13.6, .9, .9, 1.85, 'snowman'),
    ],
    signs:[[0,2.65,-15.65,'РЕЙС НА ТРОЄЩИНУ']],
    ice:[[0,-12.2,5,2.6],[0,12.6,4.4,2.4]],
    pickups:[[0,-11.6,'tea'],[-11,12,'tea'],[11,-12,'tea'],[0,2,'gift'],[-16,0,'gift']],
  },
  portal: {
    title:'Житомирський портал', label:'ПОРТАЛ 404', size:25,
    tagline:'Вокзал, платформи й сяючий портал.', sky:[0.078,0.084,0.17],
    spawns:[[-21,20,.7],[21,20,-.7],[21,-20,-2.4],[-21,-20,2.4],[0,21,0],[0,-21,3.14],[-20,0,1.57],[20,0,-1.57]],
    solids:[
      box(-8,-1,3.8,15.5,3.05,'train'), box(8,5.5,3.8,14.3,3.05,'train'),
      box(-8,12,3.65,6.6,3.05,'train'), box(8,-11,3.5,8.7,3.05,'train'),
      box(-16,13.2,6.3,4.4,3.15,'stall'), box(16.6,-11.7,5.6,4,3.15,'stall'),
      box(-17,-9.5,3.4,3.3,1.65,'gifts'), box(17.8,11.2,3.6,3.1,1.75,'gifts'),
      box(-14.4,1.8,2.8,2.3,1.5,'gifts'), box(15.2,1.8,2.8,2.3,1.45,'gifts'),
      box(-4.6,8.8,2.25,2.5,1.6,'gifts'), box(4.4,11.4,2.25,2.6,1.7,'gifts'),
      box(-3.6,-16,2.4,2,1.7,'gifts'), box(3.8,-15,2.1,1.9,1.7,'gifts'),
      box(0,16,5.8,2.1,1.7,'gifts'), box(0,-23.6,8.7,2.4,3.6,'stall'),
      box(0,-2,5.2,3.2,4.1,'portal'),
      box(12.2,-2.4,.9,.9,1.85,'snowman'), box(-12.4,-17.2,.9,.9,1.85,'snowman'),
    ],
    signs:[[0,3.65,-22.27,'ЖИТОМИР · ІСНУЄ?'],[-16,3.19,15.52,'ПАЛЯНИЦЯ'],[16.6,3.23,-9.57,'КАСА 404'],[0,4.19,-.475,'ПОРТАЛ 404']],
    ice:[[0,6.2,5,2.4]],
    pickups:[[0,10,'tea'],[-12,-16,'tea'],[12,16.2,'tea'],[-21,-3,'gift'],[14,-20,'gift']],
  },
  rink: {
    title:'Ковзанка', label:'ICE RINK', size:23,
    tagline:'Слизький лід, низькі борти й міст над прокатом.', sky:[0.04,0.083,0.15],
    spawns:[[-19,19,.7],[19,19,-.7],[19,-19,-2.4],[-19,-19,2.4],[5,20.5,-.25],[-20,0,1.57],[20,0,-1.57]],
    solids:[
      // Rink boards: low enough to vault, with gaps in the long sides.
      box(-5.7,-6,8.6,.3,.95,'board'), box(5.7,-6,8.6,.3,.95,'board'),
      box(-5.7,6,8.6,.3,.95,'board'), box(5.7,6,8.6,.3,.95,'board'),
      box(-10,0,.3,12.3,.95,'board'), box(10,0,.3,12.3,.95,'board'),
      box(0,0,2.3,1.4,1.65,'sculpture'), box(-6.2,3.1,1.3,1.3,1.35,'sculpture'), box(6.2,-3.1,1.3,1.3,1.35,'sculpture'),
      box(-4.6,-2.6,.9,.9,1.85,'snowman'), box(4.6,2.6,.9,.9,1.85,'snowman'),
      box(-17,-15.5,6,4,3.1,'stall'), box(16.5,14.2,5.2,4,3.0,'stall'),
      box(17,-14,5,4,3.0,'stall'), box(-16.5,14.6,5.4,4,3.0,'stall'),
      box(0,16,4,1.8,1.6,'gifts'), box(-21,-5,2.4,3,1.7,'gifts'), box(21,7,2.6,3,1.75,'gifts'),
      box(8,18.5,3,2,1.5,'gifts'), box(-8.5,18.8,2.6,2,1.45,'gifts'),
      box(-20,3,1.2,1.2,4,'pine'), box(20,-3,1.2,1.2,4,'pine'), box(-11,21,1.2,1.2,4,'pine'),
      box(12,-20.5,1.2,1.2,4,'pine'), box(-12.5,-20,1.2,1.2,4,'pine'),
      box(-5,9.4,2.2,.62,.5,'bench'), box(5,9.4,2.2,.62,.5,'bench'),
      box(-13.5,0,.62,2.2,.5,'bench'), box(13.5,0,.62,2.2,.5,'bench'),
    ],
    signs:[[-17,3.25,-13.3,'ПРОКАТ КОВЗАНІВ'],[16.5,3.15,16.4,'ГАРЯЧИЙ ЧАЙ'],[17,3.15,-11.8,'ВАРЕНИКИ'],[-16.5,3.15,16.8,'ПОНЧИКИ']],
    ice:[[0,0,19.7,11.7]],
    pickups:[[0,-3,'tea'],[-18.5,8,'tea'],[18.5,-7,'tea'],[0,-11,'gift'],[0,3.4,'gift']],
    lampPosts:[[-11.5,-7.6],[11.5,-7.6],[-11.5,7.6],[11.5,7.6],[0,12.6],[-20.5,-11],[21,11]],
    garlands:[[-11.5,-7.6,11.5,-7.6,4.84,.9],[-11.5,7.6,11.5,7.6,4.84,.9],[-11.5,-7.6,-11.5,7.6,4.84,.6],[11.5,-7.6,11.5,7.6,4.84,.6],
      [-11.5,7.6,0,12.6,4.84,.3],[0,12.6,11.5,7.6,4.84,.3]],
  },
  city: {
    title:'Різдвяне місто', label:'XMAS CITY', size:38, big:true,
    tagline:'Велике місто для deathmatch: три вулиці між будинками.', sky:[0.05,0.085,0.155],
    spawns:[],
    solids:[
      // Blocks of houses split the city into three streets.
      box(-12,-.5,10,9,7,'house'), box(-12,12.5,10,9,7,'house'),
      box(12,-.5,10,9,7,'house'), box(12,12.5,10,9,7,'house'),
      box(0,-24,14,8,7,'house'), box(-31,4,8,18,6,'house'), box(31,4,8,18,6,'house'),
      box(0,6,3.4,10,3.05,'train'),
      box(0,-12.5,5,5,1.05,'tree'),
      // Site A: market corner.
      box(-31.5,-28,6,4,3.1,'stall'), box(-22.5,-20,3.4,9,3.05,'train'), box(-33.5,-18,2.6,2.2,1.6,'gifts'),
      box(-26,-30.5,3,2,1.5,'gifts'), box(-28.5,-22.5,.9,.9,1.85,'snowman'),
      // Site B: depot yard.
      box(25,-25,3.4,10,3.05,'train'), box(32.5,-19,2.6,2.6,1.7,'gifts'), box(21.5,-31,3,2,1.5,'gifts'),
      box(33,-29.5,5,4,3.0,'stall'), box(29.5,-22,.9,.9,1.85,'snowman'),
      // Streets and plaza cover.
      box(-22,8,2.4,2,1.5,'gifts'), box(22,0,2.4,2,1.5,'gifts'), box(-22,-6,.9,.9,1.85,'snowman'),
      box(22,13,.9,.9,1.85,'snowman'), box(-36.3,-6,1.2,1.2,4,'pine'), box(36.3,12,1.2,1.2,4,'pine'),
      box(-9,24,4,1.8,1.6,'gifts'), box(9,23,4,1.8,1.6,'gifts'), box(0,20,2.6,2.6,1.6,'gifts'),
      box(-24,28,5.5,4,3,'stall'), box(24,28,5.5,4,3,'stall'),
      box(-14,-14,2.4,2,1.5,'gifts'), box(14,-15,2.4,2,1.5,'gifts'), box(-12,-33,2.6,2,1.6,'gifts'), box(12,-33,2.6,2,1.6,'gifts'),
      box(-36.4,24,1.2,1.2,4,'pine'), box(36.6,-24,1.2,1.2,4,'pine'),
    ],
    signs:[[-31.5,3.25,-25.8,'ТОЧКА A'],[33,3.15,-27.3,'ТОЧКА B'],[-24,3.15,30.2,'ГРІНЧІ'],[24,3.15,30.2,'СВЯТКОВИЙ БАЗАР'],
      [0,3.2,-19.8,'ВАРТА · ШТАБ']],
    ice:[[-22,-2,4,6],[22,6,4,6],[0,30,6,3]],
    pickups:[[-22,14,'tea'],[22,-8,'tea'],[0,-3,'tea'],[-36.5,4,'gift'],[36.5,4,'gift']],
    lampPosts:[[-22,-11],[22,-11],[-22,19],[22,19],[-5,-3],[5,-3],[-12,27],[12,27],[-8,-32],[8,-32],[-28,-15],[28,-15]],
    garlands:[[-12,27,12,27,4.84,1.1],[-22,-11,-22,19,4.84,1.2],[22,-11,22,19,4.84,1.2],[-5,-3,5,-3,4.84,.5],
      [-28,-15,-22,-11,4.84,.4],[28,-15,22,-11,4.84,.4],[-8,-32,8,-32,4.84,.8]],
    oldSites:{ A:[-28,-23,13,13], B:[28,-23,13,13] },
    tSpawns:[[-6,31,0],[-3,31,0],[0,31,0],[3,31,0],[6,31,0],[-6,34,0],[-3,34,0],[0,34,0],[3,34,0],[6,34,0],[-9,32.5,0],[9,32.5,0]],
    ctSpawns:[[-6,-31,Math.PI],[-3,-31,Math.PI],[0,-31,Math.PI],[3,-31,Math.PI],[6,-31,Math.PI],[-6,-34,Math.PI],[-3,-34,Math.PI],[0,-34,Math.PI],[3,-34,Math.PI],[6,-34,Math.PI],[-10,-33,Math.PI],[10,-33,Math.PI]],
  },
};

// Scales a hand-built arena up for bigger parties: positions spread by k, props grow a little,
// rink boards keep their thickness, small decorations keep their size, signs stay on their stalls.
const KEEP_SIZE = new Set(['snowman','lamp','pine','bench','sculpture','speaker','tree']);
function enlarge(map, k) {
  const near = ([x,,z]) => map.solids.reduce((best,b) => {
    const d = Math.max(Math.abs(x-b.x)-b.w/2,0)+Math.max(Math.abs(z-b.z)-b.d/2,0);
    return d < best.d ? { d, b } : best;
  },{ d:Infinity, b:null }).b;
  const anchors = map.signs.map(sign => { const b = near(sign); return b ? [b,(sign[0]-b.x)/(b.w/2),(sign[2]-b.z)/(b.d/2)] : null; });
  for (const b of map.solids) {
    b.x*=k; b.z*=k;
    if (KEEP_SIZE.has(b.kind)) continue;
    const grow = b.kind === 'gifts' ? 1.25 : b.kind === 'board' ? k : Math.min(k,1.2);
    if (b.kind === 'board') { if (b.w > b.d) b.w*=k; else b.d*=k; }
    else { b.w*=grow; b.d*=grow; }
  }
  map.signs = map.signs.map((sign,i) => {
    const anchor = anchors[i];
    if (!anchor) return [sign[0]*k,sign[1],sign[2]*k,sign[3]];
    const [b,fx,fz] = anchor;
    return [b.x+fx*b.w/2,sign[1],b.z+fz*b.d/2,sign[3]];
  });
  map.size*=k;
  map.spawns = map.spawns.map(([x,z,yaw]) => [x*k,z*k,yaw]);
  map.ice = (map.ice || []).map(([x,z,w,d]) => [x*k,z*k,w*k,d*k]);
  map.pickups = map.pickups.map(([x,z,kind]) => [x*k,z*k,kind]);
  map.lampPosts = (map.lampPosts || LAMP_POSTS).map(([x,z]) => [x*k,z*k]);
  map.garlands = (map.garlands || []).map(([x1,z1,x2,z2,h,sag]) => [x1*k,z1*k,x2*k,z2*k,h,sag]);
  map.scale = k;
}
const SQ = 1.45, RK = 1.45;
enlarge(MAPS.square,SQ);
enlarge(MAPS.rink,RK);
delete MAPS.depot; delete MAPS.portal; delete MAPS.city;

// Both ends of a raised route have walkable steps. Decks leave a passage below.
function raisedRoute(map,x,z,length,width,height,alongX,material,openBelow) {
  const segment = (offset,span,h,kind,base=0) => {
    map.solids.push({...box(x+(alongX?offset:0),z+(alongX?0:offset),
      alongX?span:width,alongX?width:span,h,kind),base,material,alongX});
  };
  segment(0,length,height,'deck',openBelow ? height-.32 : 0);
  const count = Math.ceil(height/.27), tread = .54;
  for (const side of [-1,1]) {
    for (let i=1;i<count;i++) segment(side*(length/2+(i-.5)*tread),tread,height*(1-i/count),'step');
  }
}
raisedRoute(MAPS.square,-7*SQ,-13*SQ,5.6,5.2,1.35,true,'wood',false);
MAPS.square.solids.push(box(-7*SQ-1.9,-13*SQ-2,1,1,3.2,'speaker'),box(-7*SQ+1.9,-13*SQ-2,1,1,3.2,'speaker'));
MAPS.square.signs.push([-7*SQ,3.6,-13*SQ-2,'КОЛЯДА LIVE']);
raisedRoute(MAPS.rink,0,-11*RK,9,3,2.4,true,'wood',true);
MAPS.rink.signs.push([0,2.22,-11*RK+1.56,'КОВЗАНКА']);
// Team play on the enlarged arenas: extra cover, two bomb sites, team spawns and bot routes.
function addCover(map, list) {
  for (const [x,z,kind,w,d,h] of list) {
    const size = kind === 'snowman' ? [.9,.9,1.85] : kind === 'stall' ? [w || 5,d || 3.8,3] : kind === 'pine' ? [1.2,1.2,4] : [w || 2.6,d || 2.2,h || 1.7];
    const b = box(x,z,size[0],size[1],size[2],kind);
    if (map.solids.some(o => Math.abs(o.x-x) < (o.w+b.w)/2+1.1 && Math.abs(o.z-z) < (o.d+b.d)/2+1.1)) continue;
    map.solids.push(b);
  }
}
function teamZone(map, [x0,z0,x1,z1], yaw) {
  const out = [];
  for (let z=z0;z<=z1;z+=2) for (let x=x0;x<=x1;x+=2) {
    if (map.solids.some(b => overlaps(x,z,b,.9)) || (map.lampPosts || []).some(([lx,lz]) => Math.hypot(lx-x,lz-z) < 1.2)) continue;
    out.push([x,z,yaw]);
  }
  return out;
}
{
  const m = MAPS.square;
  addCover(m,[
    [19,-14,'gifts'],[28,-18,'gifts',2.4,3],[23,-21,'gifts'],[25,-11,'snowman'],                  // A: market corner
    [-19,-10,'gifts'],[-28,-15,'gifts',3,2.4],[-23,-19,'gifts'],[-25,-8,'snowman'],              // B: under the stage
    [-5,-13,'gifts'],[6,-15,'gifts'],[0,-20,'snowman'],                                          // CT side of the plaza
    [-7,13,'gifts'],[7,14,'gifts'],[-16,21,'gifts'],[16,19,'gifts'],[0,22,'snowman'],            // T side lanes
    [-30,20,'gifts'],[30,22,'gifts'],[-31,-27,'gifts'],[31,-30,'gifts'],[-12,-30,'pine'],[12,-31,'pine'],
    [-21,6,'gifts'],[21,4,'gifts'],[-12,28,'pine'],[12,30,'pine'],
    [-26,14,'gifts'],[26,15,'gifts'],[-12,4,'gifts'],[13,3,'gifts'],[-30,-2,'snowman'],[31,0,'snowman'],[-4,8,'snowman'],[5,-6,'snowman'],
  ]);
  m.title = 'Ялинкова площа'; m.big = true;
  m.tagline = 'Велика площа: ярмарок, сцена і ялинка. Точки A і B для закладки.';
  m.sites = { A:[24,-13,13,11], B:[-23,-10,13,11] };
  m.tSpawns = teamZone(m,[-10,28,10,33],0);
  m.ctSpawns = teamZone(m,[-10,-33,10,-28],Math.PI);
  m.routes = {
    A:[[[14,24],[30,12],[24,-12]],[[0,18],[9,2],[18,-10]]],
    B:[[[-14,24],[-31,8],[-24,-9]],[[0,18],[-9,2],[-18,-8]]],
  };
  m.holds = { A:[[20,-17],[29,-10],[24,-19],[19,-8]], B:[[-19,-13],[-28,-6],[-24,-15],[-17,-5]], mid:[[0,-12],[3,-22]] };
}
{
  const m = MAPS.rink;
  addCover(m,[
    [21,-9,'gifts'],[28,-13,'gifts',2.4,3],[24,-4,'gifts'],[19,-15,'snowman'],                    // A: east promenade
    [-21,-9,'gifts'],[-28,-13,'gifts',2.4,3],[-24,-4,'gifts'],[-19,-15,'snowman'],                // B: west promenade
    [-8,-22,'gifts'],[8,-23,'gifts'],[0,-27,'snowman'],                                          // CT approach
    [-9,19,'gifts'],[9,18,'gifts'],[-20,12,'gifts'],[20,13,'gifts'],[0,30,'snowman'],             // T side
    [-28,4,'gifts'],[29,7,'gifts'],[-14,-29,'pine'],[14,-29,'pine'],[-28,-26,'gifts'],[28,-27,'gifts'],
    [-17,6,'gifts'],[17,7,'gifts'],[-25,20,'gifts'],[25,19,'gifts'],[-31,14,'snowman'],[31,15,'snowman'],[-6,24,'gifts'],[6,25,'gifts'],
    // Tall stalls and gift stacks break the long sight lines across the low rink boards.
    [-13,15,'stall',4.6,3.4],[13,15,'stall',4.6,3.4],[-12,-15,'stall',4.6,3.4],[12,-15,'stall',4.6,3.4],
    [-5,12,'gifts',2.6,2.2,2.4],[5,12,'gifts',2.6,2.2,2.4],[-19,-2,'gifts',2.2,2.8,2.4],[19,-2,'gifts',2.2,2.8,2.4],
    [-30,-10,'gifts',2.4,2.4,2.4],[30,-10,'gifts',2.4,2.4,2.4],
  ]);
  // An ice castle in the middle of the rink and two ice walls block the straight line between the bases.
  const castle = m.solids.find(o => o.kind === 'sculpture' && Math.abs(o.x) < 1 && Math.abs(o.z) < 1);
  if (castle) Object.assign(castle,{ w:5.4, d:3.2, h:3.3 });
  m.solids.push(box(-10,1.5,2.6,1.4,2.6,'sculpture'),box(10,-1.5,2.6,1.4,2.6,'sculpture'));
  m.title = 'Ковзанка'; m.big = true;
  m.tagline = 'Велика ковзанка: лід посередині, міст і дві точки на набережних.';
  m.sites = { A:[24,-6,12,12], B:[-24,-6,12,12] };
  m.tSpawns = teamZone(m,[-11,27,11,31],0);
  m.ctSpawns = teamZone(m,[-11,-31,11,-26],Math.PI);
  m.routes = {
    A:[[[14,26],[30,10],[25,-6]],[[4,20],[0,10],[0,-12],[18,-10]]],
    B:[[[-14,26],[-30,10],[-25,-6]],[[-4,20],[0,10],[0,-12],[-18,-10]]],
  };
  m.holds = { A:[[20,-10],[29,-2],[26,-11],[19,-1]], B:[[-20,-10],[-29,-2],[-26,-11],[-19,-1]], mid:[[0,-20],[0,-16]] };
}

// ---- «Різдвяний ярмарок» — a bomb-defusal map built on a 2.2 m grid. ----
// Classic structure: long A, short A over the catwalk, mid with doors, B tunnels, lower tunnel from mid.
function gridMap(def) {
  const { cols, rows, cell } = def;
  const size = cols*cell/2;
  const open = Array.from({ length:rows }, () => new Array(cols).fill(false));
  for (const [x0,z0,x1,z1] of def.carve) for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) open[z][x] = true;
  for (const [x0,z0,x1,z1] of def.fill || []) for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) open[z][x] = false;
  const at = (cx,cz) => [(cx+.5)*cell-size,(cz+.5)*cell-size];
  const solids = [];
  // Greedy merge of wall cells into big boxes.
  const used = open.map(row => row.map(Boolean));
  for (let z=0;z<rows;z++) for (let x=0;x<cols;x++) {
    if (used[z][x]) continue;
    let w = 1;
    while (x+w < cols && !used[z][x+w]) w++;
    let h = 1;
    while (z+h < rows && Array.from({ length:w },(_,i) => used[z+h][x+i]).every(v => !v)) h++;
    for (let zz=z;zz<z+h;zz++) for (let xx=x;xx<x+w;xx++) used[zz][xx] = true;
    solids.push(box(x*cell+w*cell/2-size,z*cell+h*cell/2-size,w*cell,h*cell,def.wallHeight,'wall',{ tone:(x*7+z*13)%4 }));
  }
  for (const [cx,cz,kind,w=1.9,d=1.9] of def.props) {
    const [x,z] = at(cx,cz);
    const h = kind === 'X' ? 2.2 : kind === 'x' ? 1.1 : kind === 'snowman' ? 1.85 : 1.6;
    solids.push(box(x,z,kind === 'snowman' ? .9 : w,kind === 'snowman' ? .9 : d,h,kind === 'snowman' ? 'snowman' : 'gifts'));
  }
  const rect = ([x0,z0,x1,z1]) => { const [ax,az] = at(x0,z0), [bx,bz] = at(x1,z1); return [(ax+bx)/2,(az+bz)/2,bx-ax+cell,bz-az+cell]; };
  const spawnsIn = ([x0,z0,x1,z1],yaw) => {
    const out = [];
    for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) if (solids.every(b => !overlaps(...at(x,z),b,.7))) out.push([...at(x,z),yaw]);
    return out;
  };
  return { size, solids, at, rect, spawnsIn, open };
}

{
  const g = gridMap({
    cols:32, rows:32, cell:2.2, wallHeight:4.4,
    carve:[
      [1,1,9,8], [22,1,30,8], [12,1,19,4], [10,2,11,4], [20,1,21,3],   // B site, A site, CT spawn and links
      [14,5,17,22], [18,9,21,10], [20,5,21,8],                         // mid, catwalk to short A
      [27,9,30,21], [18,22,30,24],                                      // long A
      [9,25,22,30], [14,23,17,24],                                      // T spawn and its exit to mid
      [3,25,8,28], [2,10,4,24], [5,17,8,20], [2,9,4,9], [5,13,13,14],  // B tunnels, upper tunnel, lower tunnel
    ],
    fill:[[14,6,15,6],[27,15,28,15],[9,25,9,26]],                        // mid doors, long doors, tunnel corner
    props:[
      [3,3,'X'],[4,3,'X'],[7,6,'x'],[2,6,'x'],[8,2,'x'],[6,1,'x'],          // B site boxes
      [25,4,'X'],[25,5,'X'],[28,6,'x'],[23,2,'x'],[29,2,'x'],[27,3,'x'],    // A site boxes
      [15,12,'x'],[16,19,'X'],[17,8,'x'],                                    // mid
      [29,12,'x'],[28,20,'X'],[20,23,'x'],                                   // long
      [12,27,'x'],[19,28,'x'],[3,15,'x'],[7,19,'x'],[11,14,'x'],
      [13,3,'snowman'],[21,6,'snowman'],[6,26,'snowman'],[29,23,'snowman'],
    ],
  });
  const c = (x,z) => g.at(x,z);
  MAPS.yarmarok = {
    title:'Різдвяний ярмарок', label:'DE_YARMAROK', size:g.size, big:true, grid:g.open,
    tagline:'Карта для закладки: довга A, кетвок, мід, тунелі до B.', sky:[0.05,0.085,0.155],
    spawns:[], solids:g.solids,
    signs:[[...c(29,21.45).slice(0,1),3.3,c(29,21.45)[1],'ДОВГА A ↑'],[c(3,24.45)[0],3.3,c(3,24.45)[1],'ТУНЕЛІ B ↑'],
      [c(15.5,22.45)[0],3.3,c(15.5,22.45)[1],'МІД ↑'],[c(15.5,4.45)[0],3.6,c(15.5,4.45)[1],'ШТАБ ВАРТИ']],
    ice:[[...c(15.5,16),3,4],[...c(28.5,17),3,3]],
    pickups:[[...c(15,26),'tea'],[...c(16,1),'tea'],[...c(6,18),'gift'],[...c(29,10),'gift']],
    lampPosts:[c(1.2,4.5),c(30.8,4.5),c(14,9.5),c(17.9,17),c(30.8,13),c(18.2,24),c(9.2,29),c(22.8,29),c(12.1,1.2),c(19.8,1.2),c(2.2,13),c(5.2,19.8)],
    garlands:[[...c(14,9.5),...c(17.9,17),4.4,.6],[...c(9.2,29),...c(22.8,29),4.4,1.1],[...c(12.1,1.2),...c(19.8,1.2),4.4,.8]],
    sites:{ A:g.rect([23,1,30,7]), B:g.rect([1,1,8,7]) },
    tSpawns:g.spawnsIn([10,26,21,30],0),
    ctSpawns:g.spawnsIn([12,1,19,4],Math.PI),
    routes:{
      A:[[c(24,23),c(29,18),c(29,10)],[c(15.5,15),c(19,9.5),c(20.5,6.5)]],
      B:[[c(5,26),c(3,18),c(3,10)],[c(15.5,15),c(9,13.5),c(3,12)]],
    },
    holds:{ A:[c(24,6),c(28,4),c(22.5,1.5),c(26,7)], B:[c(5,4),c(8,6),c(2,1.5),c(6,7)], mid:[c(16.5,5.5)] },
  };
}

// ---- «Новорічне місто RSOC» — one big map for the party (~105 × 105 m). ----
// A ring road, four avenues into the Christmas-tree plaza and four districts:
// Ярмарок (B site), Депо (A site), Офіс RSOC and Ковзанка. Banner slots wait for Flow art
// in public/banners/b1.jpg … b20.jpg; until a file exists the slot shows an ad placeholder.
{
  const g = gridMap({
    cols:48, rows:48, cell:2.2, wallHeight:6.6,
    carve:[
      [4,4,43,7], [4,40,43,43], [4,4,7,43], [40,4,43,43],              // ring road
      [22,8,25,18], [22,29,25,39], [8,22,18,25], [29,22,39,25],          // avenues
      [19,19,28,28],                                                     // Christmas-tree plaza
      [9,9,18,18], [29,9,38,18], [9,29,18,38], [29,29,38,38],            // districts
      [12,8,14,8], [8,12,8,14], [19,13,21,15], [13,19,15,21],            // Ярмарок doors
      [33,8,35,8], [39,12,39,14], [26,13,28,15], [32,19,34,21],          // Депо doors
      [12,39,14,39], [8,35,8,37], [19,32,21,34], [13,26,15,28],          // Офіс doors
      [33,39,35,39], [39,33,39,35], [26,32,28,34], [32,26,34,28],        // Ковзанка doors
      [44,43,44,43], [44,44,46,46],                                      // secret: a crate hides the way in
    ],
    fill:[[9,32,11,32],[16,32,18,32],[15,35,15,37]],                    // office partitions
    props:[
      [11,12,'X'],[12,12,'X'],[16,15,'X'],[15,16,'X'],[10,17,'x'],[17,10,'x'],[13,15,'x'],   // B: Ярмарок
      [33,13,'X'],[34,13,'X'],[35,16,'x'],[32,11,'x'],[33,17,'x'],                         // A: Депо
      [10,30,'x'],[12,30,'x'],[16,30,'x'],[10,37,'x'],[17,37,'x'],[12,35,'x'],              // office desks
      [20,20,'x'],[27,27,'x'],[20,27,'X'],[27,20,'X'],                                     // plaza corners
      [23,11,'x'],[24,36,'x'],[11,24,'x'],[36,23,'x'],                                     // avenues
      [6,20,'X'],[41,27,'X'],[20,41,'X'],[27,6,'X'],[6,31,'x'],[41,16,'x'],[31,41,'x'],[16,6,'x'],
      [5,5,'snowman'],[42,42,'snowman'],[5,42,'snowman'],[42,5,'snowman'],[31,31,'snowman'],[36,36,'snowman'],[35,30,'snowman'],
      [44,43,'x'],
    ],
  });
  const c = (x,z) => g.at(x,z);
  const solids = [...g.solids,
    box(0,0,5,5,1.05,'tree'),
    box(...c(9.9,9.9),3.6,3.6,3,'stall'), box(...c(17.6,9.9),3.6,3.6,3,'stall'), box(...c(9.9,17.6),3.6,3.6,3,'stall'),
    box(...c(31,16.5),3.4,10,3.05,'train'), box(...c(36.5,11.5),3.4,10,3.05,'train'),
  ];
  const zone = (r,yaw) => g.spawnsIn(r,yaw);
  const toCenter = ([x,z]) => [x,z,Math.atan2(-x,z)];
  const dm = [[4,4,43,7],[4,40,43,43],[4,8,7,39],[40,8,43,39],[19,19,28,28],[9,9,18,18],[29,9,38,18],[9,29,18,38],[29,29,38,38]]
    .flatMap(r => zone(r,0).filter((_,i) => i % 9 === 0)).map(toCenter)
    .filter(([x,z]) => Math.hypot(x,z) > 4 && solids.every(b => !overlaps(x,z,b,.9)));
  // Banner slots: [x, y, z, normal x, normal z, width, height].
  const F = 11.0, R = 44.0, M = 7.7, I = 35.2;
  const slots = [
    [-M,3.6,-F+.03,0,1],[M,3.6,-F+.03,0,1],[-M,3.6,F-.03,0,-1],[M,3.6,F-.03,0,-1],
    [-F+.03,3.6,-M,1,0],[-F+.03,3.6,M,1,0],[F-.03,3.6,-M,-1,0],[F-.03,3.6,M,-1,0],
    [-15.4,3.6,-R+.03,0,1],[15.4,3.6,-R+.03,0,1],[-15.4,3.6,R-.03,0,-1],[15.4,3.6,R-.03,0,-1],
    // b13–b20: outer ring-road walls east and west, and the inner ring walls facing the road.
    [-R+.03,3.6,-15.4,1,0],[-R+.03,3.6,15.4,1,0],[R-.03,3.6,-15.4,-1,0],[R-.03,3.6,15.4,-1,0],
    [-15.4,3.6,-I-.03,0,-1],[15.4,3.6,-I-.03,0,-1],[-15.4,3.6,I+.03,0,1],[15.4,3.6,I+.03,0,1],
  ];
  const ADS = ['Need a car but can’t afford one?','There are cash assistance programs for single moms','Busti · jedna miarka z wodą',
    'BLACK FRIDAY · −57% · kod BLACK','Have you ever heard of car sale options?','Poznajcie Martę','Grants for snowball business. Learn more',
    'Bathroom repair assistance for seniors','Kupujesz 3 — czwarte w prezencie','Many people may not even know they exist',
    'Affordable cars for disabled adults','Learn how to apply',
    'Dental implants for snowmen · cost guide','HVAC replacement for igloos','Headshot insurance · compare rates','Mandarynki na raty 0%',
    'Free respawn for seniors','Lost your K/D?','Single campers near you','Have you heard of snowball programs?'];
  MAPS.mega = {
    title:'Новорічне місто RSOC', label:'FROST CITY', size:g.size, big:true, grid:g.open,
    tagline:'Велике місто: площа з ялинкою, ярмарок, депо, офіс RSOC і ковзанка.', sky:[0.05,0.09,0.16],
    spawns:dm, solids, fixedSpawns:true,
    signs:[[c(13,8)[0],4.6,c(13,8)[1],'ЯРМАРОК · B'],[c(34,8)[0],4.6,c(34,8)[1],'ДЕПО · A'],[c(13,39)[0],4.6,c(13,39)[1],'ОФІС RSOC'],
      [c(34,39)[0],4.6,c(34,39)[1],'КОВЗАНКА'],[c(23.5,40.5)[0],4.8,c(23.5,40.5)[1],'ВИХІД ГРІНЧІВ'],[c(23.5,7.5)[0],4.8,c(23.5,7.5)[1],'ШТАБ ВАРТИ'],
      [c(45.5,44.3)[0],2.6,c(45.5,44.3)[1],'POZNAJCIE MARTĘ']],
    banners:slots.map(([x,y,z,nx,nz],i) => ({ x,y,z,nx,nz,w:6.2,h:3.5,src:`banners/b${i+1}.jpg`,text:ADS[i] })),
    ice:[[...c(33.5,33.5),22,22]],
    pickups:[[...c(23.5,12),'tea'],[...c(23.5,35),'tea'],[...c(12,23.5),'tea'],[...c(35,23.5),'tea'],[...c(6,24),'tea'],[...c(41,24),'tea'],
      [...c(24,6),'tea'],[...c(24,41),'tea'],[...c(13,34),'tea'],[...c(34,13),'gift'],[...c(13,13),'gift'],[...c(34,34),'gift'],[...c(21,26),'gift'],
      [...c(6,6),'gift'],[...c(41,41),'gift'],[...c(45.5,45.5),'boosty']],
    lampPosts:[c(21.1,10),c(26.9,10),c(21.1,37),c(26.9,37),c(10,21.1),c(10,26.9),c(37,21.1),c(37,26.9),
      c(4.3,4.3),c(43.7,4.3),c(4.3,43.7),c(43.7,43.7),c(19.3,19.3),c(28.7,28.7),c(19.3,28.7),c(28.7,19.3)],
    garlands:[[...c(21.1,10),...c(26.9,10),6.2,.9],[...c(21.1,37),...c(26.9,37),6.2,.9],[...c(10,21.1),...c(10,26.9),6.2,.9],
      [...c(37,21.1),...c(37,26.9),6.2,.9],[...c(19.3,19.3),...c(28.7,28.7),6.6,1.6],[...c(19.3,28.7),...c(28.7,19.3),6.6,1.6]],
    sites:{ A:g.rect([31,11,36,16]), B:g.rect([11,11,16,16]) },
    tSpawns:zone([16,41,31,43],0),
    ctSpawns:zone([16,4,31,6],Math.PI),
    routes:{
      A:[[c(23.5,36),c(23.5,24),c(33,23.5),c(33,20),c(33,15)],[c(41.5,36),c(41.5,13),c(37,13)]],
      B:[[c(23.5,36),c(14,23.5),c(14,20),c(14,14)],[c(5.5,36),c(5.5,13),c(10,13)]],
    },
    holds:{ A:[c(32,12),c(36,16),c(34,10),c(30,15)], B:[c(12,12),c(16,16),c(10,16),c(16,10)], mid:[c(23.5,10)] },
  };
}

// ---- Festive decor: ornaments hung on walls and on wires, small things on the ground. ----
// Every piece is a real object: bullets stop on it and hiders can turn into it. Placement is
// seeded by the map name, so the server and every player build exactly the same set.
// Sizes are [w, d, h] with the thin side along z ("facing z").
export const DECOR = {
  wreath:[1.0,.22,1.0], stocking:[.46,.2,.74], star:[.86,.16,.86], candy:[.4,.14,.9],
  bauble:[.5,.5,.64], bell:[.52,.52,.62],
  sled:[1.45,.7,.52], mailbox:[.66,.54,1.32], barrel:[.76,.76,.98], lantern:[.44,.44,.7],
};
export const HANGING = new Set(['wreath','stocking','star','candy','bauble','bell']);
function seeded(text) {
  let s = [...text].reduce((h,c) => (Math.imul(h,31)+c.charCodeAt(0))>>>0,2166136261) || 1;
  return () => { // mulberry32: well mixed, so consecutive picks are independent
    s = (s+0x6d2b79f5)>>>0; let t = s;
    t = Math.imul(t^(t>>>15),t|1); t ^= t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function decorate(map, id) {
  const rnd = seeded('decor:'+id), pick = list => list[Math.floor(rnd()*list.length)];
  const lamps = map.lampPosts || LAMP_POSTS;
  const inside = (x,z,m = .4) => Math.abs(x) < map.size-m && Math.abs(z) < map.size-m;
  const hits = (b, margin) => map.solids.some(o => (b.base || 0) < o.h && b.h > (o.base || 0) &&
    Math.abs(o.x-b.x) < (o.w+b.w)/2+margin && Math.abs(o.z-b.z) < (o.d+b.d)/2+margin);
  const solidAt = (x,z,y0,y1) => map.solids.some(o => y0 < o.h && y1 > (o.base || 0) && Math.abs(o.x-x) < o.w/2 && Math.abs(o.z-z) < o.d/2);
  const nearSpawn = (x,z,r) => [...map.spawns,...(map.tSpawns || []),...(map.ctSpawns || [])].some(([sx,sz]) => Math.hypot(sx-x,sz-z) < r) || lamps.some(([lx,lz]) => Math.hypot(lx-x,lz-z) < 1);
  const put = (kind, x, z, base = 0, turn = false, margin = .3) => {
    const [w,d,h] = DECOR[kind];
    const b = box(x,z,turn ? d : w,turn ? w : d,base+h,kind,base ? { base } : {});
    if (!inside(x,z) || hits(b,margin)) return false;
    map.solids.push(b);
    return true;
  };
  const walls = map.solids.filter(o => (['house','wall'].includes(o.kind) && o.h > 3) || o.kind === 'stall');
  // 1. Wreaths, stockings, stars and candy canes on house walls that face an open street.
  let hung = 0;
  const wallCap = Math.round(map.size*1.1);
  for (const o of walls) for (const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const length = nx ? o.d : o.w, depth = nx ? o.w : o.d;
    for (let t = -length/2+1.6; t <= length/2-1.6 && hung < wallCap; t += 4.5+rnd()*4) {
      if (rnd() < .3) continue;
      const kind = pick(['wreath','wreath','stocking','star','candy']);
      const [w,d,h] = DECOR[kind];
      const off = depth/2+d/2+.03, x = o.x+nx*off+(nx ? 0 : t), z = o.z+nz*off+(nz ? 0 : t);
      const fx = x+nx*1.4, fz = z+nz*1.4;
      if (!inside(fx,fz,1) || solidAt(fx,fz,0,2)) continue;
      // Stall walls are low: ornaments there hang just under the roof edge.
      const base = o.kind === 'stall' ? 1.95 : Math.min(o.h-h-.3,2.15+rnd()*.9);
      if (base < 1.9 || (o.kind === 'stall' && !nx)) continue;
      if (kind === 'stocking') {
        // Stockings hang in a little row, like on a fireplace.
        let row = 0;
        for (const k of [-.6,0,.6]) if (put('stocking',x+(nx ? 0 : k),z+(nz ? 0 : k),base,nx !== 0,.02)) row++;
        hung += row;
      } else if (put(kind,x,z,base,nx !== 0,.02)) hung++;
    }
  }
  // 2. Wires strung high between lamp posts, houses and stalls, with baubles, bells and stars hanging in the air.
  const anchors = [
    ...map.solids.filter(o => o.kind === 'lamp').map(o => ({ x:o.x, z:o.z, y:4.35, lamp:true })),
    ...map.solids.filter(o => o.kind === 'pine').map(o => ({ x:o.x, z:o.z, y:4.05 })),
    ...map.solids.filter(o => o.kind === 'tree').map(o => ({ x:o.x, z:o.z, y:4.7 })),
    ...map.solids.filter(o => ['house','wall','stall','arch'].includes(o.kind) && o.h > 2.8).map(o => ({ x:o.x, z:o.z, y:Math.min(o.h-.25,4.4), w:o.w, d:o.d })),
  ];
  const edgeToward = (a, tx, tz) => a.w ? [Math.max(a.x-a.w/2-.05,Math.min(a.x+a.w/2+.05,tx)),Math.max(a.z-a.d/2-.05,Math.min(a.z+a.d/2+.05,tz))] : [a.x,a.z];
  const wires = [];
  const tries = anchors.flatMap((a,i) => anchors.slice(i+1).map(b => [a,b])).sort(() => rnd()-.5);
  for (const [a,b] of tries) {
    if (wires.length >= Math.round(map.size/4)) break;
    const [x1,z1] = edgeToward(a,b.x,b.z), [x2,z2] = edgeToward(b,x1,z1);
    const span = Math.hypot(x2-x1,z2-z1);
    if (span < 6 || span > (a.lamp && b.lamp ? 24 : 16)) continue; // lamp to lamp may stretch further
    const y = Math.min(a.y,b.y), sag = .25+span*.025;
    let clear = true;
    for (let f = .08; f < .93 && clear; f += .07) {
      const px = x1+(x2-x1)*f, pz = z1+(z2-z1)*f;
      clear = inside(px,pz,1) && !solidAt(px,pz,Math.max(1.9,y-1.5),y+.3) && !wires.some(([a1,b1,a2,b2]) => Math.hypot((a1+a2)/2-px,(b1+b2)/2-pz) < 3);
    }
    if (!clear) continue;
    wires.push([x1,z1,x2,z2,y,sag]);
    const count = Math.floor(span/2.3);
    for (let k = 1; k <= count; k++) {
      const f = k/(count+1), kind = pick(['bauble','bauble','bell','star']);
      const [, , h] = DECOR[kind];
      const px = x1+(x2-x1)*f, pz = z1+(z2-z1)*f, wireY = y-Math.sin(f*Math.PI)*sag;
      const base = wireY-h-.22-rnd()*.35;
      if (base >= 2.05 && put(kind,px,pz,base,Math.abs(x2-x1) < Math.abs(z2-z1),.05)) map.solids.at(-1).hang = wireY; // above heads, never in the way
    }
  }
  map.decorWires = wires;
  // 3. Sleds, Santa mailboxes, barrels and lanterns along walls and stalls, in groups of 2-3.
  const hosts = map.solids.filter(o => ['house','wall','stall','arch','bench'].includes(o.kind) || (o.kind === 'gifts' && o.h > 1.4));
  const groundCap = Math.round(map.size*.55);
  let placed = 0;
  for (let attempt = 0; attempt < 600 && placed < groundCap; attempt++) {
    const o = pick(hosts), [nx,nz] = pick([[1,0],[-1,0],[0,1],[0,-1]]);
    const kind = pick(['sled','mailbox','barrel','barrel','lantern','lantern']);
    // Sleds lie along the wall; the box is turned when the wall runs along z.
    const [w,d] = DECOR[kind], turn = nx !== 0 && kind === 'sled';
    const bw = turn ? d : w, bd = turn ? w : d;
    const depth = nx ? bw : bd, along = nx ? bd : bw, length = nx ? o.d : o.w;
    const t = (rnd()-.5)*Math.max(0,length-1.5);
    const off = (nx ? o.w : o.d)/2+depth/2+.15;
    const x = o.x+nx*off+(nx ? 0 : t), z = o.z+nz*off+(nz ? 0 : t);
    // Keep streets passable: at least 1.7 m free beyond the item, and away from spawns.
    const bx = x+nx*(depth/2+1.7), bz = z+nz*(depth/2+1.7);
    if (!inside(bx,bz,.6) || solidAt(bx,bz,0,1.8) || nearSpawn(x,z,2.6)) continue;
    const group = kind === 'mailbox' ? 1 : 2+Math.floor(rnd()*2), step = along+.22;
    let made = 0;
    for (let k = 0; k < group; k++) {
      const s2 = (k-(group-1)/2)*step;
      if (put(kind,x+(nx ? 0 : s2),z+(nz ? 0 : s2),0,turn,.1)) made++;
    }
    placed += made;
  }
}

// ---- Arsenal modelled on Counter-Strike 1.6 (names, prices, team limits and rough handling). ----
// Slots: 1 primary, 2 pistol, 3 knife, 4 grenades.
const gun = (name, cls, price, team, damage, delay, capacity, reserve, pen, speed, extra = {}) => ({
  name, cls, price, team, damage, delay, capacity, reserve, pen, speed,
  slot: cls === 'pistol' ? 2 : cls === 'knife' ? 3 : cls === 'grenade' ? 4 : 1,
  range: { pistol:42, shotgun:18, smg:40, rifle:64, sniper:95, mg:60, knife:2.3, special:70, grenade:0 }[cls],
  reload: { pistol:1.8, shotgun:2.4, smg:2.1, rifle:2.3, sniper:2.7, mg:3.8, special:2.8 }[cls] || 0,
  head: 4, auto: cls !== 'pistol' && cls !== 'sniper', kick: .02, barrel: .4, color: 0x2c3a48,
  spread: { pistol:.012, shotgun:.075, smg:.02, rifle:.007, sniper:.06, mg:.022, special:.004 }[cls] || 0,
  // Casual tuning for the party: running costs less accuracy and recoil is softer than in CS.
  moveSpread: { pistol:.025, shotgun:.012, smg:.018, rifle:.04, sniper:.08, mg:.04, special:.02 }[cls] || 0,
  recoil: { pistol:.015, shotgun:0, smg:.0055, rifle:.009, sniper:0, mg:.006, special:0 }[cls] || 0,
  maxRecoil: { pistol:.07, smg:.05, rifle:.085, mg:.07 }[cls] || 0,
  ...extra,
});
export const WEAPONS = [
  gun('Бурулька','knife',0,null,30,.42,1,0,1,250,{ melee:true, detail:'Ніж · удар у спину — одразу фраг', color:0x9fe3ff, auto:true }),
  gun('Glock-18','pistol',400,'T',25,.14,20,120,.575,250,{ detail:'Стандартний пістолет Грінчів', color:0x2a2e33 }),
  gun('USP .45','pistol',500,'CT',34,.16,12,100,.5,250,{ detail:'Стандартний пістолет Варти', color:0x3a3f45 }),
  gun('P228','pistol',600,null,32,.15,13,52,.625,250,{ detail:'Компактний і точний', color:0x4a4f55 }),
  gun('Desert Eagle','pistol',650,null,54,.24,7,35,.75,250,{ detail:'Потужний .50 AE', color:0xa9adb3, recoil:.05, maxRecoil:.11, kick:.05 }),
  gun('Dual Elites','pistol',800,'T',36,.12,30,120,.575,250,{ detail:'Два пістолети', color:0xc7cbd0 }),
  gun('Five-SeveN','pistol',750,'CT',20,.15,20,100,.75,250,{ detail:'Пробиває броню', color:0x3d4a3a }),
  gun('M3 Super 90','shotgun',1700,null,18,.88,8,32,.5,220,{ pellets:9, auto:false, detail:'Помповий дробовик', color:0x2f3438, kick:.07, head:2 }),
  gun('XM1014','shotgun',3000,null,16,.25,7,32,.5,240,{ pellets:6, detail:'Автоматичний дробовик', color:0x30353a, kick:.05, head:2 }),
  gun('MAC-10','smg',1400,'T',29,.075,30,100,.475,250,{ detail:'Швидкострільний ПП', color:0x2c2f33 }),
  gun('TMP','smg',1250,'CT',20,.07,30,120,.6,250,{ detail:'Тихий і легкий ПП', color:0x33373b }),
  gun('MP5 Navy','smg',1500,null,26,.08,30,120,.5,250,{ detail:'Універсальний ПП', color:0x26292c }),
  gun('UMP45','smg',1700,null,30,.105,25,100,.5,250,{ detail:'Важкий ПП', color:0x2e3134 }),
  gun('P90','smg',2350,null,21,.066,50,100,.75,245,{ detail:'Магазин на 50', color:0x3b3f2f }),
  gun('Galil','rifle',2000,'T',30,.09,35,90,.775,240,{ detail:'Дешева гвинтівка Грінчів', color:0x4a4436 }),
  gun('FAMAS','rifle',2250,'CT',30,.09,25,90,.7,240,{ detail:'Дешева гвинтівка Варти', color:0x2f3236 }),
  gun('AK-47','rifle',2500,'T',36,.1,30,90,.775,221,{ detail:'Найсильніший хедшот серед гвинтівок', head:4.7, color:0x8a5a30, recoil:.016, maxRecoil:.095 }),
  gun('M4A1','rifle',3100,'CT',32,.09,30,90,.7,230,{ detail:'Точна гвинтівка Варти', color:0x2b2e31, spread:.005 }),
  gun('SG 552','rifle',3500,'T',33,.09,30,90,.7,235,{ detail:'Гвинтівка з прицілом', color:0x3a3d33, scope:[.85] }),
  gun('AUG','rifle',3500,'CT',32,.09,30,90,.7,240,{ detail:'Гвинтівка з прицілом', color:0x4b5640, scope:[.85] }),
  gun('Scout','sniper',2750,null,75,1.25,10,90,.85,260,{ detail:'Легка снайперка', color:0x3c4a3a, scope:[.45,.2], scopedSpread:.0012 }),
  gun('AWP','sniper',4750,null,115,1.45,10,30,.975,210,{ detail:'Фраг з одного влучання', color:0x3e5a3c, scope:[.42,.16], scopedSpread:.0006, kick:.09 }),
  gun('G3SG1','sniper',5000,'T',80,.25,20,90,.825,210,{ detail:'Автоматична снайперка', color:0x2f3236, scope:[.42,.2], scopedSpread:.004, auto:true }),
  gun('SG 550','sniper',4200,'CT',70,.25,30,90,.725,210,{ detail:'Автоматична снайперка', color:0x3a3f45, scope:[.42,.2], scopedSpread:.004, auto:true }),
  gun('M249','mg',5750,null,32,.1,100,200,.775,220,{ detail:'Кулемет на 100 набоїв', color:0x2c3128 }),
  gun('Феєрверк','special',2600,null,100,1.1,2,4,1,220,{ rocket:true, detail:'Ракетниця-салют · відкидає', color:0xc8323f, kick:.13 }),
  // Party weapons. The last two come only from a surprise gift box («secret»: never on sale).
  gun('Хлопушка','shotgun',1200,null,8,.7,6,36,.6,240,{ pellets:12, auto:false, confetti:true, knock:9, range:16, head:1.5, kick:.08,
    detail:'Конфеті в обличчя · відкидає назад', color:0xff5fa2 }),
  gun('Гірлянда-шокер','special',2200,null,34,.32,20,80,.8,240,{ zap:true, chain:3, range:26, spread:.006, moveSpread:.01, auto:true, kick:.03,
    detail:'Струм перескакує на ворогів поруч', color:0xffd54a }),
  gun('Золотий AWP','sniper',0,null,300,1.45,5,0,1,220,{ gold:true, secret:true, head:1, kick:.09, scope:[.42,.16], scopedSpread:.0006,
    detail:'Тільки з подарунка-сюрпризу · 5 пострілів', color:0xffc93c }),
  gun('Гумова курка','knife',0,null,55,.55,1,0,1,250,{ melee:true, slot:1, secret:true, chicken:true, knock:12, range:2.7, auto:true,
    detail:'Пищить і відкидає · тільки з подарунка', color:0xffe14d }),
  gun('Граната','grenade',0,null,0,.6,1,0,1,250,{ auto:false }),
];
export const KNIFE = 0, GRENADE_HAND = WEAPONS.length-1;
export const BUY_MENU = [
  { key:'pistols', title:'Пістолети', items:[1,2,3,4,5,6] },
  { key:'shotguns', title:'Дробовики', items:[7,8] },
  { key:'smgs', title:'Пістолети-кулемети', items:[9,10,11,12,13] },
  { key:'rifles', title:'Гвинтівки', items:[14,15,16,17,18,19,20,21,22,23] },
  { key:'mgs', title:'Кулемети й спецзброя', items:[24,25,26,27] },
  { key:'ammo1', title:'Набої до основної', price:80, ammo:1 },
  { key:'ammo2', title:'Набої до пістолета', price:50, ammo:2 },
  { key:'equip', title:'Спорядження', items:['vest','vesthelm','he','flash','smoke','frost','mine','olivier','kit'] },
];
export const EQUIPMENT = {
  vest:{ name:'Кевлар', price:650, detail:'Броня 100' },
  vesthelm:{ name:'Кевлар + шолом', price:1000, detail:'Броня 100 і захист голови' },
  kit:{ name:'Набір сапера', price:200, team:'CT', bombOnly:true, detail:'Розмінування вдвічі швидше' },
  he:{ name:'Осколкова граната', price:300, grenade:0, detail:'Вибух і відкидання' },
  flash:{ name:'Світлошумова', price:200, grenade:1, detail:'Засліплює' },
  frost:{ name:'Сніжка', price:300, grenade:2, detail:'Сповільнює' },
  smoke:{ name:'Димова', price:300, grenade:3, detail:'Хмара диму на 15 с' },
  mine:{ name:'Куля-міна', price:400, grenade:4, detail:'Ялинкова куля: вибухає, коли ворог поруч' },
  olivier:{ name:'Олів’є-граната', price:300, grenade:5, detail:'Липка калюжа: усі в ній ледве повзуть' },
};
export const GRENADES = [
  { name:'HE-граната', detail:'Вибух, шкода й відкидання', price:300, color:0xffae5e, fuse:1.55, max:1 },
  { name:'Світлошумова', detail:'Засліплює тих, хто дивиться', price:200, color:0xfff1b0, fuse:1.12, max:2 },
  { name:'Сніжка', detail:'Сповільнює гравців у зоні', price:300, color:0x8ce2ff, fuse:1.35, max:1 },
  { name:'Димова', detail:'Хмара диму на 15 секунд', price:300, color:0x9aa7b2, fuse:1.6, max:1 },
  { name:'Куля-міна', detail:'Лежить ялинковою кулею і вибухає, коли ворог поруч', price:400, color:0xd8344a, fuse:Infinity, max:2, mine:true },
  { name:'Олів’є-граната', detail:'Липка калюжа на 9 секунд сповільнює всіх', price:300, color:0xe8d9a0, fuse:1.3, max:1 },
];
export const MINE = { arm:1.2, reach:1.9, life:120, perOwner:3, range:4.6, damage:110 };
export const PUDDLE = { radius:3.2, life:9 };
// Surprise gift box: what can be inside, with weights (index into WEAPONS, or a grenade kind as 'g:N').
export const SURPRISE = [[28,8],[29,16],[26,16],[27,16],[25,12],[24,10],['g:4',11],['g:5',11]];
const emptyStock = () => GRENADES.map(() => 0);
export const SMOKE = { radius:4.6, life:15 };
export const PICKUPS = {
  tea:{ name:'Гарячий чай', heal:50, respawn:12, color:0xff9d5c },
  gift:{ name:'Подарунок', respawn:18, color:0xd5fa70 },
  boosty:{ name:'Boosty', respawn:60, color:0x7cff5a, secret:true },
  surprise:{ name:'Подарунок-сюрприз', respawn:25, color:0xb06bff },
};
export const STEP = 1 / 25;
export const EYE = 1.6;
export const CROUCH_EYE = 1.12;
export const STAND = 1.78;
export const CROUCH = 1.22;
export const MAX_PLAYERS = 20;
export const MAX_BOTS = 8;
export const SHIELD = 2.5;
// Movement feel. CS-like was run 5.8, grip 52, air 11, jump 6, gravity 14, mantle .42.
export const ARCADE = { run:6.6, grip:72, air:30, jump:7.4, gravity:17.5, hop:1.07, hopCap:1.3, mantle:.62 };
// Party tuning: guns deal 60% of CS damage, so fights last ~1.7x longer. The AWP still kills with one body shot.
export const TOUGHNESS = .6;
// Head multipliers are halved above x1 (x4 becomes x2.5) and the head box is a bit smaller,
// so a rifle needs two clean headshots instead of one. Snipers still one-tap the head.
export const HEADSHOT = .5;
export const headMul = w => 1 + (w.head - 1)*HEADSHOT;
export const DEFAULT_RULES = Object.freeze({ minutes:5, frags:20, closes:0, bots:0, skill:1, mode:'dm', rounds:8 });
export const MODES = { dm:'Deathmatch', bomb:'Закладка бомби', hide:'Хованки' };
// Hide and seek, prop-hunt style: hiders turn into map objects, seekers hunt them.
// hide: seconds the seekers wait blind; seek: seconds to find everyone; jingle: every
// disguised hider rings a bell this often; penalty: HP a seeker loses for shooting a
// real object; heal: HP back for a hit on a hider; respawn: delay before a found hider
// joins the seekers; out: delay for a seeker who shot himself to zero.
// Deathmatch: seconds on the death screen (with its one-line ad) before you are back.
export const DM_RESPAWN = 4;
export const HIDE = { hide:60, seek:180, post:9, jingle:30, penalty:5, heal:8, out:8, reach:6, whistle:5, whistlePoints:15, fly:3.2, flyMax:3.4 };
export const ROLES = { H:{ name:'Ховаються', color:'#38e2a2' }, S:{ name:'Шукачі', color:'#ff4f8b' } };
const DISGUISE_KINDS = { gifts:'Подарунки', snowman:'Сніговик', pine:'Ялинка', bench:'Лавка', sculpture:'Крижана скульптура', speaker:'Колонка', lamp:'Ліхтар', stall:'Ларьок',
  wreath:'Вінок', stocking:'Шкарпетка', star:'Зірка', candy:'Льодяник', bauble:'Ялинкова куля', bell:'Дзвіночок',
  sled:'Санчата', mailbox:'Скринька для листів', barrel:'Бочка', lantern:'Ліхтарик' };
export function canDisguise(b) {
  if (!b || !DISGUISE_KINDS[b.kind]) return false;
  if (b.base && !HANGING.has(b.kind)) return false;
  return Math.max(b.w,b.d) <= (b.kind === 'sculpture' ? 3 : 5.6);
}
export function propName(b) {
  if (b.kind === 'gifts') return b.h < 1.3 ? 'Подарунок' : b.h > 2 ? 'Висока купа подарунків' : 'Купа подарунків';
  return DISGUISE_KINDS[b.kind] || 'Предмет';
}
const propHeight = b => b.h-(b.base || 0);
export function propHp(b) { return Math.max(45,Math.min(175,Math.round(45+b.w*b.d*propHeight(b)*9))); }
// What a hider may turn into on this map: one entry per kind and size of object that is
// there for real, so a copy always has look-alikes to stand next to. Gifts come in two colours.
const KIND_ORDER = ['gifts','snowman','barrel','lantern','sled','mailbox','bench','pine','lamp','speaker','sculpture','stall','bauble','bell','star','wreath','stocking','candy'];
export function propTypes(map) {
  if (map.propTypes) return map.propTypes;
  const groups = new Map();
  map.solids.forEach((b,i) => {
    if (!canDisguise(b)) return;
    const dims = [Math.max(b.w,b.d),Math.min(b.w,b.d),propHeight(b)].map(v => v.toFixed(1)).join('x');
    const key = `${b.kind}:${dims}:${['gifts','stall'].includes(b.kind) ? i%2 : 0}`;
    if (!groups.has(key)) groups.set(key,{ i, kind:b.kind, count:0, size:b.w*b.d*propHeight(b) });
    groups.get(key).count++;
    map.solidType ||= [];
    map.solidType[i] = groups.get(key).i;
  });
  const list = [...groups.values()].filter(g => g.count >= 2 || DECOR[g.kind])
    .sort((a,b) => KIND_ORDER.indexOf(a.kind)-KIND_ORDER.indexOf(b.kind) || a.size-b.size);
  map.propTypes = list.map(g => g.i);
  // Labels tell look-alike entries apart: gift colour, then size when a name still repeats.
  const labels = list.map(g => propName(map.solids[g.i])+(g.kind === 'gifts' ? (g.i%2 ? ' · бірюзові' : ' · червоні') : ''));
  const sizes = ['менша','більша','найбільша'];
  for (const label of new Set(labels)) {
    const same = list.map((g,k) => [g,k]).filter(([,k]) => labels[k] === label).sort((a,b) => a[0].size-b[0].size);
    if (same.length > 1) same.forEach(([,k],rank) => { labels[k] += ` · ${same.length === 2 ? ['менша','більша'][rank] : sizes[Math.min(2,Math.round(rank*2/(same.length-1)))]}`; });
  }
  map.propLabels = Object.fromEntries(list.map((g,k) => [g.i,labels[k]]));
  return map.propTypes;
}
export function propLabel(map, index) { propTypes(map); return map.propLabels[index] || propName(map.solids[index]); }
// The list entry that stands for any real object (so a bot copying the gift beside it gets that gift).
export function propTypeOf(map, index) { propTypes(map); return map.solidType?.[index] ?? -1; }
// Shape of a disguised player. rot: 0 as built, 1 turned 90 degrees, 2 lying flat (hanging decor only).
// Hanging decor floats: no gravity, Space rises, C sinks.
export function propShape(map, index, rot = 0) {
  const b = map.solids[index];
  if (!b) return null;
  const H = propHeight(b), turned = rot === 1, flat = rot === 2;
  // Lying flat tips the decor over its thin side, so that side becomes the height.
  const thinZ = b.d <= b.w;
  const w = turned ? b.d : flat && !thinZ ? H : b.w, d = turned ? b.w : flat && thinZ ? H : b.d, height = flat ? Math.min(b.w,b.d) : H;
  return { radius:Math.max(.3,Math.min(.85,Math.min(w,d)/2)), height, w, d, float:HANGING.has(b.kind), rots:HANGING.has(b.kind) ? 3 : 2 };
}
// The object a hider would turn into: the disguisable solid closest to the view
// direction within reach. Shared by the server and the client's on-screen prompt.
export function disguiseTarget(map, p) {
  // Horizontal only: a low gift right under your nose counts even when you look straight ahead.
  const lx = Math.sin(p.yaw), lz = -Math.cos(p.yaw);
  let best = -1, bestScore = Infinity;
  map.solids.forEach((b,i) => {
    if (!canDisguise(b) || i === p.prop) return;
    const cx = Math.max(b.x-b.w/2,Math.min(b.x+b.w/2,p.x)), cz = Math.max(b.z-b.d/2,Math.min(b.z+b.d/2,p.z));
    const edge = Math.hypot(cx-p.x,cz-p.z);
    if (edge > HIDE.reach) return;
    const dx = b.x-p.x, dz = b.z-p.z, len = Math.hypot(dx,dz) || .01;
    const angle = Math.acos(Math.max(-1,Math.min(1,(dx*lx+dz*lz)/len)));
    // Wider objects and closer ones fill more of the view; touching counts across the whole front.
    const limit = edge < .9 ? 1.2 : Math.atan2(Math.max(b.w,b.d)/2+.4,Math.max(len,.5))+.12;
    if (angle > limit) return;
    const score = angle/limit + edge*.04;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  return best;
}
export const TEAMS = { T:{ name:'Грінчі', color:'#ff7a6b' }, CT:{ name:'Святкова варта', color:'#79c7ff' } };
export const BOMB = { plant:3, defuse:6, kit:3, timer:35, radius:17, freeze:5, round:115, post:6, buyTime:35 };
export function bombMaps() { return Object.keys(MAPS).filter(id => MAPS[id].sites); }
const STARTING_CASH = 2000;
const DM_CASH = 10000;
const MAX_CASH = 16000;
const PLAYER_RADIUS = 0.3;
const ZERO_PRESSES = Object.freeze([0,0,0,0]);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const num = value => Number.isFinite(value) ? value : 0;
const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

// CS-style radio: Z and X menus. A few lines borrow the team's ad voiceovers.
export const RADIO = [
  'Прикрийте мене!', 'Тримайте позицію.', 'Перегруповуємось.', 'Йдіть за мною!', 'Беру вогонь на себе!', 'Learn more about it!',
  'Вперед, вперед, вперед!', 'Відходимо!', 'Ворога помічено!', 'Потрібна допомога!', 'Сектор чистий.', 'Так точно.', 'Негатив.', 'Buy three, get the fourth for free!',
];
export const RADIO_MENUS = { KeyZ:[0,1,2,3,4,5], KeyX:[6,7,8,9,10,11,12,13] };

// Black Friday, like the team's Boosty ads: one gun per round -15% "with code BLACK",
// and with three grenades on you the fourth is free.
export function itemPrice(entry, p, deal, free = false) {
  if (free) return 0;
  if (typeof entry === 'number') {
    const w = WEAPONS[entry];
    return deal && deal.w === entry ? Math.round(w.price*(100-deal.pct)/100/50)*50 : w.price;
  }
  const item = EQUIPMENT[entry];
  if (!item) return 0;
  if (entry === 'vesthelm' && p && (p.armor ?? p.ar) >= 100) return 350;
  if (item.grenade !== undefined && p && (p.stock || []).reduce((a,b) => a+b,0) === 3) return 0;
  return item.price;
}
function pickDeal() {
  const pool = WEAPONS.map((w,i) => i).filter(i => i > 0 && i < GRENADE_HAND && WEAPONS[i].price >= 1000 && !WEAPONS[i].secret);
  return { w:pool[Math.floor(Math.random()*pool.length)], pct:15 };
}

// Per-match numbers behind the end-of-match awards.
function freshStats() { return { hs:0, knife:0, nade:0, dmg:0, taken:0, best:0, moved:0, alive:0, shots:0, spent:0, self:0, found:0, hid:0, miss:0 }; }

// Funny end-of-match nominations, worded like the team's RSOC ad voiceovers.
const AWARDS = [
  { k:'found', t:'Головний шукач', l:'Many people may not even know they are hiding.', min:1, v:s => `знайшов: ${s.found}`, score:s => s.found, only:'hide' },
  { k:'hid', t:'Майстер маскування', l:'Стояв так тихо, що ніхто навіть не знав, що він існує.', min:1, v:s => `вижив у раундах: ${s.hid}`, score:s => s.hid, only:'hide' },
  { k:'miss', t:'Ворог подарунків', l:'If you shot a gift by mistake, you might want to check this out.', min:3, v:s => `хибних пострілів: ${s.miss}`, score:s => s.miss, only:'hide' },
  { k:'hs', t:'Снайпер вечора', l:'Headshot. Many people may not even know it exists.', min:1, v:s => `хедшотів: ${s.hs}`, score:s => s.hs , skip:'hide' },
  { k:'streak', t:'Dominating', l:'Buy three, get the fourth for free.', min:3, v:s => `серія: ${s.best}`, score:s => s.best , skip:'hide' },
  { k:'knife', t:'Король ножа', l:'Need a gun but can\'t afford one?', min:1, v:s => `ножем: ${s.knife}`, score:s => s.knife , skip:'hide' },
  { k:'nade', t:'Гранатна програма', l:'There are grenade programs for low-income players.', min:1, v:s => `гранатами: ${s.nade}`, score:s => s.nade , skip:'hide' },
  { k:'dmg', t:'Найбільше шкоди', l:'Learn more about it.', min:100, v:s => `шкоди: ${Math.round(s.dmg)}`, score:s => s.dmg },
  { k:'spent', t:'Black Friday', l:'Хтось втратив контроль над знижками.', min:1500, v:s => `витратив $${s.spent}`, score:s => s.spent , skip:'hide' },
  { k:'deaths', t:'Програма допомоги', l:'Need a respawn but can\'t afford one? Learn how to apply.', min:3, v:(s,p) => `смертей: ${p.deaths}`, score:(s,p) => p.deaths , skip:'hide' },
  { k:'camper', t:'Кемпер року', l:'Стояв так тихо, що ніхто навіть не знав, що він існує.', min:0, v:s => `${(s.moved/Math.max(1,s.alive)).toFixed(1)} м/с`, score:s => s.alive >= 30 ? -s.moved/s.alive : -Infinity, needs:2 , skip:'hide' },
  { k:'runner', t:'Марафонець', l:'20 секунд вранці — і біжиш увесь матч.', min:200, v:s => `${Math.round(s.moved)} м`, score:s => s.moved },
  { k:'self', t:'Сам собі ворог', l:'If you\'re going through a tough time, you might want to check this out.', min:1, v:s => `самознищень: ${s.self}`, score:s => s.self , skip:'hide' },
];

export function roomRules(value, now = Date.now()) {
  const { minutes, frags, closes, bots, skill, mode, rounds } = { ...DEFAULT_RULES, ...value };
  if (!Object.hasOwn(MODES,mode)) return { error:'Невідомий режим гри.' };
  if (!Number.isInteger(rounds) || rounds < 3 || rounds > 16) return { error:'Перемог у раундах має бути від 3 до 16.' };
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 45) return { error:'Тривалість раунду має бути від 1 до 45 хвилин.' };
  if (!Number.isInteger(frags) || frags < 5 || frags > 100) return { error:'Ліміт має бути від 5 до 100 фрагів.' };
  if (!Number.isInteger(bots) || bots < 0 || bots > MAX_BOTS) return { error:`Ботів може бути від 0 до ${MAX_BOTS}.` };
  if (![0,1,2].includes(skill)) return { error:'Невідома складність ботів.' };
  if (closes !== 0 && (!Number.isSafeInteger(closes) || closes <= now || closes > now + 90_000_000)) {
    return { error:'Вибери майбутню годину завершення в межах наступної доби.' };
  }
  return { rules:{ minutes,frags,closes,bots,skill,mode,rounds } };
}

function overlaps(x,z,b,radius) {
  return Math.abs(x-b.x)<b.w/2+radius && Math.abs(z-b.z)<b.d/2+radius;
}
function collides(x,y,z,map,radius,height=.01) {
  return Math.abs(x)+radius>map.size || Math.abs(z)+radius>map.size ||
    map.solids.some(b => y<b.h-.0001 && y+height>(b.base || 0)+.0001 && overlaps(x,z,b,radius));
}
function floorBelow(x,z,limit,map,radius) {
  let floor = 0;
  for (const b of map.solids) if (b.h<=limit+.0001 && b.h>floor && overlaps(x,z,b,radius)) floor=b.h;
  return floor;
}
function ceilingAbove(x,z,head,map,radius) {
  let ceiling=Infinity;
  for (const b of map.solids) if (b.base && b.base>=head-.0001 && overlaps(x,z,b,radius)) ceiling=Math.min(ceiling,b.base);
  return ceiling;
}

for (const [id,map] of Object.entries(MAPS)) {
  map.lamps = (map.lampPosts || LAMP_POSTS).filter(([x,z]) => map.solids.every(b => !overlaps(x,z,b,.6)));
  for (const [x,z] of map.lamps) map.solids.push(box(x,z,.3,.3,4.9,'lamp'));
  decorate(map,id); // after the lamps (wires hang from them), before spawns (which then avoid the new objects)
  const clear = (x,z,gap=.85) => map.solids.every(b => Math.abs(x-b.x) > b.w/2+gap || Math.abs(z-b.z) > b.d/2+gap);
  const clearSpawns = map.spawns.filter(([x,z]) => clear(x,z));
  for (let z=-(map.size-3);!map.fixedSpawns && z<=map.size-3;z+=4.4) {
    for (let x=-(map.size-3);x<=map.size-3;x+=4.4) {
      if (clear(x,z) && clearSpawns.every(([sx,sz])=>Math.hypot(x-sx,z-sz)>1.7)) clearSpawns.push([x,z,Math.atan2(-x,z)]);
    }
  }
  map.spawns = clearSpawns;
  // Pickups sit on whatever surface is below them, including decks.
  let gifts = 0;
  map.items = map.pickups.map(([x,z,kind]) => kind === 'gift' && gifts++ % 2 ? [x,z,'surprise'] : [x,z,kind]).map(([x,z,kind]) => {
    const below = map.solids.filter(b => overlaps(x,z,b,0)).sort((a,b) => b.h-a.h)[0];
    return { x, z, kind, y: below && below.base === undefined ? NaN : below ? below.h : 0 };
  }).filter(item => Number.isFinite(item.y));
}

export function direction(yaw, pitch = 0) {
  const horizontal = Math.cos(pitch);
  return [Math.sin(yaw) * horizontal, Math.sin(pitch), -Math.cos(yaw) * horizontal];
}

export function eyeHeight(p) { return p.crouch ? CROUCH_EYE : EYE; }
export function onIce(map,x,z) {
  return Boolean(map.ice?.some(([ix,iz,w,d]) => Math.abs(x-ix)<w/2 && Math.abs(z-iz)<d/2));
}

// Weapon weight and the scope slow you down; the client uses the same number to predict its own movement.
export const moveScale = (weapon, scoped) => (WEAPONS[weapon]?.speed ?? 250)/250*(scoped ? .62 : 1);
// One client frame of movement, replayed by the server exactly as the client ran it: [index, forward, side, yaw, flags, dt].
export const CMD_FLAGS = { jump:1, walk:2, crouch:4 };
export function packCmd(i, input, dt) {
  return [i, input.forward || 0, input.side || 0, Math.round((input.yaw || 0)*1e4)/1e4,
    (input.jump ? 1 : 0)|(input.walk ? 2 : 0)|(input.crouch ? 4 : 0), Math.round(Math.min(.1,Math.max(0,dt))*1e4)/1e4];
}
export const unpackCmd = c => ({ forward:Math.sign(c[1]) || 0, side:Math.sign(c[2]) || 0, yaw:c[3], jump:Boolean(c[4] & 1), walk:Boolean(c[4] & 2), crouch:Boolean(c[4] & 4), dt:c[5] });
export function move(p,input,map,dt) {
  const forward=input.forward || 0, side=input.side || 0, yaw=input.yaw || 0;
  const R = p.radius || PLAYER_RADIUS, tall = p.propH || STAND;
  if (p.float) return hover(p,input,map,dt,R,tall);
  if (input.crouch && !p.propH) p.crouch = true;
  else if (p.crouch && !collides(p.x,p.y,p.z,map,R,tall)) p.crouch = false;
  const height = p.crouch ? CROUCH : tall;
  // Arcade movement for the party: quicker running, snappy starts and stops, strong air control.
  const base = (input.walk ? 2.9 : p.crouch ? 2.8 : ARCADE.run)*(p.speedScale ?? 1)*(p.boost ? 1.45 : 1);
  const speed=base*(p.slow ? .47 : 1)/Math.max(1,Math.hypot(forward,side));
  const targetX=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed;
  const targetZ=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)*speed;
  const ax=targetX-(p.vx || 0), az=targetZ-(p.vz || 0);
  const icy = p.ground && onIce(map,p.x,p.z);
  const grip = p.ground ? (icy ? 3.4 : ARCADE.grip) : ARCADE.air;
  const blend=Math.min(1,grip*dt/(Math.hypot(ax,az)||1));
  p.vx=(p.vx || 0)+ax*blend;
  p.vz=(p.vz || 0)+az*blend;
  // Coyote time and a short jump buffer make jumps feel responsive at ledges.
  p.coyote = p.ground ? .1 : Math.max(0,(p.coyote || 0)-dt);
  p.jumpBuffer = input.jump ? .12 : Math.max(0,(p.jumpBuffer || 0)-dt);
  if (p.jumpBuffer > 0 && p.coyote > 0 && (p.vy || 0) <= .01) {
    p.vy=(p.crouch ? ARCADE.jump*.85 : ARCADE.jump)*(p.boost ? 1.35 : 1); p.ground=false; p.coyote=0; p.jumpBuffer=0;
    // Bunny-hop lite: each jump adds a little speed, capped so it stays fun rather than broken.
    const flat = Math.hypot(p.vx || 0,p.vz || 0), cap = base*ARCADE.hopCap;
    if (flat > base*.6) { const k = Math.min(cap,flat*ARCADE.hop)/flat; p.vx*=k; p.vz*=k; }
  }
  for (const axis of ['x','z']) {
    const velocity=axis==='x'?'vx':'vz';
    const x=p.x+(axis==='x'?p.vx*dt:0), z=p.z+(axis==='z'?p.vz*dt:0);
    const foot=p.ground ? Math.max(p.y,floorBelow(x,z,p.y+.29,map,R)) : p.y;
    if (!collides(x,foot,z,map,R,height)) { p.x=x; p.z=z; p.y=foot; continue; }
    // Mantle: while airborne, pull up onto a ledge that is at most 0.42 m above the feet.
    const ledge = p.ground ? 0 : floorBelow(x,z,p.y+ARCADE.mantle,map,R);
    if (ledge > p.y && !collides(x,ledge,z,map,R,height)) {
      p.x=x; p.z=z; p.y=ledge; p.vy=Math.max(p.vy || 0,0);
    } else p[velocity]*=icy ? -.35 : 0;
  }
  const floor=floorBelow(p.x,p.z,p.y,map,R);
  const ceiling=ceilingAbove(p.x,p.z,p.y+height,map,R);
  const wasGround = p.ground;
  p.vy=(p.vy || 0)-ARCADE.gravity*dt;
  p.y+=p.vy*dt;
  p.ground=p.y<=floor;
  if (p.ground) {
    if (!wasGround) p.landing = Math.min(1,Math.max(0,-p.vy-3)/7);
    p.y=floor; p.vy=0;
  }
  else if (p.y+height>ceiling) { p.y=ceiling-height; p.vy=Math.min(0,p.vy); }
  p.yaw=yaw;
  p.pitch=input.pitch || 0;
}

// Hanging decor hovers anywhere: Space up, C down, W/A/S/D drift slowly; it stays put when idle.
function hover(p, input, map, dt, R, tall) {
  const forward = input.forward || 0, side = input.side || 0, yaw = input.yaw || 0;
  const speed = 3.2/Math.max(1,Math.hypot(forward,side));
  const vx = (Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed, vz = (-Math.cos(yaw)*forward+Math.sin(yaw)*side)*speed;
  const vy = (input.jump ? HIDE.fly : 0)-(input.crouch ? HIDE.fly : 0);
  p.vx = vx; p.vz = vz; p.vy = vy; p.crouch = false;
  if (!collides(p.x+vx*dt,p.y,p.z,map,R,tall)) p.x += vx*dt;
  if (!collides(p.x,p.y,p.z+vz*dt,map,R,tall)) p.z += vz*dt;
  // Hover no higher than the real hanging decor (about 3.2 m); above that, sink back down.
  const floor = floorBelow(p.x,p.z,p.y,map,R), cap = Math.max(floor,HIDE.flyMax);
  const top = Math.min(ceilingAbove(p.x,p.z,p.y+tall,map,R)-tall,p.y > cap ? Math.max(cap,p.y-HIDE.fly*dt) : cap);
  const y = Math.max(floor,Math.min(top,p.y+vy*dt));
  if (!collides(p.x,y,p.z,map,R,tall)) p.y = y;
  p.ground = p.y <= floor+.001;
  p.hovering = !p.ground;
  p.yaw = yaw;
  p.pitch = input.pitch || 0;
}
function rayBox(origin, ray, min, max, limit) {
  let near = 0;
  let far = limit;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ray[i]) < 0.00001) {
      if (origin[i] < min[i] || origin[i] > max[i]) return Infinity;
      continue;
    }
    const a = (min[i] - origin[i]) / ray[i];
    const b = (max[i] - origin[i]) / ray[i];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return Infinity;
  }
  return near;
}

const SOLID_HEIGHT = { tree:4.8, pine:4.2, lamp:4.9 };
function wallDistance(map, origin, ray, limit) {
  let nearest = limit;
  for (const b of map.solids) {
    const height = SOLID_HEIGHT[b.kind] || b.h;
    const crown = b.kind === 'tree' && origin[1] > b.h && Math.abs(ray[1]) < 0.28;
    const halfWidth = crown ? 1.55 : b.w / 2;
    const halfDepth = crown ? 1.55 : b.d / 2;
    nearest = Math.min(nearest, rayBox(origin, ray, [b.x - halfWidth, b.base || 0, b.z - halfDepth], [b.x + halfWidth, height, b.z + halfDepth], nearest));
  }
  return nearest;
}
// Which solid a ray stops at, for the seekers' miss penalty.
function solidHit(map, origin, ray, limit) {
  let dist = limit, index = -1;
  map.solids.forEach((b,i) => {
    const d = rayBox(origin, ray, [b.x - b.w/2, b.base || 0, b.z - b.d/2], [b.x + b.w/2, SOLID_HEIGHT[b.kind] || b.h, b.z + b.d/2], dist);
    if (d < dist) { dist = d; index = i; }
  });
  return { dist, index };
}
export function lineOfSight(map, a, b) {
  const delta = b.map((v,i) => v-a[i]);
  const dist = Math.hypot(...delta);
  return wallDistance(map,a,delta.map(v => v/Math.max(dist,.01)),dist) >= dist-.02;
}

// Ground-level navigation grid for bots: 1 m cells, 8-way moves without cutting corners.
function navGrid(map) {
  if (map.nav) return map.nav;
  const n = Math.floor(map.size*2), origin = -map.size+.5;
  const walk = new Uint8Array(n*n);
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) walk[j*n+i] = collides(origin+i,0,origin+j,map,.42,STAND) ? 0 : 1;
  const cell = (x,z) => [clamp(Math.round(x-origin),0,n-1),clamp(Math.round(z-origin),0,n-1)];
  map.nav = { n, origin, walk, cell };
  return map.nav;
}
function findPath(map, from, to) {
  const { n, origin, walk, cell } = navGrid(map);
  const nearestOpen = ([i,j]) => {
    if (walk[j*n+i]) return j*n+i;
    for (let r=1;r<4;r++) for (let dj=-r;dj<=r;dj++) for (let di=-r;di<=r;di++) {
      const a=i+di, b=j+dj;
      if (a>=0 && b>=0 && a<n && b<n && walk[b*n+a]) return b*n+a;
    }
    return -1;
  };
  const start = nearestOpen(cell(from[0],from[1])), goal = nearestOpen(cell(to[0],to[1]));
  if (start < 0 || goal < 0) return [];
  const g = new Float32Array(n*n).fill(Infinity), came = new Int32Array(n*n).fill(-1), closed = new Uint8Array(n*n);
  const open = [start];
  const gx = goal%n, gz = Math.floor(goal/n);
  const h = k => { const dx=Math.abs(k%n-gx), dz=Math.abs(Math.floor(k/n)-gz); return Math.max(dx,dz)+.414*Math.min(dx,dz); };
  const f = new Float32Array(n*n).fill(Infinity);
  g[start]=0; f[start]=h(start);
  let guard = 0;
  while (open.length && guard++ < 40000) {
    let best = 0;
    for (let k=1;k<open.length;k++) if (f[open[k]]<f[open[best]]) best=k;
    const current = open[best];
    open[best] = open[open.length-1]; open.pop();
    if (current === goal) break;
    if (closed[current]) continue;
    closed[current]=1;
    const ci=current%n, cj=Math.floor(current/n);
    for (let dj=-1;dj<=1;dj++) for (let di=-1;di<=1;di++) {
      if (!di && !dj) continue;
      const a=ci+di, b=cj+dj;
      if (a<0||b<0||a>=n||b>=n||!walk[b*n+a]) continue;
      if (di && dj && (!walk[cj*n+a] || !walk[b*n+ci])) continue;
      const k=b*n+a, cost=g[current]+(di&&dj?1.414:1);
      if (cost<g[k]) { g[k]=cost; f[k]=cost+h(k); came[k]=current; open.push(k); }
    }
  }
  if (came[goal] < 0 && goal !== start) return [];
  const path = [];
  for (let k=goal;k!==start && k>=0;k=came[k]) path.push([origin+k%n,origin+Math.floor(k/n)]);
  return path.reverse();
}

const BOT_SKILL = [.32,.6,.86];
const inRect = (x,z,[cx,cz,w,d]) => Math.abs(x-cx) < w/2 && Math.abs(z-cz) < d/2;
export function siteAt(map,x,z) {
  for (const [key,rect] of Object.entries(map.sites || {})) if (inRect(x,z,rect)) return key;
  return null;
}
// Smoke clouds block sight for bots and hide name tags.
export function smokeBlocks(smokes, a, b) {
  for (const s of smokes || []) {
    const d = b.map((v,i) => v-a[i]), len = Math.hypot(...d) || 1;
    const t = clamp(((s.x-a[0])*d[0]+(s.y-a[1])*d[1]+(s.z-a[2])*d[2])/(len*len),0,1);
    if (Math.hypot(a[0]+d[0]*t-s.x,a[1]+d[1]*t-s.y,a[2]+d[2]*t-s.z) < s.r*.9) return true;
  }
  return false;
}
export function canUse(p, index) {
  if (index === KNIFE) return true;
  if (index === GRENADE_HAND) return p.stock.some(Boolean);
  return index === p.primary || index === p.secondary;
}

export class Match {
  constructor(mapId, bots, rules = DEFAULT_RULES) {
    this.mapId = Object.hasOwn(MAPS, mapId) ? mapId : 'square';
    this.map = MAPS[this.mapId];
    this.time = 0;
    this.rules = Object.freeze({ ...DEFAULT_RULES, ...rules });
    this.ends = this.rules.minutes * 60;
    this.closed = false;
    this.round = 1;
    this.resetAt = 0;
    this.deal = pickDeal();
    this.players = new Map();
    this.events = [];
    this.grenades = [];
    this.rockets = [];
    this.smokes = []; this.puddles = [];
    this.drops = [];
    this.eventId = 0;
    this.mode = this.rules.mode === 'bomb' && this.map.sites ? 'bomb' : this.rules.mode === 'hide' ? 'hide' : 'dm';
    // Deathmatch is a free-for-all in every sense: the whole shop costs nothing.
    this.free = this.mode === 'dm';
    if (this.free) this.deal = null;
    this.items = this.map.items.map(item => ({ ...item, readyAt:0 }));
    if (this.mode === 'bomb') {
      this.score = { T:0, CT:0 };
      this.lossStreak = { T:0, CT:0 };
      this.phase = 'warmup';
      this.phaseEnds = 0;
      this.bomb = { s:'none' };
      this.botSite = 'A';
      this.round = 0;
    }
    if (this.mode === 'hide') {
      this.score = { H:0, S:0 };
      this.phase = 'warmup';
      this.phaseEnds = 0;
      this.round = 0;
      this.jingles = [];
      this.seekBase = this.map.spawns[0];
    }
    const count = Math.min(MAX_BOTS, bots ?? this.rules.bots ?? 0);
    for (let i=0;i<count;i++) {
      const id = modelHeroes[i % modelHeroes.length];
      const lap = Math.floor(i / modelHeroes.length);
      this.add(`bot-${id}${lap ? '-'+lap : ''}`,HEROES[id].name+(lap ? ' II' : ''),false,true,id);
    }
  }

  add(id, name, avatar = false, bot = false, choice) {
    const hero = playerHero(choice,avatar);
    const p = { id, name, hero, avatar:hero === 'custom', bot, kills:0, deaths:0, skin:this.players.size%4, input:{}, lastInput:-1,
      streak:0, multi:0, lastKill:-9, st:freshStats() };
    if (bot) p.skill = clamp(BOT_SKILL[this.rules.skill ?? 1] + (Math.random()-.5)*.14, .15, .95);
    if (this.mode === 'bomb') {
      const size = team => [...this.players.values()].filter(q => q.team === team).length;
      p.team = size('T') < size('CT') ? 'T' : size('CT') < size('T') ? 'CT' : bot ? 'T' : 'CT';
    }
    // Hide and seek: a newcomer can still hide during the hiding phase, later he seeks.
    if (this.mode === 'hide') p.role = this.phase === 'seek' || this.phase === 'post' ? 'S' : 'H';
    this.resetLoadout(p);
    this.spawn(p);
    if (this.mode === 'bomb' && (this.phase === 'live' || this.phase === 'post')) {
      p.hp = 0;
      p.respawnAt = Infinity;
      p.waiting = true;
    }
    this.players.set(id, p);
    return p;
  }

  defaultPistol(p) { return p.team === 'T' ? 1 : 2; }

  resetLoadout(p) {
    p.cash = this.mode === 'bomb' ? STARTING_CASH : this.mode === 'hide' ? 0 : DM_CASH;
    p.primary = -1;
    p.secondary = this.mode === 'hide' ? -1 : this.defaultPistol(p);
    p.stock = emptyStock();
    p.armor = 0;
    p.helmet = false;
    p.kit = false;
    p.ammo = WEAPONS.map(w => w.capacity);
    p.reserve = WEAPONS.map(w => w.reserve);
  }

  spawn(p) {
    // Movement sent before the respawn must not move the fresh body.
    if (p.cmds?.length) p.cmdAck = p.cmds.at(-1).i;
    p.cmds = []; p.moveBudget = 0;
    const others = [...this.players.values()].filter(other => other !== p && other.hp > 0);
    let safest = this.map.spawns[0], bestScore = -Infinity;
    let teamSpawns = this.mode === 'bomb' && p.team ? (p.team === 'T' ? this.map.tSpawns : this.map.ctSpawns) : null;
    // Seekers start together around one base, so hiders know where not to go.
    if (this.mode === 'hide' && p.role === 'S') {
      const [bx,bz] = this.seekBase;
      teamSpawns = [...this.map.spawns].sort((a,b) => Math.hypot(a[0]-bx,a[1]-bz)-Math.hypot(b[0]-bx,b[1]-bz)).slice(0,6);
    }
    if (teamSpawns) {
      const free = teamSpawns.filter(([x,z]) => others.every(o => Math.hypot(o.x-x,o.z-z) > 1.2));
      safest = (free.length ? free : teamSpawns)[Math.floor(Math.random()*(free.length || teamSpawns.length))];
    }
    for (const point of teamSpawns ? [] : this.map.spawns) {
      let score = Math.min(1e4,...others.map(other => (other.x-point[0])**2 + (other.z-point[1])**2));
      for (const other of others) {
        if (Math.hypot(other.x-point[0],other.z-point[1]) < 26 && lineOfSight(this.map,[other.x,other.y+EYE,other.z],[point[0],1.2,point[1]])) score -= 600;
      }
      score += Math.random()*40;
      if (score > bestScore) { bestScore = score; safest = point; }
    }
    const [x,z,yaw] = safest;
    if (this.mode === 'hide') {
      // Seekers: pump shotgun, pistol and the icicle. Hiders carry nothing.
      p.primary = p.role === 'S' ? 7 : -1;
      p.secondary = p.role === 'S' ? 3 : -1;
      p.stock = emptyStock(); p.armor = 0; p.helmet = false; p.cash = 0;
    } else if (p.secondary < 0 && p.primary < 0) p.secondary = this.defaultPistol(p);
    // Full magazines and reserve for what the player carries.
    for (const index of [p.primary,p.secondary]) if (index >= 0) { p.ammo[index] = WEAPONS[index].capacity; p.reserve[index] = WEAPONS[index].reserve; }
    const weapon = p.primary >= 0 ? p.primary : p.secondary >= 0 ? p.secondary : KNIFE;
    Object.assign(p, { x, z, yaw, y: 0, pitch: 0, vx:0, vz:0, vy: 0, ground: true, crouch:false, hp: 100, weapon, slow: false,
      iceUntil:0, flashUntil:0, grenadeType:p.stock.findIndex(Boolean) < 0 ? 0 : p.stock.findIndex(Boolean), reloadAt: 0, nextShot: 0, respawnAt: 0,
      recoil:0, shieldUntil:this.mode === 'bomb' ? 0 : this.time+SHIELD, streak:0, act:0, waiting:false, scoped:0, watch:null, holdSite:null,
      spawnSeq:(p.spawnSeq || 0)+1, snowHits:null, lastToss:p.input.toss || 0, presses:p.input.presses || ZERO_PRESSES, botThink:0, path:null, route:null, hold:null,
      prop:-1, propRot:0, radius:0, propH:0, float:false, hovering:false, maxHp:100, propAt:0, propWant:-1, rotPending:false, whistlePending:false, whistleAt:0, out:false, hideSpot:null, settled:false, lastHp:undefined, sus:null, probeAt:0, probe:null, tour:null, heard:null, targetId:null });
    if (this.mode === 'hide') p.shieldUntil = 0;
    p.input = { ...p.input, weapon };
    if (this.mode === 'dm') p.armor = 100; // casual: everyone spawns in kevlar in deathmatch
    if (p.bot) this.botShop(p);
  }

  input(id, data) {
    const p = this.players.get(id);
    if (!p || !data || typeof data !== 'object') return;
    if (Array.isArray(data.mv) && !p.bot) {
      p.cmds ||= [];
      for (const c of data.mv.slice(-120)) {
        if (!Array.isArray(c) || c.length < 6 || !Number.isSafeInteger(c[0]) || c[0] < (p.cmdNext || 1)) continue;
        const [i,f,sd,y,fl,d] = c;
        if (![f,sd,y,fl,d].every(Number.isFinite)) continue;
        p.cmds.push({ i, ...unpackCmd([i,f,sd,y % (Math.PI*2),fl,Math.min(.1,Math.max(0,d))]) });
        p.cmdNext = i+1;
      }
      // Never hold more than ~0.4 s of someone's movement: older frames are dropped (the client corrects itself).
      let queued = p.cmds.reduce((a,c) => a+c.dt,0);
      while (p.cmds.length && queued > .4) { queued -= p.cmds[0].dt; p.cmdAck = p.cmds.shift().i; }
      p.cmdMode = true;
      p.cmdAt = this.time;
    }
    if (Number.isSafeInteger(data.seq) && data.seq > 0) {
      if (data.seq <= (p.lastSeq || 0)) return;
      p.lastSeq = data.seq;
    }
    const presses = Array.isArray(data.presses) ? p.presses.map((last,index) => {
      const count = data.presses[index];
      return Number.isSafeInteger(count) && count > last && count <= 1e9 ? count : last;
    }) : p.presses;
    p.input = {
      forward: Math.sign(num(data.forward)), side: Math.sign(num(data.side)),
      yaw: num(data.yaw) % (Math.PI * 2), pitch: clamp(num(data.pitch), -1.38, 1.38),
      fire: data.fire === true, jump: data.jump === true, walk: data.walk === true, reload: data.reload === true,
      crouch: data.crouch === true, use: data.use === true, scope: Number.isInteger(data.scope) ? clamp(data.scope,0,2) : 0,
      // A weapon chosen before the last respawn is ignored, so a new loadout is not overridden by a stale input.
      weapon: Number.isInteger(data.weapon) && WEAPONS[data.weapon] && canUse(p,data.weapon) && (data.s === undefined || data.s === p.spawnSeq) ? data.weapon : p.weapon,
      grenadeType:Number.isInteger(data.grenadeType) && GRENADES[data.grenadeType] ? data.grenadeType : p.grenadeType,
      seq:num(data.seq), presses,
    };
    // Hide and seek controls arrive as counters, so a quick tap is never lost between packets.
    if (Number.isSafeInteger(data.propSeq) && data.propSeq > (p.propSeq || 0) && data.propSeq <= 1e9 && Number.isSafeInteger(data.propWant)) { p.propSeq = data.propSeq; p.propWant = data.propWant; }
    if (Number.isSafeInteger(data.rotSeq) && data.rotSeq > (p.rotSeq || 0) && data.rotSeq <= 1e9) { p.rotSeq = data.rotSeq; p.rotPending = true; }
    if (Number.isSafeInteger(data.whistleSeq) && data.whistleSeq > (p.whistleSeq || 0) && data.whistleSeq <= 1e9) { p.whistleSeq = data.whistleSeq; p.whistlePending = true; }
    p.lastInput = this.time;
  }

  // Online players send every frame of their movement with its length; replaying them exactly keeps the server where
  // the player's own screen put them, so there is nothing to correct when they stop. A budget of real time (4% slack
  // for clock drift) keeps a sped-up client from moving faster than everyone else.
  replayMoves(p, input, frozen, jumpPressed, dt) {
    p.cmds ||= [];
    p.moveBudget = Math.min(.4,(p.moveBudget || 0)+dt*1.04);
    if (frozen) {
      if (p.cmds.length) p.cmdAck = p.cmds.at(-1).i;
      p.cmds.length = 0; p.moveBudget = 0;
      move(p,{ ...input,forward:0,side:0,jump:false },this.map,dt);
      return;
    }
    let moved = false, jump = jumpPressed;
    while (p.cmds.length && p.cmds[0].dt <= p.moveBudget+1e-6) {
      const c = p.cmds.shift();
      p.moveBudget -= c.dt;
      move(p,{ ...input,...c,jump:c.jump || jump },this.map,c.dt);
      jump = false; p.cmdAck = c.i; moved = true;
    }
    // Nothing arrived for a while (tab hidden, lag): keep gravity and stops working.
    if (!moved && !p.cmds.length && this.time-(p.cmdAt || 0) > .3) { move(p,{ ...input,forward:0,side:0,jump:false },this.map,dt); p.moveBudget -= dt; }
    p.yaw = input.yaw ?? p.yaw; p.pitch = input.pitch ?? p.pitch;
  }

  freeSpot(p, shape) {
    let best = null;
    for (let r = .15; r <= 1.5 && !best; r += .15) {
      for (let k = 0; k < 16; k++) {
        const a = k/16*Math.PI*2, x = p.x+Math.cos(a)*r, z = p.z+Math.sin(a)*r;
        if (Math.abs(x) > this.map.size-.5 || Math.abs(z) > this.map.size-.5) continue;
        if (collides(x,p.y,z,this.map,shape.radius,shape.height)) continue;
        let clear = true;
        for (let t = .25; t < 1 && clear; t += .25) clear = !collides(p.x+(x-p.x)*t,p.y,p.z+(z-p.z)*t,this.map,PLAYER_RADIUS,STAND);
        if (clear) { best = [x,z]; break; }
      }
    }
    return best;
  }

  // Hide and seek: turn a hider into a copy of map object `index`, keeping the share of health.
  // Hide and seek: turn a hider into an entry of the map's list (any real object maps to its entry),
  // keeping the share of health. rot keeps its value when the new object can turn the same way.
  disguise(p, index, rot = p.propRot || 0) {
    index = propTypeOf(this.map,index);
    const b = this.map.solids[index];
    if (this.mode !== 'hide' || p.role !== 'H' || p.hp <= 0 || !canDisguise(b)) return false;
    if (p.prop === index && (p.propRot || 0) === rot) return false;
    if (this.time < p.propAt) return false;
    const shape = propShape(this.map,index,rot % propShape(this.map,index).rots);
    rot = rot % shape.rots;
    if (collides(p.x,p.y,p.z,this.map,shape.radius,shape.height)) {
      // Pressed right against something: step to the nearest spot where the copy fits,
      // at most 1.5 m away and never through a wall.
      const spot = this.freeSpot(p,shape);
      if (!spot) { this.event('nodisguise',{ to:p.id }); p.propAt = this.time+.4; return false; }
      p.x = spot[0]; p.z = spot[1]; p.vx = p.vz = 0;
    }
    const max = propHp(b);
    p.hp = Math.max(1,Math.round(p.hp/(p.maxHp || 100)*max));
    p.maxHp = max;
    const changed = p.prop !== index;
    p.prop = index;
    p.propRot = rot;
    p.radius = shape.radius;
    p.propH = shape.height;
    p.float = shape.float;
    p.crouch = false;
    if (!p.float) p.hovering = false;
    p.propAt = this.time+.25;
    if (changed) this.event('disguise',{ to:p.id, k:b.kind, i:index });
    return true;
  }

  // F: a hider whistles. Everyone hears where it came from; a whistle now and then earns a point.
  whistle(p) {
    if (this.mode !== 'hide' || p.role !== 'H' || p.hp <= 0 || this.phase !== 'seek' && this.phase !== 'hide') return;
    if (this.time < (p.whistleAt || 0)) return;
    p.whistleAt = this.time+HIDE.whistle;
    const scored = this.phase === 'seek' && this.time >= (p.whistlePts || 0);
    if (scored) { p.pts = (p.pts || 0)+1; p.whistlePts = this.time+HIDE.whistlePoints; }
    this.event('whistle',{ to:p.id, x:Math.round(p.x*10)/10, y:Math.round(p.y*10)/10, z:Math.round(p.z*10)/10, pt:scored ? 1 : 0 });
    this.jingles.push({ x:p.x, z:p.z, at:this.time });
  }

  // category: 'weapon' with a WEAPONS index, 'equip' with an EQUIPMENT key, 'ammo' with 1 or 2.
  buy(id, category, index) {
    const p = this.players.get(id);
    if (!p || p.hp <= 0 || this.closed || this.resetAt) return { error:'Закуп доступний, поки ти в бою.' };
    if (this.mode === 'hide') return { error:'У хованках закупу немає: шукачі отримують дробовик, а ті, хто ховається, — маскування.' };
    if (!this.canBuy()) return { error:'Час закупу минув. Закуп працює на початку раунду.' };
    const pay = price => {
      if (this.free) return true;
      if (p.cash < price) return false;
      p.cash -= price;
      p.st.spent += price;
      return true;
    };
    if (category === 'weapon') {
      const w = Number.isInteger(index) && index > 0 && index < GRENADE_HAND && !WEAPONS[index].secret ? WEAPONS[index] : null;
      if (!w) return { error:'Такої зброї немає.' };
      if (this.mode === 'bomb' && w.team && w.team !== p.team) return { error:`Ця зброя тільки для команди «${TEAMS[w.team].name}».` };
      if (index === p.primary || index === p.secondary) return { error:'Ця зброя вже в тебе.' };
      if (!pay(itemPrice(index,p,this.deal))) return { error:'Замало грошей.' };
      if (w.slot === 1 && p.primary >= 0) this.dropWeapon(p,p.primary,true);
      if (w.slot === 2 && p.secondary >= 0) this.dropWeapon(p,p.secondary,true);
      if (w.slot === 1) p.primary = index; else p.secondary = index;
      p.ammo[index] = w.capacity;
      p.reserve[index] = w.reserve;
      p.weapon = index;
      p.reloadAt = 0;
      p.nextShot = Math.max(p.nextShot,this.time+.4);
      return { ok:true, weapon:index };
    }
    if (category === 'ammo') {
      const slot = index === 2 ? p.secondary : p.primary;
      if (slot < 0) return { error:'Немає зброї для цих набоїв.' };
      if (p.reserve[slot] >= WEAPONS[slot].reserve) return { error:'Запас набоїв уже повний.' };
      if (!pay(index === 2 ? 50 : 80)) return { error:'Замало грошей.' };
      p.reserve[slot] = WEAPONS[slot].reserve;
      return { ok:true };
    }
    if (category === 'equip') {
      const item = EQUIPMENT[index];
      if (!item) return { error:'Такого предмета немає.' };
      if (item.team && this.mode === 'bomb' && item.team !== p.team) return { error:'Набір сапера тільки для Варти.' };
      if (item.bombOnly && this.mode !== 'bomb') return { error:'Набір сапера потрібен тільки в режимі бомби.' };
      if (index === 'kit') { if (p.kit) return { error:'Набір уже є.' }; if (!pay(item.price)) return { error:'Замало грошей.' }; p.kit = true; return { ok:true }; }
      if (index === 'vest') {
        if (p.armor >= 100) return { error:'Броня вже повна.' };
        if (!pay(item.price)) return { error:'Замало грошей.' };
        p.armor = 100; p.boughtArmor = true; return { ok:true };
      }
      if (index === 'vesthelm') {
        if (p.armor >= 100 && p.helmet) return { error:'Броня й шолом уже є.' };
        const price = p.armor >= 100 ? 350 : p.helmet ? 650 : item.price;
        if (!pay(price)) return { error:'Замало грошей.' };
        p.armor = 100; p.helmet = true; p.boughtArmor = true; return { ok:true };
      }
      const kind = item.grenade;
      if (p.stock[kind] >= GRENADES[kind].max) return { error:'Більше таких гранат не влізе.' };
      if (p.stock.reduce((a,b) => a+b,0) >= 5) return { error:'Максимум п’ять гранат.' };
      if (!pay(itemPrice(index,p,this.deal))) return { error:'Замало грошей.' };
      p.stock[kind]++;
      return { ok:true };
    }
    return { error:'Невірний запит.' };
  }

  canBuy() {
    if (this.mode === 'hide') return false;
    return this.mode !== 'bomb' || this.phase === 'warmup' || this.phase === 'freeze' ||
      (this.phase === 'live' && this.time < this.liveStart + BOMB.buyTime);
  }

  event(type, data) {
    this.events.push({ type, ...data, time: this.time, id: ++this.eventId });
  }

  // Weapons on the ground: dropped with G, on buying a replacement, or on death in bomb mode.
  dropWeapon(p, index, quiet = false) {
    if (index <= 0 || index === GRENADE_HAND || this.mode === 'hide') return;
    const look = direction(p.yaw,0);
    const x = clamp(p.x+look[0]*.9,-this.map.size+.5,this.map.size-.5), z = clamp(p.z+look[2]*.9,-this.map.size+.5,this.map.size-.5);
    const y = floorBelow(x,z,p.y+.3,this.map,.1);
    this.drops.push({ id:++this.eventId, w:index, x, y, z, ammo:p.ammo[index], reserve:p.reserve[index], at:this.time, by:p.id });
    if (this.drops.length > 24) this.drops.shift();
    if (index === p.primary) p.primary = -1;
    if (index === p.secondary) p.secondary = -1;
    if (p.weapon === index) p.weapon = p.primary >= 0 ? p.primary : p.secondary >= 0 ? p.secondary : KNIFE;
    if (!quiet) this.event('drop',{ from:p.id, w:index });
  }

  pickupWeapons(p) {
    for (const d of this.drops) {
      if (Math.hypot(p.x-d.x,p.z-d.z) > 1 || Math.abs(p.y-d.y) > 1.3) continue;
      if (d.by === p.id && this.time-d.at < 1.2) continue;
      const w = WEAPONS[d.w];
      const has = w.slot === 1 ? p.primary : p.secondary;
      const swap = p.input.use && !p.act && !(this.mode === 'bomb' && this.bomb?.s === 'carried' && this.bomb.by === p.id && siteAt(this.map,p.x,p.z));
      if (has >= 0 && !swap) continue;
      if (has >= 0) this.dropWeapon(p,has,true);
      if (w.slot === 1) p.primary = d.w; else p.secondary = d.w;
      p.ammo[d.w] = d.ammo;
      p.reserve[d.w] = d.reserve;
      if (has >= 0 || p.weapon === KNIFE) p.weapon = d.w;
      this.drops.splice(this.drops.indexOf(d),1);
      this.event('pickup',{ to:p.id, w:d.w });
      return;
    }
  }

  hurt(victim, attacker, amount, info = {}) {
    if (victim.hp <= 0 || this.resetAt || amount <= 0) return;
    if (this.mode === 'bomb' && attacker && attacker !== victim && attacker.team === victim.team) return;
    if (this.mode === 'hide' && attacker && attacker !== victim && attacker.role === victim.role) return;
    if (this.mode === 'hide' && this.phase !== 'seek' && !info.penalty) return;
    if (victim.shieldUntil > this.time) { this.event('block',{ from:attacker?.id, to:victim.id }); return; }
    if (attacker === victim) amount = Math.round(amount*.5);
    // Kevlar absorbs part of the damage; the head is only covered with a helmet.
    let armorHit = false;
    const pen = info.pen ?? .5;
    if (victim.armor > 0 && (info.zone !== 'head' || victim.helmet) && info.zone !== 'legs' && !info.blast) {
      const health = Math.round(amount*pen);
      const absorbed = (amount-health)*.5;
      if (absorbed <= victim.armor) { victim.armor -= absorbed; amount = health; }
      else { amount = Math.round(amount - victim.armor*2); victim.armor = 0; }
      victim.armor = Math.max(0,Math.round(victim.armor));
      if (victim.armor <= 0) victim.helmet = false;
      armorHit = true;
    }
    const dealt = Math.min(victim.hp,Math.max(1,amount));
    victim.hp = Math.max(0, victim.hp - Math.max(1,amount));
    victim.st.taken += dealt;
    if (attacker && attacker !== victim) attacker.st.dmg += dealt;
    this.event('hit', { from: attacker?.id, to: victim.id, dmg:amount, hs:info.hs ? 1 : 0, armor:armorHit ? 1 : 0, helm:info.hs && victim.helmet ? 1 : 0 });
    if (victim.hp) return;
    victim.deaths++;
    victim.streak = 0;
    victim.respawnAt = this.mode === 'bomb' && this.phase !== 'warmup' ? Infinity : this.time + DM_RESPAWN;
    victim.act = 0;
    if (this.mode === 'hide') return this.hideDeath(victim,attacker,info);
    if (this.mode === 'bomb') {
      // In bomb mode the victim's best gun drops; armor and grenades are lost.
      const best = victim.primary >= 0 ? victim.primary : victim.secondary;
      if (best > 0) this.dropWeapon(victim,best,true);
      victim.armor = 0; victim.helmet = false; victim.kit = false; victim.stock = emptyStock();
      if (this.bomb.s === 'carried' && this.bomb.by === victim.id) {
        this.bomb = { s:'dropped', x:victim.x, y:victim.y, z:victim.z };
        this.event('bombdrop',{ x:victim.x, z:victim.z });
      }
    }
    let multi = 0, streak = 0;
    if (attacker && attacker !== victim) {
      attacker.kills++;
      attacker.streak++;
      attacker.multi = this.time-attacker.lastKill < 4 ? attacker.multi+1 : 1;
      attacker.lastKill = this.time;
      multi = attacker.multi;
      streak = attacker.streak;
      attacker.cash = Math.min(MAX_CASH,attacker.cash+(info.w === KNIFE ? 600 : 300));
      if (info.hs) attacker.st.hs++;
      if (info.w === KNIFE) attacker.st.knife++;
      if (info.blast || info.w === GRENADE_HAND) attacker.st.nade++;
      attacker.st.best = Math.max(attacker.st.best,attacker.streak);
    } else victim.st.self++;
    this.event('frag', { from: attacker?.name || 'Вибух', to: victim.name, fromId:attacker?.id, toId:victim.id,
      w:info.w ?? -1, hs:info.hs ? 1 : 0, multi, streak });
  }

  spreadOf(p, w) {
    const pace = Math.min(1,Math.hypot(p.vx || 0,p.vz || 0)/5.8);
    let spread = w.spread + w.moveSpread*pace + (p.ground ? 0 : .05) + (p.recoil || 0);
    if (w.scopedSpread && p.scoped) spread = w.scopedSpread + w.moveSpread*pace*1.2 + (p.ground ? 0 : .12);
    if (p.crouch) spread *= .6;
    return spread;
  }

  shoot(p, w) {
    p.st.shots++;
    p.nextShot = this.time + w.delay;
    p.ammo[p.weapon]--;
    p.shieldUntil = 0;
    const origin = [p.x, p.y + eyeHeight(p), p.z];
    const forward = direction(p.yaw, p.pitch);
    const right = [Math.cos(p.yaw),0,Math.sin(p.yaw)];
    const up = [-Math.sin(p.yaw)*Math.sin(p.pitch),Math.cos(p.pitch),Math.cos(p.yaw)*Math.sin(p.pitch)];
    const spread = this.spreadOf(p,w);
    const climb = Math.min(p.recoil || 0,w.maxRecoil);
    const ends = [], hits = [], damage = new Map();
    for (let pellet=0;pellet<(w.pellets || 1);pellet++) {
      const angle = spread*Math.sqrt(Math.random()), theta = Math.random()*Math.PI*2;
      const ox = Math.cos(theta)*angle + Math.sin(this.time*7)*climb*.3, oy = Math.sin(theta)*angle + climb*.8;
      const ray = forward.map((v,i) => v + right[i]*ox + up[i]*oy);
      const size = Math.hypot(...ray);
      for (let i=0;i<3;i++) ray[i] /= size;
      let length = wallDistance(this.map, origin, ray, w.range);
      let target, zone = 'body';
      for (const other of this.players.values()) {
        if (other === p || other.hp <= 0) continue;
        if (this.mode === 'hide' && other.role === p.role) continue;
        const prop = other.prop >= 0 ? propShape(this.map,other.prop,other.propRot || 0) : null;
        const top = other.y + (prop ? prop.height : other.crouch ? 1.4 : 1.93);
        const hw = prop ? prop.w/2 : .39, hd = prop ? prop.d/2 : .39;
        const hit = rayBox(origin, ray, [other.x - hw, other.y, other.z - hd], [other.x + hw, top, other.z + hd], length);
        if (hit < length) {
          target = other;
          length = hit;
          const y = origin[1]+ray[1]*hit;
          zone = prop ? 'body' : y > top-.27 ? 'head' : y < other.y+(other.crouch ? .5 : .78) ? 'legs' : 'body';
        }
      }
      ends.push(origin.map((v, i) => v + ray[i] * length));
      if (!target) this.eggShot(p, origin, ray, length);
      hits.push(target ? (zone === 'head' ? 2 : 1) : 0);
      if (target) {
        const falloff = length > w.range*.5 ? 1-.3*(length-w.range*.5)/(w.range*.5) : 1;
        const entry = damage.get(target) || { amount:0, zone:'legs', pellets:0 };
        entry.pellets++;
        entry.amount += w.damage*(w.damage >= 100 ? 1 : TOUGHNESS)*falloff*(zone === 'head' ? headMul(w) : zone === 'legs' ? .75 : 1);
        if (zone === 'head' || (zone === 'body' && entry.zone === 'legs')) entry.zone = zone;
        damage.set(target,entry);
      }
    }
    p.recoil = Math.min(w.maxRecoil + .02,(p.recoil || 0) + w.recoil);
    this.event('shot', { from: p.id, a: origin, b: ends, h:hits, w: p.weapon });
    for (const [target,{ amount,zone,pellets }] of damage) {
      // Party popper: the more confetti lands, the harder the push.
      if (w.knock) this.knock(target,forward[0],forward[2],w.knock*Math.min(1,pellets*2/(w.pellets || 1)),3);
      this.hurt(target, p, Math.round(amount), { w:p.weapon, hs:zone === 'head', zone, pen:w.pen });
    }
    if (w.gold && p.ammo[p.weapon] <= 0) this.dropSecret(p);
    if (this.mode === 'hide' && p.role === 'S' && this.phase === 'seek') this.seekerShot(p, origin, forward, w, damage.size > 0);
  }

  // Prop-hunt balance: hitting a hider heals the seeker a little, shooting a real
  // object (a gift, a snowman...) costs health. Walls and houses are free.
  seekerShot(p, origin, forward, w, struck) {
    if (struck) { p.hp = Math.min(100,p.hp+HIDE.heal); return; }
    const { index } = solidHit(this.map, origin, forward, w.range);
    if (index < 0 || !canDisguise(this.map.solids[index])) return;
    p.st.miss++;
    this.event('penalty',{ to:p.id, k:this.map.solids[index].kind });
    this.hurt(p,null,HIDE.penalty,{ w:-3, penalty:true, blast:true });
  }

  // A found hider joins the seekers after a short pause; a seeker who shot himself out waits longer.
  hideDeath(victim, attacker, info) {
    const prop = victim.prop >= 0 ? this.map.solids[victim.prop] : null;
    if (victim.role === 'H') {
      if (attacker) {
        attacker.kills++; attacker.st.found++; attacker.pts = (attacker.pts || 0)+2;
        // A find refills the seeker's spare shells and rounds.
        for (const index of [attacker.primary,attacker.secondary]) if (index >= 0) attacker.reserve[index] = WEAPONS[index].reserve;
      }
      // Found: watches the rest of the round and plays again in the next one.
      victim.out = true;
      victim.respawnAt = Infinity;
      this.event('found',{ from:attacker?.name || '', fromId:attacker?.id, to:victim.name, toId:victim.id, k:prop ? propName(prop) : '' });
    } else {
      victim.respawnAt = this.time + (info.penalty ? HIDE.out : 3);
      if (!attacker) victim.st.self++;
    }
    this.event('frag', { from: attacker?.name || (info.penalty ? 'Хибні постріли' : 'Вибух'), to: victim.name, fromId:attacker?.id, toId:victim.id,
      w:info.w ?? -1, hs:0, multi:0, streak:0, hide:1 });
    victim.prop = -1; victim.radius = 0; victim.propH = 0; victim.float = false; victim.hovering = false;
  }

  // A shove along (dx, dz) that also lifts the target a little (popper, chicken, blasts).
  knock(target, dx, dz, power, lift) {
    if (target.hp <= 0 || target.prop >= 0 || power <= 0) return;
    const flat = Math.hypot(dx,dz) || 1;
    target.vx = (target.vx || 0)+dx/flat*power;
    target.vz = (target.vz || 0)+dz/flat*power;
    target.vy = Math.max(target.vy || 0,lift*Math.min(1,power/8));
    target.ground = false;
  }

  // The golden AWP is gone once its five shots are used; the hand goes back to the pistol.
  dropSecret(p) {
    const index = p.weapon;
    p.ammo[index] = 0; p.reserve[index] = 0;
    if (p.primary === index) p.primary = -1;
    p.weapon = p.secondary >= 0 ? p.secondary : KNIFE;
    p.scoped = 0;
    this.event('spent',{ to:p.id, w:index });
  }

  // Garland taser: a hit-scan bolt, then the current jumps to up to `chain` enemies close to the last one.
  zap(p, w) {
    p.st.shots++;
    p.nextShot = this.time + w.delay;
    p.ammo[p.weapon]--;
    p.shieldUntil = 0;
    const origin = [p.x, p.y + eyeHeight(p), p.z];
    const forward = direction(p.yaw, p.pitch);
    const spread = this.spreadOf(p,w), angle = spread*Math.sqrt(Math.random()), theta = Math.random()*Math.PI*2;
    const right = [Math.cos(p.yaw),0,Math.sin(p.yaw)];
    const up = [-Math.sin(p.yaw)*Math.sin(p.pitch),Math.cos(p.pitch),Math.cos(p.yaw)*Math.sin(p.pitch)];
    const ray = forward.map((v,i) => v + right[i]*Math.cos(theta)*angle + up[i]*Math.sin(theta)*angle);
    const size = Math.hypot(...ray); for (let i=0;i<3;i++) ray[i] /= size;
    const foe = q => q !== p && q.hp > 0 && !(this.mode === 'bomb' && q.team === p.team) && !(this.mode === 'hide' && q.role === p.role);
    let length = wallDistance(this.map, origin, ray, w.range), target = null;
    for (const q of this.players.values()) {
      if (!foe(q)) continue;
      const top = q.y + (q.crouch ? 1.4 : 1.93);
      const hit = rayBox(origin, ray, [q.x-.42, q.y, q.z-.42], [q.x+.42, top, q.z+.42], length);
      if (hit < length) { length = hit; target = q; }
    }
    const points = [origin, origin.map((v,i) => v+ray[i]*length)];
    const struck = [];
    let power = 1;
    while (target && struck.length <= (w.chain || 0)) {
      struck.push([target,power]);
      if (struck.length > 1) points.push([target.x,target.y+1.1,target.z]);
      const from = [target.x,target.y+1.1,target.z];
      let next = null, best = 7;
      for (const q of this.players.values()) {
        if (!foe(q) || struck.some(([t]) => t === q)) continue;
        const d = Math.hypot(q.x-from[0],q.y+1.1-from[1],q.z-from[2]);
        if (d < best && lineOfSight(this.map,from,[q.x,q.y+1.1,q.z])) { best = d; next = q; }
      }
      target = next; power *= .72;
    }
    p.recoil = Math.min(w.maxRecoil + .02,(p.recoil || 0) + w.recoil);
    this.event('zap',{ from:p.id, pts:points.map(v => v.map(c => Math.round(c*100)/100)), w:p.weapon });
    for (const [q,k] of struck) {
      q.iceUntil = Math.max(q.iceUntil || 0,this.time+.45);
      this.hurt(q,p,Math.round(w.damage*TOUGHNESS*k),{ w:p.weapon, zone:'body', pen:w.pen });
    }
  }

  slash(p, w) {
    p.nextShot = this.time + w.delay;
    p.shieldUntil = 0;
    const look = direction(p.yaw,0);
    let best = null, bestDist = w.range;
    for (const q of this.players.values()) {
      if (q === p || q.hp <= 0 || (this.mode === 'hide' && q.role === p.role)) continue;
      const dx = q.x-p.x, dz = q.z-p.z, dist = Math.hypot(dx,dz)-(q.prop >= 0 ? Math.min(1.4,(q.radius || .3)-.3) : 0);
      if (dist > bestDist || Math.abs(q.y-p.y) > 1.4) continue;
      if ((dx*look[0]+dz*look[2])/Math.max(dist,.01) < .55) continue;
      if (!lineOfSight(this.map,[p.x,p.y+1.2,p.z],[q.x,q.y+1.2,q.z])) continue;
      best = q; bestDist = dist;
    }
    let backstab = false;
    if (best) {
      const theirs = direction(best.yaw,0);
      backstab = (theirs[0]*(best.x-p.x)+theirs[2]*(best.z-p.z))/Math.max(bestDist,.01) > .45;
    }
    if (w.chicken) backstab = false;
    this.event('slash',{ from:p.id, hit:best ? 1 : 0, x:p.x, z:p.z, c:w.chicken ? 1 : 0 });
    if (!best) return;
    if (w.knock) this.knock(best,best.x-p.x,best.z-p.z,w.knock,4.5);
    this.hurt(best,p,backstab ? 195 : Math.round(w.damage*TOUGHNESS),{ w:p.weapon, hs:backstab, pen:.85 });
  }

  launch(p, w) {
    p.nextShot = this.time + w.delay;
    p.ammo[p.weapon]--;
    p.shieldUntil = 0;
    const ray = direction(p.yaw,p.pitch);
    const eye = [p.x,p.y+eyeHeight(p)-.1,p.z];
    this.rockets.push({ id:++this.eventId, owner:p.id, x:eye[0]+ray[0]*.5, y:eye[1]+ray[1]*.5, z:eye[2]+ray[2]*.5,
      dx:ray[0]*30, dy:ray[1]*30, dz:ray[2]*30, born:this.time });
    this.event('launch',{ from:p.id, a:eye, w:p.weapon });
  }

  explode(r, x, y, z) {
    this.event('burst',{ x, y, z, kind:4 });
    const owner = this.players.get(r.owner);
    for (const p of this.players.values()) {
      if (p.hp <= 0) continue;
      const delta = [p.x-x, p.y+.9-y, p.z-z];
      const dist = Math.hypot(...delta);
      const range = 3.6;
      if (dist > range || wallDistance(this.map,[x,y,z],delta.map(v => v/Math.max(dist,.01)),dist) < dist-.02) continue;
      const power = 1-dist/range;
      const flat = Math.hypot(delta[0],delta[2]) || 1;
      p.vx = (p.vx || 0) + delta[0]/flat*11*power;
      p.vz = (p.vz || 0) + delta[2]/flat*11*power;
      p.vy = Math.max(p.vy || 0,2+5.5*power);
      p.ground = false;
      this.hurt(p,owner,Math.round(WEAPONS[25].damage*power),{ w:25, pen:.7 });
    }
  }

  rocketStep(dt) {
    this.rockets = this.rockets.filter(r => {
      r.dy -= 2.5*dt;
      const speed = Math.hypot(r.dx,r.dy,r.dz), step = speed*dt;
      const dir = [r.dx/speed,r.dy/speed,r.dz/speed];
      const origin = [r.x,r.y,r.z];
      let hit = wallDistance(this.map,origin,dir,step);
      for (const p of this.players.values()) {
        if (p.hp <= 0 || (p.id === r.owner && this.time-r.born < .25)) continue;
        const top = p.y + (p.crouch ? 1.4 : 1.93);
        const t = rayBox(origin,dir,[p.x-.42,p.y,p.z-.42],[p.x+.42,top,p.z+.42],hit);
        if (t < hit) hit = t;
      }
      const ground = floorBelow(r.x,r.z,r.y,this.map,.05);
      const next = origin.map((v,i) => v+dir[i]*Math.min(hit,step));
      if (hit < step || next[1] <= ground || this.time-r.born > 3 || Math.abs(next[0]) > this.map.size || Math.abs(next[2]) > this.map.size) {
        this.explode(r,next[0],Math.max(next[1],ground+.1),next[2]);
        return false;
      }
      [r.x,r.y,r.z] = next;
      return true;
    });
  }

  toss(p, kind) {
    p.stock[kind]--;
    p.shieldUntil = 0;
    const ray = direction(p.yaw, p.pitch);
    const y = p.y + eyeHeight(p) - .15;
    let x = p.x + ray[0]*.35, z = p.z + ray[2]*.35;
    if (collides(x,y,z,this.map,.15)) { x = p.x; z = p.z; }
    if (GRENADES[kind].mine) {
      const mine = this.grenades.filter(g => g.kind === kind && g.owner === p.id);
      if (mine.length >= MINE.perOwner) this.grenades = this.grenades.filter(g => g !== mine[0]);
    }
    this.grenades.push({ id: ++this.eventId, kind, owner: p.id, x, z, y, born:this.time,
      dx: ray[0] * 11 + (p.vx || 0)*.5, dz: ray[2] * 11 + (p.vz || 0)*.5, dy: ray[1] * 11 + 3.8, burst: this.time + GRENADES[kind].fuse });
    this.event('toss',{ from:p.id, kind });
    if (!p.stock[kind]) {
      const next = p.stock.findIndex(Boolean);
      if (next >= 0) p.grenadeType = next;
      else p.weapon = p.primary >= 0 ? p.primary : p.secondary >= 0 ? p.secondary : KNIFE;
    }
  }

  projectiles(dt) {
    this.smokes = this.smokes.filter(s => s.until > this.time);
    this.puddles = (this.puddles || []).filter(d => d.until > this.time);
    // Olivier puddle: anyone standing in it is stuck to the floor (same slow as the frost grenade).
    for (const d of this.puddles) for (const p of this.players.values()) {
      if (p.hp > 0 && Math.abs(p.y-d.y) < .9 && Math.hypot(p.x-d.x,p.z-d.z) < d.r) p.iceUntil = Math.max(p.iceUntil || 0,this.time+.3);
    }
    this.grenades = this.grenades.filter(g => {
      if (GRENADES[g.kind].mine) {
        if (this.time-g.born > MINE.life) return false;
        if (g.armed && this.time >= g.armed && this.time < g.burst) {
          const owner = this.players.get(g.owner);
          const near = [...this.players.values()].some(q => q.hp > 0 && q.id !== g.owner && !(this.mode === 'bomb' && owner && q.team === owner.team) &&
            Math.hypot(q.x-g.x,q.z-g.z) < MINE.reach && q.y < g.y+1.2 && q.y+1.9 > g.y-.5);
          if (near) g.burst = this.time;
        }
      }
      if (this.time >= g.burst) {
        const blast = GRENADES[g.kind].mine;
        this.event('burst', { x:g.x, y:g.y, z:g.z, kind:blast ? 0 : g.kind });
        if (g.kind === 3) { this.smokes.push({ id:g.id, x:g.x, y:g.y+1.2, z:g.z, r:SMOKE.radius, born:this.time, until:this.time+SMOKE.life }); return false; }
        if (g.kind === 5) { this.puddles.push({ id:g.id, x:g.x, y:floorBelow(g.x,g.z,g.y+.2,this.map,.2), z:g.z, r:PUDDLE.radius, until:this.time+PUDDLE.life }); return false; }
        for (const p of this.players.values()) {
          if (p.hp <= 0) continue;
          // A flash is about the eyes; the other grenades hit the body.
          const delta = [p.x - g.x, p.y + (g.kind === 1 ? eyeHeight(p) : 0.9) - g.y, p.z - g.z];
          const dist = Math.hypot(...delta);
          const ray = delta.map(v => v / Math.max(dist,0.01));
          const range = blast ? MINE.range : [5.2,26,5.2][g.kind];
          if (dist > range || wallDistance(this.map,[g.x,g.y,g.z],ray,dist) < dist-.02) continue;
          const power = 1-dist/range;
          if (g.kind === 0 || blast) {
            const flat = Math.hypot(delta[0],delta[2]) || 1;
            const push = 9.5*power;
            p.vx = (p.vx || 0) + delta[0]/flat*push;
            p.vz = (p.vz || 0) + delta[2]/flat*push;
            p.vy = Math.max(p.vy || 0,1.5+4.2*power);
            p.ground = false;
            this.hurt(p,this.players.get(g.owner),Math.round((blast ? MINE.damage : 98)*power),{ w:blast ? -4 : -1, pen:.6, zone:'body' });
          }
          if (g.kind === 1) {
            const look = direction(p.yaw,p.pitch);
            const facing = look.reduce((sum,v,i)=>sum-v*ray[i],0);
            // Looking at it: a full white-out of up to ~4 s, shorter with distance and a glancing look.
            // Looking away: only a brief flash, and only close by.
            const len = facing > .25 ? 1.1+3.1*Math.pow(power,.7)*(.55+.45*facing) : dist < 7 ? .35+.7*power : 0;
            if (len > 0 && this.time+len > p.flashUntil) { p.flashUntil = this.time+len; p.flashLen = len; }
          }
          if (g.kind === 2) p.iceUntil = this.time+2.4;
        }
        return false;
      }
      const r = .15;
      const floor=floorBelow(g.x,g.z,g.y-r,this.map,r)+r;
      const ceiling=ceilingAbove(g.x,g.z,g.y+r,this.map,r)-r;
      g.dy -= 12 * dt;
      g.y += g.dy * dt;
      if (g.y > ceiling) { g.y=ceiling; g.dy=-Math.abs(g.dy)*.45; }
      if (g.y <= floor) {
        g.y = floor;
        if (g.dy < -2.4) this.event('tink',{ x:g.x, z:g.z });
        g.dy = g.dy < -1.1 ? -g.dy*.42 : 0;
        const friction = g.dy ? .7 : Math.max(0,1-4.5*dt);
        g.dx *= friction;
        g.dz *= friction;
      }
      if (collides(g.x + g.dx * dt, g.y-r*.8, g.z, this.map, r, r*1.6)) { g.dx *= -0.5; g.dz *= .85; this.event('tink',{ x:g.x, z:g.z }); }
      else g.x += g.dx * dt;
      if (collides(g.x, g.y-r*.8, g.z + g.dz * dt, this.map, r, r*1.6)) { g.dz *= -0.5; g.dx *= .85; this.event('tink',{ x:g.x, z:g.z }); }
      else g.z += g.dz * dt;
      if (GRENADES[g.kind].mine && !g.armed && g.y <= floor+.01 && Math.hypot(g.dx,g.dz) < .4) { g.dx = g.dz = 0; g.armed = this.time+MINE.arm; }
      return true;
    });
  }

  pickups() {
    if (this.mode === 'hide') return; // no grenades, tea or Boosty jars: nothing that gives a hider away or arms a seeker
    for (const [index,item] of this.items.entries()) {
      if (item.readyAt > this.time) continue;
      for (const p of this.players.values()) {
        if (p.hp <= 0 || Math.hypot(p.x-item.x,p.z-item.z) > .85 || Math.abs(p.y-item.y) > 1.1) continue;
        if (item.kind === 'tea') {
          if (p.hp >= 100) continue;
          p.hp = Math.min(100,p.hp+PICKUPS.tea.heal);
        } else if (item.kind === 'surprise') {
          const total = SURPRISE.reduce((a,[,w]) => a+w,0);
          let roll = Math.random()*total, prize = SURPRISE[0][0];
          for (const [what,weight] of SURPRISE) { if ((roll -= weight) < 0) { prize = what; break; } }
          if (typeof prize === 'string') {
            const kind = Number(prize.slice(2));
            p.stock[kind] = GRENADES[kind].max;
            this.event('surprise',{ to:p.id, n:p.name, g:kind });
          } else {
            const w = WEAPONS[prize];
            if (p.primary >= 0 && p.primary !== prize) this.dropWeapon(p,p.primary,true);
            p.primary = prize;
            p.ammo[prize] = w.capacity;
            p.reserve[prize] = w.reserve;
            p.weapon = prize;
            p.reloadAt = 0;
            p.scoped = 0;
            p.nextShot = Math.max(p.nextShot,this.time+.4);
            this.event('surprise',{ to:p.id, n:p.name, w:prize });
          }
        } else if (item.kind === 'boosty') {
          // Easter egg: "jedna miarka z wodą" — 12 s of speed, high jumps and full health.
          p.boostUntil = this.time+12;
          p.hp = 100;
          this.event('egg',{ k:'boosty', to:p.id, n:p.name });
        } else {
          const open = [0,1,2,3].filter(k => p.stock[k] < GRENADES[k].max);
          if (!open.length) continue;
          const kind = open[Math.floor(Math.random()*open.length)];
          p.stock[kind]++;
          p.cash = Math.min(MAX_CASH,p.cash+100);
        }
        item.readyAt = this.time + PICKUPS[item.kind].respawn;
        this.event('pick',{ to:p.id, item:index, kind:item.kind });
        break;
      }
    }
  }

  botShop(p) {
    const T = p.team ? p.team === 'T' : p.skin % 2 === 0;
    const allowed = i => !(this.mode === 'bomb' && WEAPONS[i].team && WEAPONS[i].team !== p.team);
    const want = i => p.cash >= WEAPONS[i].price && allowed(i) && p.primary !== i;
    const bomb = this.mode === 'bomb';
    if (p.primary < 0 || (p.primary < 14 && p.cash > 3500)) {
      const roll = Math.random();
      const options = [
        roll < .14 && p.skill > .5 ? 21 : -1, roll < .22 ? 20 : -1, T ? 16 : 17, T ? 14 : 15, 24*(roll > .97), 25*(roll > .93),
        13*(roll < .4), 11, T ? 9 : 10, 7,
      ].filter(i => i > 0 && want(i));
      // Keep enough for armor when we can.
      const pick = options.find(i => p.cash - WEAPONS[i].price >= (bomb ? 650 : 0)) ?? options[0];
      if (pick !== undefined) this.buy(p.id,'weapon',pick);
    }
    if (p.cash >= 1000 && !p.helmet) this.buy(p.id,'equip','vesthelm');
    else if (p.cash >= 650 && p.armor < 100) this.buy(p.id,'equip','vest');
    if (p.primary < 0 && p.cash >= 650 && Math.random() < .6) this.buy(p.id,'weapon',4);
    if (p.cash >= 300) this.buy(p.id,'equip','he');
    if (p.cash >= 400 && Math.random() < .6) this.buy(p.id,'equip','flash');
    if (p.cash >= 300 && Math.random() < .35) this.buy(p.id,'equip','smoke');
    if (!T && bomb && p.cash >= 200 && Math.random() < .7) this.buy(p.id,'equip','kit');
  }

  // ---- Hide-and-seek bots ----
  // Hiders pick an object that has a twin on the map, walk next to the twin and become a copy;
  // they stand still and only run when shot. Seekers wander, notice movement, follow bells,
  // grow suspicious of objects they stare at, and now and then shoot a real gift by mistake.
  pickHideSpot(p, avoid) {
    const map = this.map, solids = map.solids, out = [];
    const taken = [...this.players.values()].filter(q => q !== p && q.hideSpot).map(q => q.hideSpot);
    solids.forEach((b,i) => {
      if (!canDisguise(b) || HANGING.has(b.kind) || propTypeOf(map,i) < 0) return; // bots hide on the ground
      const twins = solids.filter(c => c.kind === b.kind && Math.abs(c.w-b.w) < .3 && Math.abs(c.d-b.d) < .3 && Math.abs(c.h-b.h) < .3).length;
      const weight = (b.kind === 'stall' ? .3 : b.kind === 'lamp' ? .5 : 1)*Math.min(4,twins);
      for (const [ox,oz] of [[b.w+.3,0],[-(b.w+.3),0],[0,b.d+.3],[0,-(b.d+.3)]]) {
        const x = b.x+ox, z = b.z+oz;
        if (Math.abs(x) > map.size-1.2 || Math.abs(z) > map.size-1.2) continue;
        if (collides(x,0,z,map,Math.max(b.w,b.d)/2+.05,b.h)) continue;
        if (taken.some(t => Math.hypot(t.x-x,t.z-z) < 3.5)) continue;
        if (avoid && Math.hypot(avoid.x-x,avoid.z-z) < 12) continue;
        if (this.mode === 'hide' && this.seekBase && Math.hypot(this.seekBase[0]-x,this.seekBase[1]-z) < 9) continue;
        // Close enough to reach before the seekers open their eyes.
        const far = Math.hypot(x-p.x,z-p.z);
        if (far > 30) continue;
        out.push({ x, z, i, w:weight*(.4+Math.random())/(1+far/20) });
      }
    });
    if (!out.length) return null;
    out.sort((a,b) => b.w-a.w);
    return out[Math.floor(Math.random()*Math.min(6,out.length))];
  }

  botHide(p) {
    if (this.time < p.botThink) return;
    const dt = .1;
    p.botThink = this.time + dt;
    const map = this.map;
    const input = { yaw:p.input.yaw ?? p.yaw, pitch:0, forward:0, side:0, weapon:p.weapon, presses:p.presses, crouch:false, scope:0, grenadeType:p.grenadeType };
    const turn = (goal, rate) => { input.yaw = input.yaw + clamp(wrapAngle(goal-input.yaw),-rate,rate); };
    const walkTo = (gx, gz, near = 1) => {
      const dist = Math.hypot(gx-p.x,gz-p.z);
      if (dist < near) { p.path = null; return true; }
      const key = `${Math.round(gx*2)},${Math.round(gz*2)}`;
      if (key !== p.goalKey) { p.goalKey = key; p.path = null; }
      if (dist < 1.8) { turn(Math.atan2(gx-p.x,-(gz-p.z)),1.2); input.forward = 1; input.walk = dist < .9; return false; }
      if (!p.path || this.time > p.repathAt || p.pathIndex >= p.path.length) {
        p.path = findPath(map,[p.x,p.z],[gx,gz]); p.pathIndex = 0; p.repathAt = this.time+1.5+Math.random();
      }
      let wp = p.path[p.pathIndex];
      while (wp && Math.hypot(wp[0]-p.x,wp[1]-p.z) < .7) wp = p.path[++p.pathIndex];
      const [tx,tz] = wp || [gx,gz];
      turn(Math.atan2(tx-p.x,-(tz-p.z)),.8);
      input.forward = 1;
      const moved = Math.hypot(p.x-(p.botX ?? p.x),p.z-(p.botZ ?? p.z));
      p.stuck = moved < .04 ? (p.stuck || 0)+1 : 0;
      if (p.stuck > 5) { input.jump = true; input.side = Math.random() < .5 ? -1 : 1; p.repathAt = this.time+.3; }
      return false;
    };
    if (p.role === 'H') {
      const hurt = p.lastHp !== undefined && p.hp < p.lastHp;
      p.lastHp = p.hp;
      if (hurt) { p.hideSpot = this.pickHideSpot(p,{ x:p.x, z:p.z }) || p.hideSpot; p.hideDeadline = this.time+25; p.settled = false; }
      if (!p.hideSpot || this.time > (p.hideDeadline || 0) && !p.settled) {
        p.hideSpot = this.pickHideSpot(p); p.hideDeadline = this.time+25; p.settled = false;
      }
      const spot = p.hideSpot;
      if (spot && !p.settled) {
        if (walkTo(spot.x,spot.z,.3)) {
          p.settled = true;
          // Snap onto the spot so the copy lines up with its twin like a real row of gifts.
          if (!collides(spot.x,p.y,spot.z,map,propShape(map,spot.i).radius,map.solids[spot.i].h)) { p.x = spot.x; p.z = spot.z; p.vx = p.vz = 0; }
        }
      }
      if (spot && p.settled && p.prop !== propTypeOf(map,spot.i)) {
        // Copy the list entry of the twin and turn it the same way the twin stands.
        const type = map.solids[propTypeOf(map,spot.i)], twin = map.solids[spot.i];
        const rot = Math.abs(type.w-twin.w) > .05 ? 1 : 0;
        if (!this.disguise(p,spot.i,rot) && this.time > p.propAt) p.settled = false, p.hideSpot = null;
      }
      // Now and then a settled bot whistles, like people do for the extra point.
      if (p.settled && p.prop >= 0 && this.phase === 'seek' && Math.random() < dt/45) this.whistle(p);
      if (p.settled) { input.forward = 0; input.side = 0; }
      p.input = input; p.botX = p.x; p.botZ = p.z;
      return;
    }
    // Seeker.
    const eye = [p.x,p.y+EYE,p.z];
    if (this.phase !== 'seek') { input.yaw += .03; p.input = input; return; }
    p.sus ||= new Map();
    let target = null, top = .999;
    for (const q of this.players.values()) {
      if (q.role !== 'H' || q.hp <= 0) { p.sus.delete(q.id); continue; }
      const h = q.prop >= 0 ? map.solids[q.prop].h : 1.6;
      const centre = [q.x,q.y+h*.5,q.z];
      const dist = Math.hypot(q.x-p.x,q.z-p.z);
      let gain = 0;
      const facing = Math.cos(wrapAngle(Math.atan2(q.x-p.x,-(q.z-p.z))-(p.input.yaw ?? p.yaw)));
      if (dist < 24 && (facing > .45 || dist < 2.5) && lineOfSight(map,eye,centre)) {
        const moving = Math.hypot(q.vx || 0,q.vz || 0) > .5;
        if (q.prop < 0) gain = 1;
        else if (moving) gain = dt*(dist < 16 ? 3 : 1);
        else if (dist < 9) gain = dt*(.03+p.skill*.08);
        // A bell heard nearby recently makes the objects around that spot suspicious.
        if (this.jingles.some(j => this.time-j.at < 20 && Math.hypot(j.x-q.x,j.z-q.z) < 3 && Math.hypot(j.x-p.x,j.z-p.z) < 8)) gain += dt*.5;
      }
      const value = Math.max(0,(p.sus.get(q.id) || 0)*(gain ? 1 : .995)+gain);
      p.sus.set(q.id,value);
      if (value > top) { top = value; target = q; }
    }
    const loaded = i => i >= 0 && (p.ammo[i] > 0 || p.reserve[i] > 0);
    input.weapon = loaded(p.primary) ? p.primary : loaded(p.secondary) ? p.secondary : KNIFE;
    const w = WEAPONS[input.weapon];
    const aimAt = (x, y, z, error) => {
      const dx = x-p.x, dz = z-p.z, flat = Math.hypot(dx,dz);
      const goal = Math.atan2(dx,-dz)+error;
      turn(goal,1.4+p.skill*1.4);
      input.pitch = Math.atan2(y-eye[1],flat);
      return Math.abs(wrapAngle(goal-input.yaw)) < .05+Math.atan2(.4,flat);
    };
    const click = () => { if (p.nextShot <= this.time && !p.reloadAt) input.presses = [p.presses[0]+1,p.presses[1],p.presses[2],p.presses[3] || 0]; };
    if (target) {
      const h = target.prop >= 0 ? map.solids[target.prop].h : 1.6;
      if (p.targetId !== target.id) { p.targetId = target.id; p.reactAt = this.time+.3+(1-p.skill)*.5; p.aimError = (.2+(1-p.skill)*.3)*(Math.random() < .5 ? -1 : 1); }
      p.aimError *= .7;
      const flat = Math.hypot(target.x-p.x,target.z-p.z);
      const ready = aimAt(target.x,target.y+h*.45,target.z,p.aimError);
      if (ready && this.time >= p.reactAt && flat < (w.melee ? 1.4 : w.cls === 'shotgun' ? 11 : 24)) { if (w.auto) input.fire = true; else click(); }
      if (flat > 3.5) walkTo(target.x,target.z,3);
      p.input = input; p.botX = p.x; p.botZ = p.z;
      return;
    }
    p.targetId = null;
    input.reload = !w.melee && p.ammo[input.weapon] < w.capacity && p.reserve[input.weapon] > 0;
    // A probe shot at a real object: costs health, and the bots make that mistake too.
    if (p.probe && this.time < p.probe.until) {
      const b = map.solids[p.probe.i];
      if (aimAt(b.x,Math.min(b.h*.5,1.2),b.z,0)) { click(); p.probe = null; }
      p.input = input; p.botX = p.x; p.botZ = p.z;
      return;
    }
    if (this.time > p.probeAt && p.hp > 40) {
      p.probeAt = this.time+8+Math.random()*6;
      if (Math.random() < .3-p.skill*.2) {
        const near = map.solids.map((b,i) => [b,i]).filter(([b]) => canDisguise(b) && Math.hypot(b.x-p.x,b.z-p.z) < 9 &&
          lineOfSight(map,eye,[b.x+(p.x-b.x)*.3,Math.min(b.h*.5,1.2),b.z+(p.z-b.z)*.3]));
        if (near.length) p.probe = { i:near[Math.floor(Math.random()*near.length)][1], until:this.time+1.5 };
      }
    }
    // Go where a bell rang, otherwise tour the objects a hider could copy.
    const bell = this.jingles.filter(j => this.time-j.at < 15 && !(p.heard || []).includes(j)).sort((a,b) => Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
    if (bell) {
      if (walkTo(bell.x,bell.z,3)) (p.heard ||= []).push(bell);
    } else {
      if (!p.tour || this.time > p.tour.until) {
        const list = map.solids.filter(canDisguise);
        const b = list[Math.floor(Math.random()*list.length)];
        p.tour = { x:b.x+(Math.random()-.5)*4, z:b.z+(Math.random()-.5)*4, until:this.time+20 };
      }
      if (walkTo(p.tour.x,p.tour.z,2)) p.tour = null;
      input.yaw += Math.sin(this.time*1.3+(p.skin || 0))*.05;
    }
    p.input = input; p.botX = p.x; p.botZ = p.z;
  }

  botInput(p) {
    if (this.mode === 'hide') return this.botHide(p);
    if (this.time < p.botThink) return;
    p.botThink = this.time + .1;
    const map = this.map;
    const eye = [p.x,p.y+eyeHeight(p),p.z];
    const blind = p.flashUntil > this.time;
    let target, best = Infinity;
    if (!blind) {
      for (const q of this.players.values()) {
        if (q === p || q.hp <= 0 || (p.team && q.team === p.team)) continue;
        const dist = Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);
        if (dist > 40) continue;
        const ahead = Math.cos(wrapAngle(Math.atan2(q.x-p.x,-(q.z-p.z))-p.yaw));
        if (ahead < -.2 && dist > 6 && q.id !== p.targetId) continue;
        const head = [q.x,q.y+(q.crouch ? 1.05 : 1.45),q.z];
        if (!lineOfSight(map,eye,head) || smokeBlocks(this.smokes,eye,head)) continue;
        const score = dist - (q.id === p.targetId ? 6 : 0);
        if (score < best) { best = score; target = q; }
      }
    }
    const input = { yaw:p.input.yaw ?? p.yaw, pitch:p.input.pitch ?? 0, forward:0, side:0, weapon:p.weapon,
      presses:p.presses, crouch:false, scope:0, grenadeType:p.grenadeType };
    const turn = (goal, rate) => { input.yaw = input.yaw + clamp(wrapAngle(goal-input.yaw),-rate,rate); };
    const loaded = i => i >= 0 && (p.ammo[i] > 0 || p.reserve[i] > 0);
    if (target) {
      if (p.targetId !== target.id) {
        p.targetId = target.id;
        p.reactAt = this.time + .22 + (1-p.skill)*.5;
        p.aimError = (.25 + (1-p.skill)*.35) * (Math.random() < .5 ? -1 : 1);
      }
      p.lastSeen = { x:target.x, z:target.z, at:this.time };
      // Call out which site is under attack so the other guards rotate.
      if (this.mode === 'bomb' && p.team === 'CT') {
        for (const [key,[sx,sz]] of Object.entries(this.map.sites)) {
          if (Math.hypot(target.x-sx,target.z-sz) < 20 && this.ctAlert?.site !== key) { this.ctAlert = { site:key, at:this.time }; this.event('callout',{ site:key, by:p.id }); }
        }
      }
      const dx = target.x-p.x, dz = target.z-p.z, flat = Math.hypot(dx,dz);
      const aimY = target.y + (target.crouch ? 1.05 : 1.35) + (p.skill > .7 && Math.random() < .3 ? .4 : 0) - eye[1];
      p.aimError *= .72 - p.skill*.2;
      const wobble = (Math.random()-.5)*.09*(1.15-p.skill);
      const goalYaw = Math.atan2(dx + (target.vx || 0)*.08, -(dz + (target.vz || 0)*.08)) + p.aimError + wobble;
      turn(goalYaw, 1.1 + p.skill*1.6);
      input.pitch = Math.atan2(aimY, flat) + p.aimError*.3;
      const off = Math.abs(wrapAngle(goalYaw - input.yaw));
      input.weapon = loaded(p.primary) ? p.primary : loaded(p.secondary) ? p.secondary : KNIFE;
      if (flat < 2 && !loaded(p.primary) && !loaded(p.secondary)) input.weapon = KNIFE;
      const w = WEAPONS[input.weapon];
      const sniping = w.cls === 'sniper';
      input.scope = sniping && flat > 7 ? 1 : 0;
      const ready = !w.scopedSpread || !sniping || p.scoped;
      input.fire = this.time >= p.reactAt && ready && off < .09 + Math.atan2(.45,flat) && flat < w.range*.92;
      // Semi-automatic guns need separate clicks.
      if (!w.auto && input.fire) { input.fire = false; if (p.nextShot <= this.time) input.presses = [p.presses[0]+1,p.presses[1],p.presses[2],p.presses[3] || 0]; }
      if (this.time > (p.strafeUntil || 0)) {
        p.strafeUntil = this.time + .5 + Math.random()*.9;
        p.strafe = Math.random() < .5 ? -1 : 1;
      }
      input.side = sniping && flat > 15 ? 0 : p.strafe;
      input.forward = flat > (sniping ? 24 : 13) ? 1 : flat < 4.5 ? -1 : 0;
      // CS habit: stop or crouch for accurate rifle shots at range.
      if (w.cls === 'rifle' && flat > 14 && p.skill > .5) { input.side = 0; input.crouch = p.skill > .75; }
      input.crouch ||= sniping && flat > 15 && p.skill > .45;
      input.jump = !sniping && p.skill > .6 && Math.random() < .02;
      const he = p.stock[0] ? 0 : p.stock[1] ? 1 : -1;
      if (he >= 0 && !p.reloadAt && flat > 6 && flat < 17 && Math.random() < .014 + p.skill*.01) {
        input.weapon = GRENADE_HAND; input.grenadeType = he; input.fire = false;
        input.presses = [p.presses[0]+1,p.presses[1],p.presses[2],p.presses[3] || 0];
        input.pitch = clamp(.06 + flat*.018,.08,.5);
      }
      p.path = null;
    } else {
      p.targetId = null;
      input.weapon = loaded(p.primary) ? p.primary : loaded(p.secondary) ? p.secondary : KNIFE;
      const w = WEAPONS[input.weapon];
      input.reload = !w.melee && p.ammo[input.weapon] < w.capacity*.5 && p.reserve[input.weapon] > 0;
      const objective = this.mode === 'bomb' ? this.botObjective(p) : null;
      if (objective) {
        const dist = Math.hypot(objective.x-p.x,objective.z-p.z);
        if (objective.action && dist < (objective.reach || 1)) {
          input.use = true;
          input.pitch = -.5;
          p.path = null;
          p.input = input;
          p.botX = p.x; p.botZ = p.z;
          return;
        }
        if (dist < (objective.hold || 0)) {
          // Hold an angle towards where enemies come from, sweeping a little.
          if (objective.watch) turn(Math.atan2(objective.watch[0]-p.x,-(objective.watch[1]-p.z))+Math.sin(this.time*.6+p.skin)*.35,.5);
          else input.yaw += Math.sin(this.time*.7 + p.skin)*.12;
          input.crouch = p.skill > .6 && p.team === 'CT';
          input.pitch = 0;
          input.walk = true;
          p.path = null;
          p.input = input;
          return;
        }
        const key = `${Math.round(objective.x/2)},${Math.round(objective.z/2)}`;
        if (key !== p.goalKey) { p.goalKey = key; p.path = null; }
      }
      if (!p.path || this.time > p.repathAt || p.pathIndex >= p.path.length) {
        let goal = objective;
        const tea = this.items.filter(item => item.kind === 'tea' && item.readyAt <= this.time && item.y < .5);
        if (goal) { /* Bomb-mode objective chosen above. */ }
        else if (p.hp < 55 && tea.length) goal = tea.sort((a,b) => Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
        else if (p.lastSeen && this.time-p.lastSeen.at < 5) goal = p.lastSeen;
        else {
          const others = [...this.players.values()].filter(q => q !== p && q.hp > 0 && (!p.team || q.team !== p.team));
          if (others.length && Math.random() < .7) goal = others[Math.floor(Math.random()*others.length)];
          else goal = { x:(Math.random()*2-1)*(map.size-3), z:(Math.random()*2-1)*(map.size-3) };
        }
        p.path = findPath(map,[p.x,p.z],[goal.x,goal.z]);
        p.pathIndex = 0;
        p.repathAt = this.time + 1.2 + Math.random();
      }
      let waypoint = p.path[p.pathIndex];
      while (waypoint && Math.hypot(waypoint[0]-p.x,waypoint[1]-p.z) < .7) waypoint = p.path[++p.pathIndex];
      if (waypoint) {
        turn(Math.atan2(waypoint[0]-p.x,-(waypoint[1]-p.z)),.75);
        input.pitch *= .5;
        input.forward = 1;
        const moved = Math.hypot(p.x-(p.botX ?? p.x),p.z-(p.botZ ?? p.z));
        p.stuck = moved < .05 ? (p.stuck || 0)+1 : 0;
        if (p.stuck > 4) { input.jump = true; input.side = Math.random() < .5 ? -1 : 1; p.repathAt = this.time + .4; }
      } else p.repathAt = 0;
    }
    p.input = input;
    p.botX = p.x;
    p.botZ = p.z;
  }

  botObjective(p) {
    const bomb = this.bomb;
    if (this.phase === 'freeze' || this.phase === 'warmup') return null;
    const hash = [...p.id].reduce((sum,c) => sum + c.charCodeAt(0),0);
    const jitter = k => ((hash*(k+3)*7919) % 100)/100 - .5;
    const map = this.map;
    // Follow a route (e.g. long A or tunnels) waypoint by waypoint, then the site.
    const travel = (site) => {
      if (!p.route) {
        const routes = map.routes?.[site] || [];
        p.route = (routes[Math.floor(Math.random()*routes.length)] || []).slice();
      }
      while (p.route.length && Math.hypot(p.route[0][0]-p.x,p.route[0][1]-p.z) < 2.4) p.route.shift();
      if (p.route.length) return { x:p.route[0][0], z:p.route[0][1] };
      const rect = map.sites[site];
      return { x:rect[0]+jitter(5)*rect[2]*.6, z:rect[1]+jitter(6)*rect[3]*.6, hold:2 };
    };
    if (p.team === 'T') {
      if (bomb.s === 'carried' && bomb.by === p.id) {
        if (siteAt(map,p.x,p.z) === this.botSite) return { x:p.x, z:p.z, action:'plant', reach:9 };
        const step = travel(this.botSite);
        delete step.hold;
        return step;
      }
      if (bomb.s === 'dropped') {
        const ts = [...this.players.values()].filter(q => q.team === 'T' && q.hp > 0);
        const nearest = ts.sort((a,b) => Math.hypot(a.x-bomb.x,a.z-bomb.z)-Math.hypot(b.x-bomb.x,b.z-bomb.z))[0];
        if (nearest === p) return { x:bomb.x, z:bomb.z };
      }
      if (bomb.s === 'planted') return { x:bomb.x+jitter(3)*8, z:bomb.z+jitter(4)*8, hold:2.5 };
      return travel(this.botSite);
    }
    if (bomb.s === 'planted') return { x:bomb.x, z:bomb.z, action:'defuse', reach:1.4 };
    const alert = this.ctAlert && this.time-this.ctAlert.at < 25 ? this.ctAlert.site : null;
    if (alert && p.holdSite !== alert && map.holds?.[alert]) {
      const spots = map.holds[alert];
      p.hold = spots[(hash+this.round) % spots.length];
      p.holdSite = alert;
      p.watch = null;
    }
    if (!p.hold) {
      const holds = map.holds ? [...(map.holds.A || []),...(map.holds.B || []),...(map.holds.mid || [])] : null;
      if (holds?.length) {
        p.hold = holds[(hash+this.round*3) % holds.length];
        p.holdSite = Object.keys(map.holds).find(k => map.holds[k].includes(p.hold));
      }
      else { const keys = Object.keys(map.sites); const s = map.sites[keys[hash % keys.length]]; p.hold = [s[0]+jitter(7)*9,s[1]+jitter(8)*9]; }
    }
    // Watch the nearest entrance on the way from the enemy spawn.
    if (!p.watch) {
      const entries = Object.values(map.routes || {}).flatMap(list => list.map(r => r[r.length-1]));
      p.watch = entries.sort((a,b) => Math.hypot(a[0]-p.hold[0],a[1]-p.hold[1])-Math.hypot(b[0]-p.hold[0],b[1]-p.hold[1]))[0] || null;
    }
    return { x:p.hold[0], z:p.hold[1], hold:1.5, watch:p.watch };
  }

  // Bomb mode: a player picks a side. Teams may differ by one at most; a bot on the
  // chosen side moves over to make room. Mid-round the switch takes effect next round.
  setTeam(id, team, auto = false) {
    const p = this.players.get(id);
    if (!p || this.mode !== 'bomb' || !TEAMS[team]) return { error:'Команду можна обрати лише в режимі бомби.' };
    if (p.team === team) return { ok:true };
    const other = team === 'T' ? 'CT' : 'T';
    const bot = !auto && [...this.players.values()].reverse().find(q => q.bot && q.team === team);
    const after = { [team]:this.teamSize(team)+1-(bot ? 1 : 0), [other]:this.teamSize(other)-1+(bot ? 1 : 0) };
    if (!auto && after[team]-after[other] > 1) return { error:`У команді «${TEAMS[team].name}» вже більше гравців.` };
    if (bot) this.moveTeam(bot,other,true);
    this.moveTeam(p,team,auto);
    return { ok:true };
  }

  moveTeam(p, team, quiet = false) {
    if (this.bomb.s === 'carried' && this.bomb.by === p.id) {
      this.bomb = { s:'dropped', x:p.x, y:p.y, z:p.z };
      this.event('bombdrop',{ x:p.x, z:p.z });
    }
    p.team = team;
    p.primary = p.primary >= 0 && WEAPONS[p.primary].team && WEAPONS[p.primary].team !== team ? -1 : p.primary;
    if (p.secondary >= 0 && WEAPONS[p.secondary].team && WEAPONS[p.secondary].team !== team) p.secondary = this.defaultPistol(p);
    if (p.kit && team === 'T') p.kit = false;
    if (this.phase === 'live' || this.phase === 'post' || this.phase === 'over') {
      if (p.hp > 0) { p.hp = 0; p.waiting = true; p.respawnAt = Infinity; }
    } else this.spawn(p);
    if (!quiet || !p.bot) this.event('teamswitch',{ to:p.id, n:p.name, team, auto:quiet ? 1 : 0 });
  }

  // Keeps both sides playable: an empty side or a gap of two and more takes a player
  // from the bigger side (a bot first, otherwise whoever joined last).
  balanceTeams() {
    for (let guard=0;guard<8;guard++) {
      const t = this.teamSize('T'), ct = this.teamSize('CT');
      if (Math.abs(t-ct) <= 1 && (t > 0 && ct > 0 || t+ct < 2)) return;
      const from = t > ct ? 'T' : 'CT';
      const list = [...this.players.values()].filter(q => q.team === from);
      const pick = list.reverse().find(q => q.bot) || list[0];
      if (!pick) return;
      this.moveTeam(pick,from === 'T' ? 'CT' : 'T',true);
    }
  }

  teamSize(team, aliveOnly = false) {
    let n = 0;
    for (const p of this.players.values()) if (p.team === team && (!aliveOnly || p.hp > 0)) n++;
    return n;
  }

  startRound(fresh = false) {
    for (let guard=0;guard<8;guard++) {
      const t = this.teamSize('T'), ct = this.teamSize('CT');
      if (Math.abs(t-ct) <= 1) break;
      const from = t > ct ? 'T' : 'CT';
      const bot = [...this.players.values()].find(p => p.bot && p.team === from);
      if (!bot) break;
      bot.team = from === 'T' ? 'CT' : 'T';
      bot.primary = -1; bot.secondary = this.defaultPistol(bot); bot.stock = emptyStock();
    }
    this.round++;
    this.deal = pickDeal();
    this.grenades = [];
    this.rockets = [];
    this.smokes = []; this.puddles = [];
    this.drops = [];
    for (const item of this.items) item.readyAt = 0;
    if (fresh) {
      this.awards = null;
      this.round = 1;
      this.score = { T:0, CT:0 };
      this.lossStreak = { T:0, CT:0 };
    }
    this.phase = 'freeze';
    this.phaseEnds = this.time + BOMB.freeze;
    for (const p of this.players.values()) {
      if (fresh) { this.resetLoadout(p); p.kills = 0; p.deaths = 0; p.st = freshStats(); }
      else if (p.hp <= 0) { p.primary = -1; p.secondary = this.defaultPistol(p); p.stock = emptyStock(); p.armor = 0; p.helmet = false; p.kit = false; }
      this.spawn(p);
    }
    const ts = [...this.players.values()].filter(p => p.team === 'T');
    const carrier = ts.find(p => !p.bot) && Math.random() < .5 ? ts.find(p => !p.bot) : ts[Math.floor(Math.random()*ts.length)];
    this.bomb = carrier ? { s:'carried', by:carrier.id } : { s:'none' };
    this.botSite = Math.random() < .5 ? 'A' : 'B';
    this.ctAlert = null;
    this.phase = 'freeze';
    this.phaseEnds = this.time + BOMB.freeze;
    this.event('round',{ n:this.round });
  }

  endRound(winner, reason) {
    if (this.phase !== 'live') return;
    this.score[winner]++;
    const loser = winner === 'T' ? 'CT' : 'T';
    this.lossStreak[winner] = 0;
    // CS 1.6 money: 3250 for a win (3500 for the bomb), 1400 rising by 500 per loss in a row.
    const lossBonus = 1400 + this.lossStreak[loser]*500;
    this.lossStreak[loser] = Math.min(4,this.lossStreak[loser]+1);
    for (const p of this.players.values()) {
      const bonus = p.team === winner ? (reason === 'defuse' || reason === 'explode' ? 3500 : 3250)
        : lossBonus + (loser === 'T' && this.bomb.planted ? 800 : 0);
      p.cash = Math.min(MAX_CASH,p.cash+bonus);
      p.act = 0;
    }
    this.event('roundend',{ winner, reason, score:{ ...this.score } });
    if (this.score[winner] >= this.rules.rounds) {
      this.phase = 'over';
      this.phaseEnds = this.time + 12;
      this.awards = this.computeAwards();
      this.event('matchend',{ winner, score:{ ...this.score } });
    } else {
      this.phase = 'post';
      this.phaseEnds = this.time + BOMB.post;
    }
  }

  bombStep(dt) {
    if (this.phase === 'warmup' || this.phase === 'freeze') this.balanceTeams();
    const bomb = this.bomb;
    const teamsReady = this.teamSize('T') > 0 && this.teamSize('CT') > 0;
    if (this.phase === 'warmup') {
      this.phaseEnds = this.time + 1;
      if (teamsReady) this.startRound(true);
      return;
    }
    if (!teamsReady) {
      this.phase = 'warmup';
      this.bomb = { s:'none' };
      for (const p of this.players.values()) if (p.hp <= 0) p.respawnAt = this.time + 1;
      this.event('warmup',{});
      return;
    }
    if (this.phase === 'freeze' && this.time >= this.phaseEnds) {
      this.phase = 'live';
      this.liveStart = this.time;
      this.phaseEnds = this.time + BOMB.round;
      this.event('live',{});
    }
    if ((this.phase === 'post' || this.phase === 'over') && this.time >= this.phaseEnds) {
      this.startRound(this.phase === 'over');
      return;
    }
    if (this.phase !== 'live') return;
    for (const p of this.players.values()) if (p.hp <= 0) p.act = 0;
    if (bomb.s === 'dropped') {
      for (const p of this.players.values()) {
        if (p.team === 'T' && p.hp > 0 && Math.hypot(p.x-bomb.x,p.z-bomb.z) < 1 && Math.abs(p.y-bomb.y) < 1.2) {
          this.bomb = { s:'carried', by:p.id };
          this.event('bombpick',{ to:p.id });
          break;
        }
      }
    } else if (bomb.s === 'carried') {
      const p = this.players.get(bomb.by);
      if (!p) this.bomb = { s:'dropped', x:this.map.tSpawns[0][0], y:0, z:this.map.tSpawns[0][1] };
      else {
        const site = siteAt(this.map,p.x,p.z);
        if (p.input.use && site && p.ground && p.hp > 0) {
          p.act += dt/BOMB.plant;
          if (p.act >= 1) {
            p.act = 0;
            this.bomb = { s:'planted', x:p.x, y:p.y, z:p.z, site, at:this.time+BOMB.timer, by:p.id, planted:true };
            p.cash = Math.min(MAX_CASH,p.cash+300);
            this.event('planted',{ site, by:p.id, name:p.name });
          }
        } else p.act = 0;
      }
    } else if (bomb.s === 'planted') {
      let defuser = null;
      for (const p of this.players.values()) {
        const near = p.team === 'CT' && p.hp > 0 && p.input.use && Math.hypot(p.x-bomb.x,p.z-bomb.z) < 1.6 && Math.abs(p.y-bomb.y) < 1.4;
        if (near && (!defuser || p.act > defuser.act)) defuser = p;
        else if (p.team === 'CT') p.act = 0;
      }
      if (defuser) {
        defuser.act += dt/(defuser.kit ? BOMB.kit : BOMB.defuse);
        if (defuser.act >= 1) {
          defuser.act = 0;
          defuser.cash = Math.min(MAX_CASH,defuser.cash+300);
          this.bomb = { ...bomb, s:'defused' };
          this.event('defused',{ by:defuser.id, name:defuser.name });
          this.endRound('CT','defuse');
          return;
        }
      }
      if (this.time >= bomb.at) {
        this.bomb = { ...bomb, s:'exploded' };
        this.event('bombboom',{ x:bomb.x, y:bomb.y, z:bomb.z });
        for (const p of this.players.values()) {
          const d = Math.hypot(p.x-bomb.x,p.y-bomb.y,p.z-bomb.z);
          if (p.hp > 0 && d < BOMB.radius) { p.shieldUntil = 0; this.hurt(p,null,Math.round(300*(1-d/BOMB.radius)),{ w:-2, blast:true }); }
        }
        this.endRound('T','explode');
        return;
      }
    }
    const aliveT = this.teamSize('T',true), aliveCT = this.teamSize('CT',true);
    if (!aliveCT) this.endRound('T','elim');
    else if (!aliveT && this.bomb.s !== 'planted') this.endRound('CT','elim');
    else if (this.time >= this.phaseEnds && this.bomb.s !== 'planted') this.endRound('CT','time');
  }

  // ---- Hide and seek round flow: warmup -> hide (seekers blind) -> seek -> post -> next round. ----
  startHideRound(fresh = false) {
    const all = [...this.players.values()];
    this.round = fresh ? 1 : this.round+1;
    if (fresh) {
      this.awards = null;
      this.score = { H:0, S:0 };
      for (const p of all) { p.kills = 0; p.deaths = 0; p.pts = 0; p.seeks = 0; p.st = freshStats(); }
    }
    // About a third seek, at least one; whoever has sought least goes first, so everyone gets both roles.
    const seekers = Math.max(1,Math.floor(all.length/3));
    const order = all.map(p => [p,(p.seeks || 0)+Math.random()*.9]).sort((a,b) => a[1]-b[1]).map(([p]) => p);
    order.forEach((p,i) => { p.role = i < seekers ? 'S' : 'H'; if (p.role === 'S') p.seeks = (p.seeks || 0)+1; });
    this.seekBase = this.map.spawns[Math.floor(Math.random()*this.map.spawns.length)];
    this.jingles = [];
    this.drops = [];
    this.grenades = [];
    this.rockets = [];
    this.smokes = []; this.puddles = [];
    for (const p of all) { this.resetLoadout(p); p.hp = 0; p.out = false; }
    // Seekers first, so hiders are placed away from them.
    for (const p of order) this.spawn(p);
    this.phase = 'hide';
    this.phaseEnds = this.time + HIDE.hide;
    this.event('hround',{ n:this.round, seekers:order.slice(0,seekers).map(p => p.name) });
  }

  endHideRound(winner) {
    if (this.phase !== 'seek') return;
    this.score[winner]++;
    for (const p of this.players.values()) {
      p.act = 0;
      if (winner === 'H' && p.role === 'H' && p.hp > 0) { p.pts = (p.pts || 0)+3; p.st.hid++; }
    }
    const survivors = [...this.players.values()].filter(p => p.role === 'H' && p.hp > 0).map(p => p.name);
    this.event('hideend',{ winner, survivors, score:{ ...this.score } });
    if (this.round >= this.rules.rounds) {
      this.phase = 'over';
      this.phaseEnds = this.time + 12;
      this.awards = this.computeAwards();
      this.event('matchend',{ winner, score:{ ...this.score } });
    } else {
      this.phase = 'post';
      this.phaseEnds = this.time + HIDE.post;
    }
  }

  hideStep() {
    const all = [...this.players.values()];
    if (this.phase === 'warmup') {
      this.phaseEnds = this.time + 1;
      if (all.length >= 2) this.startHideRound(true);
      return;
    }
    if (all.length < 2) {
      this.phase = 'warmup';
      for (const p of all) { p.role = 'H'; p.out = false; if (p.hp <= 0) p.respawnAt = this.time+1; }
      this.event('warmup',{});
      return;
    }
    if ((this.phase === 'post' || this.phase === 'over') && this.time >= this.phaseEnds) {
      this.startHideRound(this.phase === 'over');
      return;
    }
    if (this.phase === 'hide' && this.time >= this.phaseEnds) {
      this.phase = 'seek';
      this.phaseEnds = this.time + HIDE.seek;
      this.nextJingle = this.time + HIDE.jingle;
      this.event('seek',{});
    }
    if (this.phase !== 'seek') return;
    // Every 30 s each disguised hider rings: a hint for seekers, no corner stays safe forever.
    if (this.time >= this.nextJingle) {
      this.nextJingle += HIDE.jingle;
      for (const p of all) if (p.role === 'H' && p.hp > 0) {
        this.event('jingle',{ to:p.id, x:Math.round(p.x*10)/10, y:Math.round(p.y*10)/10, z:Math.round(p.z*10)/10 });
        this.jingles.push({ x:p.x, z:p.z, at:this.time });
      }
      this.jingles = this.jingles.filter(j => this.time-j.at < 20);
    }
    const hiders = all.filter(p => p.role === 'H' && p.hp > 0).length;
    const seekers = all.filter(p => p.role === 'S').length;
    if (!hiders) this.endHideRound('S');
    else if (!seekers || this.time >= this.phaseEnds) this.endHideRound('H');
  }

  step(dt, now = Date.now()) {
    if (this.closed) return;
    if (this.rules.closes && now >= this.rules.closes) {
      this.closed = true;
      this.events = [];
      this.grenades = [];
      return;
    }
    this.time += dt;
    if (this.pendingChat?.length) {
      const due = this.pendingChat.filter(c => c.at <= this.time);
      this.pendingChat = this.pendingChat.filter(c => c.at > this.time);
      for (const c of due) { const bot = this.players.get(c.id); if (bot) { bot.chatAt = 0; this.chat(c.id,{ radio:c.radio }); } }
    }
    this.events = this.events.filter(e => e.time > this.time - (e.type === 'frag' ? 8 : e.type === 'chat' ? 2 : .7));
    this.drops = this.drops.filter(d => this.mode === 'bomb' || this.time-d.at < 40);
    if (this.resetAt) {
      if (this.time < this.resetAt) return;
      this.ends = this.time + this.rules.minutes * 60;
      this.resetAt = 0;
      this.round++;
      this.deal = pickDeal();
      for (const item of this.items) item.readyAt = 0;
      this.drops = [];
      this.awards = null;
      for (const p of this.players.values()) Object.assign(p, { kills: 0, deaths: 0, hp: 0, st: freshStats() });
      for (const p of this.players.values()) { this.resetLoadout(p); this.spawn(p); }
    }
    for (const p of this.players.values()) {
      if (p.hp <= 0) {
        if (p.respawnAt <= this.time) this.spawn(p);
        continue;
      }
      if (p.bot) this.botInput(p);
      let input = p.bot || p.lastInput + 0.38 > this.time ? p.input : { yaw: p.yaw, pitch: p.pitch, weapon: p.weapon, crouch:p.crouch };
      const frozen = this.mode === 'bomb' && (this.phase === 'freeze' || p.act > 0) ||
        this.mode === 'hide' && p.role === 'S' && this.phase === 'hide';
      if (frozen) input = { ...input, forward:0, side:0, jump:false, fire:false, presses:p.presses };
      if (this.mode === 'hide') {
        // Hiders have no weapons. Q/E pick an object from the map's list, R turns it, F whistles.
        if (p.role === 'H') {
          input = { ...input, fire:false, presses:[p.presses[0],...(input.presses || p.presses).slice(1)] };
          if (!p.bot && p.propWant >= 0 && this.time >= p.propAt) { this.disguise(p,p.propWant); p.propWant = -1; }
          if (p.rotPending && p.prop >= 0 && this.time >= p.propAt) { p.rotPending = false; this.disguise(p,p.prop,((p.propRot || 0)+1)%propShape(this.map,p.prop).rots); }
          if (p.whistlePending) { p.whistlePending = false; this.whistle(p); }
        } else if (this.phase !== 'seek') input = { ...input, fire:false, presses:[p.presses[0],...(input.presses || p.presses).slice(1)] };
      }
      if (p.role !== 'H') { p.propWant = -1; p.rotPending = false; p.whistlePending = false; }
      const presses = input.presses || p.presses;
      const firePressed = presses[0] > p.presses[0];
      const jumpPressed = presses[1] > p.presses[1];
      const reloadPressed = presses[2] > p.presses[2];
      const dropPressed = (presses[3] || 0) > (p.presses[3] || 0);
      p.presses = presses;
      p.slow = p.iceUntil > this.time;
      const chosen = input.weapon ?? p.weapon;
      if (p.weapon !== chosen && canUse(p,chosen)) {
        p.reloadAt = 0;
        p.weapon = chosen;
        p.scoped = 0;
        p.nextShot = Math.max(p.nextShot,this.time+(chosen === GRENADE_HAND ? .35 : .45));
      }
      if (!canUse(p,p.weapon)) p.weapon = p.primary >= 0 ? p.primary : p.secondary >= 0 ? p.secondary : KNIFE;
      if (input.grenadeType !== undefined && p.stock[input.grenadeType]) p.grenadeType = input.grenadeType;
      const w = WEAPONS[p.weapon];
      p.scoped = w.scope && !p.reloadAt ? Math.min(w.scope.length,input.scope || 0) : 0;
      p.speedScale = moveScale(p.weapon,p.scoped);
      p.boost = p.boostUntil > this.time ? 1 : 0;
      const fromX = p.x, fromZ = p.z;
      if (p.cmdMode && !p.bot) this.replayMoves(p,input,frozen,jumpPressed,dt);
      else move(p, jumpPressed ? { ...input,jump:true } : input, this.map, dt);
      p.st.moved += Math.hypot(p.x-fromX,p.z-fromZ);
      p.st.alive += dt;
      if (dropPressed) this.dropWeapon(p,p.weapon);
      this.pickupWeapons(p);
      p.recoil = Math.max(0,(p.recoil || 0) - dt*(input.fire ? .09 : .32));
      if (p.reloadAt && this.time >= p.reloadAt) {
        const need = w.capacity - p.ammo[p.weapon];
        const take = Math.min(need,p.reserve[p.weapon]);
        p.ammo[p.weapon] += take;
        p.reserve[p.weapon] -= take;
        p.reloadAt = 0;
      }
      const canReload = !w.melee && p.weapon !== GRENADE_HAND && p.reserve[p.weapon] > 0 && p.ammo[p.weapon] < w.capacity;
      if ((input.reload || reloadPressed || p.ammo[p.weapon] === 0) && !p.reloadAt && canReload) {
        p.reloadAt = this.time+w.reload;
        p.scoped = 0;
      }
      const trigger = w.auto ? (input.fire || firePressed) : firePressed;
      if (trigger && p.nextShot <= this.time && !p.reloadAt) {
        if (p.weapon === GRENADE_HAND) { if (p.stock[p.grenadeType]) { this.toss(p,p.grenadeType); p.nextShot = this.time + .6; } }
        else if (w.melee) this.slash(p,w);
        else if (p.ammo[p.weapon] > 0) {
          if (w.rocket) this.launch(p,w); else if (w.zap) this.zap(p,w); else this.shoot(p,w);
        } else if (firePressed) { this.event('dry',{ from:p.id, w:p.weapon }); p.nextShot = this.time + .25; }
      }
    }
    this.projectiles(dt);
    this.rocketStep(dt);
    this.pickups();
    if (this.mode === 'bomb') {
      this.bombStep(dt);
      this.ends = this.phaseEnds;
      return;
    }
    if (this.mode === 'hide') {
      this.hideStep(dt);
      this.ends = this.phaseEnds;
      return;
    }
    if (this.time >= this.ends || [...this.players.values()].some(p => p.kills >= this.rules.frags)) {
      this.resetAt = this.time + 12;
      this.awards = this.computeAwards();
      this.grenades = [];
    }
  }

  // Easter eggs that react to shots: the star on top of the Christmas tree,
  // and hitting every snowman on the map within one life.
  eggShot(p, origin, ray, length) {
    if (this.mode === 'hide') return;
    if (this.map.solids.some(b => b.kind === 'tree') && this.time > (this.starAt || -99) + 30) {
      const star = [0,8.94,0];
      const t = clamp((star[0]-origin[0])*ray[0]+(star[1]-origin[1])*ray[1]+(star[2]-origin[2])*ray[2],0,Math.max(length,60));
      if (Math.hypot(origin[0]+ray[0]*t-star[0],origin[1]+ray[1]*t-star[1],origin[2]+ray[2]*t-star[2]) < .9) {
        this.starAt = this.time;
        this.event('egg',{ k:'star', from:p.id, n:p.name });
      }
    }
    const end = origin.map((v,i) => v + ray[i]*length);
    const snowmen = this.map.solids.filter(b => b.kind === 'snowman');
    const hit = snowmen.findIndex(b => Math.abs(end[0]-b.x) < b.w/2+.12 && Math.abs(end[2]-b.z) < b.d/2+.12 && end[1] < b.h+.15);
    if (hit < 0 || snowmen.length < 3) return;
    p.snowHits ||= new Set();
    if (p.snowHits.has(hit)) return;
    p.snowHits.add(hit);
    this.event('egg',{ k:'snowman', from:p.id, n:p.name, have:p.snowHits.size, of:snowmen.length });
    if (p.snowHits.size === snowmen.length) {
      p.cash = Math.min(MAX_CASH,p.cash+2000);
      p.boostUntil = this.time+15;
      this.event('egg',{ k:'snowmen', from:p.id, n:p.name });
    }
  }

  // Text chat and radio. teamOnly keeps the message inside the sender's team in bomb mode.
  chat(id, data = {}) {
    const p = this.players.get(id);
    if (!p || (p.chatAt || 0) > this.time) return { error:'Не так швидко.' };
    const radio = Number.isInteger(data.radio) && data.radio >= 0 && data.radio < RADIO.length ? data.radio : -1;
    if (radio < 0) return { error:'Лише радіокоманди.' };
    const text = RADIO[radio];
    if (!text) return { error:'Порожнє повідомлення.' };
    p.chatAt = this.time + .6;
    // Radio stays within the team in bomb mode and within the role (hiders / seekers) in hide and seek.
    const team = this.mode === 'bomb' && (data.team || radio >= 0) ? p.team : this.mode === 'hide' ? p.role : undefined;
    this.event('chat',{ from:id, n:p.name, team, text, r:radio, dead:p.hp <= 0 ? 1 : 0 });
    // A bot teammate answers some radio calls.
    if (radio >= 0 && radio !== 11 && radio !== 12 && Math.random() < .55) {
      const mate = [...this.players.values()].find(q => q.bot && q.hp > 0 && q.id !== id && (!team || (this.mode === 'hide' ? q.role : q.team) === team));
      if (mate) (this.pendingChat ||= []).push({ at:this.time+.8+Math.random()*.8, id:mate.id, radio:Math.random() < .85 ? 11 : 12 });
    }
    return { ok:true };
  }

  computeAwards() {
    const all = [...this.players.values()];
    const humans = all.filter(p => !p.bot);
    const pool = humans.length >= 2 ? humans : all; // with friends in the room, bots win nothing
    const out = [];
    for (const a of AWARDS) {
      if ((a.only && a.only !== this.mode) || a.skip === this.mode) continue;
      if (out.length >= 6 || pool.length < (a.needs || 1)) continue;
      let best = null, bestScore = -Infinity;
      for (const p of pool) { const v = a.score(p.st,p); if (v > bestScore) { bestScore = v; best = p; } }
      if (!best || bestScore === -Infinity || (a.min && bestScore < a.min)) continue;
      out.push({ k:a.k, t:a.t, l:a.l, id:best.id, n:best.name, hero:best.hero, v:a.v(best.st,best) });
    }
    return out;
  }

  snapshot() {
    const f = value => Math.round(value * 1000) / 1000;
    return { t:f(this.time), ends:this.ends, reset:this.resetAt, round:this.round, closed:this.closed,
      p: [...this.players.values()].map(p => ({ id:p.id,n:p.name,hero:p.hero,av:p.avatar,skin:p.skin,bot:p.bot,
        x: f(p.x), y: f(p.y), z: f(p.z), yaw: f(p.yaw), pitch: f(p.pitch), vx:f(p.vx), vz:f(p.vz), vy: f(p.vy), ground: p.ground,
        c:p.crouch, hp:p.hp, ar:Math.round(p.armor || 0), hm:p.helmet, kit:p.kit, k:p.kills, d:p.deaths,
        w:p.weapon, a:p.ammo[p.weapon], res:p.reserve[p.weapon] ?? 0, pri:p.primary, sec:p.secondary,
        cash:p.cash, stock:[...p.stock], ro:p.role, pr:p.prop ?? -1, po:p.propRot || 0, out:p.out ? 1 : 0, hv:p.hovering ? 1 : 0, mh:p.maxHp || 100, pts:p.pts || 0, bo:p.boost || 0, gt:p.grenadeType, slow:p.slow, flash:p.flashUntil, fl:p.flashLen || 0, sh:p.shieldUntil > this.time ? f(p.shieldUntil) : 0,
        rc:f(p.recoil || 0), sc:p.scoped, team:p.team, act:f(p.act || 0), wait:p.waiting, reload: p.reloadAt, s: p.spawnSeq, respawn: p.respawnAt, ack: p.input.seq || 0, mk: p.bot ? undefined : p.cmdAck || 0 })),
      n: this.grenades.map(({ id, kind, x, y, z, armed }) => ({ id, kind, x:f(x), y:f(y), z:f(z), ar:armed && this.time >= armed ? 1 : 0 })), e:this.events,
      rk: this.rockets.map(({ id, x, y, z, dx, dy, dz }) => ({ id, x:f(x), y:f(y), z:f(z), dx:f(dx), dy:f(dy), dz:f(dz) })),
      sm: this.smokes.map(({ id, x, y, z, r, born, until }) => ({ id, x:f(x), y:f(y), z:f(z), r, born:f(born), until:f(until) })),
      pd: (this.puddles || []).map(({ id, x, y, z, r, until }) => ({ id, x:f(x), y:f(y), z:f(z), r, until:f(until) })), free:this.free ? 1 : 0,
      dr: this.drops.map(({ id, w, x, y, z }) => ({ id, w, x:f(x), y:f(y), z:f(z) })),
      u: this.items.map(item => this.mode !== 'hide' && item.readyAt <= this.time ? 1 : 0),
      mode:this.mode, buy:this.canBuy(), deal:this.deal, ...(this.awards && { aw:this.awards }),
      ...(this.mode === 'hide' && { phase:this.phase, score:this.score, base:this.seekBase && [this.seekBase[0],this.seekBase[1]] }),
      ...(this.mode === 'bomb' && { phase:this.phase, score:this.score,
        bomb:{ s:this.bomb.s, by:this.bomb.by, site:this.bomb.site, at:this.bomb.at,
          x:this.bomb.x === undefined ? undefined : f(this.bomb.x), y:this.bomb.y === undefined ? undefined : f(this.bomb.y), z:this.bomb.z === undefined ? undefined : f(this.bomb.z) } }),
    };
  }
}
