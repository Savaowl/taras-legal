import { direction, eyeHeight, MAPS, WEAPONS, GRENADES, PICKUPS } from './arena.mjs';
import { HEROES } from './heroes.mjs';
import { multiply, readCharacter } from './character-model.mjs';

const TAU = Math.PI * 2;
const rgb = hex => Array.isArray(hex) ? hex : [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const tint = (hex, amount) => rgb(hex).map(c => c * amount);
const cross3 = (a, b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm3 = v => { const l = Math.hypot(...v) || 1; return [v[0]/l,v[1]/l,v[2]/l]; };
const LIGHT = norm3([-.35,.8,.45]);
const shade = n => .62+.38*Math.max(0,n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2]);
const circle = (c, r, u, v, count = 16, from = 0, to = TAU) => Array.from({ length:count },(_,k) => {
  const a = from+(to-from)*k/(count-(to-from >= TAU-1e-6 ? 0 : 1));
  return [c[0]+(u[0]*Math.cos(a)+v[0]*Math.sin(a))*r,c[1]+(u[1]*Math.cos(a)+v[1]*Math.sin(a))*r,c[2]+(u[2]*Math.cos(a)+v[2]*Math.sin(a))*r];
});
const ornament = [0xffc866, 0xff7974, 0x61edd5, 0xe1f49d];
// Garland bulbs: warm white, red, green, amber and violet like old-fashioned string lights.
const BULBS = [0xffd27a, 0xff5a4e, 0x5cf08a, 0xffb347, 0xb978ff, 0xffe9b0, 0x58c8ff];
const coats = [0xd95f5d, 0x4aa99a, 0xc29862, 0x927cae];
const SNOW = 0xe9f2f7;
const modelSources = new Map();
const IDENTITY = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
// Surface flags ride in the u texture coordinate of untextured geometry.
const GLOSS = 2, GLOW = 4;
// Procedural surface patterns drawn by the world shader (material id rides in the v coordinate).
const BRICK = 1, PLANK = 2, PLASTER = 3, SHINGLE = 4, STONE = 5, PANEL = 6, PAPER = 7, SNOWY = 8, ICE = 9, BARK = 10, NEEDLES = 11;
// Lit window panes, the street ground (cobbles and snow worked out in the shader) and natural wood (public/textures/wood.jpg).
const WINDOW = 12, GROUND = 13, TIMBER = 14;
// Wrapping paper prints (PAPER above is the striped one), drawn crisp by the shader.
const PAPER_DOTS = 15, PAPER_FLAKES = 16, PAPER_PLAID = 17, PAPER_STARS = 18;
const PAPERS = [PAPER, PAPER_DOTS, PAPER_FLAKES, PAPER_PLAID, PAPER_STARS];
// Fir branch cards: alpha-cut quads showing a painted branch with needles and snow (texture unit 6).
const BRANCH = 19;
const MOON = (() => { const v = [-.36,.62,-.7]; const l = Math.hypot(...v); return v.map(c => c/l); })();

function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

class Mesh {
  vertices = [];
  flag = 0;
  surface = 0;
  bulbs = [];
  lamps = [];
  shades = [];
  cones = [];
  chimneys = [];
  halo = null;   // static additive glows (window halos, warm pools of light on the snow)
  get glows() { return this.halo ||= new Mesh(); }

  tri(a, b, c, color, uv) {
    const col = typeof color === 'number' ? rgb(color) : color;
    const m = (color === SNOW ? SNOWY : this.surface)*2, v = this.vertices;
    // Patterned faces carry their axis (1 x, 2 z, 3 y; times 8 in u) so the shader never guesses it per pixel,
    // which flickered on thin faces seen edge-on.
    let f = this.flag;
    if (m && this.surface !== BRANCH) {
      const n = cross3([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]), ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
      f += (ay > .75*Math.hypot(ax,ay,az) ? 3 : ax > az ? 1 : 2)*8;
    }
    const r = col[0], g = col[1], bl = col[2];
    if (uv) {
      v.push(a[0],a[1],a[2],r,g,bl,uv[0][0]+f,uv[0][1]+m, b[0],b[1],b[2],r,g,bl,uv[1][0]+f,uv[1][1]+m, c[0],c[1],c[2],r,g,bl,uv[2][0]+f,uv[2][1]+m);
    } else {
      v.push(a[0],a[1],a[2],r,g,bl,f,m, b[0],b[1],b[2],r,g,bl,f,m, c[0],c[1],c[2],r,g,bl,f,m);
    }
  }

  quad(a, b, c, d, color) {
    this.tri(a, b, c, color, [[0, 0], [1, 0], [1, 1]]);
    this.tri(a, c, d, color, [[0, 0], [1, 1], [0, 1]]);
  }

  paint(surface, draw) {
    const previous = this.surface;
    this.surface = surface;
    draw();
    this.surface = previous;
  }

  with(flag, draw) {
    const previous = this.flag;
    this.flag = flag;
    draw();
    this.flag = previous;
  }

  box(x, y, z, w, h, d, color, angle = 0) {
    const cs = Math.cos(angle);
    const sn = Math.sin(angle);
    const local = (a, b, c) => [x + a * cs - c * sn, y + b, z + a * sn + c * cs];
    const [a, b, c, e, f, g, j, k] = [
      [-w/2,0,-d/2], [w/2,0,-d/2], [w/2,0,d/2], [-w/2,0,d/2],
      [-w/2,h,-d/2], [w/2,h,-d/2], [w/2,h,d/2], [-w/2,h,d/2],
    ].map(v => local(...v));
    this.quad(a,b,g,f,tint(color,0.8)); this.quad(b,c,j,g,tint(color,0.86));
    this.quad(e,c,j,k,tint(color,0.95)); this.quad(a,e,k,f,tint(color,0.9));
    this.quad(f,g,j,k,tint(color,1.04)); this.quad(a,b,c,e,tint(color,0.7));
  }

  taper(x, y, z, base, top, height, color, sides = 8, angle = Math.PI / 8) {
    for (let i = 0; i < sides; i++) {
      const ang = i * TAU / sides + angle;
      const next = (i + 1) * TAU / sides + angle;
      const point = (a, r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r];
      const a = point(ang,base,0), b = point(next,base,0), c = point(next,top,height), d = point(ang,top,height);
      this.quad(a,b,c,d,tint(color,0.84 + 0.16 * (1 + Math.cos(ang - 1.8)) / 2));
      if (top) this.tri(d,c,[x,y+height,z],color);
    }
  }

  line(a, b, size, color) {
    this.quad([a[0]-size,a[1],a[2]], [a[0]+size,a[1],a[2]], [b[0]+size,b[1],b[2]], [b[0]-size,b[1],b[2]], color);
    this.quad([a[0],a[1]-size,a[2]-size], [a[0],a[1]+size,a[2]+size], [b[0],b[1]+size,b[2]+size], [b[0],b[1]-size,b[2]-size], color);
  }

  // Round shapes for ornaments and props. There are no normals in this renderer: each facet is
  // shaded by its direction against a fixed light from above, like box() and taper() do.
  ball(x, y, z, r, color, seg = 10, rings = 7, squash = 1) {
    const P = (a, b) => [x+Math.cos(a)*Math.sin(b)*r, y+Math.cos(b)*r*squash, z+Math.sin(a)*Math.sin(b)*r];
    for (let j = 0; j < rings; j++) {
      const b0 = j*Math.PI/rings, b1 = (j+1)*Math.PI/rings, bm = (b0+b1)/2;
      for (let i = 0; i < seg; i++) {
        const a0 = i*TAU/seg, a1 = (i+1)*TAU/seg, am = (a0+a1)/2;
        const c = tint(color,shade([Math.cos(am)*Math.sin(bm),Math.cos(bm),Math.sin(am)*Math.sin(bm)]));
        this.quad(P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1),c);
      }
    }
  }

  // A round tube along a path (wreaths, candy canes, sled runners, sticks). radius and color may be
  // functions of the position along the path (0..1) for tapering and stripes.
  tube(path, radius, color, sides = 6, closed = false) {
    const pts = closed ? [...path,path[0]] : path, n = pts.length, rings = [], dirs = [];
    for (let i = 0; i < n; i++) {
      const a = pts[closed ? (i-1+path.length)%path.length : Math.max(0,i-1)], b = pts[closed ? (i+1)%path.length : Math.min(n-1,i+1)];
      const t = norm3([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
      const u = norm3(cross3(t,Math.abs(t[1]) < .9 ? [0,1,0] : [1,0,0])), v = cross3(t,u);
      const r = typeof radius === 'function' ? radius(i/(n-1)) : radius;
      const ring = [], dir = [];
      for (let k = 0; k < sides; k++) {
        const ang = k*TAU/sides, d = [u[0]*Math.cos(ang)+v[0]*Math.sin(ang),u[1]*Math.cos(ang)+v[1]*Math.sin(ang),u[2]*Math.cos(ang)+v[2]*Math.sin(ang)];
        ring.push([pts[i][0]+d[0]*r,pts[i][1]+d[1]*r,pts[i][2]+d[2]*r]); dir.push(d);
      }
      rings.push(ring); dirs.push(dir);
    }
    for (let i = 0; i < n-1; i++) {
      const col = typeof color === 'function' ? color((i+.5)/(n-1)) : color;
      for (let k = 0; k < sides; k++) {
        const k2 = (k+1)%sides, d = dirs[i][k];
        this.quad(rings[i][k],rings[i][k2],rings[i+1][k2],rings[i+1][k],tint(col,shade(d)));
      }
    }
  }

  // Camera-facing soft sprite used for glows, smoke and blob shadows.
  sprite(p, size, color, right, up) {
    const r = right.map(v => v*size), u = up.map(v => v*size);
    this.quad([p[0]-r[0]-u[0],p[1]-r[1]-u[1],p[2]-r[2]-u[2]],[p[0]+r[0]-u[0],p[1]+r[1]-u[1],p[2]+r[2]-u[2]],
      [p[0]+r[0]+u[0],p[1]+r[1]+u[1],p[2]+r[2]+u[2]],[p[0]-r[0]+u[0],p[1]-r[1]+u[1],p[2]-r[2]+u[2]],color);
  }

  // Flat soft ellipse on the ground.
  blot(x, y, z, w, d, color) {
    this.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],color);
  }

  // Soft beam between two points, fading only across its width.
  beam(a, b, width, color, eye) {
    const dir = b.map((v,i) => v-a[i]);
    const mid = a.map((v,i) => (v+b[i])/2 - eye[i]);
    let side = [dir[1]*mid[2]-dir[2]*mid[1], dir[2]*mid[0]-dir[0]*mid[2], dir[0]*mid[1]-dir[1]*mid[0]];
    const size = Math.hypot(...side) || 1;
    side = side.map(v => v/size*width);
    const p = (q,s) => q.map((v,i) => v+side[i]*s);
    this.tri(p(a,-1),p(b,-1),p(b,1),color,[[.5,0],[.5,0],[.5,1]]);
    this.tri(p(a,-1),p(b,1),p(a,1),color,[[.5,0],[.5,1],[.5,1]]);
  }
}

// A triangle shaded by its own facing, for organic shapes (branches, bows) built from loose triangles.
function shadedTri(mesh, a, b, c, color, k = 1) {
  const n = norm3(cross3([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]));
  if (n[1] < 0) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
  mesh.tri(a,b,c,tint(color,shade(n)*k));
}

// A box with chamfered edges and corners: reads as soft and rounded, like the gifts in the reference art.
function softBox(mesh, x, y, z, w, h, d, color, r = .045) {
  r = Math.min(r,w/4,h/4,d/4);
  const X = [x-w/2,x-w/2+r,x+w/2-r,x+w/2], Y = [y,y+r,y+h-r,y+h], Z = [z-d/2,z-d/2+r,z+d/2-r,z+d/2];
  const v = (i,j,k) => [X[i],Y[j],Z[k]];
  const q = (a,b,c,e,t) => mesh.quad(v(...a),v(...b),v(...c),v(...e),tint(color,t));
  q([1,3,1],[2,3,1],[2,3,2],[1,3,2],1.04); q([1,0,1],[2,0,1],[2,0,2],[1,0,2],.7);
  q([1,1,3],[2,1,3],[2,2,3],[1,2,3],.95); q([1,1,0],[2,1,0],[2,2,0],[1,2,0],.8);
  q([3,1,1],[3,1,2],[3,2,2],[3,2,1],.86); q([0,1,1],[0,1,2],[0,2,2],[0,2,1],.9);
  // Edges.
  q([1,3,2],[2,3,2],[2,2,3],[1,2,3],1); q([1,3,1],[2,3,1],[2,2,0],[1,2,0],.92);
  q([2,3,1],[2,3,2],[3,2,2],[3,2,1],.95); q([1,3,1],[1,3,2],[0,2,2],[0,2,1],.97);
  q([1,0,2],[2,0,2],[2,1,3],[1,1,3],.8); q([1,0,1],[2,0,1],[2,1,0],[1,1,0],.74);
  q([2,0,1],[2,0,2],[3,1,2],[3,1,1],.78); q([1,0,1],[1,0,2],[0,1,2],[0,1,1],.8);
  q([2,1,3],[3,1,2],[3,2,2],[2,2,3],.9); q([1,1,3],[0,1,2],[0,2,2],[1,2,3],.92);
  q([2,1,0],[3,1,1],[3,2,1],[2,2,0],.83); q([1,1,0],[0,1,1],[0,2,1],[1,2,0],.85);
  // Corners.
  for (const [i,k] of [[2,2],[1,2],[2,1],[1,1]]) {
    const ox = i === 2 ? 3 : 0, oz = k === 2 ? 3 : 0;
    mesh.tri(v(i,3,k),v(ox,2,k),v(i,2,oz),tint(color,.97));
    mesh.tri(v(i,0,k),v(ox,1,k),v(i,1,oz),tint(color,.76));
  }
}

// A flat satin ribbon following a path, width taken across `side`.
function ribbonStrip(mesh, path, side, width, color) {
  for (let i = 0; i < path.length-1; i++) {
    const a = path[i], b = path[i+1], o = side.map(c => c*width/2);
    const p = (q,s2) => [q[0]+o[0]*s2,q[1]+o[1]*s2,q[2]+o[2]*s2];
    shadedTri(mesh,p(a,-1),p(b,-1),p(b,1),color); shadedTri(mesh,p(a,-1),p(b,1),p(a,1),color);
  }
}

// A big bow: four folded loops, a knot and two tails with a V cut.
function bow(mesh, x, y, z, size, color, turn = 0) {
  mesh.with(GLOSS,() => {
    const width = size*.34;
    for (let k = 0; k < 4; k++) {
      const a = turn+k*TAU/4+TAU/8, dir = [Math.cos(a),0,Math.sin(a)], side = [-Math.sin(a),0,Math.cos(a)];
      const loop = [];
      for (let i = 0; i <= 12; i++) {
        const t = i/12*TAU, out = size*(1-Math.cos(t))/2*(k%2 ? .85 : 1), up = size*.38*Math.sin(t)+out*.5;
        loop.push([x+dir[0]*out,y+up+.01,z+dir[2]*out]);
      }
      ribbonStrip(mesh,loop,side,width,k%2 ? tint(color,.9) : color);
    }
    softBox(mesh,x,y,z,size*.36,size*.3,size*.36,tint(color,1.1),size*.08);
    for (const s2 of [-1,1]) {
      const a = turn+s2*.55+Math.PI/2, dir = [Math.cos(a),0,Math.sin(a)], side = [-Math.sin(a),0,Math.cos(a)];
      const tail = [[x,y+.02,z],[x+dir[0]*size*.7,y-size*.05,z+dir[2]*size*.7],[x+dir[0]*size*1.05,y-size*.32,z+dir[2]*size*1.05]];
      ribbonStrip(mesh,tail,side,width*.8,tint(color,.95));
    }
  });
}

function gift(mesh, x, y, z, w, h, d, color, ribbon, round = false, topped = false) {
  const print = PAPERS[Math.abs(Math.round(x*7.3+z*13.1+h*31+w*5))%PAPERS.length];
  const lid = Math.min(.14,h*.26);
  mesh.paint(print,() => {
    if (round) {
      const r = Math.min(w,d)/2;
      mesh.taper(x,y,z,r,r,h-lid*.7,color,18,0);
      mesh.taper(x,y+h-lid,z,r+.035,r+.035,lid,tint(color,1.06),18,0);
      mesh.taper(x,y+h,z,r+.035,0,.001,tint(color,1.1),18,0);
    } else {
      softBox(mesh,x,y,z,w,h-lid*.7,d,color,.04);
      softBox(mesh,x,y+h-lid,z,w+.05,lid,d+.05,tint(color,1.06),.03);
    }
  });
  // Wide satin ribbons over the sides and the top.
  const band = Math.min(w,d)*.17;
  mesh.paint(0,() => {
  mesh.with(GLOSS,() => {
    if (round) {
      const r = Math.min(w,d)/2;
      mesh.box(x,y,z,band,h+.012,r*2+.075,ribbon); mesh.box(x,y,z,r*2+.075,h+.014,band,ribbon);
    } else {
      mesh.box(x,y,z,band,h+.012,d+.068,ribbon);
      mesh.box(x,y,z,w+.068,h+.014,band,ribbon);
    }
  });
  const size = Math.min(w,d)*.36+.06;
  if (!topped) bow(mesh,x,y+h+.012,z,size,ribbon,(x*3+z*5)%1);
  // Name tag on a string, and a little snow on the lid.
  mesh.box(x+w*.3,y+h*.55,z+d/2+.045,.17,.11,.012,0xf4ead2,.2);
  mesh.line([x+w*.22,y+h,z+d/2+.04],[x+w*.3,y+h*.66,z+d/2+.05],.006,0xc8b48a);
  snowClump(mesh,x-w*.26,y+h+.01,z-d*.2,Math.min(.16,Math.min(w,d)*.13));
  });
}

function lights(mesh, x1, z1, x2, z2, y, count, sag) {
  let last;
  for (let i = 0; i < count; i++) {
    const fraction = i / (count - 1);
    const p = [x1 + (x2 - x1) * fraction, y - Math.sin(fraction * Math.PI) * sag, z1 + (z2 - z1) * fraction];
    if (last) mesh.line(last, p, 0.016, 0x445362);
    const color = BULBS[i % BULBS.length];
    // A socket and a round glass bulb hanging under the wire.
    mesh.box(p[0], p[1] - 0.09, p[2], 0.06, 0.08, 0.06, 0x2c3138);
    mesh.with(GLOW,() => mesh.ball(p[0], p[1] - 0.17, p[2], 0.075, color, 5, 3, 1.25));
    mesh.bulbs.push([p[0],p[1]-.17,p[2],color,.42]);
    last = p;
  }
}

// ---- Festive decor (see DECOR in arena.mjs). Flat pieces face along their thin side. ----
const RED = 0xc8323f, GOLD = 0xf2c14e, PINE = 0x1f5a3e, PINE2 = 0x2f7a52, COAL = 0x1c2128;
const BAUBLES = [0xd23a4a,0xf2c14e,0x3f7ee8,0xd9e2ec,0x9a4fd6,0x2fb58f];
function decorFrame(b) {
  const base = b.base || 0, H = b.h-base, facingZ = b.d <= b.w;
  const u = facingZ ? [1,0,0] : [0,0,1], n = facingZ ? [0,0,1] : [1,0,0];
  const at = (du, y, dn = 0) => [b.x+u[0]*du+n[0]*dn, base+y, b.z+u[2]*du+n[2]*dn];
  // A box laid out in the decor's own plane: du/dv from the centre bottom, wu wide, hv tall, t thick.
  const pbox = (mesh, du, y, wu, hv, t, color, dn = 0) => {
    const [x,,z] = at(du,0,dn);
    if (facingZ) mesh.box(x,base+y,z,wu,hv,t,color); else mesh.box(x,base+y,z,t,hv,wu,color);
  };
  return { base, H, W:Math.max(b.w,b.d), T:Math.min(b.w,b.d), u, n, at, pbox };
}
function wreath(mesh, b, i) {
  const f = decorFrame(b), c = f.at(0,f.H/2), R = Math.min(f.W,f.H)*.34;
  mesh.paint(NEEDLES,() => {
    mesh.tube(circle(c,R,f.u,[0,1,0],22),.1,PINE,7,true);
    mesh.tube(circle(f.at(0,f.H/2,.05),R*.86,f.u,[0,1,0],20),.07,PINE2,5,true);
    // Tufts of needles sticking out all round.
    for (let k = 0; k < 26; k++) {
      const a = k/26*TAU, out = k%2 ? 1.32 : .7, lift = (k%3-1)*.06;
      const p = [c[0]+f.u[0]*Math.cos(a)*R*out+f.n[0]*lift,c[1]+Math.sin(a)*R*out,c[2]+f.u[2]*Math.cos(a)*R*out+f.n[2]*lift];
      mesh.tube([[c[0]+f.u[0]*Math.cos(a)*R,c[1]+Math.sin(a)*R,c[2]+f.u[2]*Math.cos(a)*R],p],t => .05*(1-t)+.01,k%2 ? PINE : PINE2,4);
    }
  });
  mesh.tube(circle(c,R,f.u,[0,1,0],10,Math.PI*.15,Math.PI*.85),.05,SNOW,4);
  mesh.with(GLOSS,() => {
    for (let k = 0; k < 7; k++) { const a = .3+k*.82; mesh.ball(c[0]+f.u[0]*Math.cos(a)*R+f.n[0]*.12,c[1]+Math.sin(a)*R,c[2]+f.u[2]*Math.cos(a)*R+f.n[2]*.12,.05,k%3 ? RED : GOLD,6,4); }
  });
  // Red bow at the bottom: two loops, a knot and two tails.
  const knot = [c[0]+f.n[0]*.1,c[1]-R,c[2]+f.n[2]*.1];
  for (const side of [-1,1]) {
    mesh.tube(circle([knot[0]+f.u[0]*side*.12,knot[1]+.02,knot[2]+f.u[2]*side*.12],.1,f.u,[0,1,0],10),.03,i%2 ? RED : GOLD,5,true);
    mesh.tube([knot,[knot[0]+f.u[0]*side*.1,knot[1]-.2,knot[2]+f.u[2]*side*.1],[knot[0]+f.u[0]*side*.16,knot[1]-.3,knot[2]+f.u[2]*side*.16]],.025,i%2 ? RED : GOLD,4);
  }
  mesh.ball(...knot,.05,i%2 ? RED : GOLD,6,4);
}
function stocking(mesh, b, i) {
  const f = decorFrame(b), main = i%3 === 0 ? RED : i%3 === 1 ? 0x2c7a4e : 0x2f5fb8, t = f.T*.8;
  mesh.paint(PAPER,() => {
    f.pbox(mesh,-.05,.2,.26,.42,t,main);                  // leg
    f.pbox(mesh,.06,.06,.42,.18,t,main);                  // foot
    f.pbox(mesh,-.05,.3,.27,.05,t+.01,0xf4f1ea);          // stripes
    f.pbox(mesh,-.05,.45,.27,.05,t+.01,0xf4f1ea);
    f.pbox(mesh,.22,.06,.1,.18,t+.01,0xf4f1ea);           // toe
    f.pbox(mesh,-.18,.05,.1,.12,t+.01,0xf4f1ea);          // heel
  });
  mesh.paint(SNOWY,() => f.pbox(mesh,-.05,.6,.34,.14,t+.05,SNOW)); // fluffy cuff
  mesh.tube(circle(f.at(-.15,.72),.05,f.u,[0,1,0],8),.012,0x5a3e2c,4,true); // hanging loop
  mesh.with(GLOSS,() => mesh.ball(...f.at(-.05,.62,t/2+.03),.035,GOLD,6,4));
}
function star(mesh, b, i) {
  const f = decorFrame(b), c = f.at(0,f.H*.47), R = Math.min(f.W,f.H)*.47, r = R*.42, t = f.T*.5;
  const point = (k, dn) => { const a = Math.PI/2+k*Math.PI/5, rr = k%2 ? r : R; return [c[0]+f.u[0]*Math.cos(a)*rr+f.n[0]*dn,c[1]+Math.sin(a)*rr,c[2]+f.u[2]*Math.cos(a)*rr+f.n[2]*dn]; };
  const gold = i%2 ? GOLD : 0xf6e7a6;
  mesh.with(GLOSS,() => {
    for (let k = 0; k < 10; k++) {
      // Each point is a little pyramid: raised centre gives the star its facets.
      const front = [c[0]+f.n[0]*t,c[1],c[2]+f.n[2]*t], back = [c[0]-f.n[0]*t,c[1],c[2]-f.n[2]*t];
      mesh.tri(front,point(k,0),point(k+1,0),tint(gold,k%2 ? 1.05 : .86));
      mesh.tri(back,point(k,0),point(k+1,0),tint(gold,k%2 ? .8 : .7));
    }
  });
  mesh.line(f.at(0,f.H*.47+R),f.at(0,f.H),.01,0x5a3e2c);
  mesh.with(GLOW,() => mesh.ball(...c,.06,0xfff3c4,6,4));
  mesh.bulbs.push([c[0],c[1],c[2],0xffe08a,.5]);
}
function candy(mesh, b, i) {
  const f = decorFrame(b), r = .055;
  const path = [f.at(0,.05),f.at(0,.62)];
  for (let k = 1; k <= 8; k++) { const a = Math.PI*k/8; path.push(f.at(-.12+Math.cos(a)*.12,.62+Math.sin(a)*.14)); }
  mesh.with(GLOSS,() => mesh.tube(path,r,t => Math.floor(t*14)%2 ? 0xf4f1ea : (i%2 ? RED : 0x2c9a5a),7));
  mesh.ball(...path[0],r,0xf4f1ea,6,4);
}
function bauble(mesh, b, i) {
  const f = decorFrame(b), R = Math.min(b.w,b.d)*.46, cy = f.base+R+.02, color = BAUBLES[i%BAUBLES.length];
  mesh.with(GLOSS,() => {
    mesh.ball(b.x,cy,b.z,R,color,12,8);
    mesh.tube(circle([b.x,cy,b.z],R*1.01,[1,0,0],[0,0,1],18),.018,i%2 ? 0xf4f1ea : GOLD,4,true);
    mesh.taper(b.x,cy+R*.92,b.z,R*.28,R*.24,.08,GOLD,8);
  });
  mesh.tube(circle([b.x,cy+R+.14,b.z],.05,[1,0,0],[0,1,0],8),.012,0x8a7a5a,4,true);
  mesh.line([b.x,cy+R+.19,b.z],[b.x,b.h,b.z],.008,0x445362);
}
function bell(mesh, b, i) {
  const base = b.base || 0, R = Math.min(b.w,b.d)*.46, color = i%2 ? GOLD : 0xd9dfe6;
  mesh.with(GLOSS,() => {
    mesh.taper(b.x,base+.06,b.z,R,R*.9,.06,color,12);
    mesh.taper(b.x,base+.12,b.z,R*.9,R*.52,.26,color,12);
    mesh.taper(b.x,base+.38,b.z,R*.52,R*.2,.08,color,12);
    mesh.ball(b.x,base+.05,b.z,.06,0x8a6a2a,6,4);
  });
  // Ribbon bow and two holly leaves on top.
  for (const s2 of [-1,1]) {
    mesh.tube(circle([b.x+s2*.08,base+.5,b.z],.06,[1,0,0],[0,1,0],10),.018,RED,4,true);
    mesh.box(b.x+s2*.07,base+.44,b.z+.04,.12,.02,.06,0x2c7a4e,s2*.5);
  }
  mesh.ball(b.x,base+.48,b.z,.03,RED,6,4);
  mesh.line([b.x,base+.52,b.z],[b.x,b.h,b.z],.008,0x445362);
}
function sled(mesh, b, i) {
  const along = b.w >= b.d, L = Math.max(b.w,b.d), Wd = Math.min(b.w,b.d);
  const P = (a, y, s2) => along ? [b.x+a,y,b.z+s2] : [b.x+s2,y,b.z+a];
  const runner = i%2 ? 0x8f2f2a : 0x3b4f63, wood = 0xb5733f;
  for (const s2 of [-Wd*.38,Wd*.38]) {
    const path = [P(-L/2+.05,.04,s2)];
    for (let k = 0; k <= 6; k++) path.push(P(L/2-.25+Math.sin(k/6*Math.PI*.9)*.2,.04+(1-Math.cos(k/6*Math.PI*.9))*.18,s2));
    mesh.with(GLOSS,() => mesh.tube(path,.03,runner,5));
    for (const a of [-L*.32,0,L*.28]) mesh.line(P(a,.04,s2),P(a,.3,s2),.025,runner);
  }
  mesh.paint(TIMBER,() => {
    for (let k = 0; k < 5; k++) { const a = -L*.4+k*L*.17; const c = P(a,.3,0); mesh.box(c[0],c[1],c[2],along ? L*.13 : Wd*.95,.05,along ? Wd*.95 : L*.13,k%2 ? wood : 0xc58650); }
    for (const s2 of [-Wd*.44,Wd*.44]) { const c = P(-.05,.36,s2); mesh.box(c[0],c[1],c[2],along ? L*.82 : .05,.06,along ? .05 : L*.82,0x8a5432); }
  });
  mesh.tube([P(L/2-.08,.4,0),P(L/2+.06,.28,.05),P(L/2,.1,.12)],.012,0xd9c79a,4);
  mesh.paint(SNOWY,() => { const c = P(-.1,.35,0); mesh.box(c[0],c[1],c[2],along ? L*.5 : Wd*.6,.04,along ? Wd*.6 : L*.5,SNOW); });
}
function mailbox(mesh, b, i) {
  const along = b.w >= b.d, W = Math.max(b.w,b.d)*.9, D = Math.min(b.w,b.d)*.85, red = 0xc62f35;
  mesh.box(b.x,0,b.z,.1,.42,.1,0x2a2f38);
  mesh.box(b.x,0,b.z,.34,.04,.3,0x2a2f38);
  mesh.paint(PANEL,() => mesh.box(b.x,.42,b.z,along ? W : D,.62,along ? D : W,red));
  // Rounded roof as a half cylinder.
  const len = along ? D : W, R = (along ? W : D)/2;
  for (let k = 0; k < 8; k++) {
    const a0 = k/8*Math.PI, a1 = (k+1)/8*Math.PI;
    const p = (a, s2) => along ? [b.x+Math.cos(a)*R,1.04+Math.sin(a)*R*.5,b.z+s2*len/2] : [b.x+s2*len/2,1.04+Math.sin(a)*R*.5,b.z+Math.cos(a)*R];
    mesh.quad(p(a0,-1),p(a1,-1),p(a1,1),p(a0,1),tint(red,shade(along ? [Math.cos((a0+a1)/2),Math.sin((a0+a1)/2),0] : [0,Math.sin((a0+a1)/2),Math.cos((a0+a1)/2)])));
    mesh.tri([along ? b.x : b.x-len/2,1.04,along ? b.z-len/2 : b.z],p(a0,-1),p(a1,-1),tint(red,.85));
    mesh.tri([along ? b.x : b.x+len/2,1.04,along ? b.z+len/2 : b.z],p(a0,1),p(a1,1),tint(red,.85));
  }
  mesh.paint(SNOWY,() => mesh.box(b.x,1.04+R*.48,b.z,along ? W*.6 : len*.9,.06,along ? len*.9 : W*.6,SNOW));
  const front = along ? [b.x,0,b.z+D/2+.01] : [b.x+D/2+.01,0,b.z];
  mesh.box(front[0],.86,front[2],along ? W*.6 : .03,.06,along ? .03 : W*.6,COAL);       // letter slot
  mesh.with(GLOSS,() => mesh.box(front[0],.58,front[2],along ? .16 : .03,.16,along ? .03 : .16,GOLD)); // emblem
  mesh.box(front[0],.48,front[2],along ? W*.7 : .02,.03,along ? .02 : W*.7,GOLD);
}
function barrel(mesh, b, i) {
  const R = Math.min(b.w,b.d)*.44, wood = i%2 ? 0x8a5432 : 0x9c6236;
  mesh.paint(PLANK,() => {
    mesh.taper(b.x,0,b.z,R*.88,R,.3,wood,12);
    mesh.taper(b.x,.3,b.z,R,R,.36,wood,12);
    mesh.taper(b.x,.66,b.z,R,R*.88,.3,wood,12);
  });
  for (const [y,rr] of [[.06,.9],[.28,1],[.66,1],[.88,.9]]) mesh.taper(b.x,y,b.z,R*rr+.015,R*rr+.015,.05,0x3a3f45,12);
  mesh.paint(PLANK,() => mesh.taper(b.x,.94,b.z,R*.86,R*.86,.02,0x6e4326,12));
  mesh.paint(SNOWY,() => mesh.taper(b.x,.96,b.z,R*.8,R*.45,.08,SNOW,10));
}
function lantern(mesh, b, i) {
  const s2 = Math.min(b.w,b.d)*.7;
  mesh.box(b.x,0,b.z,s2+.06,.06,s2+.06,0x2a2f38);
  mesh.with(GLOW,() => mesh.box(b.x,.06,b.z,s2*.8,.34,s2*.8,i%2 ? 0xffc46b : 0xffb057));
  for (const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) mesh.box(b.x+dx*s2/2,.06,b.z+dz*s2/2,.03,.36,.03,0x2a2f38);
  mesh.box(b.x,.4,b.z,s2+.04,.04,s2+.04,0x2a2f38);
  mesh.taper(b.x,.44,b.z,s2*.72,s2*.12,.16,0x2a2f38,4,Math.PI/4);
  mesh.tube(circle([b.x,.66,b.z],.05,[1,0,0],[0,1,0],8),.012,0x2a2f38,4,true);
  mesh.paint(SNOWY,() => mesh.taper(b.x,.5,b.z,s2*.45,s2*.1,.06,SNOW,4,Math.PI/4));
  mesh.bulbs.push([b.x,.24,b.z,0xffb45a,.9]);
}
function snowman(mesh, { x, z }, n) {
  const turn = n*1.3, fx = Math.sin(turn), fz = Math.cos(turn), sx = Math.cos(turn), sz = -Math.sin(turn);
  const F = (r, y, side = 0) => [x+fx*r+sx*side, y, z+fz*r+sz*side];
  const white = 0xf6f9fc;
  // A soft drift it stands in, then three smooth snowballs, slightly squashed by their own weight.
  mesh.ball(x,.02,z,.62,white,16,6,.18);
  mesh.ball(x,.4,z,.44,white,20,14,.92);
  mesh.ball(x,1.0,z,.33,white,18,12,.95);
  mesh.ball(x,1.47,z,.25,white,16,12);
  // Coal eyes with a glint, a carved carrot nose and a coal smile.
  for (const side of [-1,1]) {
    mesh.ball(...F(.21,1.55,side*.085),.032,COAL,8,6);
    mesh.with(GLOW,() => mesh.ball(...F(.24,1.565,side*.085-.008),.007,0xffffff,4,3));
  }
  mesh.tube([F(.225,1.47),F(.33,1.462),F(.43,1.452),F(.52,1.445)],t => .05*(1-t)+.004,t => t%.34 < .17 ? 0xf08a3a : 0xe07a2c,8);
  for (let k = 0; k < 7; k++) { const side = (k-3)*.045; mesh.ball(...F(.235-Math.abs(side)*.35,1.39+side*side*5,side),.02,COAL,6,4); }
  for (const [y,r] of [[1.13,.31],[.99,.335],[.85,.3]]) mesh.ball(...F(r,y),.034,COAL,7,5);
  // Knitted striped scarf with two hanging ends and a fringe.
  const scarf = [RED,0x2f7a52,0x3f63b0,0xd9a640][n%4], stripe = 0xf4f1ea;
  mesh.paint(0,() => {
    mesh.tube(circle([x,1.25,z],.255,[1,0,0],[0,0,1],20),.065,t => Math.floor(t*20)%4 === 0 ? stripe : scarf,8,true);
    const knot = F(.2,1.24,.13);
    mesh.ball(...knot,.075,scarf,8,6);
    for (const [dx,len] of [[.02,.42],[.14,.34]]) {
      const top = F(.22,1.2,.13+dx), bottom = F(.3+dx*.4,1.2-len,.12+dx*1.6);
      const pts = [top,F(.27,1.2-len*.5,.13+dx*1.2),bottom];
      for (let k = 0; k < 2; k++) ribbonStrip(mesh,[pts[k],pts[k+1]],[sx,0,sz],.12,k ? stripe : scarf);
      for (let f = -2; f <= 2; f++) mesh.line([bottom[0]+sx*f*.024,bottom[1],bottom[2]+sz*f*.024],[bottom[0]+sx*f*.024,bottom[1]-.06,bottom[2]+sz*f*.024],.008,scarf);
    }
  });
  // Stick arms with twigs and knitted mittens.
  for (const side of [-1,1]) {
    const from = F(0,1.12,side*.3), mid = F(.06,1.3,side*.58), to = F(.1,1.45,side*.8);
    mesh.paint(BARK,() => {
      mesh.tube([from,mid,to],t => .032*(1-t)+.012,0x5a3e2c,6);
      mesh.tube([mid,F(.13,1.46,side*.6)],.011,0x5a3e2c,4);
      mesh.tube([F(.08,1.38,side*.69),F(.16,1.4,side*.74)],.009,0x5a3e2c,4);
    });
    mesh.paint(0,() => {
      mesh.ball(...F(.11,1.48,side*.83),.065,scarf,8,6,1.1);
      mesh.ball(...F(.15,1.5,side*.79),.03,scarf,6,4);
      mesh.taper(...F(.1,1.4,side*.81),.05,.055,.05,stripe,8);
    });
  }
  // Top hat with a red band and a holly sprig, a little snow on the brim.
  mesh.taper(x,1.66,z,.26,.25,.035,0x23262f,18);
  mesh.taper(x,1.69,z,.165,.155,.21,0x23262f,18);
  mesh.taper(x,1.9,z,.157,0,.002,0x2c3038,18);
  mesh.taper(x,1.71,z,.17,.165,.055,0xc8323f,18);
  for (const s2 of [-1,1]) mesh.box(...F(.15,1.74,.05+s2*.04),.08,.012,.04,PINE2,turn+s2*.7);
  for (const k of [0,1,2]) mesh.ball(...F(.165,1.755,.05+(k-1)*.025),.018,RED,5,3);
  mesh.taper(...F(-.1,1.69,-.12),.06,.0,.025,0xf4f8fb,8);
}

// A soft lump of snow: a flattened dome with gentle, bright shading (plain balls read as grey pebbles).
function snowClump(mesh, x, y, z, r) {
  const seg = 8, top = [x,y+r*.42,z];
  const ring = (k, rr, h) => Array.from({ length:seg },(_,i) => { const a = i*TAU/seg+k*.3; return [x+Math.cos(a)*rr,y+h,z+Math.sin(a)*rr]; });
  const r0 = ring(0,r,-r*.05), r1 = ring(1,r*.82,r*.24), r2 = ring(2,r*.45,r*.38);
  for (let i = 0; i < seg; i++) {
    const j = (i+1)%seg;
    mesh.quad(r0[i],r0[j],r1[j],r1[i],tint(0xf4f8fb,.9+.06*Math.cos(i)));
    mesh.quad(r1[i],r1[j],r2[j],r2[i],tint(0xf4f8fb,.98));
    mesh.tri(r2[i],r2[j],top,0xf7fafc);
  }
}

// Paints the fir branch used on every tree: a twig along x, needles fanning forward on both sides, darker
// underneath, and snow resting on the upper side (texture top). Drawn on a canvas once per page.
function paintBranch() {
  const W = 256, H = 128, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d'), rnd = rng(77);
  g.lineCap = 'round';
  const greens = ['#123f2c','#17503a','#1d6045','#256f50','#2f8060','#3a9068'];
  const needles = (x0, y0, ang, len, tone, count, spread, width) => {
    for (let i = 0; i < count; i++) {
      const t = i/count, x = x0+Math.cos(ang)*len*t, y = y0+Math.sin(ang)*len*t, reach = (1-t*.7)*spread;
      for (const side of [-1,1]) {
        const a = ang+side*(.9+rnd()*.35), l = reach*(.75+rnd()*.4);
        g.strokeStyle = greens[Math.min(greens.length-1,Math.max(0,tone+Math.floor(rnd()*2)-(side > 0 ? 0 : 1)))];
        g.lineWidth = width*(.8+rnd()*.5);
        g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l+Math.cos(ang)*l*.45,y+Math.sin(a)*l+Math.sin(ang)*l*.45); g.stroke();
      }
    }
  };
  // Main twig with side shoots, painted back to front: dark long needles first, bright short ones on top.
  const shoots = [[34,-.75],[64,.7],[92,-.62],[124,.6],[152,-.55],[182,.5],[208,-.45]];
  for (const pass of [0,1,2]) {
    const tone = pass*2, spread = [40,32,22][pass], width = [3.2,2.6,2][pass];
    needles(6,H/2,0,244,tone,90,spread,width);
    for (const [x,a] of shoots) needles(x,H/2,a*.9,(250-x)*.34,tone,22,spread*.62,width*.9);
  }
  g.strokeStyle = '#3e2a1e'; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(4,H/2); g.lineTo(248,H/2); g.stroke();
  // Snow lying along the upper side of the twig: one wavy, broken ridge that thins towards the tip.
  const ridge = [];
  for (let x = 14; x < 232; x += 3) ridge.push([x,H/2-9-Math.sin(x*.09)*3-rnd()*2.5,Math.max(2.2,7.5-x/40)]);
  const gaps = ridge.map((_,k) => Math.sin(k*.37)+Math.sin(k*.11+2) < -.9);
  for (const [colour,dy,grow] of [['rgba(140,170,200,.85)',2.2,1],['#eef5fb',0,1],['#ffffff',-1.3,.55]]) {
    g.fillStyle = colour;
    ridge.forEach(([x,y,r],k) => { if (gaps[k]) return; g.beginPath(); g.ellipse(x,y+dy,r*1.25*grow,r*.62*grow,0,0,TAU); g.fill(); });
  }
  return c;
}

// A fir bough as two crossed, drooping cards with the painted branch; the snowy side of each faces up.
function branchCards(mesh, x, y, z, a, len, droop, width, shade, tips) {
  const dir = [Math.cos(a),0,Math.sin(a)], side = [-Math.sin(a),0,Math.cos(a)];
  const at = t => [x+dir[0]*len*t, y-droop*t*t+.05*Math.sin(t*Math.PI), z+dir[2]*len*t];
  const color = tint(0x8f8f8f,shade);
  mesh.paint(BRANCH,() => {
    for (const tilt of [.5,-.5]) {
      const s2 = [side[0]*Math.cos(tilt),Math.sin(Math.abs(tilt)),side[2]*Math.cos(tilt)].map(v => v*width/2);
      // The edge that sits higher gets the top of the texture (the snowy side).
      const up = tilt > 0 ? 1 : -1, e = s2.map((v,k) => k === 1 ? v : v*up);
      for (let k = 0; k < 3; k++) {
        const t0 = k/3, t1 = (k+1)/3, p0 = at(t0), p1 = at(t1);
        const A = [p0[0]+e[0],p0[1]+e[1],p0[2]+e[2]], B = [p1[0]+e[0],p1[1]+e[1],p1[2]+e[2]];
        const C = [p1[0]-e[0],p1[1]-e[1]*2.2,p1[2]-e[2]], D = [p0[0]-e[0],p0[1]-e[1]*2.2,p0[2]-e[2]];
        mesh.tri(A,B,C,color,[[t0,0],[t1,0],[t1,1]]);
        mesh.tri(A,C,D,color,[[t0,0],[t1,1],[t0,1]]);
      }
    }
  });
  tips?.push(at(.86));
}

// Fir made of tiers of drooping branch cards round a dark core, like the town tree in the reference art.
function fir(mesh, x, z, height, radius, tiers, rnd, tips) {
  mesh.paint(0,() => mesh.taper(x,height*.08,z,radius*.55,.04,height*.88,0x173f2f,12));
  for (let j = 0; j < tiers; j++) {
    const f = j/tiers, y = height*(.12+f*.82), r = radius*(1-f*.9)+.2, count = Math.max(7,Math.round(7+r*5));
    for (let k = 0; k < count; k++) {
      const a = k/count*TAU+j*.61+(rnd()-.5)*.3, len = r*(.9+rnd()*.3);
      branchCards(mesh,x+Math.cos(a)*.05,y,z+Math.sin(a)*.05,a,len,.25+len*.32,.55+len*.26,.82+rnd()*.3,tips);
    }
  }
  // Top shoot.
  for (let k = 0; k < 5; k++) branchCards(mesh,x,height*.97,z,k*TAU/5,radius*.2+.2,.25,.35,1,null);
  mesh.paint(0,() => mesh.taper(x,height*.95,z,.07,0,height*.09,0x2b7656,6));
}

function tree(mesh) {
  const rnd = rng(512), tips = [];
  mesh.taper(0,0,0,2.5,2.45,0.32,0x587280,12);
  mesh.taper(0,0.32,0,2.46,2.35,0.1,SNOW,12);
  // Wooden planter crate round the trunk, snow on its rim.
  mesh.paint(TIMBER,() => {
    softBox(mesh,0,.36,0,2.1,.75,2.1,0x8a5a3c,.06);
    for (const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) mesh.box(dx*1.02,.36,dz*1.02,.16,.82,.16,0x6a452e);
  });
  mesh.box(0,1.1,0,2.18,.07,2.18,SNOW);
  mesh.paint(BARK,() => mesh.box(0,0.9,0,0.55,1.4,0.55,0x755441));
  fir(mesh,0,0,8.7,3.7,13,rnd,tips);
  // Glossy baubles hanging under the bough tips, each with a cap and a thread.
  tips.sort(() => rnd()-.5);
  tips.slice(0,58).forEach(([tx,ty,tz],k) => {
    const r = .13+rnd()*.07, color = BAUBLES[k%BAUBLES.length];
    mesh.line([tx,ty,tz],[tx,ty-.16,tz],.006,0xd9c79a);
    mesh.taper(tx,ty-.2,tz,.04,.035,.05,GOLD,6);
    mesh.with(GLOSS,() => mesh.ball(tx,ty-.2-r,tz,r,color,12,8));
  });
  // A spiral garland of warm bulbs from the top down.
  let last;
  for (let t = 0; t <= 1.0001; t += 1/150) {
    const y = 8.2-t*7.0, r = (3.7*(1-((y-1.0)/8.7-.12)/.8*.9)+.12)*.78+.15, a = t*TAU*5.2;
    const p = [Math.cos(a)*r,y-Math.sin(t*TAU*26)*.05,Math.sin(a)*r];
    if (last) mesh.line(last,p,.012,0x2a3a2c);
    const k = Math.round(t*150);
    if (k % 2 === 0) {
      const color = [0xffd27a,0xffe9b0,0xffb347][k%3];
      mesh.with(GLOW,() => mesh.ball(p[0],p[1]-.06,p[2],.06,color,5,3,1.2));
      if (k % 4 === 0) mesh.bulbs.push([p[0],p[1]-.06,p[2],color,.36]);
    }
    last = p;
  }
  // Golden star with depth: two faces and a rim, glowing.
  mesh.with(GLOW,() => {
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10, b = (i + 1) * TAU / 10;
      const p = (angle, r, zz) => [Math.sin(angle) * r, 9.0 + Math.cos(angle) * r, zz];
      const ra = i % 2 ? 0.32 : 0.72, rb = i % 2 ? 0.72 : 0.32, col = i % 2 ? 0xffcf68 : 0xffe5a0;
      mesh.tri([0,9.0,0.18], p(a,ra,.08), p(b,rb,.08), col);
      mesh.tri([0,9.0,-0.18], p(a,ra,-.08), p(b,rb,-.08), col);
      mesh.quad(p(a,ra,.08),p(b,rb,.08),p(b,rb,-.08),p(a,ra,-.08),tint(col,.85));
    }
  });
  mesh.bulbs.push([0,9.0,0,0xffd780,2.2]);
  mesh.lamps.push([0,4.2,0,1,.78,.42,9]);
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + .2, rr = 1.55+(i%2)*.35;
    gift(mesh, Math.sin(a) * rr, 0.42, Math.cos(a) * rr, 0.5+(i%3)*.08, 0.38+(i%2)*.1, 0.52,
      [0xb03a4a,0x2f8a83,0x3f63b0,0xd9a640,0x7a4bb0][i%5], [0xf2c14e,0xe9f0f4,0xc8323f][i%3], i%4 === 1);
  }
}

function stall(mesh, b, n) {
  const { x, z, w, d, h } = b;
  mesh.paint(TIMBER,() => {
    mesh.box(x,0,z,w,h - 0.61,d,0x7a5238);
    mesh.box(x,.12,z,w + 0.04,.82,d + 0.06,0x9a6842);
    for (const sx of [-1,1]) mesh.box(x+sx*(w/2+.02),0,z+d/2+.05,.14,h-.5,.14,0x6a452e);
  });
  mesh.box(x,.86,z,w + 0.08,.07,d + 0.1,n % 2 ? 0x2f7a52 : 0xa8323a);
  for (let i = -2; i <= 2; i++) {
    const offset = i * w * 0.17;
    mesh.with(GLOW,() => mesh.box(x+offset,1.08,z+d/2,w*0.124,0.99,0.06,i % 3 ? 0xffb370 : 0xe5885c));
    mesh.box(x+offset,1.55,z+d/2+0.032,w*0.13,0.063,0.068,0x564154);
    mesh.box(x+offset,.9,z-d/2,w*0.12,0.9,0.07,0xc48359);
  }
  mesh.paint(TIMBER,() => mesh.box(x,0.84,z+d/2,w + 0.09,0.14,0.23,0x9b6a46));
  // Goods on the counter: mugs of mulled wine, gingerbread, jars of honey.
  for (let k = 0; k < Math.floor(w/.55); k++) {
    const gx = x-w/2+.35+k*.55, gz = z+d/2+.02, kind = (k+n)%3;
    if (kind === 0) { mesh.taper(gx,.98,gz,.07,.075,.12,0xf4ead2,8); mesh.taper(gx,1.09,gz,.06,.06,.01,0x7a1e2c,8); }
    if (kind === 1) mesh.box(gx,.98,gz,.2,.04,.13,0xb5733f,.3);
    if (kind === 2) { mesh.with(GLOSS,() => mesh.taper(gx,.98,gz,.06,.06,.13,0xe0a23a,8)); mesh.taper(gx,1.11,gz,.065,.065,.03,0xc8323f,8); }
  }
  mesh.lamps.push([x,1.7,z+d/2+1.3,1,.62,.34,6.5]);
  const top = h + 0.3;
  const stripe = n % 2 ? 0x2f8a5a : 0xc8323f;
  for (let i = 0; i < 10; i++) {
    const left = x - w/2 - .17 + i * (w + .34) / 10;
    const right = left + (w + .34) / 10;
    const color = i % 2 ? stripe : 0xeee6d6;
    mesh.quad([left,h-.52,z+d/2+.29],[right,h-.52,z+d/2+.29],[right,top,z],[left,top,z],color);
    mesh.quad([left,h-.52,z-d/2-.29],[right,h-.52,z-d/2-.29],[right,top,z],[left,top,z],tint(color,0.8));
    // Scalloped valance hanging from the front edge.
    for (const k of [0,1]) {
      const a = left+(right-left)*k/2, c = left+(right-left)*(k+1)/2;
      mesh.tri([a,h-.52,z+d/2+.3],[c,h-.52,z+d/2+.3],[(a+c)/2,h-.72,z+d/2+.3],color);
    }
  }
  // Wooden sign board on top of the awning.
  mesh.paint(TIMBER,() => {
    mesh.box(x,top-.02,z,w*.62,.5,.08,0x8a5c3c);
    for (const sx of [-1,1]) mesh.box(x+sx*w*.27,top-.25,z,.07,.3,.07,0x5a3b28);
  });
  mesh.box(x,top+.47,z,w*.6,.06,.14,SNOW);
  facePlate(mesh,{ x, z:z+.045, nx:0, nz:1, tx:1, tz:0 },0,top+.08,w*.48,.3,.01,n % 2 ? 0xf2c14e : 0xe9e2cf);
  // Snow resting on the upper half of both roof slopes.
  for (const side of [-1,1]) {
    const edge = z + side*(d/2+.29)*.5, low = h-.52+(top-h+.52)*.5;
    mesh.quad([x-w/2-.2,low+.05,edge],[x+w/2+.2,low+.05,edge],[x+w/2+.2,top+.06,z],[x-w/2-.2,top+.06,z],SNOW);
  }
  for (const side of [-1,1]) {
    const sideX = x + side * (w / 2 + .14);
    mesh.tri([sideX,h-.52,z-d/2-.28],[sideX,h-.52,z+d/2+.28],[sideX,top,z],0x835563);
    lights(mesh,x-w/2,z+side*(d/2+.28),x+w/2,z+side*(d/2+.28),h-.5,9,.13);
  }
}

function train(mesh, { x, z, w, d, h }, i, purple = false) {
  const color = purple ? (i % 2 ? 0x514d86 : 0x3d647f) : (i % 2 ? 0x4c8988 : 0x975461);
  mesh.box(x,0,z,w*.9,.46,d,0x253c4c);
  mesh.box(x,.43,z,w,h-.55,d,color);
  mesh.box(x,h-.12,z,w+.12,.14,d+.08,SNOW);
  mesh.box(x,.71,z,w+.045,.16,d+.05,0xf3b76c);
  for (let k = -d / 2 + 0.8; k < d / 2 - 0.35; k += 1.26) {
    for (const side of [-1,1]) {
      mesh.box(x+side*w/2,1.62,z+k,.07,.63,.79,0x2c3d4a);
      const lit = k % 3 < 1;
      mesh.with(lit ? GLOW : GLOSS,() => mesh.box(x+side*(w/2+.04),1.69,z+k,.065,.48,.66,lit ? 0xeaa56e : 0x6d9cae));
    }
  }
  mesh.box(x,.94,z+d/2,.84,1.58,.08,0x243b4b);
  mesh.with(GLOW,() => mesh.box(x,1.85,z+d/2+.04,.55,.49,.08,0xf3ac78));
  mesh.lamps.push([x,1.9,z+d/2+.9,1,.66,.36,4.8]);
  lights(mesh,x-w/2,z+d/2+.12,x+w/2,z+d/2+.12,h-.2,7,.1);
}

function portal(mesh, { x,z }) {
  mesh.box(x,0,z,5.2,.42,3.2,0x3e5068);
  mesh.box(x,.43,z,5.03,.17,3.05,0x9baacb);
  mesh.box(x,.59,z,4.65,3.4,2.1,0x433876);
  for (const face of [-1,1]) {
    const level = z+face*1.085;
    for (let i=0;i<6;i++) {
      mesh.box(x,.68+i*.16,z,4.9-i*.3,.13,2.72-i*.09,i%2?0x7982a7:0x515b86);
    }
    for (const side of [-1,1]) {
      mesh.box(x+side*2.22,.64,z,.77,3.5,2.94,0x596d92);
      mesh.with(GLOW,() => mesh.box(x+side*2.22,1.08,z+face*1.48,.26,2.56,.072,0x8585ed));
      mesh.box(x+side*2.22,3.88,z,.8,.26,3.14,0xc4d6eb);
    }
    const at = (a,r,height=.0) => [x+Math.cos(a)*r*1.96,2.47+Math.sin(a)*r*1.56,level+face*height];
    mesh.with(GLOW,() => {
      for (let i=0;i<16;i++) {
        const a = (i+.5)*TAU/16, b = (i+1.5)*TAU/16;
        const edge = i%4 === 0 ? 0xc8faff : i%2 ? 0xc887fb : 0x88c6ff;
        mesh.quad(at(a,1,.02),at(b,1,.02),at(b,.87,.047),at(a,.87,.047),edge);
        mesh.quad(at(a,.87,.047),at(b,.87,.047),at(b,.53,.035),at(a,.53,.035),i%2?0x5c4db3:0x4c64b4);
        mesh.tri(at(a,.53,.035),at(b,.53,.035),[x,2.47,level+face*.024],i%2?0x292956:0x213051);
      }
    });
    mesh.lamps.push([x,2.4,z+face*2.6,.62,.42,1,10]);
    mesh.bulbs.push([x,2.47,level+face*.3,0x9c8bff,3.2]);
  }
  mesh.box(x,3.85,z,5.2,.72,2.95,0x555d87);
  mesh.box(x,4.56,z,5.47,.15,3.15,SNOW);
  mesh.with(GLOW,() => {
    mesh.box(x,4.17,z+1.49,4.05,.11,.07,0xa0deff);
    mesh.box(x,4.17,z-1.49,4.05,.11,.07,0xa0deff);
  });
}

// A snowy little house: textured walls on a stone plinth, a gable roof with shingles and a snow cap,
// framed windows with sills and shutters, a door with a wreath and a lamp, a chimney, eave lights.
const FACADES = [
  [0xe2d2b4,PLASTER],[0xa9483a,BRICK],[0x9a6a4a,PLANK],[0xd8c4a0,PLASTER],[0xb8573f,BRICK],
  [0x8e3f36,BRICK],[0xeadfca,PLASTER],[0x7d8a6a,PLANK],[0xcfae84,PLASTER],[0x9b5a3e,BRICK],
];
const ROOFS = [0x7a2e2a,0x4a4f5c,0x5b3a2a,0x2f4a57,0x6b5040];
const BEAM = 0x4b3324;
// A straight strip on a house face from (t0,y0) to (t1,y1): timber framing, braces.
function faceStrip(mesh, f, t0, y0, t1, y1, width, out, color) {
  const dt = t1-t0, dy = y1-y0, l = Math.hypot(dt,dy) || 1, nt = -dy/l*width/2, ny = dt/l*width/2;
  const at = (t,y) => [f.x+f.tx*t+f.nx*out,y,f.z+f.tz*t+f.nz*out];
  mesh.quad(at(t0-nt,y0-ny),at(t1-nt,y1-ny),at(t1+nt,y1+ny),at(t0+nt,y0+ny),color);
}
const SHUTTERS = [0x2f6a4f,0x7a2b2b,0x2c4f7a,0x3c3c3c,0x9a6b2c];
function facePlate(mesh, f, t, y, w, h, out, color) {
  const cx = f.x+f.tx*t+f.nx*out, cz = f.z+f.tz*t+f.nz*out;
  const ax = f.tx*w/2, az = f.tz*w/2;
  mesh.quad([cx-ax,y,cz-az],[cx+ax,y,cz+az],[cx+ax,y+h,cz+az],[cx-ax,y+h,cz-az],color);
}
function faceBox(mesh, f, t, y, w, h, depth, color) {
  const cx = f.x+f.tx*t+f.nx*depth/2, cz = f.z+f.tz*t+f.nz*depth/2;
  mesh.box(cx,y,cz,f.tx ? w : depth,h,f.tx ? depth : w,color);
}
function houseWindow(mesh, f, t, y, rnd, shutter, lit) {
  const w = .82, h = 1.08;
  mesh.paint(TIMBER,() => facePlate(mesh,f,t,y-.09,w+.2,h+.18,.025,0x6a4a34));
  const glass = lit ? (rnd() < .5 ? 0xffc178 : 0xf6a95e) : 0x26384c;
  mesh.paint(lit ? WINDOW : 0,() => mesh.with(lit ? GLOW : GLOSS,() => facePlate(mesh,f,t,y,w,h,.04,glass)));
  mesh.paint(TIMBER,() => {
    facePlate(mesh,f,t,y+h*.52,w,.06,.05,0x5a3d2a);
    facePlate(mesh,f,t-.03,y,.06,h,.05,0x5a3d2a);
  });
  faceBox(mesh,f,t,y-.16,w+.3,.09,.2,0xd8d2c6);
  faceBox(mesh,f,t,y-.07,w+.26,.07,.19,SNOW);
  if (lit) {
    // Light spilling out: a soft halo round the frame and, downstairs, a warm patch on the snow.
    facePlate(mesh.glows,f,t,y-.55,w+1.3,h+1.1,.09,tint(glass,.2));
    if (y < 2) {
      const gx = f.x+f.tx*t+f.nx*1.25, gz = f.z+f.tz*t+f.nz*1.25;
      mesh.glows.blot(gx,.07,gz,f.tx ? 2.6 : 2.4,f.tx ? 2.4 : 2.6,tint(glass,.16));
    }
  }
  if (shutter) for (const s of [-1,1]) {
    facePlate(mesh,f,t+s*(w/2+.24),y-.04,.38,h+.08,.03,shutter);
    for (let i=0;i<4;i++) facePlate(mesh,f,t+s*(w/2+.24),y+.08+i*.25,.3,.04,.04,tint(shutter,.7));
  }
}
function houseDoor(mesh, f, t, rnd, color) {
  facePlate(mesh,f,t,.55,1.24,2.2,.025,0xefe9de);
  mesh.paint(PLANK,() => facePlate(mesh,f,t,.55,1.0,2.02,.045,color));
  facePlate(mesh,f,t+.32,1.5,.07,.07,.06,0xe2c072);
  faceBox(mesh,f,t,0,1.6,.55,.55,0x8f9297);
  faceBox(mesh,f,t,.55,1.5,.06,.5,SNOW);
  // Wreath with a red bow.
  for (let i=0;i<10;i++) {
    const a = i/10*TAU;
    facePlate(mesh,f,t+Math.cos(a)*.21,2.0+Math.sin(a)*.21,.14,.14,.07,i%3 ? 0x2f6b3a : 0x3c8048);
  }
  facePlate(mesh,f,t,1.73,.16,.12,.08,0xd23a3a);
  // Little porch lamp.
  mesh.with(GLOW,() => faceBox(mesh,f,t+.85,2.25,.18,.26,.2,0xffd59a));
  mesh.lamps.push([f.x+f.tx*(t+.85)+f.nx*.5,2.3,f.z+f.tz*(t+.85)+f.nz*.5,1,.72,.42,5.2]);
}
function cottage(mesh, x, z, w, d, h, rnd, o = {}) {
  const [color,surf] = o.facade || FACADES[Math.floor(rnd()*FACADES.length)];
  const roof = o.roof ?? ROOFS[Math.floor(rnd()*ROOFS.length)];
  const shutter = rnd() < .6 ? SHUTTERS[Math.floor(rnd()*SHUTTERS.length)] : 0;
  const alongX = w >= d, span = alongX ? d : w, len = alongX ? w : d;
  const trim = 0xf2eee6;
  const framed = surf === PLASTER;
  // Every other house in a row is a touch narrower with slightly thicker trim, so shared corners, gables and
  // plinths never lie in one plane with the neighbour's (they flickered).
  const k = o.odd ? .025 : 0;
  mesh.paint(surf,() => mesh.box(x,0,z,w,h,d,color));
  mesh.paint(STONE,() => mesh.box(x,0,z,w+.1+k,.55+k,d+.1+k,0x7b7d82));
  mesh.paint(framed ? TIMBER : 0,() => {
    for (const sx of [-1,1]) for (const sz of [-1,1]) mesh.box(x+sx*w/2,.55,z+sz*d/2,.2+k,h-.7,.2+k,framed ? BEAM : trim);
    mesh.box(x,h-.2,z,w+.16+k,.2,d+.16+k,framed ? BEAM : trim);
  });
  // Gable roof along the long side.
  const rise = Math.min(2.7,span*.52+.35), ov = .38, top = h+rise, eave = h-.02-ov*rise/(span/2);
  const L0 = -len/2-.3, L1 = len/2+.3, H = span/2+ov;
  const P = (along, across, y) => alongX ? [x+along,y,z+across] : [x+across,y,z+along];
  mesh.paint(SHINGLE,() => {
    for (const s of [-1,1]) mesh.quad(P(L0,s*H,eave),P(L1,s*H,eave),P(L1,0,top),P(L0,0,top),tint(roof,s < 0 ? .95 : 1.05));
  });
  // A thick blanket of snow over both slopes with a rounded, overhanging edge and icicles below it.
  const thick = .17;
  for (const s of [-1,1]) {
    mesh.quad(P(L0-.04,s*(H+.06),eave+thick*.6),P(L1+.04,s*(H+.06),eave+thick*.6),P(L1+.04,0,top+thick),P(L0-.04,0,top+thick),tint(SNOW,s < 0 ? .97 : 1));
    for (const e of [-1,1]) {
      const a = e < 0 ? L0-.04 : L1+.04;
      mesh.quad(P(a,s*(H+.06),eave+thick*.6),P(a,0,top+thick),P(a,0,top-.02),P(a,s*(H+.02),eave-.02),0xd5e3ec);
    }
    const lumps = Math.max(3,Math.round((L1-L0)/.7));
    mesh.tube(Array.from({ length:lumps+1 },(_,k) => P(L0-.04+(L1-L0+.08)*k/lumps,s*(H+.04),eave+.03)),k => .12+.035*Math.sin(k*23+s),SNOW,5);
    for (let a = L0+.15; a < L1-.1; a += .2+rnd()*.28) {
      if (rnd() < .35) continue;
      const len = .12+rnd()*rnd()*.6, [ix,iy,iz] = P(a,s*(H-.01),eave-.06);
      // A three-sided spike: cheap enough for every eave in town.
      const r = .035+len*.03, top = [0,1,2].map(k => [ix+Math.cos(k*2.09+a)*r,iy,iz+Math.sin(k*2.09+a)*r]);
      mesh.with(GLOSS,() => { for (let k = 0; k < 3; k++) mesh.tri(top[k],top[(k+1)%3],[ix,iy-len,iz],tint(0xcde8f4,.82+k*.1)); });
    }
  }
  mesh.tube([P(L0-.04,0,top+thick),P(L1+.04,0,top+thick)],.1,SNOW,6);
  // Gable ends.
  mesh.paint(surf,() => { for (const e of [-1,1]) mesh.tri(P(e*len/2,-span/2,h),P(e*len/2,span/2,h),P(e*len/2,0,top-.05),tint(color,.92)); });
  if (framed) mesh.paint(TIMBER,() => {
    // Timber framing in the gables: tie beam, king post and two braces.
    for (const e of [-1,1]) {
      const g = alongX ? { x:x+e*len/2, z, nx:e, nz:0, tx:0, tz:1 } : { x, z:z+e*len/2, nx:0, nz:e, tx:1, tz:0 };
      faceStrip(mesh,g,-span/2,h+.08,span/2,h+.08,.16,.03,BEAM);
      faceStrip(mesh,g,0,h+.08,0,top-.25,.14,.03,BEAM);
      for (const sd of [-1,1]) faceStrip(mesh,g,sd*span*.36,h+.1,0,h+(top-h)*.55,.11,.03,BEAM);
    }
  });
  for (const e of [-1,1]) mesh.box(...(alongX ? [x+e*(len/2+.18),top-.2,z] : [x,top-.2,z+e*(len/2+.18)]),.12,.12,.12,trim);
  // Chimney.
  if (rnd() < .7) {
    const ca = (rnd()-.5)*len*.5, cs = span*.22*(rnd() < .5 ? -1 : 1);
    const [cx,,cz] = P(ca,cs,0);
    mesh.paint(BRICK,() => mesh.box(cx,h,cz,.6,rise+.7,.6,0x8e4a3a));
    mesh.box(cx,h+rise+.7,cz,.74,.12,.74,0x4a4a4a);
    mesh.box(cx,h+rise+.82,cz,.66,.16,.66,SNOW);
    mesh.chimneys.push([cx,h+rise+1.05,cz]);
  }
  // Windows and doors on both long faces (and gable ends of free-standing houses).
  const faces = [];
  for (const s of [-1,1]) faces.push(alongX ? { x, z:z+s*d/2, nx:0, nz:s, tx:1, tz:0, len:w } : { x:x+s*w/2, z, nx:s, nz:0, tx:0, tz:1, len:d });
  if (o.ends) for (const s of [-1,1]) faces.push(alongX ? { x:x+s*w/2, z, nx:s, nz:0, tx:0, tz:1, len:d } : { x, z:z+s*d/2, nx:0, nz:s, tx:1, tz:0, len:w });
  const floors = h > 5.4 ? [1.25,3.95] : h > 3.2 ? [1.2] : [];
  const door = SHUTTERS[Math.floor(rnd()*SHUTTERS.length)];
  for (const f of faces) {
    // Faces looking out of the arena are never seen: no windows there.
    if (o.edge && ((f.nx && Math.sign(f.nx) === Math.sign(f.x) && Math.abs(f.x) > o.edge) || (f.nz && Math.sign(f.nz) === Math.sign(f.z) && Math.abs(f.z) > o.edge))) continue;
    const slots = Math.floor((f.len-.8)/2.05);
    if (framed) mesh.paint(TIMBER,() => {
      // Half-timbering: sill and head beams, a floor beam on tall houses, posts between the windows.
      faceStrip(mesh,f,-f.len/2,.66,f.len/2,.66,.18,.03,BEAM);
      faceStrip(mesh,f,-f.len/2,h-.4,f.len/2,h-.4,.16,.03,BEAM);
      if (floors.length > 1) faceStrip(mesh,f,-f.len/2,2.75,f.len/2,2.75,.18,.03,BEAM);
      const n = Math.max(1,slots);
      for (let i = 0; i <= n; i++) {
        const t = -f.len/2+.4+(f.len-.8)*i/n;
        faceStrip(mesh,f,t,.66,t,h-.4,.14,.03,BEAM);
        // Short braces at the foot of each post where there is room beside the shutters.
        if (!shutter) for (const sd of [-1,1]) if (Math.abs(t+sd*.5) < f.len/2-.3) faceStrip(mesh,f,t,.75,t+sd*.42,1.12,.1,.03,BEAM);
      }
    });
    if (slots < 1) continue;
    const step = (f.len-.8)/slots, doorAt = o.doors === false || f.len < 3 ? -1 : Math.floor(rnd()*slots);
    floors.forEach((y,fi) => {
      for (let i=0;i<slots;i++) {
        const t = -f.len/2+.4+step*(i+.5);
        if (fi === 0 && i === doorAt) { houseDoor(mesh,f,t,rnd,door); continue; }
        houseWindow(mesh,f,t,y,rnd,shutter,rnd() < .62);
      }
    });
  }
  // Fairy lights under the eaves.
  if (rnd() < (o.lights ?? .5)) {
    for (const s of [-1,1]) {
      for (let a=L0+.4,i=0;a<L1-.3;a+=.62,i++) {
        const sag = Math.sin(((a-L0)/(L1-L0))*Math.PI*Math.max(1,Math.round(len/3)))*.08;
        const p = P(a,s*(H-.05),eave-.12-Math.abs(sag));
        const c = BULBS[i % BULBS.length];
        mesh.with(GLOW,() => mesh.ball(p[0],p[1]-.06,p[2],.06,c,4,2,1.2));
        if (i % 3 === 0) mesh.bulbs.push([p[0],p[1]-.06,p[2],c,.34]);
      }
    }
  }
}

// Market-town walls become rows of little houses of different colours, heights and roofs.
function rowHouses(mesh, b, rnd, edge) {
  const alongX = b.w >= b.d, len = alongX ? b.w : b.d;
  let start = -len/2, n = 0;
  while (start < len/2-.01) {
    let seg = Math.min(len/2-start, 4.4+Math.floor(rnd()*3)*2.2);
    if (len/2-(start+seg) < 3.2) seg = len/2-start;
    const mid = start+seg/2, h = b.h+rnd()*.9, odd = n++ % 2 === 1, built = seg-(odd ? .05 : 0);
    cottage(mesh,alongX ? b.x+mid : b.x,alongX ? b.z : b.z+mid,alongX ? built : b.w,alongX ? b.d : built,h,rnd,{ lights:.4, ends:seg === len, edge, odd });
    start += seg;
  }
}

// Market-town walls: plaster blocks with a stone base, snowy coping and a few lit windows.
function wallBlock(mesh, b, rnd) {
  const tones = [0x6d5a4c,0x58606c,0x76604a,0x4f5a52];
  const color = tones[b.tone || 0];
  mesh.box(b.x,0,b.z,b.w,b.h,b.d,color);
  mesh.box(b.x,0,b.z,b.w+.06,.55,b.d+.06,0x3b3f44);
  mesh.box(b.x,b.h-.12,b.z,b.w+.14,.14,b.d+.14,0x9aa6ae);
  mesh.box(b.x,b.h+.02,b.z,b.w+.1,.1,b.d+.1,SNOW);
  for (const [axis,len] of [['x',b.w],['z',b.d]]) {
    for (const side of [-1,1]) {
      for (let t=-len/2+1.4;t<len/2-1;t+=2.6) {
        if (rnd() < .45) continue;
        const lit = rnd() < .55;
        const wx = axis === 'x' ? b.x+t : b.x+side*(b.w/2+.02), wz = axis === 'x' ? b.z+side*(b.d/2+.02) : b.z+t;
        mesh.with(lit ? GLOW : 0,() => mesh.box(wx,2.5,wz,axis === 'x' ? .7 : .05,.9,axis === 'x' ? .05 : .7,lit ? (rnd() < .5 ? 0xe8a868 : 0xffc78e) : 0x1c2836));
        mesh.box(wx,2.42,wz,axis === 'x' ? .86 : .09,.08,axis === 'x' ? .09 : .86,0x9aa6ae);
      }
    }
  }
}

function rinkBoard(mesh, b) {
  const along = b.w >= b.d, len = along ? b.w : b.d;
  const P = (a, y, c) => along ? [b.x+a,y,b.z+c] : [b.x+c,y,b.z+a];
  mesh.paint(TIMBER,() => {
    mesh.box(b.x,0,b.z,b.w,b.h,b.d,0x8f5e3e);
    for (let a = -len/2; a <= len/2+.01; a += len/Math.max(1,Math.round(len/2.2))) { const c = P(a,0,0); mesh.box(c[0],0,c[2],along ? .16 : b.w+.1,b.h+.08,along ? b.d+.1 : .16,0x6a442d); }
  });
  mesh.box(b.x,b.h,b.z,b.w+.1,.09,b.d+.1,SNOW);
  // Pine rope swagged along both faces, a red bow at every post.
  const posts = Math.max(1,Math.round(len/2.2));
  for (const side of [-1,1]) {
    const off = side*((along ? b.d : b.w)/2+.06), path = [];
    for (let k = 0; k <= posts*6; k++) { const t = k/(posts*6); path.push(P(-len/2+len*t,b.h-.12-Math.abs(Math.sin(t*posts*Math.PI))*.22,off)); }
    mesh.paint(NEEDLES,() => mesh.tube(path,.065,PINE2,5));
    for (let k = 0; k <= posts; k++) {
      const c = P(-len/2+len*k/posts,b.h-.12,off+side*.05);
      mesh.box(c[0],c[1]-.06,c[2],.1,.12,.1,RED);
      for (const sd of [-1,1]) { const q = P(-len/2+len*k/posts+sd*.12,b.h-.1,off+side*.05); mesh.ball(q[0],q[1],q[2],.08,RED,5,3,.7); }
    }
  }
}

function sculpture(mesh, b, n) {
  const big = Math.max(b.w,b.d) > 3;
  mesh.with(GLOSS,() => {
    mesh.box(b.x,0,b.z,b.w,b.h*.5,b.d,0x9fd5ea);
    mesh.box(b.x,b.h*.5,b.z,b.w*.72,b.h*.3,b.d*.72,0xbfe6f4,n*.4);
    // Battlements and corner towers make it read as an ice castle up close.
    const cs = Math.cos(n*.4), sn = Math.sin(n*.4);
    for (const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const ox = dx*b.w*.36, oz = dz*b.d*.36, tx = b.x+ox*cs-oz*sn, tz = b.z+ox*sn+oz*cs;
      mesh.taper(tx,b.h*.5,tz,Math.min(b.w,b.d)*.14,Math.min(b.w,b.d)*.11,b.h*.36,0xd2eef9,6);
      mesh.taper(tx,b.h*.86,tz,Math.min(b.w,b.d)*.15,0,b.h*.14,0xe4f7ff,6);
    }
    const teeth = big ? 6 : 3;
    for (let k = 0; k < teeth; k++) {
      const t = (k+.5)/teeth-.5;
      mesh.box(b.x+t*b.w*.6,b.h*.5,b.z+b.d*.5-.08,b.w*.06,.18,.14,0xc9ecf8);
      mesh.box(b.x+t*b.w*.6,b.h*.5,b.z-b.d*.5+.08,b.w*.06,.18,.14,0xc9ecf8);
    }
    mesh.taper(b.x,b.h*.8,b.z,Math.min(b.w,b.d)*.2,0,b.h*.2+.3,0xd9f4ff,6);
  });
  mesh.lamps.push([b.x,b.h*.6,b.z,.35,.75,1,4.2]);
  mesh.bulbs.push([b.x,b.h*.6,b.z,0x7fd8ff,1.2]);
}

function pine(mesh, b) {
  const rnd = rng(Math.round(b.x*13+b.z*7)+99);
  mesh.paint(BARK,() => mesh.taper(b.x,0,b.z,.22,.14,1.0,0x5b3f30,7));
  fir(mesh,b.x,b.z,3.9,1.45,8,rnd,null);
  // Cones tucked under the branches.
  for (let k = 0; k < 7; k++) {
    const a = k*2.3, y = .7+k*.42, r = (1.42-(y-.55)/.56*.22)*.7;
    mesh.ball(b.x+Math.cos(a)*r,y,b.z+Math.sin(a)*r,.07,0x7a4a2a,6,4,1.4);
  }
}

function bench(mesh, b) {
  const along = b.w > b.d, len = along ? b.w : b.d, deep = along ? b.d : b.w;
  const P = (a, y, c) => along ? [b.x+a,y,b.z+c] : [b.x+c,y,b.z+a];
  const iron = 0x2c3540, seatY = b.h-.1;
  // Cast-iron side frames with a curled armrest.
  for (const s2 of [-1,1]) {
    const a = s2*len*.4;
    mesh.tube([P(a,0,-deep*.38),P(a,seatY,-deep*.3),P(a,seatY+.45,-deep*.42)],.03,iron,5);
    mesh.tube([P(a,0,deep*.36),P(a,seatY,deep*.3)],.03,iron,5);
    mesh.tube([P(a,seatY+.2,deep*.34),P(a,seatY+.24,-deep*.1),P(a,seatY+.22,-deep*.32)],.025,iron,5);
    mesh.ball(...P(a,seatY+.2,deep*.36),.045,iron,6,4);
  }
  mesh.paint(TIMBER,() => {
    for (let k = 0; k < 3; k++) { const c = P(0,seatY,(k-1)*deep*.28); mesh.box(c[0],c[1],c[2],along ? len : deep*.24,.06,along ? deep*.24 : len,k%2 ? 0x8a5a3c : 0x9b6643); }
    for (let k = 0; k < 2; k++) { const c = P(0,seatY+.2+k*.16,-deep*.36-k*.03); mesh.box(c[0],c[1],c[2],along ? len : .05,.1,along ? .05 : len,0x8a5a3c); }
  });
  mesh.box(b.x,b.h-.04,b.z,along ? len*.85 : deep*.6,.05,along ? deep*.6 : len*.85,SNOW);
}

function lampPost(mesh, x, z) {
  mesh.paint(STONE,() => {
    mesh.box(x,0,z,.66,.24,.66,0x7a8f9a);
    mesh.box(x,.24,z,.5,.16,.5,0x8a9eaa);
  });
  const metal = 0x2d4758;
  mesh.taper(x,.4,z,.16,.1,.5,metal,8);
  mesh.taper(x,.9,z,.1,.085,3.3,metal,8);
  for (const y of [.9,2.2,3.6]) mesh.taper(x,y,z,.13,.13,.07,0x3c5a6e,8);
  mesh.taper(x,4.2,z,.09,.18,.26,metal,8);
  // Lantern head: four glowing panes in a frame, a crown and a finial.
  mesh.with(GLOW,() => mesh.box(x,4.46,z,.42,.48,.42,0xffcf8f));
  for (const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) mesh.box(x+dx*.22,4.44,z+dz*.22,.05,.54,.05,metal);
  mesh.box(x,4.42,z,.5,.05,.5,metal);
  mesh.taper(x,4.96,z,.36,.14,.24,0x667d8e,4);
  mesh.ball(x,5.26,z,.06,0xf2c14e,6,4);
  mesh.taper(x,5.18,z,.18,.0,.06,SNOW,4);
  mesh.lamps.push([x,4.4,z,1,.68,.36,10.5]);
  mesh.bulbs.push([x,4.7,z,0xffc27a,1.6]);
  mesh.cones.push([x,4.22,z,.22,2.7,[.62,.42,.2]]);
  mesh.glows.blot(x,.075,z,7.5,7.5,[.2,.13,.055]);
}

function building(mesh, x, z, w, d, h, rnd) {
  const shade = [0x263c51, 0x263646, 0x354253, 0x4b4358][Math.floor(rnd()*4)];
  mesh.box(x,0,z,w,h,d,shade);
  mesh.box(x,h-0.15,z,w+0.12,0.12,d+0.12,0x8fa8b8);
  const crown = h + 1.2 + rnd()*1.8;
  mesh.quad([x-w/2-.22,h,z-d/2-.24],[x+w/2+.22,h,z-d/2-.24],[x+w/2+.22,crown,z],[x-w/2-.22,crown,z],0xc9d8e2);
  mesh.quad([x-w/2-.22,h,z+d/2+.24],[x+w/2+.22,h,z+d/2+.24],[x+w/2+.22,crown,z],[x-w/2-.22,crown,z],0xe4eef4);
  for (const side of [-1, 1]) {
    const wall = x + side*w/2;
    mesh.tri([wall,h,z-d/2],[wall,h,z+d/2],[wall,crown,z],shade);
    for (let y = 1.2; y < h - 0.65; y += 1.9) {
      for (let dx = -w/2+.77; dx < w/2-.44; dx += 1.29) {
        const lit = rnd() > .42;
        const color = lit ? (rnd() > .5 ? 0xd59669 : 0xffbf88) : 0x172939;
        mesh.with(lit ? GLOW : 0,() => mesh.box(x+dx,y,z+side*d/2,.56,.76,.055,color));
        mesh.box(x+dx,y+.32,z+side*(d/2+.029),.58,.057,.055,shade);
      }
      for (let dz = -d/2+.8; dz < d/2-.5; dz += 1.39) {
        const lit = rnd() > .55;
        mesh.with(lit ? GLOW : 0,() => mesh.box(wall,y,z+dz,.058,.7,.52,lit ? 0xe6ac77 : 0x142434));
      }
    }
  }
}

function drift(mesh, x, z, r, h, rnd) {
  const surface = mesh.surface; mesh.surface = SNOWY;
  // A smooth, wind-shaped dome: wavy outline, three rings rising to a soft crest.
  const sides = 14, p1 = rnd()*TAU, p2 = rnd()*TAU, lean = (rnd()-.5)*.3;
  const shape = a => .82+.2*Math.sin(a*2+p1)+.1*Math.sin(a*3+p2);
  const ring = (k, h2, lift) => Array.from({ length:sides }, (_,i) => {
    const a = i*TAU/sides, rr = r*shape(a)*k;
    return [x+Math.cos(a)*rr+lean*r*(1-k), lift, z+Math.sin(a)*rr*.82];
  });
  const rings = [ring(1,0,.04),ring(.8,0,h*.5),ring(.52,0,h*.86),ring(.22,0,h*.99)];
  const top = [x+lean*r*.8,h,z];
  for (let i=0;i<sides;i++) {
    const j = (i+1)%sides, side = .94+.06*Math.cos(i*TAU/sides-.6);
    for (let k=0;k<3;k++) mesh.quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],tint(SNOW,side*(.9+k*.04)));
    mesh.tri(rings[3][i],rings[3][j],top,SNOW);
  }
  mesh.surface = surface;
}

const GARLANDS = [[-14,-13,14,-13,4.84,1.12,34],[-14,11,14,11,4.84,1.38,32],[-14,-13,-14,11,4.84,.78,27],[14,-13,14,11,4.84,.87,27]];

// One map object: shared by the map mesh and by hiders disguised as a copy of it.
function solidPiece(mesh, b, i, id, rnd, map) {
  if (b.kind === 'deck' || b.kind === 'step') mesh.paint(b.material === 'wood' ? TIMBER : PANEL,() => {
    const wood=b.material==='wood', neon=b.material==='neon';
    const structure=wood?0x92533a:neon?0x473b75:0x38566a;
    const stripe=wood?0xefb769:neon?0x88efff:0xffbb47;
    mesh.box(b.x,b.base,b.z,b.w,b.h-b.base,b.d,structure);
    mesh.box(b.x,b.h-.055,b.z,b.w,.055,b.d,wood?0xbf8055:neon?0x7366a3:0x80949d);
    mesh.with(GLOW,() => {
      if (b.alongX) mesh.box(b.x,b.h-.045,b.z+b.d/2,b.w,.04,.04,stripe);
      else mesh.box(b.x+b.w/2,b.h-.045,b.z,.04,.04,b.d,stripe);
    });
    if (b.kind==='deck') {
      const length=b.alongX?b.w:b.d;
      for(let t=-length/2+.13;t<length/2;t+=wood?.44:.85) {
        mesh.box(b.x+(b.alongX?t:0),b.h,b.z+(b.alongX?0:t),b.alongX?.025:b.w,.009,b.alongX?b.d:.025,structure);
      }
      if (neon) {
        lights(mesh,b.x-b.w/2,b.z-b.d/2,b.x-b.w/2,b.z+b.d/2,b.h-.3,16,.12);
        mesh.lamps.push([b.x,b.base-.4,b.z,.5,.85,1,6]);
      }
      if (b.base) {
        // Railings on raised walkways.
        for (const s of [-1,1]) {
          const rx = b.alongX ? b.x : b.x+s*(b.w/2-.04), rz = b.alongX ? b.z+s*(b.d/2-.04) : b.z;
          mesh.box(rx,b.h+.86,rz,b.alongX?b.w:.06,.06,b.alongX?.06:b.d,stripe);
          for (let t=-length/2+.2;t<length/2;t+=1.1) mesh.box(rx+(b.alongX?t:0),b.h,rz+(b.alongX?0:t),.05,.88,.05,structure);
        }
      }
    }
  });
  if (b.kind==='speaker') {
    // Stage speaker on a tripod: cabinet with two woofers, a horn tweeter and a status light.
    for (const [dx,dz] of [[-.38,-.3],[.38,-.3],[0,.4]]) mesh.line([b.x,1.35,b.z],[b.x+dx,0,b.z+dz],.03,0x23262f);
    mesh.taper(b.x,.9,b.z,.05,.05,.46,0x23262f,6);
    mesh.box(b.x,1.35,b.z,b.w,b.h-1.35,b.d,0x342c3d);
    mesh.box(b.x,1.35,b.z,b.w+.03,.05,b.d+.03,0x22202a);
    mesh.box(b.x,b.h-.05,b.z,b.w+.03,.05,b.d+.03,0x22202a);
    const front = b.z+b.d/2+.02;
    for (const y of [1.78,2.42]) {
      mesh.tube(circle([b.x,y,front],.3,[1,0,0],[0,1,0],18),.035,0x1b1f27,5,true);
      mesh.tube(circle([b.x,y,front+.01],.2,[1,0,0],[0,1,0],14),.02,0x2b313b,4,true);
      mesh.ball(b.x,y,front-.02,.09,0x3a414c,8,5,.6);
    }
    mesh.box(b.x,2.86,front,.42,.16,.04,0x1b1f27);
    mesh.box(b.x,2.9,front+.02,.28,.08,.02,0xcd996c);
    mesh.with(GLOW,() => mesh.box(b.x+.36,1.42,front,.06,.03,.02,0x6bffb0));
  }
  if (b.kind === 'tree') tree(mesh);
  if (b.kind === 'stall') stall(mesh,b,i);
  if (b.kind === 'train') mesh.paint(PANEL,() => train(mesh,b,i,id === 'portal'));
  if (b.kind === 'portal') portal(mesh,b);
  if (b.kind === 'snowman') mesh.paint(SNOWY,() => snowman(mesh,b,i));
  if (b.kind === 'board') rinkBoard(mesh,b);
  if (b.kind === 'sculpture') mesh.paint(ICE,() => sculpture(mesh,b,i));
  if (b.kind === 'pine') mesh.paint(NEEDLES,() => pine(mesh,b));
  if (b.kind === 'bench') mesh.paint(TIMBER,() => bench(mesh,b));
  if (b.kind === 'lamp') lampPost(mesh,b.x,b.z);
  if (b.kind === 'wall') rowHouses(mesh,b,rnd,map.size-1);
  if (b.kind === 'house') {
    cottage(mesh,b.x,b.z,b.w,b.d,b.h,rnd,{ ends:true });
    lights(mesh,b.x-b.w/2,b.z+b.d/2+.05,b.x+b.w/2,b.z+b.d/2+.05,b.h-.4,Math.round(b.w*1.6),.25);
    lights(mesh,b.x-b.w/2,b.z-b.d/2-.05,b.x+b.w/2,b.z-b.d/2-.05,b.h-.4,Math.round(b.w*1.6),.25);
  }
  if (b.hang) mesh.line([b.x,b.h,b.z],[b.x,b.hang,b.z],.008,0x445362); // string up to its wire
  if (b.kind === 'wreath') wreath(mesh,b,i);
  if (b.kind === 'stocking') stocking(mesh,b,i);
  if (b.kind === 'star') star(mesh,b,i);
  if (b.kind === 'candy') candy(mesh,b,i);
  if (b.kind === 'bauble') bauble(mesh,b,i);
  if (b.kind === 'bell') bell(mesh,b,i);
  if (b.kind === 'sled') sled(mesh,b,i);
  if (b.kind === 'mailbox') mailbox(mesh,b,i);
  if (b.kind === 'barrel') barrel(mesh,b,i);
  if (b.kind === 'lantern') lantern(mesh,b,i);
  if (b.kind === 'gifts') mesh.paint(0,() => {
    const { x, z, w, d, h } = b;
    gift(mesh,x,0,z,w,h*.58,d,i%2?0x2f8a83:0xb03a4a,i%2?0xffc97e:0xf2e6c8,false,true);
    gift(mesh,x-w*.14,h*.62,z,w*.56,h*.31,d*.62,i%2?0xb83c4a:0x3f63b0,i%3 ? 0xf2c14e : 0xe9f0f4,i%3 === 0);
  });
  if (b.kind === 'arch') {
    mesh.paint(STONE,() => mesh.box(b.x,0,b.z,b.w,b.h,b.d,0x6f7f7a));
    mesh.box(b.x,b.h,b.z,b.w+.2,.14,b.d+.1,SNOW);
    lights(mesh,b.x-b.w/2,b.z+.83,b.x+b.w/2,b.z+.83,b.h-.1,12,.26);
  }
}

function mapMesh(id) {
  const map = MAPS[id];
  const mesh = new Mesh();
  const rnd = rng({ square:67,rink:4242 }[id] || 7);
  const rails = false, k = map.scale || 1;
  const bounds = map.size+1.6;
  mesh.paint(GROUND,() => mesh.box(0,-0.35,0,150,0.32,150,0xb9c8d6));
  // The arena floor: the shader lays cobbles along this map's streets and snow everywhere else.
  const cell = (2*bounds)/Math.ceil(2*bounds/6);
  mesh.paint(GROUND,() => {
    for (let z=-bounds;z<bounds-.01;z+=cell) for (let x=-bounds;x<bounds-.01;x+=cell) mesh.blot(x+cell/2,.012,z+cell/2,cell,cell,0xd3dee8);
  });
  // Low, wide mounds of snow on the open ground: away from the streets (same rule as the shader, without
  // its ragged edge), objects and spawn points. Visual only, too low to trip over.
  {
    const mrnd = rng(id.length*977+31), spots = [...(map.spawns || []),...(map.tSpawns || []),...(map.ctSpawns || [])];
    const street = (x,z) => id === 'rink' ? Math.max(1.6*k-Math.abs(Math.abs(z)-9.4*k),1.4*k-Math.abs(Math.abs(x)-13.5*k)) :
      Math.max(2.4*k-Math.abs(z),2.4*k-Math.abs(x),7*k-Math.hypot(x,z));
    let placed = 0;
    for (let tries = 0; tries < 400 && placed < map.size*1.2; tries++) {
      const x = (mrnd()*2-1)*(bounds-2), z = (mrnd()*2-1)*(bounds-2), r = .8+mrnd()*1.3;
      if (street(x,z) > -1.8-r*.5) continue;
      if (spots.some(([sx,sz]) => Math.hypot(sx-x,sz-z) < r+1.6)) continue;
      if (map.solids.some(b => Math.abs(x-b.x) < b.w/2+r+.3 && Math.abs(z-b.z) < b.d/2+r+.3)) continue;
      drift(mesh,x,z,r,.1+mrnd()*.18,mrnd);
      placed++;
    }
  }
  if (rails) {
    const gauge = id === 'portal' ? 8 : 7;
    for (const x of [-gauge,gauge]) {
      for (const side of [-1,1]) mesh.with(GLOSS,() => mesh.box(x+side*1.05,.025,0,.105,.10,map.size*2,0x4d6578));
      for (let z=-map.size;z<map.size;z+=0.7) mesh.box(x,.018,z,2.7,.041,.21,0x5a6272);
    }
  }
  // Ice: glossy sheets with a few skate scratches.
  for (const [ix,iz,w,d] of map.ice || []) {
    mesh.with(GLOSS,() => mesh.paint(ICE,() => mesh.blot(ix,.05,iz,w,d,0x9fcbe0)));
    for (let k=0;k<Math.round(w*d/9);k++) {
      const sx = ix+(rnd()-.5)*w*.85, sz = iz+(rnd()-.5)*d*.85, a = rnd()*TAU, len = .6+rnd()*1.8;
      mesh.line([sx,.056,sz],[Math.max(ix-w/2,Math.min(ix+w/2,sx+Math.cos(a)*len)),.056,Math.max(iz-d/2,Math.min(iz+d/2,sz+Math.sin(a)*len))],.008,0xd4ecf6);
    }
    mesh.shades.push([ix,iz,w+.6,d+.6,.18]);
  }
  const radius = map.size + 0.35;
  for (const side of [-1,1]) {
    mesh.box(0,0,side*radius,radius*2,0.86,0.37,0x476174);
    mesh.box(side*radius,0,0,0.37,.86,radius*2,0x476174);
    mesh.box(0,0.86,side*radius,radius*2,0.12,0.48,SNOW);
    mesh.box(side*radius,0.86,0,0.48,0.12,radius*2,SNOW);
  }
  // Drifts along the fence.
  for (let t=-map.size+1;t<map.size-1;t+=2.2+rnd()*1.6) {
    for (const [x,z] of [[t,-map.size+.5],[t,map.size-.5],[-map.size+.5,t],[map.size-.5,t]]) {
      if (rnd() < .55 && map.solids.every(b => Math.abs(x-b.x) > b.w/2+.8 || Math.abs(z-b.z) > b.d/2+.8)) drift(mesh,x,z,.7+rnd()*.9,.2+rnd()*.25,rnd);
    }
  }
  for (const b of map.solids) {
    const i = map.solids.indexOf(b);
    // Things hanging up in the air (wreaths, stars, baubles on wires) cast no blot on the snow: it read as dirt.
    if (b.kind !== 'step' && b.kind !== 'lamp' && b.kind !== 'house' && b.kind !== 'wall' && !((b.base || 0) > 1)) {
      const pad = b.kind === 'tree' ? 3.4 : b.kind === 'deck' && b.base ? .2 : .9;
      mesh.shades.push([b.x,b.z,(b.kind === 'tree' ? 0 : b.w)+pad,(b.kind === 'tree' ? 0 : b.d)+pad,b.kind === 'deck' && b.base ? .38 : .5]);
    }
    if (['stall','train','gifts','arch'].includes(b.kind) && rnd() < .7) {
      const sx = rnd() < .5 ? -1 : 1, sz = rnd() < .5 ? -1 : 1;
      const from = mesh.vertices.length;
      drift(mesh,b.x+sx*b.w/2,b.z+sz*b.d/2,.5+rnd()*.5,.18+rnd()*.14,rnd);
      // Keep this object's corner drift so a hider's copy of it gets the very same one.
      const own = mesh.vertices.slice(from);
      for (let k=0;k<own.length;k+=8) { own[k] -= b.x; own[k+2] -= b.z; }
      solidDrifts.set(id+':'+i,own);
    }
    solidPiece(mesh,b,i,id,rnd,map);
  }
  if (id==='square') {
    lights(mesh,-7*k-2,-13*k-2,-7*k+2,-13*k-2,3.78,12,.23);
    mesh.lamps.push([-7*k,3.3,-13*k+.6,.85,.45,1,7]);
    for(const [x,z] of [[-11*k,-20*k],[-4*k,-21*k],[11*k,19*k]]) {
      mesh.line([x,4.4,z],[x+5,4.4,z],.025,0x49545c);
      for(let i=0;i<7;i++) mesh.tri([x+i*.7,4.4,z],[x+i*.7+.48,4.4,z],[x+i*.7+.24,4.06,z],ornament[i%ornament.length]);
    }
  }
  for (const [x1,z1,x2,z2,y,sag] of map.decorWires || []) lights(mesh,x1,z1,x2,z2,y,Math.max(4,Math.round(Math.hypot(x2-x1,z2-z1)*1.1)),sag);
  for (const [x1,z1,x2,z2,y,sag,count] of map.garlands || GARLANDS) {
    lights(mesh,x1,z1,x2,z2,y,count || Math.round(Math.hypot(x2-x1,z2-z1)*1.2),sag);
  }
  if (map.size > 20 && !map.garlands) {
    lights(mesh,-23*k,-21*k,23*k,-21*k,4.5,Math.round(45*k),.87);
    lights(mesh,-24*k,-20*k,-24*k,20*k,4.6,Math.round(40*k),.8);
    lights(mesh,24*k,-20*k,24*k,20*k,4.6,Math.round(40*k),.8);
  }
  for (let p=-(map.size+7);p<=map.size+8;p+=6.7) {
    const setback = map.size+5.7;
    cottage(mesh,p,-setback-rnd()*2,5.6+rnd()*1.2,4.6,rnd() < .5 ? 3.6 : 6,rnd,{ ends:true, lights:.55, edge:map.size });
    cottage(mesh,-setback-rnd()*1.6,p,4.6,5.6+rnd()*1.2,rnd() < .5 ? 3.6 : 6,rnd,{ ends:true, lights:.55, edge:map.size });
    cottage(mesh,setback+rnd()*2,p,4.6,5.6+rnd()*1.2,rnd() < .5 ? 3.6 : 6,rnd,{ ends:true, lights:.55, edge:map.size });
    if (map.size < 40) cottage(mesh,p,setback+rnd()*2,5.6+rnd()*1.2,4.6,rnd() < .5 ? 3.6 : 6,rnd,{ ends:true, lights:.55, edge:map.size });
  }
  for (let i = 0; i < 32; i++) {
    const x = (i%2 ? -1 : 1)*(map.size+1.1+rnd()*1.6);
    const z = (-1+2*rnd())*(map.size+4);
    const h = 2+rnd()*2;
    mesh.taper(x,.08,z,h*.28,.02,h,0x376958,6);
    mesh.taper(x,h*.42,z,h*.22,.02,h*.58,0xc9dbe0,6);
  }
  return mesh;
}

// Hide and seek: a disguised hider is drawn as a copy of a map object, built at the origin.
const propPieces = new Map();
const solidDrifts = new Map();
function propPiece(mapId, index) {
  const key = mapId+':'+index;
  if (propPieces.has(key)) return propPieces.get(key);
  const map = MAPS[mapId], b = map.solids[index];
  builtMap(mapId);
  const mesh = new Mesh();
  // Built at the origin standing on the ground; hanging decor loses its wire and its height above ground.
  solidPiece(mesh,{ ...b, x:0, z:0, base:0, h:b.h-(b.base || 0), hang:0 },index,mapId,rng(index+1),map);
  mesh.vertices.push(...(solidDrifts.get(key) || []));
  const piece = { vertices:new Float32Array(mesh.vertices), bulbs:mesh.bulbs, lamps:mesh.lamps, w:b.w, d:b.d, h:b.h-(b.base || 0) };
  propPieces.set(key,piece);
  return piece;
}

// Where a disguised player's object goes: rot 1 turns it 90 degrees, rot 2 lays it on its thin side.
function propMatrix(p, piece) {
  const rot = p.propRot || 0;
  if (rot === 1) return [0,0,-1,0, 0,1,0,0, 1,0,0,0, p.x,p.y,p.z,1];
  if (rot === 2) return piece.d <= piece.w
    ? [1,0,0,0, 0,0,-1,0, 0,1,0,0, p.x,p.y+piece.d/2,p.z+piece.h/2,1]
    : [0,1,0,0, -1,0,0,0, 0,0,1,0, p.x+piece.h/2,p.y+piece.w/2,p.z,1];
  return [1,0,0,0, 0,1,0,0, 0,0,1,0, p.x,p.y,p.z,1];
}
const applyMatrix = (m, v) => [m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];

// Map geometry is built once per page and shared by every renderer.
const builtMaps = new Map();
function builtMap(id) {
  if (builtMaps.has(id)) return builtMaps.get(id);
  const mesh = mapMesh(id);
  const shades = new Mesh();
  for (const [x,z,w,d,strength] of mesh.shades) shades.blot(x,.058,z,w,d,[strength,0,0]);
  // Soft cones of lamplight down to the snow (v runs 0 at the lantern to 1 on the ground).
  const cones = new Mesh();
  for (const [x,y,z,r0,r1,color] of mesh.cones) {
    for (let i = 0; i < 16; i++) {
      const a = i*TAU/16, b = (i+1)*TAU/16;
      const at = (ang, r, h) => [x+Math.cos(ang)*r,h,z+Math.sin(ang)*r];
      cones.tri(at(a,r0,y),at(b,r0,y),at(b,r1,.06),color,[[0,0],[1,0],[1,1]]);
      cones.tri(at(a,r0,y),at(b,r1,.06),at(a,r1,.06),color,[[0,0],[1,1],[0,1]]);
    }
  }
  const data = { vertices:new Float32Array(mesh.vertices), shadeMesh:{ vertices:new Float32Array(shades.vertices) }, bulbs:mesh.bulbs, lamps:mesh.lamps,
    glowMesh:{ vertices:new Float32Array(mesh.halo ? mesh.halo.vertices : []) }, coneMesh:{ vertices:new Float32Array(cones.vertices) }, chimneys:mesh.chimneys };
  builtMaps.set(id,data);
  return data;
}

const vertex = `
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec2 aUV;
uniform mat4 uView;
uniform mat4 uProj;
uniform mat4 uModel;
varying vec3 vColor;
varying vec2 vUV;
varying vec3 vWorld;
varying float vDepth;
varying vec3 vAxis;
void main(){
  vec4 world = uModel * vec4(aPosition, 1.0);
  float code = floor((aUV.x + 0.5) / 8.0);
  vAxis = code < 0.5 ? vec3(0.0) : mat3(uModel) * (code < 1.5 ? vec3(1.0, 0.0, 0.0) : code < 2.5 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0));
  vec4 view = uView * world;
  gl_Position = uProj * view;
  vColor = aColor;
  vUV = aUV;
  vWorld = world.xyz;
  vDepth = -view.z;
}`;

const LIGHTS = 12;
const fragment = `
#ifdef DERIVATIVES
#extension GL_OES_standard_derivatives : enable
#endif
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vColor;
varying vec2 vUV;
varying vec3 vWorld;
varying float vDepth;
varying vec3 vAxis;
uniform vec3 uSky;
uniform vec3 uEye;
uniform vec3 uMoon;
uniform vec3 uTint;
uniform sampler2D uImage;
uniform int uMode;
uniform int uLightCount;
uniform float uTime;
uniform float uRim;
uniform float uAmbient;
uniform float uAlpha;
uniform vec4 uLightPos[${LIGHTS}];
uniform vec3 uLightCol[${LIGHTS}];
uniform sampler2D uWood;
uniform sampler2D uBrick;
uniform sampler2D uPlaster;
uniform sampler2D uStone;
uniform sampler2D uCobble;
uniform sampler2D uBranch;
uniform vec4 uPath;
uniform float uScatter;

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float noise2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }
// Light scattered by the night haze along the view ray towards this pixel: every lamp gets a soft
// volumetric halo that geometry in front of it hides. Closed form of the integral of 1/(h^2+s^2).
vec3 haze(vec3 D, float t) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${LIGHTS}; i++) {
    if (i >= uLightCount) break;
    vec3 L = uLightPos[i].xyz - uEye;
    float s0 = dot(L, D);
    float h = sqrt(max(dot(L, L) - s0 * s0, 0.0) + 0.09);
    float k = min((atan((t - s0) / h) - atan(-s0 / h)) / h, 5.0);
    sum += uLightCol[i] * k * uLightPos[i].w / (1.0 + max(s0, 0.0) * max(s0, 0.0) / 500.0);
  }
  return sum * uScatter;
}
// Streets: how far into the cobbled path this ground point is (positive inside), with a ragged snowy edge.
float pathDepth(vec2 p) {
  float k = uPath.y, d = -9.0;
  if (uPath.x > 1.5) d = max(1.6 * k - abs(abs(p.y) - 9.4 * k), 1.4 * k - abs(abs(p.x) - 13.5 * k));
  else if (uPath.x > 0.5) d = max(max(2.4 * k - abs(p.y), 2.4 * k - abs(p.x)), 7.0 * k - length(p));
  return d + (noise2(p * 0.55) - 0.5) * 1.3 + (noise2(p * 2.3) - 0.5) * 0.35;
}
// Height of the lying snow (metres): broad dunes, smaller lumps and fine wind ripples.
float snowHeight(vec2 p) {
  float ripple = sin(dot(p, vec2(0.83, 0.56)) * 4.2 + noise2(p * 0.7) * 5.0) * 0.012;
  return noise2(p * 0.3) * 0.3 + noise2(p * 1.15 + 7.0) * 0.06 + noise2(p * 3.6) * 0.012 + ripple * 0.7;
}
// A painted texture (the owner's Flow art) lit like the vertex colour: brightness from it, and with
// hue > 0 part of its tint too, so differently coloured facades stay different.
vec3 painted(vec3 texel, vec3 avg, float hue) {
  float k = dot(vColor, vec3(0.3, 0.59, 0.11)) / dot(avg, vec3(0.3, 0.59, 0.11));
  return texel * mix(vec3(k), vColor / avg, hue);
}
// Brick, planks, plaster, roof shingles and stone, worked out from the world position.
float surfacePattern(float kind, vec3 P, vec3 N, float depth) {
  vec3 A = dot(vAxis, vAxis) > 0.5 ? abs(vAxis) : abs(N);
  vec2 wall = vec2(A.x > A.z ? P.z : P.x, P.y);
  vec2 uv = A.y > 0.75 ? P.xz : wall;
  float k = 1.0;
  if (kind < 1.5) {
    vec2 b = uv * vec2(3.7, 11.5);
    float row = floor(b.y); b.x += mod(row, 2.0) * 0.5;
    vec2 f = fract(b);
    float m = smoothstep(0.03, 0.08, f.x) * smoothstep(0.03, 0.08, 1.0 - f.x) * smoothstep(0.06, 0.16, f.y) * smoothstep(0.06, 0.16, 1.0 - f.y);
    k = mix(0.66, 0.84 + 0.3 * hash(floor(b)), m);
  } else if (kind < 2.5) {
    float y = uv.y * 4.4, row = floor(y), f = fract(y);
    float seg = floor(uv.x / 2.7 + hash(vec2(row, 3.0)));
    k = (0.86 + 0.2 * hash(vec2(row, seg))) * mix(0.66, 1.0, smoothstep(0.0, 0.14, f)) * (0.95 + 0.05 * sin(uv.x * 21.0 + hash(vec2(seg, row)) * 40.0));
  } else if (kind < 3.5) {
    k = 0.88 + 0.14 * noise2(uv * 2.1) + 0.06 * noise2(uv * 12.0);
  } else if (kind < 4.5) {
    vec2 b = vec2(wall.x * 3.1, P.y * 5.2);
    float row = floor(b.y); b.x += mod(row, 2.0) * 0.5;
    vec2 f = fract(b);
    k = (0.8 + 0.3 * hash(floor(b))) * mix(0.62, 1.0, smoothstep(0.0, 0.32, f.y)) * mix(0.78, 1.0, smoothstep(0.0, 0.07, min(f.x, 1.0 - f.x)));
  } else if (kind > 10.5) {
    // Pine needles: fine streaky noise.
    k = 0.74 + 0.22 * noise2(vec2(wall.x * 11.0, P.y * 26.0)) + 0.12 * noise2(uv * 4.0);
  } else if (kind > 9.5) {
    // Bark: long vertical streaks.
    k = 0.7 + 0.34 * noise2(vec2(wall.x * 16.0, P.y * 1.6));
  } else if (kind > 8.5) {
    // Ice: frosted patches with pale cracks along noise contours.
    float n = noise2(uv * 0.55) + 0.5 * noise2(uv * 1.7);
    float crack = 1.0 - smoothstep(0.0, 0.02, abs(fract(n * 3.2) - 0.5));
    k = 0.92 + 0.08 * noise2(uv * 3.0) + 0.16 * crack;
  } else if (kind > 7.5) {
    // Snow: soft drifts and wind ripples.
    float n = noise2(uv * 0.45);
    k = 0.9 + 0.08 * n + 0.05 * noise2(uv * 2.8) + 0.035 * sin(uv.x * 5.0 + uv.y * 1.7 + n * 7.0);
  } else if (kind > 6.5) {
    // Gift wrap: diagonal stripes and a few dots.
    float stripe = smoothstep(-0.25, 0.25, sin((uv.x + uv.y) * 15.0));
    vec2 d = fract(uv * 5.0) - 0.5;
    k = 0.86 + 0.18 * stripe + 0.12 * (1.0 - smoothstep(0.12, 0.17, length(d)));
  } else if (kind > 5.5) {
    // Painted metal: panels with seams and rows of rivets.
    vec2 b = vec2(wall.x / 0.95, P.y / 0.7);
    if (A.y > 0.75) b = uv / vec2(0.95, 0.95);
    vec2 f = fract(b);
    float seam = smoothstep(0.0, 0.035, f.x) * smoothstep(0.0, 0.035, 1.0 - f.x) * smoothstep(0.0, 0.05, f.y) * smoothstep(0.0, 0.05, 1.0 - f.y);
    vec2 r = vec2(min(f.x, 1.0 - f.x) * 0.95, fract(b.y * 5.0) - 0.5);
    float rivet = 1.0 - smoothstep(0.018, 0.03, length(vec2(r.x - 0.06, r.y * 0.14)));
    k = (0.9 + 0.1 * hash(floor(b))) * mix(0.62, 1.0, seam) * (1.0 + 0.25 * rivet);
  } else {
    vec2 b = uv * vec2(2.3, 3.2);
    float row = floor(b.y); b.x += hash(vec2(row, 7.0));
    vec2 f = fract(b);
    float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    k = (0.8 + 0.3 * hash(floor(b))) * mix(0.58, 1.0, smoothstep(0.02, 0.11, edge));
  }
  return mix(0.9, k, clamp(1.0 - depth / 60.0, 0.0, 1.0));
}

void main(){
  if (uMode == 9) {
    // Light cone under a lamp: bright at the lantern, fading to the ground and towards its silhouette.
#ifdef DERIVATIVES
    vec3 Nc = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    float face = abs(dot(Nc, normalize(uEye - vWorld)));
#else
    float face = 0.6;
#endif
    float v = clamp(vUV.y, 0.0, 1.0);
    float a = pow(1.0 - v, 1.3) * smoothstep(0.0, 0.1, v) * face * (1.0 - smoothstep(30.0, 70.0, vDepth)) * 0.8;
    gl_FragColor = vec4(vColor * a, a);
    return;
  }
  if (uMode == 11) {
    // Falling snowflake: a soft disc (an out-of-focus blob close to the eye), lit by the lamps around it.
    float d = length(vUV - 0.5) * 2.0;
    float soft = vColor.g;
    float a = (1.0 - smoothstep(mix(0.3, 0.0, soft), 1.0, d)) * vColor.r;
    vec3 lit = vec3(0.6, 0.66, 0.85) * uAmbient;
    for (int i = 0; i < ${LIGHTS}; i++) {
      if (i >= uLightCount) break;
      float att = clamp(1.0 - length(uLightPos[i].xyz - vWorld) / (uLightPos[i].w * 1.15), 0.0, 1.0);
      lit += uLightCol[i] * att * att * 1.6;
    }
    float fog = smoothstep(16.0, 88.0, vDepth);
    gl_FragColor = vec4(mix(min(lit, vec3(1.25)), uSky, fog * 0.7), a * (1.0 - fog * 0.75));
    return;
  }
  if (uMode == 10) {
    // Chimney smoke: pale puffs lit a little by the town, alpha carried in the red channel.
    float d = length(vUV - 0.5) * 2.0;
    float a = clamp(1.0 - d, 0.0, 1.0);
    float fog = smoothstep(16.0, 88.0, vDepth);
    gl_FragColor = vec4(mix(vec3(0.5, 0.52, 0.64), uSky, fog * 0.6), a * a * vColor.r);
    return;
  }
  if (uMode == 4 || uMode == 6 || uMode == 7) {
    // Soft sprites: glows (additive), shadows and smoke (alpha).
    float d = length(vUV - 0.5) * 2.0;
    float a = clamp(1.0 - d, 0.0, 1.0);
    if (uMode == 7) { float fog = smoothstep(16.0, 88.0, vDepth); gl_FragColor = vec4(mix(vColor, uSky, fog*.6), smoothstep(0.0,0.7,a) * uAlpha); return; }
    if (uMode == 6) { gl_FragColor = vec4(0.0, 0.01, 0.03, a * a * vColor.r); return; }
    float glow = a * 0.75 + pow(a, 4.0) * 1.1;
    gl_FragColor = vec4(vColor * glow, glow);
    return;
  }
  if (uMode == 5) {
    // Aurora curtain.
    float x = vUV.x, y = vUV.y;
    float curtain = sin(x*41.0 - uTime*0.9 + sin(x*6.0 + uTime*0.25)*3.0)*0.5+0.5;
    float wave = sin(x*11.0 + uTime*0.35)*0.5+0.5;
    float fade = smoothstep(0.0,0.18,y) * pow(1.0-y, 1.6);
    vec3 col = mix(vec3(0.15,0.95,0.62), vec3(0.62,0.32,1.0), smoothstep(0.35,1.0,y));
    float k = fade * (0.3 + 0.7*curtain) * (0.45 + 0.55*wave) * vColor.g;
    gl_FragColor = vec4(col * k * vColor.r, 1.0);
    return;
  }
  vec4 tex = uMode == 1 || uMode == 3 ? texture2D(uImage, uMode == 3 ? fract(vUV) : vUV) : vec4(1.0);
  if(tex.a < 0.3) discard;
  vec3 base = vColor * tex.rgb;
  if (uMode == 2) { gl_FragColor = vec4(base * uTint + haze(normalize(vWorld), 400.0) * 0.6, 1.0); return; }
  if (uMode == 8) {
    // First-person gun and hands: a key light from the upper right, soft fill and metal glints.
    vec3 col = base;
#ifdef DERIVATIVES
    vec3 P8 = vWorld * 100.0;
    vec3 C8 = cross(dFdx(P8), dFdy(P8));
    vec3 V8 = normalize(-vWorld);
    vec3 N8 = dot(C8, C8) > 1e-10 ? normalize(C8) : V8;
    if (dot(N8, V8) < 0.0) N8 = -N8;
    vec3 K = normalize(vec3(0.55, 0.8, 0.4));
    float shiny = mod(floor((vUV.x + 0.5) / 2.0) * 2.0, 8.0) >= 2.0 ? 1.0 : 0.0;
    col = base * (0.7 + 0.6 * max(dot(N8, K), 0.0) + 0.12 * max(N8.y, 0.0));
    col += vec3(0.85, 0.9, 1.0) * pow(max(dot(reflect(-K, N8), V8), 0.0), mix(8.0, 30.0, shiny)) * mix(0.05, 0.5, shiny);
    col += vec3(0.35, 0.45, 0.6) * pow(1.0 - max(dot(N8, V8), 0.0), 3.0) * 0.22;
#endif
    gl_FragColor = vec4(col * uTint, 1.0); return;
  }
  float fog = smoothstep(16.0, 88.0, vDepth);
  // Flags and surface kinds are packed as whole numbers in uv; after interpolation 8.0 can arrive as 7.9999,
  // so decode with half a step of margin (that per-pixel flip was the "noise" on gables and trim).
  float flag = uMode == 0 ? mod(floor((vUV.x + 0.5) / 2.0) * 2.0, 8.0) : 0.0;
  float kind = uMode == 0 ? floor((vUV.y + 0.5) / 2.0) : 0.0;
  vec3 Dv = vWorld - uEye;
  float tRay = length(Dv);
  vec3 air = uScatter > 0.0 ? haze(Dv / max(tRay, 0.001), tRay) : vec3(0.0);
#ifdef DERIVATIVES
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
#else
  vec3 N = vec3(0.0, 1.0, 0.0);
#endif
  if (uMode == 1 || flag >= 4.0) {
    vec3 lit = base * 1.12;
    if (kind > 11.5 && kind < 12.5) {
      // Lit window: warm glass behind a diamond lattice, flickering a little like a fire inside.
      vec3 A = dot(vAxis, vAxis) > 0.5 ? abs(vAxis) : abs(N);
      vec2 w = vec2(A.x > A.z ? vWorld.z : vWorld.x, vWorld.y);
      float g = min(abs(fract((w.x + w.y) * 4.6) - 0.5), abs(fract((w.x - w.y) * 4.6) - 0.5));
      float lattice = smoothstep(0.035, 0.075, g);
      float fire = 0.86 + 0.22 * noise2(w * 2.2 + vec2(uTime * 0.7, uTime * 0.4));
      lit = base * fire * mix(0.42, 1.35, lattice);
    }
    gl_FragColor = vec4(mix(lit, uSky, fog * 0.8) + air, 1.0);
    return;
  }
  vec3 V = normalize(uEye - vWorld);
  if (dot(N, V) < 0.0) N = -N;
  bool gloss = flag >= 2.0;
  float shine = 18.0, wet = 0.0;
  if (kind > 18.5 && kind < 19.5) {
    // Fir branch card: the painted branch, cut out by its alpha.
    vec4 br = texture2D(uBranch, vec2(clamp(vUV.x, 0.0, 1.0), clamp(vUV.y - 38.0, 0.0, 1.0)));
    if (br.a < 0.42) discard;
    base = br.rgb * vColor * 1.75;
  } else if (kind > 13.5 && kind < 14.5) {
    // Natural wood: the painted plank texture, brightness taken from the vertex colour.
    vec3 A = dot(vAxis, vAxis) > 0.5 ? abs(vAxis) : abs(N);
    vec2 uv = A.y > 0.75 ? vWorld.xz : vec2(A.x > A.z ? vWorld.z : vWorld.x, vWorld.y);
    base = painted(texture2D(uWood, uv / 1.7).rgb, vec3(0.51, 0.45, 0.39), 0.0);
  } else if ((kind > 0.5 && kind < 1.5) || (kind > 2.5 && kind < 3.5) || (kind > 4.5 && kind < 5.5)) {
    // Brick, plaster and stone walls from the painted textures.
    vec3 A = dot(vAxis, vAxis) > 0.5 ? abs(vAxis) : abs(N);
    vec2 uv = A.y > 0.75 ? vWorld.xz : vec2(A.x > A.z ? vWorld.z : vWorld.x, vWorld.y);
    if (kind < 1.5) base = painted(texture2D(uBrick, uv / 1.4).rgb, vec3(0.6, 0.42, 0.36), 0.55);
    else if (kind < 3.5) base = painted(texture2D(uPlaster, uv / 3.8).rgb, vec3(0.87, 0.79, 0.66), 0.6);
    else base = painted(texture2D(uStone, uv / 1.8).rgb, vec3(0.46, 0.46, 0.44), 0.15);
  } else if (kind > 12.5 && kind < 13.5 && N.y > 0.9) {
    // Ground: cobbled streets with snow in the joints, soft snow elsewhere, a damp sheen on the stones.
    vec2 p = vWorld.xz;
    float inside = smoothstep(-0.15, 0.35, pathDepth(p));
    // Cobbles from the painted texture, snowdrifts over them towards the edges of the street.
    float drift = smoothstep(0.66, 0.92, noise2(p * 0.6) * 0.72 + noise2(p * 3.1) * 0.28 + (1.0 - inside) * 0.8);
    vec3 snow = vColor * (0.93 + 0.07 * noise2(p * 0.45) + 0.04 * noise2(p * 2.8));
    vec3 cobble = texture2D(uCobble, p / 2.4).rgb * 0.92;
    // Rolling snow: a height field of soft dunes and wind ripples bends the light (lamps catch the crests),
    // and the hollows hold a little blue shade.
    float e = 0.18;
    float h0 = snowHeight(p), hx = snowHeight(p + vec2(e, 0.0)), hz = snowHeight(p + vec2(0.0, e));
    float soft = 1.0 - inside;
    N = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(-(hx - h0) / e, 1.0, -(hz - h0) / e), soft));
    snow *= 0.94 + 0.09 * clamp(h0 * 1.6 + 0.4, 0.0, 1.0);
    float stone = 1.0 - smoothstep(0.55, 0.75, dot(cobble, vec3(0.33)));
    float paved = inside * (1.0 - drift);
    base = mix(snow, cobble, paved);
    wet = paved * stone * 0.8;
  } else if ((kind > 6.5 && kind < 7.5) || (kind > 14.5 && kind < 18.5)) {
    // Wrapping paper prints: stripes, polka dots, snowflakes, plaid and stars.
    vec3 A = dot(vAxis, vAxis) > 0.5 ? abs(vAxis) : abs(N);
    vec2 uv = A.y > 0.75 ? vWorld.xz : vec2(A.x > A.z ? vWorld.z : vWorld.x, vWorld.y);
    vec3 cream = vec3(0.92, 0.89, 0.82), gold = vec3(0.96, 0.76, 0.3);
    float m = 0.0;
    if (kind < 7.5) {
      float t = fract((uv.x + uv.y) * 3.4);
      m = smoothstep(0.5, 0.53, t) - smoothstep(0.83, 0.86, t);
      base = mix(base, cream, m * 0.9);
    } else if (kind < 15.5) {
      vec2 g = uv * 7.0; g.x += mod(floor(g.y), 2.0) * 0.5;
      m = 1.0 - smoothstep(0.16, 0.19, length(fract(g) - 0.5));
      base = mix(base, cream, m * 0.92);
    } else if (kind < 16.5) {
      vec2 g = uv * 3.6; g.x += mod(floor(g.y), 2.0) * 0.5;
      vec2 f = fract(g) - 0.5; float r = length(f), a = atan(f.y, f.x);
      float arms = (1.0 - smoothstep(0.012, 0.03, abs(sin(a * 3.0)) * r)) * (1.0 - smoothstep(0.25, 0.28, r));
      vec2 s2 = fract(g + 0.5) - 0.5;
      m = max(arms, 1.0 - smoothstep(0.035, 0.05, length(s2)));
      base = mix(base, cream, m * 0.92);
    } else if (kind < 17.5) {
      vec2 g = fract(uv * 2.4);
      float bx = smoothstep(0.3, 0.32, g.x) * (1.0 - smoothstep(0.6, 0.62, g.x));
      float by = smoothstep(0.3, 0.32, g.y) * (1.0 - smoothstep(0.6, 0.62, g.y));
      base *= 1.0 - 0.28 * bx - 0.28 * by;
      float line = max(1.0 - smoothstep(0.0, 0.02, abs(g.x - 0.8)), 1.0 - smoothstep(0.0, 0.02, abs(g.y - 0.8)));
      base = mix(base, gold, line * 0.85);
    } else {
      vec2 g = uv * 3.2; g.x += mod(floor(g.y), 2.0) * 0.5;
      vec2 f = fract(g) - 0.5; float r = length(f), a = atan(f.x, f.y);
      float edge = 0.2 * (0.62 + 0.38 * cos(a * 5.0));
      m = 1.0 - smoothstep(edge - 0.012, edge + 0.012, r);
      base = mix(base, gold, m);
    }
  } else if (kind > 0.5) base *= surfacePattern(kind, vWorld, N, vDepth);
  vec3 ambient = mix(vec3(0.25,0.22,0.38), vec3(0.4,0.44,0.7), N.y*0.5+0.5) * uAmbient;
  float moon = max(dot(N, uMoon), 0.0);
  vec3 light = ambient + vec3(0.2,0.27,0.48) * moon;
  if (kind > 8.5 && kind < 9.5) shine = 48.0;
  vec3 R = reflect(-V, N);
  vec3 spec = gloss ? vec3(0.55,0.65,0.85) * pow(max(dot(R, uMoon), 0.0), 24.0) : vec3(0.0);
  for (int i = 0; i < ${LIGHTS}; i++) {
    if (i >= uLightCount) break;
    vec3 d = uLightPos[i].xyz - vWorld;
    float dist = length(d);
    vec3 L = d / max(dist, 0.001);
    float att = clamp(1.0 - dist / uLightPos[i].w, 0.0, 1.0);
    att *= att;
    light += uLightCol[i] * att * (max(dot(N, L), 0.0) * 0.85 + 0.15) * 1.9;
    float hl = pow(max(dot(R, L), 0.0), shine);
    if (gloss) spec += uLightCol[i] * att * hl * 2.4;
    if (wet > 0.0) spec += uLightCol[i] * att * pow(max(dot(R, L), 0.0), 9.0) * wet * 0.9;
  }
  vec3 color = base * light;
  color += spec;
  if (gloss) color += vec3(0.03,0.05,0.08) * pow(1.0 - max(dot(N, V), 0.0), 3.0);
  if (uRim > 0.0) color += vec3(0.45,0.6,0.85) * pow(1.0 - max(dot(N, V), 0.0), 2.4) * uRim;
  if (uMode == 0 && N.y > 0.9 && vWorld.y < 0.12 && vWorld.y > -0.1 && wet < 0.5) {
    // Snow on the ground: twinkling crystals.
    vec2 cell = floor(vWorld.xz * 9.0);
    float h = hash(cell);
    // A tiny round glint somewhere in the cell (whole cells read as white squares).
    vec2 spot = vec2(hash(cell + 4.3), hash(cell + 9.1)) * 0.6 + 0.2;
    float dot2 = 1.0 - smoothstep(0.05, 0.12, length(fract(vWorld.xz * 9.0) - spot));
    float twinkle = step(0.982, h) * dot2 * (0.55 + 0.45 * sin(uTime * 2.6 + h * 60.0 + dot(V, vec3(9.0))));
    color += vec3(twinkle) * 0.7 * (1.0 - fog);
  }
  // Soft shoulder for bright lamp-lit snow, then the distance haze and the lamps' halos in it.
  color = 1.0 - exp(-color * 1.22);
  // Richer colour, like a painted night scene.
  color = max(mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.22), 0.0);
  gl_FragColor = vec4(mix(color, uSky, fog) + air, 1.0);
}`;

function basis(yaw, pitch) {
  const forward = direction(yaw,pitch);
  const right = [Math.cos(yaw),0,Math.sin(yaw)];
  const up = [-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)];
  return { right, up, forward };
}

function view(x, y, z, yaw, pitch) {
  const { right:r, up:u, forward:f } = basis(yaw,pitch);
  return [r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,
    -(r[0]*x+r[1]*y+r[2]*z),-(u[0]*x+u[1]*y+u[2]*z),f[0]*x+f[1]*y+f[2]*z,1];
}

function projection(fov, aspect) {
  const zoom = 1 / Math.tan(fov/2);
  return [zoom/aspect,0,0,0,0,zoom,0,0,0,0,-1.00055,-1,0,0,-0.06002,0];
}

function skyMesh(sky) {
  const mesh = new Mesh();
  const horizon = fogColor(sky);
  const zenith = sky.map(c => c*.55);
  const at = (a, e, r) => [Math.sin(a)*Math.cos(e)*r, Math.sin(e)*r, -Math.cos(a)*Math.cos(e)*r];
  const color = e => { const t = Math.pow(Math.max(0,e)/(Math.PI/2),.55); return horizon.map((h,i) => h+(zenith[i]-h)*t); };
  const rings = [-.4,0,.06,.16,.3,.5,.8,1.15,1.571];
  // Gradient dome: each vertex carries its own color.
  for (let k=0;k<rings.length-1;k++) {
    for (let i=0;i<32;i++) {
      const a = i*TAU/32, b = (i+1)*TAU/32, e0 = rings[k], e1 = rings[k+1];
      const p = [at(a,e0,95),at(b,e0,95),at(b,e1,95),at(a,e1,95)], c = [color(e0),color(e0),color(e1),color(e1)];
      for (const n of [0,1,2,0,2,3]) mesh.vertices.push(...p[n],...c[n],0,0);
    }
  }
  const rnd = rng(33);
  for (let i = 0; i < 260; i++) {
    const a = rnd()*TAU, e = .08+Math.pow(rnd(),.7)*1.4;
    const [x,y,z] = at(a,e,88);
    const r = (rnd() + .3) * .17;
    mesh.box(x,y,z,r,r,r,rnd() > .9 ? 0xffebba : rnd() > .5 ? 0xb9d6e6 : 0x7f9fb0);
  }
  const moon = MOON.map(v => v*84);
  const { right, up } = basis(Math.atan2(MOON[0],-MOON[2]),Math.asin(MOON[1]));
  for (let i=0;i<24;i++) {
    const a = i*TAU/24, b = (i+1)*TAU/24;
    const p = t => moon.map((v,k) => v + (right[k]*Math.cos(t)+up[k]*Math.sin(t))*3.1);
    mesh.tri(moon,p(a),p(b),0xf3f0de);
  }
  for (const [ox,oy,r] of [[.9,.6,.7],[-1.1,-.4,.55],[.2,-1.3,.4]]) {
    const c = moon.map((v,k) => v + right[k]*ox + up[k]*oy - MOON[k]*.05);
    for (let i=0;i<12;i++) {
      const a = i*TAU/12, b = (i+1)*TAU/12;
      const p = t => c.map((v,k) => v + (right[k]*Math.cos(t)+up[k]*Math.sin(t))*r);
      mesh.tri(c,p(a),p(b),0xd7d3bf);
    }
  }
  return mesh;
}

function auroraMesh() {
  const mesh = new Mesh();
  const bands = [[-1.9,.2,.9,1],[-.4,1.6,.7,.8],[1.4,2.9,.55,.65]];
  for (const [a0,a1,lift,strength] of bands) {
    const steps = 46;
    for (let i=0;i<steps;i++) {
      const t0 = i/steps, t1 = (i+1)/steps;
      const point = (t, top) => {
        const a = a0+(a1-a0)*t;
        const r = 80 + Math.sin(t*9+a0)*6;
        const bend = Math.sin(t*5.5+a0*2)*.18;
        const y = 16+lift*8 + Math.sin(t*4+a1)*3 + (top ? 22+Math.sin(t*7)*4 : 0);
        return [Math.sin(a+bend)*r, y, -Math.cos(a+bend)*r];
      };
      const edge = t => Math.min(1,Math.min(t,1-t)*6);
      const c0 = [strength,edge(t0),0], c1 = [strength,edge(t1),0];
      const u0 = t0*(a1-a0)*1.4, u1 = t1*(a1-a0)*1.4;
      mesh.vertices.push(...point(t0,0),...c0,u0,0, ...point(t1,0),...c1,u1,0, ...point(t1,1),...c1,u1,1);
      mesh.vertices.push(...point(t0,0),...c0,u0,0, ...point(t1,1),...c1,u1,1, ...point(t0,1),...c0,u0,1);
    }
  }
  return mesh;
}

function fogColor(sky) { return sky.map((c,i) => c*1.55 + [.035,.05,.075][i]); }

function character(mesh, p, t) {
  const { x,y,z } = p;
  const color = coats[p.skin || 0];
  const angle = p.yaw;
  const sy = p.crouch ? .72 : 1;
  const walk = p.moving ? Math.sin(t*15+(p.skin || 0))*.16 : 0;
  const part = (l, h, f, w, height, d, c) => mesh.box(x + l*Math.cos(angle) - f*Math.sin(angle),y+h*sy,
    z + l*Math.sin(angle) + f*Math.cos(angle),w,height*sy,d,c,angle);
  part(-.18,.11,walk,.29,.6,.33,0x354459);
  part(.18,.11,-walk,.29,.6,.33,0x354459);
  part(-.18,.015,walk-.06,.31,.17,.43,0x253044);
  part(.18,.015,-walk-.06,.31,.17,.43,0x253044);
  part(0,.68,0,.64,.71,.42,color);
  part(0,1.23,0,.67,.13,.48,0xe5d7be);
  part(.37,.81,-.07,.21,.52,.27,color);
  part(-.37,.87,-.16,.21,.46,.29,color);
  part(.25,1.05,-.39,.21,.21,.46,0xe8ae65);
  part(0,1.36,0,.55,.51,.47,0xe0aa91);
  part(0,1.79,0,.65,.105,.56,0xffeee0);
  mesh.taper(x,y+1.895*sy,z,.34,.046,.27*sy,0xc74457,8);
  part(.045,2.14,.02,.13,.13,.12,0xfff1dc);
}

function teaMug(mesh, x, y, z, spin) {
  mesh.taper(x,y,z,.17,.19,.3,0xf3ede2,10,spin);
  mesh.taper(x,y+.3,z,.19,.19,.02,0xe25d4f,10,spin);
  mesh.with(GLOW,() => mesh.taper(x,y+.26,z,.16,.16,.035,0xc5752b,10,spin));
  mesh.box(x+Math.cos(spin)*.22,y+.08,z+Math.sin(spin)*.22,.07,.16,.07,0xf3ede2,spin);
}

// ---- First-person weapons: detailed models in weapon-local space (−z forward, +y up). ----
const T = (x,y,z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
const RX = a => { const c=Math.cos(a), s=Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; };
const RY = a => { const c=Math.cos(a), s=Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; };
const RZ = a => { const c=Math.cos(a), s=Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; };
const chain = (...ms) => ms.reduce((a,b) => multiply(a,b));
const SCALE = k => [k,0,0,0, 0,k,0,0, 0,0,k,0, 0,0,0,1];
const point = (m,[x,y,z]) => [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]];
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
const lerp3 = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);

function tube(mesh, x, y, z0, z1, r0, r1, color, sides = 8) {
  for (let i=0;i<sides;i++) {
    const a = i*TAU/sides, b = (i+1)*TAU/sides;
    const p = (ang,r,z) => [x+Math.cos(ang)*r, y+Math.sin(ang)*r, z];
    mesh.quad(p(a,r0,z0),p(b,r0,z0),p(b,r1,z1),p(a,r1,z1),tint(color,.82+.18*Math.max(0,Math.sin(a+.6))));
  }
  for (const [z,r] of [[z0,r0],[z1,r1]]) for (let i=0;i<sides;i++) {
    const a = i*TAU/sides, b = (i+1)*TAU/sides;
    mesh.tri([x,y,z],[x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x+Math.cos(b)*r,y+Math.sin(b)*r,z],tint(color,.7));
  }
}

const METAL = 0x2c3a48, STEEL = 0x56677a, WOOD = 0xa8693a, DARKWOOD = 0x6e4529;
// Each model: body (moves with the gun), mag (detaches on reload), grip and foregrip poses for hands, muzzle point.
const GUNS = [
  { // Мандариномет — festive assault rifle
    place:[.23,-.23,-.6], muzzle:[0,.035,-.66], fore:[-.005,-.05,-.27], magAt:[0,-.06,-.08],
    body(m) {
      m.box(0,-.04,0,.085,.1,.34,0x9a3048);
      m.box(0,.06,-.01,.078,.028,.3,0xc6455c);
      for (let i=0;i<5;i++) m.box(.043,-.005,-.1+i*.045,.004,.04,.02,0x6e2032);
      m.box(0,-.07,.27,.068,.1,.24,WOOD); m.box(0,-.085,.395,.074,.12,.03,DARKWOOD);
      m.box(0,-.17,.075,.055,.13,.065,DARKWOOD);
      m.box(0,-.07,.02,.012,.035,.07,METAL);
      m.box(0,-.045,-.27,.084,.085,.19,WOOD);
      for (let i=0;i<3;i++) m.box(0,-.047,-.32+i*.05,.088,.012,.012,DARKWOOD);
      tube(m,0,.075,-.18,-.4,.015,.015,STEEL);
      tube(m,0,.035,-.17,-.62,.017,.015,METAL);
      m.box(0,.05,-.58,.012,.05,.012,METAL); m.box(0,.072,.1,.03,.02,.02,METAL);
      tube(m,0,.035,-.62,-.665,.03,.028,0xf39a33,10);
      m.box(.0,.093,-.12,.05,.012,.03,0x7cb453,.4);
    },
    mag(m) { for (let i=0;i<4;i++) m.box(0,-.05-.048*i,-.015*i,.056,.052,.085,i%2 ? 0xf08a2c : 0xffa94a,0); m.box(0,-.25,-.06,.06,.02,.09,0x7cb453); },
  },
  { // Снігостріл — pump shotgun
    place:[.23,-.22,-.6], muzzle:[0,.035,-.76], fore:[0,-.06,-.36], magAt:[.0,-.05,-.12], pump:true,
    body(m) {
      m.box(0,-.04,0,.08,.1,.28,0x2f7f7c);
      for (let i=0;i<4;i++) m.box(-.042,.0,-.08+i*.04,.006,.035,.022,0xc23b3b);
      m.box(0,-.08,.25,.07,.1,.26,DARKWOOD); m.box(0,-.095,.385,.075,.13,.03,0x3a2a22);
      m.box(0,-.17,.08,.055,.12,.06,DARKWOOD);
      tube(m,0,.035,-.13,-.76,.022,.021,METAL,10);
      tube(m,0,-.012,-.13,-.66,.019,.019,STEEL,10);
      m.box(0,.058,-.745,.02,.02,.02,0xf4fbff);
      m.box(0,.06,.05,.01,.012,.16,STEEL);
    },
    mag(m) { m.box(0,-.03,-.02,.03,.028,.07,0xd04040); m.box(0,-.03,.02,.032,.03,.02,0xd9b44a); },
    pumpMesh(m) { m.box(0,-.045,0,.075,.07,.17,WOOD); for (let i=0;i<5;i++) m.box(0,-.047,-.06+i*.03,.08,.074,.008,DARKWOOD); },
  },
  { // Коляда-9 — pistol
    place:[.17,-.19,-.46], muzzle:[0,.05,-.2], fore:[-.02,-.14,.06], magAt:[0,-.21,.06], pistol:true,
    body(m) {
      m.box(0,.015,-.03,.05,.05,.23,0xdcbfe9);
      for (let i=0;i<6;i++) m.box(0,.03,.04+i*.012,.054,.03,.004,0x8a5ea0);
      m.box(0,-.02,-.02,.046,.04,.2,0x5b3a72);
      m.box(0,-.17,.06,.048,.15,.07,0x4a2f5e);
      for (let i=0;i<4;i++) m.box(0,-.15+i*.03,.096,.05,.012,.004,0x3a2449);
      m.box(0,-.06,-.04,.012,.045,.006,0x2c2036); m.box(0,-.075,-.015,.012,.006,.06,0x2c2036);
      tube(m,0,.04,-.14,-.2,.012,.012,METAL);
      m.box(0,.065,-.12,.008,.012,.008,0xffd75e); m.box(0,.065,.07,.026,.012,.01,METAL);
    },
    mag(m) { m.box(0,-.02,0,.05,.025,.075,0x2c2036); },
  },
  { // Криголам — sniper carbine
    place:[.22,-.22,-.6], muzzle:[0,.035,-.9], fore:[0,-.05,-.3], magAt:[0,-.07,-.02],
    body(m) {
      m.box(0,-.04,0,.08,.095,.3,0x2c4560);
      m.box(0,-.07,.28,.07,.11,.3,0x9fd2ea); m.box(0,.04,.24,.05,.04,.14,0xbfe3f2); m.box(0,-.09,.43,.075,.14,.03,0x5d8aa3);
      m.box(0,-.17,.09,.05,.12,.06,0x5d8aa3);
      m.box(0,-.045,-.28,.075,.08,.22,0x7fb6d1);
      tube(m,0,.035,-.15,-.84,.02,.017,METAL,10);
      for (let i=0;i<4;i++) m.box(0,.017,-.5-i*.06,.044,.036,.008,STEEL);
      m.box(0,.015,-.88,.05,.04,.05,STEEL);
      tube(m,0,.115,-.26,.08,.03,.03,0x1f2f40,10);
      tube(m,0,.115,-.3,-.26,.042,.034,0x1f2f40,10); tube(m,0,.115,.08,.12,.034,.04,0x1f2f40,10);
      tube(m,0,.115,-.301,-.3,.035,.035,0x8ff3ff,10); tube(m,0,.115,.121,.122,.03,.03,0x8ff3ff,10);
      for (const z of [-.16,.0]) m.box(0,.055,z,.03,.05,.025,METAL);
      m.box(.06,.02,.08,.07,.016,.016,STEEL); m.box(.1,.01,.08,.025,.03,.025,0x9fd2ea);
    },
    mag(m) { m.box(0,-.04,0,.05,.06,.08,0x2c4560); },
  },
  { // Гірлянда — light machine gun with a belt of bulbs
    place:[.24,-.25,-.6], muzzle:[0,.04,-.74], fore:[-.01,-.06,-.32], magAt:[-.005,-.08,-.03], lmg:true,
    body(m) {
      m.box(0,-.05,0,.1,.13,.34,0x4b5a3f);
      m.box(0,.08,-.02,.09,.03,.3,0x5f7050);
      m.box(0,.11,-.04,.016,.06,.016,METAL); m.box(0,.11,.1,.016,.06,.016,METAL); m.box(0,.165,.03,.016,.016,.16,METAL);
      m.box(0,-.07,.27,.075,.11,.26,0x37422e); m.box(0,-.085,.4,.08,.14,.03,0x252c1f);
      m.box(0,-.18,.09,.055,.12,.06,0x37422e);
      tube(m,0,.04,-.17,-.6,.04,.04,0x3a4532,10);
      for (let i=0;i<6;i++) tube(m,0,.04,-.2-i*.065,-.215-i*.065,.042,.042,0x1c2218,10);
      tube(m,0,.04,-.6,-.74,.02,.018,METAL);
      for (const s of [-1,1]) m.box(s*.03,-.03,-.56,.012,.012,.16,METAL);
    },
    mag(m) {
      m.box(-.01,-.11,0,.12,.11,.13,0x55663f);
      m.box(-.01,.0,0,.124,.012,.134,0x6f8256);
      for (let i=0;i<7;i++) m.box(-.07+i*.018,.005+Math.sin(i*.8)*.012,.0,.014,.02,.03,ornament[i%4]);
    },
  },
];

GUNS.push(
  { // Бурулька — icicle knife
    place:[.24,-.24,-.48], muzzle:[0,.05,-.3], fore:[-.2,-.3,-.1], magAt:[0,-.4,0], melee:true,
    body(m) {
      m.box(0,-.16,.06,.05,.13,.06,0x5a3d2c); m.box(0,-.035,.03,.1,.025,.05,0xc9d6dd);
      m.with(GLOSS,() => {
        tube(m,0,.0,0,-.34,.035,.004,0xbfe9ff,6);
        tube(m,0,.0,-.02,-.2,.02,.01,0xeaf8ff,6);
      });
    },
    mag() {},
  },
  { // Сніжкомет — compact snow SMG with a drum of snowballs
    place:[.23,-.23,-.56], muzzle:[0,.035,-.48], fore:[0,-.05,-.22], magAt:[0,-.07,-.1],
    body(m) {
      m.box(0,-.04,0,.08,.1,.26,0xe8f3f9); m.box(0,.06,0,.07,.025,.22,0x9fc7dd);
      m.box(0,-.06,.2,.05,.08,.16,0x6c8ea4); m.box(0,-.16,.07,.05,.12,.06,0x4e6d82);
      tube(m,0,.035,-.13,-.46,.024,.02,0x8fb4c9,10);
      for (let i=0;i<4;i++) tube(m,0,.035,-.2-i*.06,-.215-i*.06,.03,.03,0x4e6d82,10);
      m.box(0,.08,-.05,.03,.04,.04,0x2c3a48);
    },
    mag(m) { tube(m,0,-.07,-.05,.05,.075,.075,0x7bb7dc,12); for (let i=0;i<6;i++) m.box(Math.cos(i)*.05,-.07+Math.sin(i)*.05,-.055,.03,.03,.012,0xf6fbff); },
  },
  { // Феєрверк — firework rocket launcher
    place:[.25,-.22,-.6], muzzle:[0,.06,-.6], fore:[0,-.04,-.28], magAt:[0,.06,-.5], rocket:true,
    body(m) {
      tube(m,0,.06,.3,-.56,.075,.075,0xc8323f,12);
      for (let i=0;i<5;i++) tube(m,0,.06,.2-i*.16,.14-i*.16,.078,.078,i%2 ? 0xf4d35e : 0x3c9c5b,12);
      tube(m,0,.06,-.56,-.6,.09,.09,0x2c3a48,12); tube(m,0,.06,.3,.34,.09,.08,0x2c3a48,12);
      m.box(0,-.16,.05,.05,.13,.06,0x3a2a22); m.box(0,-.12,-.22,.05,.1,.05,0x3a2a22);
      m.box(.08,.1,-.1,.04,.05,.12,0x1f2f40); m.with(GLOW,() => m.box(.08,.13,-.17,.02,.02,.01,0xff6b6b));
    },
    mag(m) { m.taper(0,-.02,0,.05,0,.12,0xffd75e,8); },
  },
);


// ---- Parametric first-person models for the CS 1.6 arsenal. ----
const OLD_GUNS = GUNS.slice();
// Lifts very dark gun colours so parts stay readable under the viewmodel light.
const lift = (hex, k = .4) => {
  const c = rgb(hex).map(v => v + (.6 - v) * k);
  return (Math.round(c[0]*255) << 16) | (Math.round(c[1]*255) << 8) | Math.round(c[2]*255);
};
const BLACK = 0x2a3038, BRASS = 0xd8b052;
function makeGun(o) {
  const L = o.len || .62, body = lift(o.body || 0x2b2e31), wood = o.wood, metal = lift(o.metal || METAL, .4);
  const grip = lift(o.grip || 0x22262a, .32), dark = tint(body,.55).some(v => v > .2) ? BLACK : 0x101317;
  const front = -L*.5, back = L*.28, tip = front-(o.barrel || .2);
  const shiny = (m, draw) => m.with(GLOSS, draw);
  return {
    place:o.place || [.23,-.23,-.6], muzzle:[0,.035,tip-.04], fore:o.fore || [0,-.05,front*.55], magAt:o.magAt || [0,-.06,-.05],
    pistol:o.pistol, scope:o.scope,
    body(m) {
      if (o.pistol) {
        const pistol = (dx) => {
          // Slide with serrations, ejection port and sights.
          shiny(m,() => m.box(dx,.015,-.03,.05,.05,L*.8,body));
          for (let i=0;i<6;i++) for (const s of [-1,1]) m.box(dx+s*.026,.022,.03+i*.011,.004,.034,.004,tint(body,.62));
          m.box(dx+.026,.035,-.04,.003,.022,.055,dark);
          shiny(m,() => m.box(dx+.027,.04,-.04,.002,.01,.04,BRASS));
          m.box(dx,.065,-L*.36,.008,.014,.01,0xffd75e);
          for (const s of [-1,1]) m.box(dx+s*.012,.065,.07,.008,.016,.012,BLACK);
          m.box(dx,.04,.1,.016,.026,.016,metal);
          // Frame, rail, trigger guard and trigger.
          m.box(dx,-.02,-.02,.046,.04,L*.72,tint(body,.82));
          for (let i=0;i<4;i++) m.box(dx,-.026,-L*.3+i*.022,.04,.008,.01,tint(body,.6));
          m.box(dx,-.07,-.005,.014,.008,.09,BLACK); m.box(dx,-.07,-.05,.014,.05,.009,BLACK);
          shiny(m,() => m.box(dx,-.06,-.01,.008,.032,.01,STEEL));
          // Grip with panels and a magazine base plate.
          m.box(dx,-.17,.06,.048,.15,.07,grip);
          for (const s of [-1,1]) {
            m.box(dx+s*.025,-.155,.06,.004,.11,.052,tint(grip,1.35));
            for (let j=0;j<4;j++) for (let k=0;k<3;k++) m.box(dx+s*.0275,-.14+j*.024,.044+k*.016,.002,.006,.006,tint(grip,.7));
          }
          for (let i=0;i<4;i++) m.box(dx,-.15+i*.03,.096,.05,.012,.004,tint(grip,.6));
          m.box(dx,-.185,.062,.054,.016,.078,BLACK);
          shiny(m,() => tube(m,dx,.04,-L*.4,-L*.45-(o.barrel || .05),.013,.013,metal));
          tube(m,dx,.04,-L*.45-(o.barrel || .05)-.001,-L*.45-(o.barrel || .05)-.002,.008,.008,0x050607);
          if (o.ports) for (let i=0;i<3;i++) m.box(dx,.066,-L*.2+i*.03,.012,.004,.014,dark);
        };
        pistol(0);
        if (o.dual) pistol(-.24);
        return;
      }
      // Receiver: body, top cover, panel lines, pins, ejection port with brass and the charging handle.
      if (o.bullpup) {
        shiny(m,() => m.box(0,-.06,-.02,.085,.13,L*.62,body));
        m.box(0,-.07,.2,.075,.12,.18,tint(body,.8));
        m.box(0,-.072,.295,.079,.13,.02,BLACK);
      } else {
        shiny(m,() => m.box(0,-.04,0,.085,.1,L*.5,body));
        m.box(0,.06,-.01,.078,.026,L*.44,tint(body,1.12));
      }
      for (const s of [-1,1]) {
        m.box(s*.0435,.012,0,.002,.004,L*.46,tint(body,.55));
        for (const z of [-L*.18,L*.15]) m.box(s*.0442,-.02,z,.003,.012,.012,tint(body,.5));
      }
      m.box(.044,.0,-.03,.004,.036,.1,dark);
      shiny(m,() => m.box(.045,.01,-.03,.002,.016,.06,BRASS));
      if (wood) shiny(m,() => { m.box(.055,.025,-.08,.03,.014,.014,STEEL); m.box(.07,.025,-.08,.012,.022,.022,STEEL); });
      else shiny(m,() => { m.box(0,.07,L*.22,.03,.014,.03,metal); m.box(.022,.074,L*.22,.016,.01,.012,metal); });
      // Top rail.
      if (!wood && !o.handle && !o.bullpup) for (let i=0;i<Math.round(L*18);i++) m.box(0,.086,-L*.21+i*.026,.05,.009,.013,tint(metal,.8));
      // Stock: wood, folding wire, or solid with a rubber butt pad and a sling swivel.
      if (o.stock === 'wood') {
        m.box(0,-.07,back,.068,.1,.24,wood || 0xa8693a); m.box(0,-.085,back+.125,.074,.12,.03,tint(wood || 0xa8693a,.55));
        for (let i=0;i<3;i++) m.box(.035,-.05,back-.06+i*.05,.002,.05,.003,tint(wood || 0xa8693a,.7));
      } else if (o.stock === 'folding') {
        shiny(m,() => { m.box(0,-.02,back,.02,.02,.2,metal); m.box(0,-.09,back,.02,.02,.2,metal); });
        m.box(0,-.09,back+.1,.03,.095,.024,metal); m.box(0,-.095,back+.115,.034,.1,.01,BLACK);
      } else if (o.stock === 'solid') {
        m.box(0,-.08,back,.07,.11,.26,tint(body,.92)); m.box(0,-.095,back+.135,.076,.14,.03,BLACK);
        for (let i=0;i<4;i++) m.box(0,-.093,back+.151,.078,.004,.004,0x2a2f35);
        m.box(0,-.09,back+.06,.074,.012,.04,tint(body,.7)); m.box(0,-.11,back+.08,.012,.02,.012,STEEL);
        if (o.cheek) m.box(0,.035,back-.02,.05,.04,.14,tint(body,1.1));
      }
      // Pistol grip with texture, trigger guard and trigger.
      m.box(0,-.17,.075,.055,.13,.065,grip);
      for (let i=0;i<5;i++) m.box(0,-.155+i*.022,.108,.057,.006,.004,tint(grip,.6));
      for (const s of [-1,1]) m.box(s*.028,-.15,.075,.003,.08,.04,tint(grip,1.3));
      m.box(0,-.088,.012,.014,.008,.09,BLACK); m.box(0,-.088,-.03,.014,.05,.008,BLACK);
      shiny(m,() => m.box(0,-.08,.01,.008,.036,.01,STEEL));
      // Handguard: wood with grooves, or polymer with vents and a rail underneath.
      m.box(0,-.045,front*.55,.084,.085,L*.36,wood || tint(body,.88));
      if (wood) for (let i=0;i<3;i++) m.box(0,-.047,front*.55-.05+i*.05,.088,.012,.012,tint(wood,.6));
      else {
        for (let i=0;i<4;i++) for (const s of [-1,1]) m.box(s*.043,-.015,front*.55-L*.12+i*L*.08,.004,.028,.045,dark);
        for (let i=0;i<5;i++) m.box(0,-.052,front*.55-L*.13+i*L*.065,.05,.008,.016,tint(body,.62));
      }
      if (o.gas) { shiny(m,() => tube(m,0,.075,front*.3,front*.8,.015,.015,STEEL)); m.box(0,.035,front*.82,.03,.055,.03,metal); }
      // Barrel, muzzle device, sights.
      shiny(m,() => tube(m,0,.035,front*.3,tip,o.thick || .017,(o.thick || .017)*.9,metal,10));
      if (o.shroud) for (let i=0;i<6;i++) tube(m,0,.035,front*.4-i*.06,front*.4-i*.06-.02,.042,.042,0x262d22,10);
      if (o.pump) { shiny(m,() => tube(m,0,-.012,front*.3,front-(o.barrel || .2)*.8,.019,.019,STEEL,10)); m.box(0,-.045,front*.7,.075,.07,.17,wood || 0x6e4529);
        for (let i=0;i<5;i++) m.box(0,-.047,front*.7-.06+i*.03,.08,.074,.008,tint(wood || 0x6e4529,.6)); }
      if (o.handle) {
        m.box(0,.11,-.04,.016,.06,.016,metal); m.box(0,.11,.1,.016,.06,.016,metal); m.box(0,.165,.03,.018,.018,.17,metal);
        for (const s of [-1,1]) m.box(s*.008,.17,.09,.005,.03,.012,BLACK);
      } else if (!o.scope) {
        for (const s of [-1,1]) m.box(s*.01,.075,.1,.006,.03,.016,metal);
      }
      if (!o.scope && !o.pump) {
        m.box(0,.05,front*.92,.034,.012,.03,metal); m.box(0,.06,front*.92,.006,.04,.006,0xffd75e);
        for (const s of [-1,1]) m.box(s*.014,.06,front*.92,.005,.04,.022,metal);
      } else if (o.pump) m.box(0,.058,tip+.03,.018,.018,.018,0xf4fbff);
      if (o.muzzle) shiny(m,() => tube(m,0,.035,tip,tip-.045,.026,.024,lift(o.muzzle),10));
      else if (!o.pump) {
        shiny(m,() => tube(m,0,.035,tip,tip-.05,.022,.022,metal,10));
        for (const s of [-1,1]) m.box(s*.02,.026,tip-.025,.006,.018,.03,BLACK);
      }
      tube(m,0,.035,tip-.052,tip-.053,.011,.011,0x050607,10);
      if (o.scope) {
        const r = o.scope === 'small' ? .022 : .03;
        shiny(m,() => {
          tube(m,0,.12,-.24,.07,r,r,0x26303b,12);
          tube(m,0,.12,-.28,-.24,r*1.35,r*1.1,0x26303b,12); tube(m,0,.12,.07,.11,r*1.1,r*1.3,0x26303b,12);
        });
        tube(m,0,.12,-.281,-.28,r*1.15,r*1.15,0x8ff3ff,12);
        m.with(GLOW,() => tube(m,0,.12,.111,.112,r*.9,r*.9,0x3c6a80,12));
        m.box(0,.12+r,-.08,.022,.022,.03,0x26303b); m.box(r+.008,.11,-.08,.022,.022,.03,0x26303b);
        for (const z of [-.15,.0]) { m.box(0,.055,z,.03,.05,.025,metal); m.box(0,.1,z,r*2.4,.012,.022,metal); }
      }
      if (o.bolt) shiny(m,() => { m.box(.055,.045,.07,.06,.012,.012,STEEL); m.box(.09,.03,.07,.024,.03,.024,STEEL); });
      if (o.bipod) for (const s of [-1,1]) { m.box(s*.03,-.03,front*.8,.012,.012,.16,metal); m.box(s*.03,-.02,front*.88,.02,.02,.02,BLACK); }
      if (o.festive) m.with(GLOW,() => m.box(0,.093,-.12,.05,.012,.03,o.festive));
    },
    mag(m) {
      const c = lift(o.magColor || 0x22262a,.3);
      if (o.mag === 'curved') {
        for (let i=0;i<4;i++) { m.box(0,-.05-.048*i,-.015*i,.056,.052,.085,c); for (const s of [-1,1]) m.box(s*.029,-.03-.048*i,-.015*i,.003,.012,.06,tint(c,.6)); }
        m.box(0,-.25,-.065,.062,.018,.092,BLACK);
      } else if (o.mag === 'drum') { tube(m,0,-.09,-.05,.05,.075,.075,c,14); tube(m,0,-.09,.051,.052,.05,.05,tint(c,.6),14); }
      else if (o.mag === 'box') { m.box(-.01,-.11,0,.12,.11,.13,lift(o.magColor || 0x55663f)); for (let i=0;i<7;i++) shiny(m,() => m.box(-.07+i*.018,.005,0,.014,.02,.03,BRASS)); }
      else if (o.mag === 'top') { m.box(0,.09,-.02,.06,.03,.3,c); m.box(0,.095,-.02,.05,.026,.26,0x9aa58a); }
      else if (o.mag === 'pistol') m.box(0,-.02,0,.05,.025,.075,BLACK);
      else if (o.mag === 'shell') { shiny(m,() => { m.box(0,-.03,-.02,.03,.028,.07,0xd04040); m.box(0,-.03,.02,.032,.03,.02,0xd9b44a); }); }
      else {
        const h = o.magLen || .14;
        m.box(0,-.05-h+.14,0,.05,h,.075,c);
        for (const s of [-1,1]) for (let i=0;i<3;i++) m.box(s*.026,-.03-i*h*.28,0,.003,.01,.055,tint(c,.6));
        m.box(0,-.06-h+.14,0,.056,.014,.082,BLACK);
      }
    },
  };
}
const P = (o) => makeGun({ pistol:true, place:[.17,-.19,-.46], fore:[-.02,-.14,.06], magAt:[0,-.21,.06], mag:'pistol', len:.27, ...o });
const NEW_GUNS = [
  OLD_GUNS.find(g => g.melee) || GUNS[5],
  P({ body:0x2a2e33, grip:0x1e2125 }),                                  // Glock-18
  P({ body:0x3a3f45, len:.3, barrel:.07 }),                              // USP
  P({ body:0x4a4f55 }),                                                  // P228
  P({ body:0xa9adb3, len:.33, grip:0x2a2a2a, barrel:.04, ports:true }),              // Desert Eagle
  P({ body:0xc7cbd0, dual:true }),                                       // Dual Elites
  P({ body:0x3d4a3a, len:.28 }),                                         // Five-SeveN
  makeGun({ len:.72, body:0x2f3438, wood:0x5b3a24, stock:'wood', pump:true, mag:'shell', barrel:.25, thick:.022 }),          // M3
  makeGun({ len:.7, body:0x30353a, stock:'solid', pump:true, mag:'shell', barrel:.22, thick:.022 }),                          // XM1014
  makeGun({ len:.36, body:0x2c2f33, stock:'folding', mag:'straight', magLen:.2, barrel:.04 }),                                // MAC-10
  makeGun({ len:.38, body:0x33373b, stock:'none', mag:'straight', magLen:.16, barrel:.12, muzzle:0x22262a }),                 // TMP
  makeGun({ len:.48, body:0x26292c, stock:'solid', mag:'curved', magColor:0x1f2226, barrel:.08 }),                            // MP5
  makeGun({ len:.5, body:0x2e3134, stock:'folding', mag:'straight', magLen:.17, barrel:.08 }),                                // UMP45
  makeGun({ len:.5, body:0x3b3f2f, bullpup:true, stock:'none', mag:'top', barrel:.06 }),                                      // P90
  makeGun({ len:.68, body:0x4a4436, wood:0x7a5a3a, stock:'folding', mag:'curved', magColor:0x2a2a2a, gas:true, barrel:.2 }),  // Galil
  makeGun({ len:.6, body:0x2f3236, bullpup:true, handle:true, mag:'straight', magLen:.13, barrel:.16 }),                      // FAMAS
  makeGun({ len:.68, body:0x2e2b29, wood:0xa8693a, stock:'wood', mag:'curved', magColor:0x3a2a1f, gas:true, barrel:.2, muzzle:0x2a2a2a, festive:0x7cb453 }), // AK-47
  makeGun({ len:.66, body:0x2b2e31, stock:'solid', mag:'straight', magLen:.15, handle:true, barrel:.22, muzzle:0x15181b }),   // M4A1
  makeGun({ len:.66, body:0x3a3d33, stock:'folding', mag:'curved', magColor:0x2a2d30, scope:'small', barrel:.18 }),           // SG 552
  makeGun({ len:.62, body:0x4b5640, bullpup:true, mag:'straight', magLen:.12, scope:'small', barrel:.16 }),                   // AUG
  makeGun({ len:.82, body:0x3c4a3a, stock:'solid', cheek:true, bolt:true, mag:'straight', magLen:.08, scope:'big', barrel:.32, thick:.014 }), // Scout
  makeGun({ len:.9, body:0x3e5a3c, stock:'solid', cheek:true, bolt:true, mag:'straight', magLen:.1, scope:'big', barrel:.36, thick:.02, muzzle:0x2a2a2a, bipod:true }), // AWP
  makeGun({ len:.84, body:0x2f3236, stock:'solid', cheek:true, mag:'straight', magLen:.12, scope:'big', barrel:.3, bipod:true }), // G3SG1
  makeGun({ len:.84, body:0x3a3f45, stock:'solid', cheek:true, mag:'curved', scope:'big', barrel:.3, bipod:true }),            // SG 550
  makeGun({ len:.74, body:0x2c3128, stock:'solid', mag:'box', handle:true, shroud:true, bipod:true, barrel:.22, thick:.02, place:[.24,-.25,-.6] }), // M249
  OLD_GUNS.find(g => g.rocket) || GUNS[7],                              // Феєрверк
  { // Хлопушка — a giant party popper: striped cone, pull string, wooden grip.
    place:[.22,-.24,-.56], muzzle:[0,.02,-.52], fore:[0,-.06,-.22], magAt:[0,0,0],
    body(m) {
      m.with(GLOSS,() => tube(m,0,.02,.06,-.5,.035,.1,0xff5fa2,10));
      for (let i=0;i<5;i++) { const z = -.04-i*.1, r = .04+(i+.5)*.012; tube(m,0,.02,z,z-.025,r+.004,r+.006,i%2 ? 0xffd54a : 0x61edd5,10); }
      m.with(GLOW,() => { for (let i=0;i<9;i++) m.box(Math.sin(i*2.4)*.06,.02+Math.cos(i*2.4)*.06,-.49,.018,.018,.006,ornament[i%4]); });
      m.box(0,-.1,.08,.045,.14,.06,0x6e4529); m.box(0,-.01,.1,.01,.01,.08,0xf3ede2);
    },
    mag() {},
  },
  { // Гірлянда-шокер — a battery box wrapped in a string of lights with two prongs.
    place:[.23,-.23,-.58], muzzle:[0,.02,-.42], fore:[0,-.07,-.2], magAt:[0,-.08,.02],
    body(m) {
      m.box(0,.0,-.1,.09,.09,.42,0x1f3a2a); m.box(0,-.12,.1,.05,.15,.07,0x22262a);
      m.box(0,.06,.05,.07,.04,.12,0x2b2e31);
      for (const sx of [-1,1]) m.with(GLOSS,() => m.box(sx*.025,.0,-.36,.012,.012,.1,STEEL));
      m.with(GLOW,() => {
        for (let i=0;i<10;i++) { const a = i*1.3, z = .06-i*.042; m.ball(Math.cos(a)*.058,Math.sin(a)*.058,z,.013,ornament[i%4],5,3); }
        m.ball(0,.0,-.42,.018,0xfff6c4,6,4);
      });
      for (let i=0;i<10;i++) { const a = i*1.3, z = .06-i*.042; m.box(Math.cos(a)*.05,Math.sin(a)*.05,z,.008,.008,.04,0x1c2a1f); }
    },
    mag(m) { m.box(0,-.06,0,.07,.07,.1,0xffd54a); m.box(0,-.02,0,.075,.012,.105,0x22262a); },
  },
  makeGun({ len:.9, body:0xe0ac2a, grip:0x7a5a12, metal:0xc99a1e, stock:'solid', cheek:true, bolt:true, mag:'straight', magLen:.1, scope:'big', barrel:.36, thick:.02, muzzle:0xb8860b, bipod:true }), // Золотий AWP
  { // Гумова курка — the rubber chicken, held by the legs.
    place:[.24,-.24,-.48], muzzle:[0,.05,-.36], fore:[-.2,-.3,-.1], magAt:[0,-.4,0], melee:true,
    body(m) {
      m.box(0,-.15,.06,.035,.13,.035,0xff9b2e);
      m.with(GLOSS,() => {
        m.ball(0,.0,-.12,.075,0xffe14d,8,6,.8);
        m.ball(0,.02,-.25,.05,0xffe14d,8,6);
        m.box(0,.0,-.31,.03,.022,.05,0xff8a1e);
      });
      m.box(0,.075,-.25,.012,.04,.05,0xe8323f);
      for (const sx of [-1,1]) { m.box(sx*.035,.035,-.27,.006,.012,.012,0x111111); m.box(sx*.07,.0,-.1,.02,.06,.09,0xffd23a); }
    },
    mag() {},
  },
  { grenade:true, place:[.2,-.26,-.5], muzzle:[0,0,-.3], fore:[0,0,0], magAt:[0,0,0], body() {}, mag() {} },
];
GUNS.length = 0;
GUNS.push(...NEW_GUNS);

function handBox(mesh, x, y, z, skin, sleeve, angle = 0) {
  mesh.box(x,y,z,.075,.075,.1,skin,angle);
  mesh.box(x,y-.005,z+.1,.09,.085,.14,sleeve,angle);
}

// Animated first-person view. Returns the muzzle point in view space.
function firstPersonHands(renderer, hand, stamp, light) {
  const gun = GUNS[hand.weapon] || GUNS[0];
  const skin = HEROES[hand.hero]?.skin || 0xf3dcc3;
  const sleeve = HEROES[hand.hero]?.sleeve || 0xc54c62;
  const bob = hand.moving ? Math.sin(stamp*10)*.012 : Math.sin(stamp*2.7)*.004;
  const sway = hand.moving ? Math.cos(stamp*5)*.008 : 0;
  // Reload envelope: tilt in, swap magazine, tilt back.
  const r = hand.reload || 0;
  const tilt = r ? smooth(r/.18) * (1-smooth((r-.8)/.2)) : 0;
  const magOut = r ? smooth((r-.2)/.18) * (1-smooth((r-.55)/.2)) : 0;
  const raise = 1-smooth(hand.raise ?? 1);
  const t = hand.throw || 0;
  const away = t ? smooth(t/.15)*(1-smooth((t-.75)/.25)) : 0;
  const [px,py,pz] = gun.place;
  const swing = gun.melee ? Math.sin(Math.min(1,hand.kick)*Math.PI) : 0;
  // Rotations pivot around the grip so the stock stays tucked in.
  const base = chain(T(px+sway-tilt*.03,py+Math.abs(bob)*.38-raise*.35-away*.75-tilt*.05,pz+hand.kick*.07),
    T(-swing*.2,swing*.08,-swing*.1), T(0,0,.1), RX((gun.melee ? -swing*.9 : hand.kick*.09) - raise*.6 + tilt*.1), RZ(tilt*(gun.pistol ? .3 : .38) + swing*.6),
    RY(-.04 + tilt*.32 + swing*.9), T(0,0,-.1));
  const gl = renderer.gl;
  const draw = (build, matrix) => {
    const m = new Mesh();
    build(m);
    gl.uniformMatrix4fv(renderer.uniform.uModel,false,matrix);
    renderer.draw(m,8);
  };
  gl.uniform3fv(renderer.uniform.uTint,light);
  if (gun.grenade) {
    // Holding a grenade, ready to throw.
    if (!t) draw(m => {
      handBox(m,0,-.05,.05,skin,sleeve);
      m.taper(0,.02,-.02,.048,.04,.1,GRENADES[hand.grenade ?? 0].color,8);
      m.box(0,.12,-.02,.02,.03,.02,METAL); m.box(.025,.1,-.02,.012,.012,.05,STEEL);
    },chain(T(.2,-.24+Math.abs(bob)*.3-raise*.3,-.45),RX(.3)));
  } else draw(m => {
    gun.body(m);
    handBox(m,.0,-.15,.11,skin,sleeve);
  },base);
  if (gun.grenade) {
    gl.uniformMatrix4fv(renderer.uniform.uModel,false,IDENTITY);
    if (t && t < .7) {
      const keys = [[.3,-.55,-.5],[.24,-.1,-.4],[.07,.02,-.78],[.05,-.45,-.9]];
      const k = t < .3 ? lerp3(keys[0],keys[1],smooth(t/.3)) : t < .45 ? lerp3(keys[1],keys[2],smooth((t-.3)/.15)) : lerp3(keys[2],keys[3],smooth((t-.45)/.25));
      draw(m => { handBox(m,0,-.04,.03,skin,sleeve); if (t < .4) m.taper(0,.0,-.04,.05,.04,.1,GRENADES[hand.grenade ?? 0].color,8); },chain(T(...k),RX(t < .3 ? .6*smooth(t/.3) : .6-1.6*smooth((t-.3)/.2))));
      gl.uniformMatrix4fv(renderer.uniform.uModel,false,IDENTITY);
    }
    return point(chain(T(.2,-.24,-.45)),[0,0,-.1]);
  }
  if (gun.pumpMesh) {
    const pump = hand.kick > .3 ? (hand.kick-.3)*.12 : 0;
    draw(m => gun.pumpMesh(m),chain(base,T(0,0,-.36+pump)));
  }
  if (gun.melee) {
    gl.uniformMatrix4fv(renderer.uniform.uModel,false,IDENTITY);
    return point(base,gun.muzzle);
  }
  // Magazine and the left hand that handles it.
  const magPose = chain(base,T(gun.magAt[0],gun.magAt[1]-magOut*.32,gun.magAt[2]+magOut*.06),RX(magOut*.7));
  draw(m => gun.mag(m),magPose);
  const fore = point(base,gun.fore);
  const magHand = point(magPose,[ -.05,-.12,0 ]);
  const holdMag = r ? smooth((r-.12)/.15)*(1-smooth((r-.72)/.15)) : 0;
  const left = lerp3(fore,magHand,holdMag);
  if (!gun.pistol || holdMag > .1) {
    draw(m => handBox(m,0,0,0,skin,sleeve),chain(T(left[0]-.01,left[1]-.04,left[2]),RY(.5),RX(-.2)));
  } else {
    draw(m => handBox(m,0,0,0,skin,sleeve),chain(T(left[0]-.03,left[1],left[2]+.02),RY(.7)));
  }
  // Grenade throw: wind up, swing forward, release.
  if (t && t < .7) {
    const keys = [[.3,-.55,-.5],[.24,-.1,-.4],[.07,.02,-.78],[.05,-.45,-.9]];
    const k = t < .3 ? lerp3(keys[0],keys[1],smooth(t/.3)) : t < .45 ? lerp3(keys[1],keys[2],smooth((t-.3)/.15)) : lerp3(keys[2],keys[3],smooth((t-.45)/.25));
    const pose = chain(T(...k),RX(t < .3 ? .6*smooth(t/.3) : .6-1.6*smooth((t-.3)/.2)));
    draw(m => {
      handBox(m,0,-.04,.03,skin,sleeve);
      if (t < .4) { m.taper(0,.0,-.04,.05,.04,.1,GRENADES[hand.grenade ?? 0].color,8); m.box(0,.1,-.04,.02,.03,.02,METAL); }
    },pose);
  }
  gl.uniformMatrix4fv(renderer.uniform.uModel,false,IDENTITY);
  return point(base,gun.muzzle);
}

// Festive bomb: a cracker-present with a countdown display.
function bombModel(mesh, x, y, z, yaw, blink) {
  mesh.box(x,y,z,.42,.2,.28,0xb8313d,yaw);
  mesh.box(x,y,z,.08,.215,.29,0x3f9b5a,yaw);
  mesh.box(x,y,z,.43,.215,.07,0x3f9b5a,yaw);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (l,f) => [x+l*c-f*s, z+l*s+f*c];
  for (const side of [-1,1]) {
    const [ex,ez] = at(side*.26,0);
    mesh.taper(ex,y+.03,ez,.07,.05,.14,0xd8d1c0,6);
  }
  const [dx,dz] = at(.1,-.08);
  mesh.box(dx,y+.2,dz,.14,.035,.08,0x1a1f26,yaw);
  mesh.with(GLOW,() => {
    mesh.box(dx,y+.235,dz,.11,.006,.05,blink ? 0xff4848 : 0x5a1515,yaw);
    const [lx,lz] = at(-.14,.06);
    mesh.box(lx,y+.2,lz,.03,.03,.03,blink ? 0xff6a6a : 0x601818,yaw);
  });
  for (let i=0;i<3;i++) mesh.line([dx,y+.21,dz],[x+(i-1)*.08,y+.2,z+.1],.006,[0xff5050,0x50a0ff,0xffd050][i]);
}

export const QUALITY = { high:{ dpr:1.35, lights:12, bulbs:true, aurora:true, haze:true }, low:{ dpr:.85, lights:5, bulbs:false, aurora:false, haze:false },
  scenery:{ dpr:.9, lights:8, bulbs:true, aurora:true, haze:true } };
// Strength of the lamps' halos in the night air.
const HAZE = .0065;

// Hero models are fetched and parsed once per page, ideally while the player is still in the lobby.
export function preloadHeroes() {
  for (const [id,hero] of Object.entries(HEROES)) {
    if (!hero.model || modelSources.has(id)) continue;
    modelSources.set(id,fetch(hero.model).then(response => {
      if (!response.ok) throw Error('Character model could not be loaded');
      return response.arrayBuffer();
    }).then(bytes => readCharacter(bytes)));
    modelSources.get(id).catch(() => modelSources.delete(id));
  }
}

export class Renderer {
  constructor(canvas, quality = 'high', keepFrame = false) {
    this.canvas = canvas;
    this.quality = QUALITY[quality] || QUALITY.high;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: keepFrame, powerPreference:'high-performance' });
    if (!gl) throw new Error('Для гри потрібна підтримка WebGL.');
    this.gl = gl;
    this.images = new Map();
    this.models = new Map();
    this.modelJobs = new Map();
    this.signs = new Map();
    this.maps = new Map();
    this.skies = new Map();
    this.propBuffers = new Map();
    const derivatives = Boolean(gl.getExtension('OES_standard_derivatives'));
    const program = gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,(derivatives ? '#define DERIVATIVES\n' : '')+fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    this.locations = ['aPosition','aColor','aUV'].map(n => gl.getAttribLocation(program,n));
    this.uniform = Object.fromEntries(['uView','uProj','uModel','uMode','uSky','uImage','uEye','uMoon','uTint','uLightCount','uTime','uRim','uAmbient','uAlpha','uWood','uBrick','uPlaster','uStone','uCobble','uBranch','uPath','uScatter']
      .map(n => [n,gl.getUniformLocation(program,n)]));
    this.uniform.uLightPos = gl.getUniformLocation(program,'uLightPos[0]') || gl.getUniformLocation(program,'uLightPos');
    this.uniform.uLightCol = gl.getUniformLocation(program,'uLightCol[0]') || gl.getUniformLocation(program,'uLightCol');
    this.dynamic = gl.createBuffer();
    this.empty = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.empty);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1i(this.uniform.uImage,0);
    // Painted surface textures on units 1..5 (a neutral grey until each one loads).
    ['uWood','uBrick','uPlaster','uStone','uCobble'].forEach((name,k) => {
      const unit = k+1, texture = gl.createTexture();
      gl.uniform1i(this.uniform[name],unit);
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,118,110,255]));
      const image = new Image();
      image.onload = () => {
        gl.activeTexture(gl.TEXTURE0+unit);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.activeTexture(gl.TEXTURE0);
      };
      image.src = `textures/${name.slice(1).toLowerCase()}.jpg`;
    });
    // The fir branch is painted here once (needles, a twig and snow on top) and used as an alpha-cut card.
    gl.uniform1i(this.uniform.uBranch,6);
    gl.activeTexture(gl.TEXTURE6);
    const branch = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,branch);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paintBranch());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform3fv(this.uniform.uMoon,MOON);
    gl.uniform3fv(this.uniform.uTint,[1,1,1]);
    gl.uniform1f(this.uniform.uAmbient,1);
    gl.uniformMatrix4fv(this.uniform.uModel,false,IDENTITY);
    this.aurora = this.buffer(auroraMesh());
    const stage = new Mesh();
    stage.taper(0,-.14,0,1.1,1.04,.14,0x354a61,18);
    stage.taper(0,-.115,0,1.09,1.075,.032,0xa0c7a3,18);
    this.stage = this.buffer(stage);
    const rnd = rng(91);
    // Snowflakes in three depths: far (fine), middle, and big soft ones drifting right past the eye.
    this.snow = Array.from({ length: 900 }, (_,i) => [rnd(),rnd(),rnd(),rnd(),i < 470 ? 0 : i < 800 ? 1 : 2]);
  }

  setQuality(name) { this.quality = QUALITY[name] || QUALITY.high; }

  // Static meshes of a held weapon (body, magazine, pump) for other players' hands, built once per weapon.
  heldGun(w) {
    this.heldGuns ||= new Map();
    if (!this.heldGuns.has(w)) {
      const gun = GUNS[w], parts = [];
      const add = (build, offset) => { const m = new Mesh(); build(m); if (m.vertices.length) parts.push([this.buffer(m),offset]); };
      if (gun.grenade) add(m => { m.taper(0,-.05,0,.06,.05,.13,0x6a8f3a,8); m.box(0,.09,0,.025,.04,.025,METAL); });
      else {
        add(m => gun.body(m));
        if (gun.mag) add(m => gun.mag(m),T(...gun.magAt));
        if (gun.pumpMesh) add(m => gun.pumpMesh(m),T(0,0,-.36));
      }
      this.heldGuns.set(w,parts);
    }
    return this.heldGuns.get(w);
  }

  buffer(mesh) {
    const gl = this.gl;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices instanceof Float32Array ? mesh.vertices : new Float32Array(mesh.vertices),gl.STATIC_DRAW);
    return { buffer, count: mesh.vertices.length/8 };
  }

  draw(object, mode = 0, texture = this.empty) {
    const gl = this.gl;
    if (object instanceof Mesh) {
      if (!object.vertices.length) return;
      gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamic);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(object.vertices),gl.DYNAMIC_DRAW);
    } else gl.bindBuffer(gl.ARRAY_BUFFER,object.buffer);
    const layout = [[3,0],[3,12],[2,24]];
    this.locations.forEach((location,i) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,layout[i][0],gl.FLOAT,false,32,layout[i][1]);
    });
    gl.uniform1i(this.uniform.uMode,mode);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.drawArrays(gl.TRIANGLES,0,object instanceof Mesh ? object.vertices.length/8 : object.count);
  }

  // Transparent pass: additive glows or darkening shadows; never writes depth.
  blend(object, mode) {
    const gl = this.gl;
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    if (mode === 6 || mode === 7 || mode === 10 || mode === 11) gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.ONE,gl.ONE);
    this.draw(object,mode);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  image(src,crop) {
    const key = crop ? `${src}:${crop.join(',')}` : src;
    if (this.images.has(key)) return this.images.get(key);
    const value = { texture: null };
    this.images.set(key,value);
    const img = new Image();
    img.onload = () => {
      const gl = this.gl;
      value.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,value.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      let source = img;
      if (crop) {
        source = document.createElement('canvas');
        source.width = source.height = 256;
        source.getContext('2d').drawImage(img,...crop,0,0,256,256);
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    };
    img.src = src;
    return value;
  }

  loadModel(id) {
    if (this.modelJobs.has(id)) return;
    if (!modelSources.has(id)) {
      modelSources.set(id,fetch(HEROES[id].model).then(response => {
        if (!response.ok) throw Error('Character model could not be loaded');
        return response.arrayBuffer();
      }).then(bytes => readCharacter(bytes)));
    }
    const job = modelSources.get(id).then(async source => {
      const model = { parts:source.parts.map(part => ({ ...part,batches:part.batches.map(batch => ({ ...this.buffer(batch),texture:batch.texture })) })),textures:[] };
      this.models.set(id,model);
      for (const [index,png] of source.textures.entries()) {
        try {
          const bitmap = await createImageBitmap(new Blob([png],{ type:'image/png' }));
          const gl = this.gl;
          const texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D,texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
          model.textures[index] = texture;
          bitmap.close();
        } catch { /* The source colors still render without their texture. */ }
      }
     }).catch(() => {
      this.models.delete(id);
      modelSources.delete(id);
      setTimeout(() => this.modelJobs.delete(id),3500);
    });
    this.modelJobs.set(id,job);
  }

  drawModel(model, player, stamp) {
    const gl = this.gl;
    const { x,y,z,yaw } = player;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    let local = [-c,0,-s,0, 0,1,0,0, s,0,-c,0, x,y,z,1];
    if (player.crouch) local = multiply(local,[1,0,0,0, 0,.74,0,0, 0,0,1,0, 0,0,0,1]);
    const gait = player.moving ? Math.sin(stamp*12)*.49*(player.crouch ? .6 : 1) : 0;
    gl.uniform1f(this.uniform.uRim,.55);
    for (const part of model.parts) {
      const [ ,py,pz ] = part.pivot;
      const angle = { legL:gait,legR:-gait,armL:-gait*.64,armR:gait*.64,body:0 }[part.id];
      let transform = local;
      if (angle) {
        const a = Math.cos(angle), b = Math.sin(angle);
        transform = multiply(local,[1,0,0,0, 0,a,b,0, 0,-b,a,0, 0,py-py*a+pz*b,pz-py*b-pz*a,1]);
      }
      gl.uniformMatrix4fv(this.uniform.uModel,false,transform);
      for (const batch of part.batches) {
        const texture = model.textures[batch.texture];
        this.draw(batch,texture ? 3 : 0,texture);
      }
    }
    gl.uniform1f(this.uniform.uRim,0);
    gl.uniformMatrix4fv(this.uniform.uModel,false,IDENTITY);
  }

  sign(label) {
    if (this.signs.has(label)) return this.signs.get(label);
    const surface = document.createElement('canvas');
    surface.width = 512;
    surface.height = 112;
    const context = surface.getContext('2d');
    context.fillStyle = '#162434';
    context.fillRect(0,0,512,112);
    context.strokeStyle = '#d5ed9b';
    context.lineWidth = 7;
    context.strokeRect(7,7,498,98);
    context.fillStyle = '#ffe6a4';
    context.font = 'bold 54px Arial, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label,256,58,468);
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    this.signs.set(label,texture);
    return texture;
  }

  mapData(mapId) {
    if (this.maps.has(mapId)) return this.maps.get(mapId);
    const mesh = builtMap(mapId);
    const data = { geometry:this.buffer(mesh), shades:this.buffer(mesh.shadeMesh), bulbs:mesh.bulbs, lamps:mesh.lamps,
      glows:this.buffer(mesh.glowMesh), cones:this.buffer(mesh.coneMesh), chimneys:mesh.chimneys };
    this.maps.set(mapId,data);
    return data;
  }

  uploadLights(list, camera) {
    const gl = this.gl;
    const limit = this.quality.lights;
    const chosen = list.slice().sort((a,b) => a.priority-b.priority || Math.hypot(a[0]-camera.x,a[2]-camera.z)-a[6]-(Math.hypot(b[0]-camera.x,b[2]-camera.z)-b[6])).slice(0,limit);
    const pos = new Float32Array(LIGHTS*4), col = new Float32Array(LIGHTS*3);
    chosen.forEach((l,i) => { pos.set([l[0],l[1],l[2],l[6]],i*4); col.set([l[3],l[4],l[5]],i*3); });
    gl.uniform4fv(this.uniform.uLightPos,pos);
    gl.uniform3fv(this.uniform.uLightCol,col);
    gl.uniform1i(this.uniform.uLightCount,chosen.length);
    return chosen;
  }

  bannerFallback(text) {
    const label = 'banner:'+text;
    if (this.signs.has(label)) return this.signs.get(label);
    const surface = document.createElement('canvas');
    surface.width = 1024; surface.height = 576;
    const c = surface.getContext('2d');
    const hue = [...text].reduce((a,ch) => a+ch.charCodeAt(0),0) % 4;
    c.fillStyle = ['#ffffff','#f3f7ff','#fff8ec','#f2fff4'][hue];
    c.fillRect(0,0,1024,576);
    c.fillStyle = ['#1c6ef2','#e8452c','#12a150','#7a3cf0'][hue];
    c.fillRect(0,0,1024,26);
    c.fillStyle = '#121a24';
    c.font = 'bold 74px Arial, sans-serif';
    c.textBaseline = 'top';
    const words = text.split(' '), lines = [];
    let line = '';
    for (const w of words) { const next = line ? line+' '+w : w; if (c.measureText(next).width > 900 && line) { lines.push(line); line = w; } else line = next; }
    lines.push(line);
    lines.slice(0,4).forEach((l,i) => c.fillText(l,62,80+i*90));
    c.fillStyle = ['#1c6ef2','#e8452c','#12a150','#7a3cf0'][hue];
    c.beginPath(); c.roundRect(62,452,330,76,38); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 40px Arial, sans-serif'; c.textBaseline = 'middle';
    c.fillText('Learn more →',96,491);
    c.fillStyle = '#9aa6b2'; c.font = '24px Arial, sans-serif'; c.textAlign = 'right';
    c.fillText('Sponsored · RSOC',990,500);
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    this.signs.set(label,texture);
    return texture;
  }

  siteMark(key) {
    const label = 'site:'+key;
    if (this.signs.has(label)) return this.signs.get(label);
    const surface = document.createElement('canvas');
    surface.width = surface.height = 256;
    const c = surface.getContext('2d');
    c.strokeStyle = '#ffcf5a';
    c.lineWidth = 16;
    c.beginPath(); c.arc(128,128,108,0,Math.PI*2); c.stroke();
    c.fillStyle = '#ffcf5a';
    c.font = 'bold 170px Arial Black, Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(key,128,138);
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    this.signs.set(label,texture);
    return texture;
  }

  render({ mapId, camera, stamp, players = [], grenades = [], effects = [], items = [], names = false, hand, profile = false, bomb = null, rockets = [], smokes = [], drops = [], puddles = [] }) {
    const gl = this.gl;
    const { canvas } = this;
    const { x,y,z,yaw,pitch } = camera;
    const map = MAPS[mapId];
    const dpr = Math.min(this.quality.dpr,window.devicePixelRatio || 1);
    const width = Math.max(2,Math.round((canvas.clientWidth || canvas.width)*dpr));
    const height = Math.max(2,Math.round((canvas.clientHeight || canvas.height)*dpr));
    if (canvas.clientWidth && (canvas.width !== width || canvas.height !== height)) {
      canvas.width = width;
      canvas.height = height;
    }
    const aspect = canvas.width / canvas.height;
    const lens = camera.fov || Math.PI/2.55;
    const matrix = view(x,y,z,yaw,pitch);
    const sky = profile ? [.057,.085,.13] : map.sky;
    const fog = profile ? sky : fogColor(sky);
    const { right, up } = basis(yaw,pitch);
    const eye = [x,y,z];
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(...fog,1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(this.uniform.uSky,fog);
    gl.uniform3fv(this.uniform.uEye,eye);
    gl.uniform1f(this.uniform.uTime,stamp % 1000);
    gl.uniform3fv(this.uniform.uTint,[1,1,1]);
    gl.uniform1f(this.uniform.uAmbient,profile ? 1.25 : 1);
    gl.uniform4fv(this.uniform.uPath,profile ? [0,1,0,0] : [mapId === 'rink' ? 2 : 1,map.scale || 1,0,0]);
    gl.uniform1f(this.uniform.uScatter,profile || !this.quality.haze ? 0 : HAZE);
    gl.uniformMatrix4fv(this.uniform.uProj,false,projection(lens,aspect));
    gl.uniformMatrix4fv(this.uniform.uModel,false,IDENTITY);

    // Lights: nearby lamps plus short-lived muzzle flashes and explosions.
    const data = profile ? null : this.mapData(mapId);
    const dynamic = [];
    for (const e of effects) {
      if (e.type === 'shot' && e.age < .07) {
        const dir = e.b[0].map((v,i) => v-e.a[i]), len = Math.hypot(...dir) || 1;
        const tint = rgb(0xffc070);
        dynamic.push([e.a[0]+dir[0]/len*.7,e.a[1]+dir[1]/len*.7-.1,e.a[2]+dir[2]/len*.7,...tint,5.5]);
      }
      if (e.type === 'burst' && e.age < .45 && e.kind !== 3) {
        const tint = e.kind === 4 ? [1,.55,.75] : e.kind ? rgb(GRENADES[e.kind].color) : [1,.62,.3];
        dynamic.push([e.x,e.y+.6,e.z,...tint.map(c => c*2.4*(1-e.age/.45)),e.kind === 1 ? 14 : 10]);
      }
    }
    dynamic.forEach(l => { l.priority = 0; });
    const propLamps = profile ? [] : players.filter(p => p.hp > 0 && p.prop >= 0).flatMap(p => { const piece = propPiece(mapId,p.prop), m = propMatrix(p,piece); return piece.lamps.map(l => [...applyMatrix(m,l),...l.slice(3)]); });
    const stat = profile ? [[1.6,2.6,2.6,1,.82,.6,7],[-2.2,1.6,-1,.45,.6,1,6]] : [...propLamps,...data.lamps];
    stat.forEach(l => { l.priority = 1; });
    this.uploadLights([...dynamic.slice(0,4),...stat],camera);

    if (profile) this.draw(this.stage);
    else {
      // Sky pass: rotation-only view so the dome stays at infinity.
      if (!this.skies.has(mapId)) this.skies.set(mapId,this.buffer(skyMesh(sky)));
      gl.uniformMatrix4fv(this.uniform.uView,false,view(0,0,0,yaw,pitch));
      gl.depthMask(false);
      this.draw(this.skies.get(mapId),2);
      if (this.quality.aurora) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE);
        this.draw(this.aurora,5);
        gl.disable(gl.BLEND);
      }
      gl.depthMask(true);
      gl.uniformMatrix4fv(this.uniform.uView,false,matrix);
      this.draw(data.geometry);
      this.blend(data.shades,6);
      if (data.glows.count) this.blend(data.glows,4);
    }
    gl.uniformMatrix4fv(this.uniform.uView,false,matrix);
    for (const [sx,sy,sz,label] of profile ? [] : map.signs) {
      const board = new Mesh();
      const half = label.length>13 ? 1.92 : 1.38;
      board.quad([sx-half,sy-.19,sz],[sx+half,sy-.19,sz],[sx+half,sy+.2,sz],[sx-half,sy+.2,sz],0xffffff);
      // The back side reads correctly too.
      const bz = sz-.02;
      board.tri([sx+half,sy-.19,bz],[sx-half,sy-.19,bz],[sx-half,sy+.2,bz],0xffffff,[[0,0],[1,0],[1,1]]);
      board.tri([sx+half,sy-.19,bz],[sx-half,sy+.2,bz],[sx+half,sy+.2,bz],0xffffff,[[0,0],[1,1],[0,1]]);
      this.draw(board,1,this.sign(label));
    }
    // Banner slots (Flow art from public/banners/, an ad placeholder until the file exists).
    for (const b of profile ? [] : map.banners || []) {
      const art = this.image(b.src);
      const texture = art.texture || this.bannerFallback(b.text);
      const board = new Mesh();
      const hw = b.w/2, hh = b.h/2;
      const along = b.nz ? [1,0] : [0,1];
      // Corners ordered so the picture reads left-to-right for someone facing the wall.
      const s = b.nz ? b.nz : -b.nx;
      // Stands 30 cm off the wall so sills, shutters and window halos behind it never poke through.
      const p = (u,v) => [b.x+along[0]*u*s+(b.nx || 0)*.3,b.y+v,b.z+along[1]*u*s+(b.nz || 0)*.3];
      board.quad(p(-hw,-hh),p(hw,-hh),p(hw,hh),p(-hw,hh),0xffffff);
      this.draw(board,1,texture);
    }
    for (const [key,[cx,cz]] of profile ? [] : Object.entries(map.sites || {})) {
      const mark = new Mesh();
      mark.quad([cx-2.6,.075,cz+2.6],[cx+2.6,.075,cz+2.6],[cx+2.6,.075,cz-2.6],[cx-2.6,.075,cz-2.6],0xffffff);
      this.draw(mark,1,this.siteMark(key));
    }
    const mesh = new Mesh();
    const glow = new Mesh();
    const shadow = new Mesh();
    if (bomb) {
      const blink = bomb.s === 'planted' ? Math.sin(stamp*Math.PI*2*(bomb.rate || 1)) > .3 : bomb.s === 'carried' ? false : true;
      bombModel(mesh,bomb.x,bomb.y,bomb.z,bomb.yaw || 0,blink);
      if (bomb.s !== 'carried') shadow.blot(bomb.x,bomb.y+.066,bomb.z,.7,.55,[.5,0,0]);
      if (blink && bomb.s === 'planted') glow.sprite([bomb.x,bomb.y+.3,bomb.z],1.4,[.8,.12,.1],right,up);
      if (bomb.s === 'dropped') glow.sprite([bomb.x,bomb.y+.25,bomb.z],1.1,tint(0xffd060,.35+.15*Math.sin(stamp*4)),right,up);
    }
    const wrap = (v,scale,origin) => ((v-origin+scale/2)%scale+scale)%scale+origin-scale/2;
    // Falling snow, drawn after the world as soft lit discs; a slow gusting wind sweeps it sideways.
    const flakes = new Mesh();
    if (!profile) {
      const windX = stamp*.75+2.4*Math.sin(stamp*.13)+.9*Math.sin(stamp*.37), windZ = stamp*.18+1.1*Math.sin(stamp*.21+1);
      const LAYER = [{ span:46, high:17, size:[.03,.06], alpha:.85, soft:0, fall:.9 },{ span:20, high:10, size:[.045,.08], alpha:.9, soft:.2, fall:.75 },
        { span:7, high:5, size:[.09,.17], alpha:.42, soft:1, fall:.6 }];
      this.snow.forEach(([sx,sy,sz,seed,layer],n) => {
        if (!this.quality.haze && n % 2) return;
        const L = LAYER[layer], size = L.size[0]+(L.size[1]-L.size[0])*seed;
        const flutter = Math.sin(stamp*(1.2+seed*1.3)+seed*40)*.35;
        const px = wrap(sx*L.span+windX*(.6+seed*.5)+flutter,L.span,x);
        const py = wrap(sy*L.high-stamp*L.fall*(.7+seed*.6),L.high,y+(layer === 2 ? .2 : 1.3));
        const pz = wrap(sz*L.span+windZ+Math.cos(stamp*(.9+seed)+sx*70)*.3,L.span,z);
        if (Math.hypot(px-x,py-y,pz-z) < .55) return;
        flakes.sprite([px,py,pz],size,[L.alpha,L.soft,0],right,up);
      });
    }
    if (!profile && mapId === 'portal') {
      mesh.with(GLOW,() => {
        for (let i=0;i<34;i++) {
          const orbit = i*2.399+stamp*(1.1+(i%4)*.2);
          const radius = .24+(i%9)*.079;
          const sx = Math.cos(orbit)*1.96*radius;
          const sy = 2.47+Math.sin(orbit)*1.56*radius;
          const depth = 1.14+Math.sin(i*1.8+stamp)*.04;
          for (const face of [-1,1]) mesh.box(sx,sy,-2+face*depth,.063,.063,.063,i%2?0xe2b6ff:0xa7f7ff);
        }
      });
    }
    // Pickups float, spin and glow while available.
    for (const item of items) {
      const bobY = item.y + .45 + Math.sin(stamp*2.2+item.x)*.08;
      const spin = stamp*1.6+item.z;
      if (item.kind === 'tea') {
        teaMug(mesh,item.x,bobY,item.z,spin);
        for (let k=0;k<3;k++) {
          const t = (stamp*.6+k/3)%1;
          glow.sprite([item.x+Math.sin(t*9+k)*.05,bobY+.4+t*.5,item.z],.09+t*.08,tint(0xffffff,.22*(1-t)),right,up);
        }
      } else if (item.kind === 'surprise') {
        // Surprise box: a purple gift with a gold ribbon, slowly turning, with a pulsing glow.
        gift(mesh,item.x,bobY-.22,item.z,.5,.44,.5,0x7b3cff,0xffd54a);
        mesh.with(GLOW,() => mesh.ball(item.x,bobY+.42+Math.sin(stamp*4)*.04,item.z,.07,0xffe680,6,4));
        glow.sprite([item.x,bobY+.1,item.z],1.5+Math.sin(stamp*3)*.25,tint(0xb06bff,.42),right,up);
        for (let k=0;k<4;k++) {
          const a = spin*1.4+k*Math.PI/2;
          glow.sprite([item.x+Math.cos(a)*.45,bobY+.25+Math.sin(stamp*2+k)*.15,item.z+Math.sin(a)*.45],.16,tint(ornament[k],.8),right,up);
        }
      } else if (item.kind === 'boosty') {
        // Secret green Boosty jar: one scoop with water.
        mesh.taper(item.x,bobY-.22,item.z,.2,.2,.42,0x3fbf4a,12);
        mesh.taper(item.x,bobY+.2,item.z,.21,.19,.09,0xf4f7f2,12);
        mesh.box(item.x,bobY-.04,item.z+.2,.26,.12,.02,0xffffff);
        glow.sprite([item.x,bobY,item.z],1.6+Math.sin(stamp*5)*.2,tint(0x7cff5a,.45),right,up);
      } else {
        gift(mesh,item.x,bobY,item.z,.36,.3,.36,0x4f8d3e,0xf2d36b);
      }
      glow.sprite([item.x,bobY+.18,item.z],.85,tint(PICKUPS[item.kind].color,.28),right,up);
      shadow.blot(item.x,item.y+.065,item.z,.7,.7,[.45,0,0]);
    }
    for (const p of players) {
      if (p.hp <= 0) continue;
      if (p.prop >= 0) {
        const piece = propPiece(mapId,p.prop);
        const m = propMatrix(p,piece);
        if (!p.hover) shadow.blot(p.x,p.y+.066,p.z,(p.propRot === 1 ? piece.d : piece.w)+.9,(p.propRot === 1 ? piece.w : piece.d)+.9,[.5,0,0]);
        for (const [bx,by,bz,color,size] of piece.bulbs) glow.sprite(applyMatrix(m,[bx,by,bz]),size*1.25,tint(color,size > 1 ? .34 : .5),right,up);
        continue;
      }
      if (HEROES[p.hero]?.model) this.loadModel(p.hero);
      if (!this.models.has(p.hero)) character(mesh,p,stamp);
      shadow.blot(p.x,p.y+.066,p.z,1.05,1.05,[.55,0,0]);
      if (p.scoped) glow.sprite([p.x+Math.sin(p.yaw)*.35,p.y+(p.crouch ? 1.15 : 1.6),p.z-Math.cos(p.yaw)*.35],.5,[.6,.85,1],right,up);
      if (p.shield) {
        const pulse = .5+.5*Math.sin(stamp*9);
        glow.sprite([p.x,p.y+1,p.z],1.25,tint(0x8fe9ff,.18+.1*pulse),right,up);
      }
    }
    for (const d of drops) {
      const w = WEAPONS[d.w];
      if (!w) continue;
      const len = { pistol:.3, smg:.5, shotgun:.8, rifle:.8, sniper:1, mg:.85, special:.8 }[w.cls] || .6;
      const turn = (d.id*1.7)%TAU;
      mesh.box(d.x,d.y+.03,d.z,.09,.08,len,w.color,turn);
      mesh.box(d.x+Math.sin(turn)*len*.1,d.y+.03,d.z+Math.cos(turn)*len*.1,.07,.16,.06,0x22262a,turn);
      glow.sprite([d.x,d.y+.15,d.z],.5,[.25,.25,.18],right,up);
      shadow.blot(d.x,d.y+.066,d.z,len,len,[.35,0,0]);
    }
    for (const r of rockets) {
      const sp = Math.hypot(r.dx,r.dy,r.dz) || 1, d = [r.dx/sp,r.dy/sp,r.dz/sp];
      const yawR = Math.atan2(d[0],-d[2]);
      mesh.box(r.x,r.y-.05,r.z,.1,.1,.42,0xc8323f,-yawR);
      mesh.with(GLOW,() => mesh.box(r.x-d[0]*.24,r.y-.04,r.z-d[2]*.24,.08,.08,.06,0xffd36b,-yawR));
      glow.sprite([r.x-d[0]*.3,r.y,r.z-d[2]*.3],.7,[1,.65,.3],right,up);
      for (let k=1;k<9;k++) glow.sprite([r.x-d[0]*k*.35,r.y-d[1]*k*.35,r.z-d[2]*k*.35],.25+k*.06,tint(ornament[k%4],.35*(1-k/9)),right,up);
    }
    for (const g of grenades) {
      if (GRENADES[g.kind]?.mine) {
        // A Christmas bauble lying in the snow; once armed it blinks red every second.
        mesh.with(GLOSS,() => mesh.ball(g.x,g.y-.02,g.z,.14,GRENADES[g.kind].color,10,7));
        mesh.box(g.x,g.y+.13,g.z,.05,.04,.05,0xd9c07a);
        if (g.ar && (stamp*1.2+g.id*.37)%1 < .18) glow.sprite([g.x,g.y+.17,g.z],.35,[1,.15,.12],right,up);
        shadow.blot(g.x,Math.max(.066,g.y-.15),g.z,.4,.4,[.45,0,0]);
        continue;
      }
      if (g.kind === 5) {
        mesh.taper(g.x,g.y-.1,g.z,.07,.15,.12,0xf3ede2,10);
        mesh.taper(g.x,g.y+.02,g.z,.13,.12,.03,0xe8d9a0,10);
        for (let k=0;k<4;k++) mesh.box(g.x+Math.cos(k*1.7)*.07,g.y+.05,g.z+Math.sin(k*1.7)*.07,.03,.03,.03,k%2 ? 0x6fbf3c : 0xff8a2a);
        shadow.blot(g.x,Math.max(.066,g.y-.6),g.z,.45,.45,[.5,0,0]);
        continue;
      }
      mesh.taper(g.x,g.y-.15,g.z,.15,.11,.28,GRENADES[g.kind ?? 0].color,8);
      mesh.with(GLOW,() => mesh.box(g.x,g.y+.12,g.z,.06,.06,.06,(stamp*6|0)%2 ? 0xff5050 : 0x501010));
      glow.sprite([g.x,g.y,g.z],.45,tint(GRENADES[g.kind ?? 0].color,.35),right,up);
      shadow.blot(g.x,Math.max(.066,g.y-.6),g.z,.45,.45,[.5,0,0]);
    }
    for (const d of puddles) {
      // Olivier on the snow: a creamy disc with peas, carrot and egg bits; it shrinks in its last second.
      const r = d.r*Math.min(1,Math.max(.2,d.left ?? 1)), y0 = d.y+.07, n = 20;
      for (let i=0;i<n;i++) {
        const a0 = i/n*TAU, a1 = (i+1)/n*TAU, w0 = 1+.08*Math.sin(i*2.7+d.id), w1 = 1+.08*Math.sin((i+1)*2.7+d.id);
        mesh.tri([d.x,y0,d.z],[d.x+Math.cos(a1)*r*w1,y0,d.z+Math.sin(a1)*r*w1],[d.x+Math.cos(a0)*r*w0,y0,d.z+Math.sin(a0)*r*w0],0xe6d590);
      }
      const rr = rng((d.id*41)>>>0);
      for (let i=0;i<26;i++) {
        const a = rr()*TAU, q = Math.sqrt(rr())*r*.9;
        mesh.box(d.x+Math.cos(a)*q,y0+.025,d.z+Math.sin(a)*q,.09,.05,.09,[0x6fbf3c,0xff8a2a,0xfff8e6,0xd8c070][i%4],rr()*3);
      }
    }
    for (const e of effects) {
      if (e.type === 'zap' && e.age < .22) {
        // The garland bolt: a jagged, flickering line through every target, with a bulb flash at each one.
        const rr = rng(((e.id || 1)*131+Math.floor(stamp*30))>>>0), fade = 1-e.age/.22;
        for (let k=0;k+1<e.pts.length;k++) {
          const a = e.pts[k], b = e.pts[k+1];
          let prev = k ? a : a.map((v,i) => v+(b[i]-v)*.04);
          for (let j=1;j<=7;j++) {
            const t = j/7, jitter = j === 7 ? 0 : .22;
            const point = a.map((v,i) => v+(b[i]-v)*t+(rr()-.5)*jitter);
            glow.beam(prev,point,.05,tint(0xfff2a0,1.6*fade).map(c => Math.min(1,c)),eye);
            glow.beam(prev,point,.12,tint(ornament[(j+k)%4],.5*fade),eye);
            prev = point;
          }
          glow.sprite(b,.9,tint(ornament[k%4],fade),right,up);
        }
      }
      if (e.type === 'shot') {
        const mine = e.from === hand?.id;
        e.b.forEach((end,k) => {
          const struck = e.h?.[k];
          if (e.age < .09) {
            const start = e.a.map((value,i) => value + (end[i]-value)*(mine ? .06 : .03));
            const color = WEAPONS[e.w]?.confetti ? ornament[k%4] : WEAPONS[e.w].color;
            glow.beam(start,end,e.w === 1 ? .025 : .04,tint(color,1.4*(1-e.age/.09)).map(c => Math.min(1,c+.25)),eye);
          }
          if (e.age < .5) {
            // Impact puff: snow on walls, festive confetti on players.
            const r = rng((e.id*97+k*13)>>>0);
            const n = struck ? 5 : 4;
            for (let i=0;i<n;i++) {
              const v = [r()-.5,r()*.9+.2,r()-.5].map(c => c*(struck ? 3.4 : 2.4));
              const px = end[0]+v[0]*e.age, py = end[1]+v[1]*e.age-4.5*e.age*e.age, pz = end[2]+v[2]*e.age;
              const s = (struck ? .07 : .06)*(1-e.age/.5);
              mesh.box(px,py,pz,s,s,s,struck || WEAPONS[e.w]?.confetti ? (struck === 2 ? 0xffe26b : ornament[(i+k)%4]) : 0xe8f2f8,r()*3);
            }
            if (e.age < .15) glow.sprite(end,struck === 2 ? .5 : .28,tint(struck ? 0xffd27a : 0xcfe8ff,.5*(1-e.age/.15)),right,up);
          }
        });
        if (!mine && e.age < .06) {
          const dir = e.b[0].map((v,i) => v-e.a[i]), len = Math.hypot(...dir) || 1;
          glow.sprite(e.a.map((v,i) => v+dir[i]/len*.75-(i === 1 ? .12 : 0)),.55,tint(0xffc070,.9),right,up);
        }
      }
      if (e.type === 'burst' && e.age < .9 && e.kind !== 3) {
        const radius = .13 + e.age*3.7;
        if (e.age < .65) {
          for (let i=0;i<22;i++) {
            const a = i*TAU/22, r = radius*(.38 + (i*13%13+i%6)/7);
            const h = e.y+.1 + Math.sin(e.age*4.3)*(i%4+.6)*.38;
            const color = e.kind === 4 ? ornament[(i+(e.id|0))%4] : e.kind ? (i%3 ? GRENADES[e.kind].color : 0xe8f7fe) : ornament[i%4];
            mesh.with(GLOW,() => mesh.box(e.x+Math.sin(a)*r,h,e.z+Math.cos(a)*r,.14*(1-e.age),.18*(1-e.age),.095,color,a));
          }
        }
        const flash = Math.max(0,1-e.age/.3);
        glow.sprite([e.x,e.y+.4,e.z],1.2+e.age*5,tint(e.kind === 4 ? 0xffc0e0 : e.kind ? GRENADES[e.kind].color : 0xffa860,flash*(e.kind === 1 ? 1.2 : .8)),right,up);
        if (e.kind === 4 && e.age < .8) {
          // Firework shell: sparks bursting outward and drooping.
          const rr = rng((e.id*53)>>>0);
          for (let i=0;i<40;i++) {
            const a = rr()*TAU, b = (rr()-.3)*Math.PI*.8, v = 4+rr()*4;
            const px = e.x+Math.cos(a)*Math.cos(b)*v*e.age, py = e.y+.5+Math.sin(b)*v*e.age-3*e.age*e.age, pz = e.z+Math.sin(a)*Math.cos(b)*v*e.age;
            glow.sprite([px,py,pz],.26,tint(ornament[i%4],1.3*(1-e.age/.8)),right,up);
          }
        }
        // Lingering snow smoke.
        const r = rng(e.id*31>>>0);
        for (let i=0;i<7;i++) {
          const a = r()*TAU, d = r()*1.5*(.4+e.age);
          glow.sprite([e.x+Math.cos(a)*d,e.y+.3+e.age*(.6+r()),e.z+Math.sin(a)*d],.6+e.age*1.4,tint(0xc0d6e4,.09*(1-e.age/.9)),right,up);
        }
      }
    }
    if (!profile && this.quality.bulbs) {
      for (const [bx,by,bz,color,size] of data.bulbs) {
        const dist = Math.hypot(bx-x,by-y,bz-z);
        if (dist > 46 || (bx-x)*-matrix[2]+(by-y)*-matrix[6]+(bz-z)*-matrix[10] < -1) continue;
        const flicker = .82+.18*Math.sin(stamp*3.1+bx*7.3+bz*3.7);
        glow.sprite([bx,by,bz],size*1.25,tint(color,(size > 1 ? .34 : .5)*flicker),right,up);
      }
    } else if (!profile) {
      for (const [bx,by,bz,color,size] of data.bulbs) if (size > 1) glow.sprite([bx,by,bz],size*1.25,tint(color,.34),right,up);
    }
    this.draw(mesh);
    for (const p of players) {
      if (p.hp <= 0 || !(p.prop >= 0)) continue;
      const key = mapId+':'+p.prop;
      if (!this.propBuffers.has(key)) this.propBuffers.set(key,this.buffer({ vertices:propPiece(mapId,p.prop).vertices }));
      gl.uniformMatrix4fv(this.uniform.uModel,false,propMatrix(p,propPiece(mapId,p.prop)));
      this.draw(this.propBuffers.get(key));
    }
    // Everyone carries the weapon they hold now in the right hand, so you can tell an AWP from a pistol at a glance.
    for (const p of players) {
      if (p.hp <= 0 || p.prop >= 0 || !(p.w >= 0) || !GUNS[p.w]) continue;
      if (p.self && profile) continue;
      const parts = this.heldGun(p.w);
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw), sy = p.crouch ? .72 : 1;
      const at = [p.x+c*.27+s*.42,p.y+1.1*sy,p.z+s*.27-c*.42];
      const hold = chain(T(...at),RY(-p.yaw),RX((p.pitch || 0)*.75),SCALE(1.12),T(0,.15,-.11));
      for (const [buffer,offset] of parts) {
        gl.uniformMatrix4fv(this.uniform.uModel,false,offset ? chain(hold,offset) : hold);
        this.draw(buffer);
      }
    }
    gl.uniformMatrix4fv(this.uniform.uModel,false,IDENTITY);
    const facing = direction(yaw,pitch);
    for (const p of players) {
      if (p.prop >= 0) continue;
      const model = this.models.get(p.hero);
      if (model && p.hp > 0 && (p.x-x)*facing[0]+(p.z-z)*facing[2]>-.85) this.drawModel(model,p,stamp);
    }
    for (const p of players) {
      if (p.hp <= 0 || !p.avatarSrc || p.prop >= 0) continue;
      const { texture } = this.image(p.avatarSrc);
      if (!texture) continue;
      const side = basis(p.yaw,0).right;
      const front = direction(p.yaw);
      const picture = new Mesh();
      const sy = p.crouch ? .74 : 1;
      const at = (s,h) => [p.x+side[0]*s+front[0]*.24,p.y+h*sy,p.z+side[2]*s+front[2]*.24];
      const width = .267, bottom = 1.37, top = 1.87;
      picture.quad(at(-width,bottom),at(width,bottom),at(width,top),at(-width,top),0xffffff);
      this.draw(picture,1,texture);
    }
    this.blend(shadow,6);
    if (flakes.vertices.length) this.blend(flakes,11);
    this.blend(glow,4);
    if (!profile && this.quality.haze && data.cones.count) this.blend(data.cones,9);
    if (!profile && data.chimneys.length) {
      // Smoke curling up from the nearest chimneys.
      const near = data.chimneys.map(c => [Math.hypot(c[0]-x,c[2]-z),c]).filter(([d]) => d < 60).sort((a,b) => a[0]-b[0]).slice(0,this.quality.haze ? 14 : 6);
      const puffs = new Mesh();
      for (const [,[cx,cy,cz]] of near) {
        for (let k = 0; k < 7; k++) {
          const t = (stamp*.16+k/7+cx*.37)%1;
          const sway = Math.sin(stamp*.5+k+cz)*.25*t;
          puffs.sprite([cx+t*1.1+sway,cy+t*2.8,cz+t*.4],.28+t*.95,[.32*Math.sin(t*Math.PI)**.8,0,0],right,up);
        }
      }
      if (puffs.vertices.length) this.blend(puffs,10);
    }
    // Smoke clouds, CS-style: a dense grey dome rolls out of the grenade in ~2 s,
    // churns slowly, hides everything behind it and thins away at the end.
    for (const sm of smokes) {
      const life = sm.until-sm.born, t = Math.max(0,sm.t ?? 0);
      const fade = Math.min(1,(life-t)/3.5);
      if (fade <= 0) continue;
      const roll = 1-(1-Math.min(1,t/2.2))**3;          // ease-out growth
      const r = rng((sm.id*131)>>>0);
      const ground = sm.y-1.2;
      const puffs = [];
      for (let i=0;i<46;i++) {
        const a0 = r()*TAU, spin = (r()-.5)*.12;
        const lift = r(), reach = Math.sqrt(r());
        const a = a0+stamp*spin;
        const d = sm.r*.82*reach*roll*(1-lift*.35);
        const h = .5+lift*(2.9*roll+.4);
        const px = sm.x+Math.cos(a)*d+Math.sin(stamp*.23+i)*.18;
        const py = ground+h+Math.sin(stamp*.31+i*1.7)*.12;
        const pz = sm.z+Math.sin(a)*d+Math.cos(stamp*.19+i)*.18;
        const size = (1.5+r()*1.1)*(.35+.65*roll)*(1+(1-fade)*.35);
        const shade = .64+lift*.14+r()*.05;
        puffs.push([px,py,pz,size,shade]);
      }
      // Back to front, so the alpha layers stack the right way.
      puffs.sort((p,q) => ((q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2)-((p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2));
      const puff = new Mesh();
      for (const [px,py,pz,size,shade] of puffs) puff.sprite([px,py,pz],size,[shade,shade*1.01,shade*1.04],right,up);
      gl.uniform1f(this.uniform.uAlpha,Math.min(1,t/.35)*fade*.97);
      this.blend(puff,7);
    }
    if (hand) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(this.uniform.uView,false,view(0,0,0,0,0));
      gl.uniformMatrix4fv(this.uniform.uProj,false,projection(Math.PI/2.4,aspect));
      // Light the weapon from what is around the player.
      let light = [.8,.84,.98];
      for (const l of [...dynamic,...(data?.lamps || [])]) {
        const d = Math.hypot(l[0]-x,l[1]-y,l[2]-z);
        const att = Math.max(0,1-d/l[6])**2;
        light = light.map((c,i) => c+l[3+i]*att*.9);
      }
      if (hand.kick > .7) light = light.map((c,i) => c+[.5,.35,.15][i]*(hand.kick-.7)*3);
      const muzzle = firstPersonHands(this,hand,stamp,light.map(c => Math.min(1.35,c)));
      gl.uniform3fv(this.uniform.uTint,[1,1,1]);
      if (hand.kick > .55) {
        const flare = new Mesh();
        flare.sprite(muzzle,.16+hand.kick*.12,tint(0xffc874,hand.kick),[1,0,0],[0,1,0]);
        this.blend(flare,4);
      }
    }
    if (!names) return [];
    const vectors = basis(yaw,pitch);
    const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const zoom = 1/Math.tan(lens/2);
    return players.flatMap(p => {
      if (p.hp<=0 || p.self || (p.prop >= 0 && !p.mate)) return [];
      const delta = [p.x-x,p.y+(p.prop >= 0 ? (p.propTop || 1)+.45 : p.crouch ? 1.75 : 2.31)-y,p.z-z];
      const depth = dot(delta,vectors.forward);
      if (depth<1.6 || depth>13) return [];
      for (let i=1;i<13;i++) {
        const f = i/13;
        if (map.solids.some(b => Math.abs(x+delta[0]*f-b.x)<b.w/2 && Math.abs(z+delta[2]*f-b.z)<b.d/2 && y+delta[1]*f<b.h && y+delta[1]*f>(b.base || 0))) return [];
      }
      return [{ n:p.n,team:p.team,mate:p.mate,x:50+dot(delta,vectors.right)*zoom/depth/aspect*50,y:50-dot(delta,vectors.up)*zoom/depth*50 }];
    }).filter(p=>p.x>5&&p.x<95&&p.y>7&&p.y<90);
  }
}

export function scenic(map, stamp = 0) {
  if (map === 'mega') return { x:Math.sin(stamp*.05)*27,y:14,z:Math.cos(stamp*.05)*27,yaw:-stamp*.05,pitch:-.36,fov:1.15 };
  if (map === 'yarmarok') return { x:6,y:11,z:30,yaw:-.3+Math.sin(stamp*.16)*.05,pitch:-.36,fov:1.1 };
  if (map === 'rink') return { x:20,y:8,z:22,yaw:-.8+Math.sin(stamp*.18)*.04,pitch:-.24,fov:1.05 };
  return { x:15,y:7,z:22,yaw:-.62+Math.sin(stamp*.19)*.04,pitch:-.16,fov:1.05 };
}

export function firstPerson(p, yaw, pitch, stamp, moving, eye = eyeHeight(p)) {
  return { x:p.x,y:p.y+eye+(moving && p.ground ? Math.sin(stamp*13)*.035 : 0),z:p.z,yaw,pitch };
}
