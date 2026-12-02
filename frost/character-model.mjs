const IDENTITY = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const JOINT_NAMES = new Set(['legL','legR','armL','armR']);

export function multiply(a, b) {
  return b.map((_,i) => {
    const row = i%4;
    const col = i-row;
    return a[row]*b[col] + a[row+4]*b[col+1] + a[row+8]*b[col+2] + a[row+12]*b[col+3];
  });
}

function vector(m, x, y, z, w) {
  return [m[0]*x+m[4]*y+m[8]*z+m[12]*w, m[1]*x+m[5]*y+m[9]*z+m[13]*w, m[2]*x+m[6]*y+m[10]*z+m[14]*w];
}

const display = channel => channel <= .0031308 ? channel*12.92 : 1.055*channel**(1/2.4)-.055;

export function readCharacter(buffer) {
  const data = new DataView(buffer);
  if (data.getUint32(0,true) !== 0x46546c67 || data.getUint32(4,true) !== 2) throw new Error('Invalid character model');
  const jsonSize = data.getUint32(12,true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonSize)));
  const bin = 28+jsonSize;
  const component = { 5121:[1,'getUint8'],5123:[2,'getUint16'],5125:[4,'getUint32'],5126:[4,'getFloat32'] };
  const width = { SCALAR:1,VEC2:2,VEC3:3 };
  function accessor(id) {
    const a = gltf.accessors[id];
    const view = gltf.bufferViews[a.bufferView];
    const [size,read] = component[a.componentType];
    const stride = view.byteStride || size*width[a.type];
    const offset = bin+(view.byteOffset||0)+(a.byteOffset||0);
    return { count:a.count, get:(row,col=0)=>data[read](offset+row*stride+col*size,true) };
  }

  const material = gltf.materials.map(({ pbrMetallicRoughness:pbr }) => {
    const color = (pbr.baseColorFactor || [1,1,1]).slice(0,3).map(display);
    const texture = pbr.baseColorTexture;
    return { color,texture:texture ? gltf.textures[texture.index].source : -1,
      uvScale:texture?.extensions?.KHR_texture_transform?.scale || [1,1] };
  });
  const textures = (gltf.images || []).map(image => {
    const view = gltf.bufferViews[image.bufferView];
    return new Uint8Array(buffer,bin+(view.byteOffset||0),view.byteLength);
  });

  const parts = new Map([['body',{ pivot:[0,0,0],batches:new Map() }]]);
  let floor = Infinity;
  let peak = -Infinity;
  function visit(index, parent, part) {
    const node = gltf.nodes[index];
    const world = node.matrix ? multiply(parent,node.matrix) : parent;
    const joint = JOINT_NAMES.has(node.name) ? node.name : null;
    if (joint) {
      part = { pivot:world.slice(12,15),batches:new Map() };
      parts.set(joint,part);
    }
    if (node.mesh !== undefined) {
      for (const primitive of gltf.meshes[node.mesh].primitives) {
        const { color,texture,uvScale } = material[primitive.material];
        const position = accessor(primitive.attributes.POSITION);
        const normal = accessor(primitive.attributes.NORMAL);
        const uv = primitive.attributes.TEXCOORD_0 === undefined ? null : accessor(primitive.attributes.TEXCOORD_0);
        const indices = accessor(primitive.indices);
        if (!part.batches.has(texture)) part.batches.set(texture,[]);
        const vertices = part.batches.get(texture);
        for (let i=0;i<indices.count;i++) {
          const vertex = indices.get(i);
          const [x,y,z] = vector(world,position.get(vertex),position.get(vertex,1),position.get(vertex,2),1);
          const [nx,ny,nz] = vector(world,normal.get(vertex),normal.get(vertex,1),normal.get(vertex,2),0);
          const light = .76+.24*Math.max(0,(nx*.26+ny*.53+nz*.81)/(Math.hypot(nx,ny,nz)||1));
          vertices.push(x,y,z,color[0]*light,color[1]*light,color[2]*light,(uv?.get(vertex) || 0)*uvScale[0],(uv?.get(vertex,1) || 0)*uvScale[1]);
          floor = Math.min(floor,y);
          peak = Math.max(peak,y);
        }
      }
    }
    for (const child of node.children || []) visit(child,world,part);
  }
  for (const node of gltf.scenes[gltf.scene ?? 0].nodes) visit(node,IDENTITY,parts.get('body'));
  const scale = 1.89/(peak-floor);
  return { textures,parts:[...parts.entries()].map(([id,part]) => {
    const [x,y,z] = part.pivot;
    const batches = [...part.batches.entries()].map(([texture,vertices]) => {
      for (let i=0;i<vertices.length;i+=8) {
        vertices[i] *= scale;
        vertices[i+1] = (vertices[i+1]-floor)*scale;
        vertices[i+2] *= scale;
      }
      return { texture,vertices:new Float32Array(vertices) };
    });
    return { id,pivot:[x*scale,(y-floor)*scale,z*scale],batches };
  }) };
}
