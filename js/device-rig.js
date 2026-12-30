/* Contact corrections layered over the seven imported clips. Units are metres. */
import { Vector3 as V, Quaternion as Q, MathUtils, Bone, Skeleton, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, BoxGeometry, Matrix4 } from "three";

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

// The two accessories are fitted exports of the supplied Blender design.
// A narrow sleeve holds the remote. Only the centre key has a tactile landmark.
export function fitClicker(root) {
  const position = new V(.047, .006, .177);
  root.children.forEach(part => {
    part.position.add(position);
    part.castShadow=true;
  });
  const clip=new Mesh(new BoxGeometry(.061,.055,.019),new MeshStandardMaterial({color:0x262433,roughness:.75}));
  clip.position.copy(position).add(new V(0,-.006,-.019));
  root.add(clip);
  const buttons = [1,2,3].map(i=>root.getObjectByName("Tombol_"+i));
  for (const b of buttons) b.material=b.material.clone();
  const dot = root.getObjectByName("Titik_tengah");
  return dir => {
    buttons.forEach((b,i)=>{
      const active = dir === ["left","center","right"][i];
      b.material.color.setHex(active ? 0x988394 : 0x27252d);
      b.position.z = position.z - (active ? .001 : 0);
    });
    dot.position.z=buttons[1].position.z;
  };
}

export function fitEyewear(glasses) {
  // Keep the eye area transparent, including from the inside of the frame.
  for (const o of glasses.children) {
    if (o.name.startsWith("Lensa_")) {
      o.material = new MeshPhysicalMaterial({
        color:0x444553, roughness:.1, transparent:true, opacity:.32, depthWrite:false
      });
    }
    o.castShadow = !o.name.startsWith("Lensa_");
  }
  const lens = glasses.getObjectByName("Kaca_kamera");
  lens.geometry.computeBoundingBox();
  return lens.geometry.boundingBox.getCenter(new V()).add(new V(.0006,0,0));
}

// Split palm roll along the forearm, using a chain of independent skinning
// frames. This preserves wrist position and avoids collapsing the cuff.
function distributeRoll(actor,wrists) {
  const mesh=actor.root.getObjectByProperty("isSkinnedMesh",true);
  const {skinIndex,position}=mesh.geometry.attributes;
  const bones=mesh.skeleton.bones.slice(), inverse=mesh.skeleton.boneInverses.slice();
  const drivers=wrists.map((hand,side)=>{
    const forearm=hand.parent, original=bones.indexOf(forearm);
    const axis=hand.position.clone().normalize();
    const joint=mesh.worldToLocal(world(forearm));
    const segment=mesh.worldToLocal(world(hand)).sub(joint);
    const frames=[];
    const start=bones.length;
    for(let i=0;i<=12;i++) {
      const frame=new Bone();
      frame.name=hand.name+"Roll"+i;
      forearm.add(frame);
      bones.push(frame);
      inverse.push(inverse[original].clone());
      frames.push(frame);
    }
    const p=new V();
    for(let i=0;i<position.count;i++) {
      const t=p.fromBufferAttribute(position,i).sub(joint).dot(segment)/segment.lengthSq();
      for(let j=0;j<4;j++) {
        if(skinIndex.getComponent(i,j)===original)
          skinIndex.setComponent(i,j,start+Math.round(12*smooth(t,.04,.99)));
      }
    }
    return ()=>{
      const q=hand.quaternion;
      let roll=2*Math.atan2(q.x*axis.x+q.y*axis.y+q.z*axis.z,q.w);
      // The left hand stays palm up. Unwrap about that pose, not the bind pose.
      const base = side===0 ? -Math.PI : -1;
      roll=base+Math.atan2(Math.sin(roll-base),Math.cos(roll-base));
      const palm=rotation(hand);
      forearm.rotateOnAxis(axis,roll);
      forearm.updateWorldMatrix(true,false);
      hand.quaternion.copy(rotation(forearm).invert().multiply(palm));
      frames.forEach((frame,i)=>frame.quaternion.setFromAxisAngle(axis,roll*(i/12-1)));
      forearm.updateWorldMatrix(false,true);
    };
  });
  skinIndex.needsUpdate=true;
  mesh.bind(new Skeleton(bones,inverse),mesh.bindMatrix.clone());
  return drivers;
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

// Keep the brow, ear roots and cheek contact zones rigid with the skull.
// The imported weights include a little Neck on the ear and sideburns.
function stabiliseHead(actor) {
  const mesh=actor.root.getObjectByProperty("isSkinnedMesh",true);
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const head=actor.bones.head, id=mesh.skeleton.bones.indexOf(head);
  const origin=world(head), v=new V();
  for(let i=0;i<position.count;i++) {
    v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).sub(origin);
    if (Math.abs(v.z)>.13 || v.x<-.09 || v.x>.15 || v.y<-.01) continue;
    const blend=smooth(v.y,-.01,.029);
    let slot=-1;
    for(let j=0;j<4;j++) if(skinIndex.getComponent(i,j)===id) slot=j;
    if (slot<0) continue;
    for(let j=0;j<4;j++) {
      const w=skinWeight.getComponent(i,j);
      skinWeight.setComponent(i,j,MathUtils.lerp(w,j===slot?1:0,blend));
    }
  }
  skinWeight.needsUpdate=true;
}

export function createRig(actor) {
  const bone = name => actor.root.getObjectByName("mixamorig" + name);
  const left = bone("LeftHand"), right = bone("RightHand");
  const index = bone("RightHandIndex4"), thumb = bone("RightHandThumb4");
  stabiliseHead(actor);
  shortenCuff(actor.root,left);
  const originals = new Map();
  const rolls = distributeRoll(actor,[left,right]);
  const middle = [bone("LeftHandMiddle1"),bone("RightHandMiddle1")];
  function remember(joint) {
    if (!originals.has(joint)) originals.set(joint,joint.quaternion.clone());
  }
  function rotate(joint, q) {
    remember(joint);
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
  // Swing only. Never reset the palm's axial roll or stretch the hand.
  function soften(hand,knuckle,limit) {
    const p=world(hand);
    const forward=world(knuckle).sub(p).normalize();
    const forearm=p.sub(world(hand.parent)).normalize();
    const angle=forward.angleTo(forearm);
    if (angle>limit) turn(hand,forward.cross(forearm).normalize(),angle-limit);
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
  // Hold the shaft at the centre of the palm in the walking clip. The index
  // follows the shaft and the three lower fingers curl around its far side.
  function gripCane({grip,axis,dock,weight}) {
    const forward=new V(.84,-.28+.18*dock,-.49+.83*dock-.24*axis.z).normalize();
    const inward=axisY.clone().cross(forward).normalize();
    const up=forward.clone().cross(inward);
    const q=new Q().setFromRotationMatrix(new Matrix4().makeBasis(up,forward,inward));
    const wrist=grip.clone().sub(new V(.002,.092,.028).applyQuaternion(q));
    reach(right,wrist,new V(-.58,-1,.43),weight);
    rotate(right,rotation(right).slerp(q,weight));
    const pose={
      Middle:[[5,122,34],[5,102,56],[5,76,52]],
      Ring:[[-17,126,33],[-18,101,56],[-18,78,53]],
      Pinky:[[-35,126,31],[-35,109,53],[-35,89,53]],
      Thumb:[[42,60,29],[32,78,54],[20,99,55]]
    };
    const toward=axis.clone().applyQuaternion(q.clone().invert()).negate();
    const centre=new V(.002,.092,.028);
    const radial=world(bone("RightHandIndex1")).sub(wrist).applyQuaternion(q.clone().invert()).sub(centre);
    const along=radial.dot(toward);
    radial.addScaledVector(toward,-along).setLength(.022);
    pose.Index=[.027,.057,.085].map(d=>centre.clone().add(radial)
      .addScaledVector(toward,along+d).multiplyScalar(1000).toArray());
    for (const [finger,points] of Object.entries(pose)) {
      points.forEach((v,i)=>{
        const joint=bone("RightHand"+finger+(1+i));
        const tip=bone("RightHand"+finger+(2+i));
        const target=new V(...v).multiplyScalar(.001).applyQuaternion(q).add(wrist);
        const original=joint.quaternion.clone();
        align(joint,tip,target);
        joint.quaternion.slerp(original,1-weight);
        joint.updateWorldMatrix(false,true);
      });
    }
  }

  // Blend the solved poses, including the fingers. A mixer crossfade alone
  // cannot blend a previous frame's procedural IK with the next clip.
  const tracked=[];
  actor.root.traverse(b=>{
    if (b.isBone && /Spine|Neck|Head|Shoulder|Arm|Hand/.test(b.name) && !b.name.includes("Roll"))
      tracked.push({b,last:b.quaternion.clone(),from:b.quaternion.clone()});
  });
  let elapsed=1,blendTime=.34,hasPose=false;
  function apply(stage, t, movement, lateral, dt=1) {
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
    // Keep the elbow below and behind the phone instead of in front of the
    // waist. Ease off the resting pose at the tap and at the sensor.
    const tap = stage===2 ? hold(t,.015,.33,.68,.98) : 0;
    const scan = stage===5 ? hold(t,.005,.32,.69,.97) : 0;
    const cradle=world(left).add(new V(-.012,.118-.10*scan,-.012*(1-scan)));
    if (movement?.cane) cradle.z-=.035*movement.cane.weight;
    reach(left,cradle,new V(-1,-.82,-.27),1-tap);
    if (stage === 2) {
      const k = tap;
      const q = rotation(left);
      turn(bone("Spine"),axisZ,-.46*k);
      turn(bone("Neck"),axisZ,.18*k);
      q.premultiply(new Q().setFromAxisAngle(axisZ,-.21*k));
      rotate(left,q);
      const pad = new V(.105,.947,-.008);
      const offset = phoneCentre.clone().applyQuaternion(q.clone().multiply(actor.restQInv.leftHand));
      reach(left,pad.sub(offset),new V(-.7,-1,-.38),k);
    }
    soften(left,middle[0],.47+.24*tap);
    gripPhone();
    if (stage===3 || stage===4) {
      // Hold the gesturing hand closer to the chest and clear of the public screen.
      const point = world(right).add(new V(-.075,-.036,lateral));
      reach(right,point,new V(-.35,-1,.52),1);
    }
    if (stage === 3) pinch(hold(t,.68,.81,.91,.99));
    if (stage === 4) pinch(hold(t,.05,.24,.28,.44)+hold(t,.48,.64,.7,.92));
    if (stage === 5) {
      const k = scan;
      // Replace the original double flip on entry and exit with a short-arc
      // rotation through the calibrated thumb pose of this character.
      const start=new Q(.486,.828,-.04,.276).normalize();
      const end=new Q(.998,.06,.002,-.02).normalize();
      const pressed=new Q(-.035,.56,-.632,.534).normalize();
      const palm=(t<.5 ? start : end).slerp(pressed,k);
      rotate(right,palm);
      const q = rotation(left).multiply(actor.restQInv.leftHand);
      const sensor = phoneScreenCentre.clone().addScaledVector(vDown,.0063).applyQuaternion(q).add(world(left));
      const wrist=world(right);
      const touch=sensor.clone().add(wrist).sub(world(thumb));
      const rest=actor.root.position.clone().add(new V(.29,1.255,.08));
      rest.lerp(actor.root.position.clone().add(new V(.06,.896,.25)),smooth(t,.72,.99));
      const pole=new V(.18,-1,.64);
      reach(right,rest.lerp(touch,k),pole,1);
      for(let pass=0;pass<3;pass++) {
        soften(right,middle[1],.49+.22*k);
        reach(right,world(right).add(sensor).sub(world(thumb)),pole,k**4);
      }
    }
    if (stage === 6) {
      const k = hold(t,.08,.35,.57,.77);
      reach(right,new V(.013,.999,.06),new V(-.12,-1,.44),k);
    }
    soften(right,middle[1],.49+.22*scan);
    if (movement?.cane) gripCane(movement.cane);
    elapsed+=dt;
    const k=smooth(elapsed,0,blendTime);
    for (const {b,last,from} of tracked) {
      if (k<1) {
        remember(b);
        b.quaternion.slerp(from,1-k);
      }
      last.copy(b.quaternion);
    }
    hasPose=true;
    actor.root.updateMatrixWorld(true);
    for (const hand of [left,right]) { remember(hand); remember(hand.parent); }
    rolls.forEach(update=>update());
  }
  return {
    apply,
    index, thumb,
    transition(enabled, stage) {
      // A full raise from the hip or return from the cash slot needs longer.
      blendTime=(stage===3 || stage===1) ? .72 : .34;
      elapsed=enabled && hasPose ? 0 : 1;
      if (!elapsed) for (const {last,from} of tracked) from.copy(last);
    },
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
