export const HEROES = {
  mika:{ voice:'f', name:'Міка', detail:'RSOC · героїня з майстерні', model:'heroes/mika.glb', image:'heroes/mika.png', sleeve:0x62654a, skin:0x805036, accent:'#b9ba91' },
  kasa:{ voice:'f', name:'Каса', detail:'RSOC · касирка з купюрами', model:'heroes/kasa.glb', image:'heroes/kasa.png', sleeve:0x262539, skin:0xc89280, accent:'#c8bade' },
  tera:{ voice:'f', name:'Тера', detail:'RSOC · теракотова блуза', model:'heroes/tera.glb', image:'heroes/tera.png', sleeve:0xb8502d, skin:0x9f6145, accent:'#ef9f80' },
  ray:{ name:'Рей', detail:'RSOC · темно-синя сорочка', model:'heroes/ray.glb', image:'heroes/ray.png', sleeve:0x324868, skin:0x8a523a, accent:'#a1bae2' },
  denim:{ name:'Денім', detail:'RSOC · джинсова сорочка', model:'heroes/denim.glb', image:'heroes/denim.png', sleeve:0x416d91, skin:0xc38e68, accent:'#75bedf' },
  cap:{ name:'Кеп', detail:'RSOC · кепка з нашивкою', model:'heroes/cap.glb', image:'heroes/cap.png', sleeve:0x454d39, skin:0xbb8563, accent:'#bcc680' },
  snow:{ name:'Снігоборець', detail:'Святковий боєць Frost Frag', accent:'#c8ee85' },
  custom:{ name:'Свій PNG', detail:'Завантаж зображення для обличчя', accent:'#b8a2ff' },
};

export const modelHeroes = Object.keys(HEROES).filter(id => HEROES[id].model);

export function playerHero(value, hasAvatar = false) {
  if (typeof value === 'string' && value !== 'custom' && Object.hasOwn(HEROES,value)) return value;
  if (hasAvatar && (value === undefined || value === 'custom')) return 'custom';
  return 'snow';
}
