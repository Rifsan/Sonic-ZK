/* Contact corrections layered over the seven imported clips. Units are metres. */
import { Vector3 as V, Quaternion as Q, MathUtils, CylinderGeometry, Mesh, MeshStandardMaterial, TorusGeometry } from "three";

const world = bone => bone.getWorldPosition(new V());
const rotation = bone => bone.getWorldQuaternion(new Q());
const smooth = (x, begin, end) => MathUtils.smoothstep(x, begin, end);
const hold = (x, a, b, c, d) => smooth(x, a, b) * (1 - smooth(x, c, d));
const axisZ = new V(0, 0, 1);
const axisY = new V(0, 1, 0);
const axisX = new V(1, 0, 0);
const vDown = new V(0, -1, 0);
const phoneCentre = new V(.004,-.041,-.05592);
export const phoneScreenCentre = new V(.004,-.0457,-.05016);

export function fitPhone(phone) {
  // A 140 mm handset with its far bezel at the fingertips. Apply the same
  // transform to the display, camera and side buttons as to the chassis.
  const original = new V(.006,-.028,-.078);
  phone.children.forEach(part => {
    part.position.sub(original);
    part.position.z *= .96;
    part.position.add(phoneCentre);
    part.scale.z *= .96;
  });
}

// Three separate keys and raised tactile dots as in figure 3. The shell and clip
// share the original hip attachment. The outside of the pocket faces +Z.
export function fitClicker(root) {
  const body = root.getObjectByName("Clicker_Body");
  const old = root.getObjectByName("Clicker_Button");
  const clip = root.getObjectByName("Clicker_Clip");
  body.scale.set(2.55, .75, 1);
  body.position.set(.045, .016, .178);
  clip.position.copy(body.position).add(new V(0, 0, -.009));
  clip.scale.y = .83;
  old.visible = false;
  const face = new CylinderGeometry(.008, .0085, .004, 32);
  const cap = new CylinderGeometry(.00185, .002, .002, 16);
  return ["left", "center", "right"].map((dir, i) => {
    const key = new Mesh(face, new MeshStandardMaterial({color:0xe2ddd2, roughness:.48}));
    key.name = "Tactile_" + dir;
    key.position.copy(body.position).add(new V((1-i)*.020, 0, .0088));
    key.rotation.x = Math.PI / 2;
    const dot = new Mesh(cap, new MeshStandardMaterial({color:0x382734}));
    dot.position.y = .0026;
    key.add(dot);
    root.add(key);
    return key;
  });
}

export function fitEyewear(glasses) {
  // Clearance measured from the character's forehead and nose in head space.
  glasses.traverse(o => {
    if (!o.isMesh) return;
    if (/^(Rim|Lens|Bridge|NosePad|Hinge|ToF)/.test(o.name)) o.position.x += .018;
    if (o.name.startsWith("NosePad")) o.position.x -= .002;
    if (o.name.startsWith("Temple")) {
      const p = o.geometry.attributes.position;
      for (let i=0; i<p.count; i++) p.setX(i, p.getX(i) + .018 * smooth(p.getX(i), .035, .102));
      p.needsUpdate = true;
      o.geometry.computeVertexNormals();
    }
    if (/^(BonePod|PodRing)/.test(o.name)) o.position.z *= .92;
  });
  const lens = glasses.getObjectByName("ToF_Camera_Lens");
  const rim = new Mesh(new TorusGeometry(.0032, .00058, 8, 24),
    new MeshStandardMaterial({ color: 0x72848a, roughness:.23, metalness:.7 }));
  rim.position.copy(lens.position);
  rim.rotation.y = Math.PI/2;
  glasses.add(rim);
  return lens.position.clone().add(new V(.0013,0,0));
}

// Retract the loose left cuff along the forearm in bind space. The wrist and
// hand weights are untouched, so contact targets do not move with the sleeve.
function shortenCuff(root, wrist) {
  const mesh = root.getObjectByProperty("isSkinnedMesh", true);
  const forearm = mesh.skeleton.bones.indexOf(wrist.parent);
  const p = mesh.geometry.attributes.position;
  const joints = mesh.geometry.attributes.skinIndex;
  const weights = mesh.geometry.attributes.skinWeight;
  const elbow = mesh.worldToLocal(world(wrist.parent));
  const origin = mesh.worldToLocal(world(wrist));
  const up = elbow.sub(origin).normalize();
  const v = new V();
  for (let i=0; i<p.count; i++) {
    let weight = 0;
    for (let j=0; j<4; j++) {
      if (joints.getComponent(i,j)===forearm) weight += weights.getComponent(i,j);
    }
    if (weight === 0) continue;
    v.fromBufferAttribute(p,i);
    const along = v.clone().sub(origin).dot(up);
    const shift = .061 * smooth(weight,.05,.43) * (1-smooth(along,0,.20));
    v.addScaledVector(up,shift);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  p.needsUpdate = true;
}

export function createRig(actor) {
  const bone = name => actor.root.getObjectByName("mixamorig" + name);
  const left = bone("LeftHand"), right = bone("RightHand");
  const index = bone("RightHandIndex4"), thumb = bone("RightHandThumb4");
  shortenCuff(actor.root,left);
  const originals = new Map();
  function rotate(joint, q) {
    if (!originals.has(joint)) originals.set(joint, joint.quaternion.clone());
    joint.quaternion.copy(rotation(joint.parent).invert().multiply(q));
    joint.updateWorldMatrix(false, true);
  }
  function turn(joint, axis, angle) {
    rotate(joint, rotation(joint).premultiply(new Q().setFromAxisAngle(axis,angle)));
  }
  function align(joint, child, target) {
    const p = world(joint);
    const swing = new Q().setFromUnitVectors(world(child).sub(p).normalize(), target.clone().sub(p).normalize());
    rotate(joint, rotation(joint).premultiply(swing));
  }

  // Two-bone IK. Preserve segment lengths and wrist orientation in world space.
  function reach(wrist, target, pole, strength) {
    if (strength <= 0) return;
    const elbow = wrist.parent, upper = elbow.parent;
    const a = world(upper), b = world(elbow), c = world(wrist), q = rotation(wrist);
    const l = a.distanceTo(b), r = b.distanceTo(c);
    const axis = c.clone().lerp(target,strength).sub(a);
    const d = MathUtils.clamp(axis.length(), Math.abs(l-r)+.001, l+r-.0002);
    axis.normalize();
    const along = (l*l - r*r + d*d)/(2*d);
    const bend = b.clone().sub(a).normalize().lerp(pole.normalize(),strength);
    bend.addScaledVector(axis,-axis.dot(bend)).normalize();
    const next = a.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l*l-along*along)));
    align(upper,elbow,next);
    align(elbow,wrist,a.addScaledVector(axis,d));
    rotate(wrist,q);
  }
  function gripPhone() {
    // Targets follow the chassis edges in the wrist reference frame. Keep the
    // proximal phalanges under the case, then curl around the far and side rims.
    const q = rotation(left).multiply(actor.restQInv.leftHand);
    const wrist = world(left);
    const targets = {
      Index:  [[ 27, -6,-139],[ 26,-28,-149],[ 25,-53,-142]],
      Middle: [[  7, -7,-146],[  6,-34,-149],[  7,-61,-135]],
      Ring:   [[-14,-10,-140],[-14,-33,-148],[-14,-56,-138]],
      Pinky:  [[-40,-17,-120],[-46,-34,-127],[-38,-48,-123]],
      Thumb:  [[ 54,-25,-54],[ 54,-59,-70],[ 39,-68,-89]]
    };
    for (const [finger,points] of Object.entries(targets)) {
      points.forEach((point,i)=>{
        const end = new V(...point).multiplyScalar(.001).applyQuaternion(q).add(wrist);
        const child = bone("LeftHand"+finger+(i+2));
        align(child.parent,child,end);
      });
    }
  }
  function pinch(strength) {
    if (strength<.001) return;
    const dst = world(thumb).lerp(world(index),.32);
    const goal = world(index).lerp(dst,strength);
    for (let pass=0; pass<4; pass++) {
      for (let joint=index.parent; joint!==right; joint=joint.parent) align(joint,index,goal);
    }
  }
  function apply(stage, t, movement, lateral) {
    actor.root.updateMatrixWorld(true);
    if (movement) {
      const {swing,lift,side} = movement;
      for (const [sign,leg] of [[1,"Left"],[-1,"Right"]]) {
        const up = bone(leg+"UpLeg"), shin = bone(leg+"Leg"), foot = bone(leg+"Foot");
        const footQ = rotation(foot);
        const flex = Math.max(0,sign*lift);
        turn(up,side ? axisX : axisZ,sign*swing + (side ? 0 : flex*.32));
        turn(shin,axisZ,-flex*.57);
        rotate(foot,footQ);
      }
    }
    if (stage === 2) {
      const k = hold(t,.03,.31,.69,.952);
      const q = rotation(left);
      turn(bone("Spine"),axisZ,-.39*k);
      turn(bone("Neck"),axisZ,.18*k);
      rotate(left,q);
      const pad = new V(.105,.935,-.008);
      const offset = phoneCentre.clone().applyQuaternion(q.clone().multiply(actor.restQInv.leftHand));
      reach(left,pad.sub(offset),new V(-.4,-1,-.45),k);
    }
    gripPhone();
    if (stage===3 || stage===4) {
      // Hold the gesturing hand closer to the chest and clear of the public screen.
      const point = world(right).add(new V(-.075,-.036,lateral));
      reach(right,point,new V(-.35,-1,.52),1);
    }
    if (stage === 3) pinch(hold(t,.68,.81,.91,.99));
    if (stage === 4) pinch(hold(t,.05,.24,.28,.44)+hold(t,.48,.64,.7,.92));
    if (stage === 5) {
      const k = hold(t,.07,.31,.71,.94);
      turn(right,axisZ, .84*k);
      turn(right,axisY,-.17*k);
      const q = rotation(left).multiply(actor.restQInv.leftHand);
      const sensor = phoneScreenCentre.clone().addScaledVector(vDown,.0063).applyQuaternion(q).add(world(left));
      reach(right, sensor.add(world(right)).sub(world(thumb)),new V(-.1,-1,.8),k);
    }
    if (stage === 6) {
      const k = hold(t,.08,.35,.57,.77);
      reach(right,new V(.013,.999,.06),new V(-.12,-1,.44),k);
    }
  }
  return {
    apply,
    index, thumb,
    restore() {
      // Restore the imported local pose before Mixer evaluates its next sample.
      for (const [bone,q] of originals) bone.quaternion.copy(q);
      originals.clear();
    },
    pointCone(cone) {
      const end = cone.parent.worldToLocal(world(index)).sub(cone.position);
      cone.scale.y = end.length();
      cone.quaternion.setFromUnitVectors(vDown,end.normalize());
    }
  };
}
