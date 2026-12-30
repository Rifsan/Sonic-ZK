import * as T from "three";

// The three terminals share the same calibrated tap point.
export function buildLocations(scene) {
  const mk = parent => { const g = new T.Group(); parent.add(g); return g; };
  const route = mk(scene);
  const terminals = [null,mk(scene),mk(scene)];
  const displays = [];
  const mats = new Map();
  function mat(color) {
    if (typeof color !== "number") return color;
    if (!mats.has(color)) mats.set(color,new T.MeshStandardMaterial({color,roughness:.58}));
    return mats.get(color);
  }
  function mesh(g,geo,color,x,y,z) {
    const obj = new T.Mesh(geo,mat(color));
    obj.position.set(x,y,z);
    obj.castShadow = obj.receiveShadow = true;
    g.add(obj); return obj;
  }
  const box = (g,c,x,y,z,w,h,d) => mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z);
  function cylinder(g,c,x,y,z,r,h,r2=r) {
    return mesh(g,new T.CylinderGeometry(r,r2,h,24),c,x,y,z);
  }
  function lettering(title,subtitle,color) {
    const c = document.createElement("canvas");
    c.width = 768; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = color; ctx.fillRect(0,0,768,256);
    ctx.textAlign = "center"; ctx.fillStyle = "#fffaf1";
    ctx.font = "bold 66px Georgia"; ctx.fillText(title,384,121,720);
    ctx.font = "bold 29px sans-serif";ctx.fillText(subtitle,384,186,720);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map,toneMapped:false});
  }
  const displayMats = [
    lettering("Tempel ponsel","N F C    /    S O N I C","#4e3342"),
    lettering("Sesi privat","LANJUTKAN DI PONSEL","#131116"),
    lettering("Disetujui","PEMBAYARAN SELESAI","#165541"),
    lettering("Dibatalkan","SESI DITUTUP","#532e3c")
  ];
  for (let i=1;i<=2;i++) {
    const g = terminals[i], cafe = i === 1;
    const wood = cafe ? 0xb3774d : 0x80ae99;
    const accent = cafe ? 0x513327 : 0x165342;
    const porcelain = 0xfff2d8;
    box(g,accent,.485,.428,0,.68,.856,1.42);
    for (let j=-11;j<=11;j++) box(g,wood,.137,.443,j*.06,.025,.775,.053);
    box(g,porcelain,.46,.873,0,.85,.054,1.51);
    box(g,0x2a292d,.12,.906,0,.162,.012,.17);
    box(g,0x232127,.465,1.03,0,.09,.26,.075);
    box(g,0x232127,.455,.916,0,.2,.032,.28);
    const screen = mk(g);
    screen.position.set(.41,1.267,0);
    screen.rotation.z=-.24;
    box(screen,0x25222b,0,0,0,.061,.269,.52);
    const face = mesh(screen,new T.PlaneGeometry(.482,.227),displayMats[0],-.031,0,0);
    face.rotation.y=-Math.PI/2;
    displays.push(face);
    const sign = mesh(g,new T.PlaneGeometry(.76,.255),
      lettering(cafe ? "Kopi Senja" : "Segar Mart", cafe ? "K A F E" : "M I N I M A R K E T", cafe ? "#513327" : "#165342"),
      .118,.48,0);
    sign.rotation.y=-Math.PI/2;
    // Objects on the far side keep the customer's hand path clear.
    if (cafe) {
      for (let i=0;i<2;i++) {
        const z=-.4-i*.17, x=.24+i*.12;
        cylinder(g,porcelain,x,.985,z,.055,.17,.042);
        cylinder(g,wood,x,.984,z,.056,.075,.049);
        cylinder(g,accent,x,1.076,z,.059,.014);
        cylinder(g,accent,x,1.086,z,.054,.01);
      }
      cylinder(g,accent,.65,.98,.51,.087,.16,.067);
      for (let f=0;f<10;f++) {
        const leaf=mesh(g,new T.SphereGeometry(1,12,10),f%2?0x2c674d:0x72945c,.65+.064*Math.sin(f*3.7),1.14,.51+.057*Math.cos(f*3.7));
        leaf.scale.set(.029,.135,.04);
        leaf.rotation.set(.78*Math.cos(f*3.7),0,-.78*Math.sin(f*3.7));
      }
    } else {
      box(g,accent,.34,.967,-.48,.34,.134,.38);
      for(let j=0;j<3;j++){
        const x=.23+j*.105;
        cylinder(g,0xc3dace,x,1.106,-.56,.043,.22);
        cylinder(g,0x257665,x,1.10,-.56,.044,.064);
        cylinder(g,0x257665,x,1.224,-.56,.023,.02);
        box(g,[0xecc56b,0xc65743,0xf1e6c3][j],x,1.095,-.4,.09,.166,.075);
      }
      box(g,wood,.48,1.065,.49,.24,.33,.265);
      mesh(g,new T.TorusGeometry(.07,.007,8,32),accent,.48,1.23,.49).rotation.y=Math.PI/2;
    }
  }
  // Contrasting guidance strips and a raised warning field at the destination.
  for (let i=1;i<=4;i++) {
    const x = -.3 - i*.42;
    box(route,0xe6ad40,x,.003,0,.412,.006,.36);
    for(let j=-2;j<=2;j++) box(route,0xf6c564,x,.009,j*.06,.36,.008,.033);
  }
  box(route,0xe6ad40,-.30,.003,0,.41,.006,.36);
  for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) cylinder(route,0xffcf70,-.3+x*.066,.009,z*.064,.016,.009);
  const pad = mk(scene);
  pad.position.set(.136,.915,0);
  const signal = new T.MeshBasicMaterial({color:0xb8fff2});
  for(let i=0;i<3;i++){
    const ring = mesh(pad,new T.TorusGeometry(.019+i*.011,.0023,8,26,1.8),signal,-.024,0,0);
    ring.rotation.order = "YXZ";
    ring.rotation.set(-Math.PI/2,-.9,0);
    ring.castShadow = false;
  }
  return {
    switchTo(i) {
      terminals[1].visible = i===1;
      terminals[2].visible = i===2;
      route.visible = i!==null;
    },
    display(state) { for(const screen of displays) screen.material=displayMats[state]; }
  };
}
