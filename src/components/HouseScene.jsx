import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import light from '../data/houseLight.json';
import { TOUR_PATHS, STOPS, JOURNEY_IDS } from '../data/journey';
import { buildTourGraph, shortestRoute, measureRoute, sampleRoute } from '../lib/tourRoutes';

/*
  The live 3D house: three.js, the model, the lightmap and the camera rig.
  It is its own chunk (HouseJourney imports it lazily) and is only fetched
  once the visitor starts to scroll or touch the page. The landing and About
  sit on the hero still, so nothing here is visible before then, and keeping
  it off the first load is what makes the page quick to open on a phone.
*/

/* The house files keep their names from bake to bake and browsers hold them
   for a week, so raise this whenever publish_bake.sh has run */
const V = '?v=2';
const SKY = `/light/sky.webp${V}`;
const SKY_MOBILE = `/light/sky-mobile.webp${V}`;
const DOOR = `/models/home-door.glb${V}`;
const DRACO = '/draco/';
// Where the walk stands before the living room's doors
const ENTRY_AT = JOURNEY_IDS.indexOf('entry');
const ZONES = Object.keys(light.zones);
const graph = buildTourGraph(TOUR_PATHS);
const N = JOURNEY_IDS.length;

/*
  One route per pair of neighbouring sections, precomputed once. Scrolling
  from section i to i+1 walks LEGS[i] in exact proportion to how far you have
  scrolled, so the camera can never fall behind the page.
*/
const LEGS = JOURNEY_IDS.slice(0, -1).map((id, i) => {
  const a = STOPS[id];
  const b = STOPS[JOURNEY_IDS[i + 1]];
  try {
    return measureRoute(shortestRoute(graph, a.position, b.position));
  } catch {
    // Either end is off-graph: a straight run is safe between outdoor stops.
    return measureRoute([a.position, b.position]);
  }
});

const smoothstep = (a, b, x) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { this.props.onError(error); }
  render() { return this.state.failed ? null : this.props.children; }
}

/* ------------------------------------------------------------------ look */
/*
  Film response. The house is lit and approved in Blender under AgX with a
  medium-high contrast look; three ships plain AgX, so the contrast and a
  little colour are put back here. ACES (the old curve) pushed lamps and wood
  towards orange, one of the things that read as a render.
*/
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    vec3 c = max( AgXToneMapping( color ), 0.0 );
    c = pow( c, vec3( 1.32 ) ) * 1.1;
    float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
    return clamp( mix( vec3( l ), c, 1.1 ), 0.0, 1.0 );
  }`
);

/*
  Reflections that belong to the room. Each zone has a panorama taken from
  inside it (blender/premium-home/bake_rooms.py); bending the reflected ray to
  meet the room's walls keeps windows and lamps in place on the floor as you
  walk past. The lightmap already holds all the soft light, so the panorama
  adds only shine, and less of it in corners the light does not reach.
*/
const ENV_PARS = THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return vec3( 0.0 );')
  .replace(
    'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );',
    `#ifdef ROOM_BOX
      vec3 at = cameraPosition - inverseTransformDirection( vViewPosition, viewMatrix ) * length( vViewPosition );
      vec3 far = ( mix( roomMin, roomMax, step( 0.0, reflectVec ) ) - at ) / ( abs( reflectVec ) + 1e-5 ) * sign( reflectVec + 1e-6 );
      float reach = max( 0.0, min( min( far.x, far.y ), far.z ) );
      reflectVec = normalize( at + reflectVec * reach - roomProbe );
    #endif
    vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );`
  );
const LIGHT_MAPS = `${THREE.ShaderChunk.lights_fragment_maps}
  #if defined( USE_LIGHTMAP ) && defined( RE_IndirectSpecular )
    // Weave, grain and pores: a lightmap has no direction, so lean the light
    // a little towards wherever the relief faces (down from the windows)
    vec3 lean = normalize( ( viewMatrix * vec4( 0.35, 0.8, 0.48, 0.0 ) ).xyz );
    irradiance *= clamp( 1.0 + 1.5 * dot( normal - nonPerturbedNormal, lean ), 0.45, 1.5 );
    radiance *= mix( 0.2, 1.0, smoothstep( 0.0, 0.35, dot( lightMapTexel.rgb, vec3( 0.333 ) ) * LIGHT_PEAK ) );
  #endif`;

function roomShader(material, zone) {
  const z = light.zones[zone];
  const boxed = zone !== 'outside';
  material.defines = { ...material.defines, LIGHT_PEAK: light.peak.toFixed(1), ...(boxed ? { ROOM_BOX: '' } : {}) };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.roomMin = { value: new THREE.Vector3(...z.min) };
    shader.uniforms.roomMax = { value: new THREE.Vector3(...z.max) };
    shader.uniforms.roomProbe = { value: new THREE.Vector3(...z.probe) };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 roomMin;\nuniform vec3 roomMax;\nuniform vec3 roomProbe;')
      .replace('#include <envmap_physical_pars_fragment>', ENV_PARS)
      .replace('#include <lights_fragment_maps>', LIGHT_MAPS);
  };
  material.customProgramCacheKey = () => `room-${boxed}`;
}

/* ------------------------------------------------------------------ model */
const lightmapFiles = (mobile) => ZONES.map((z) => `/light/${z}${mobile ? '-mobile' : ''}.webp${V}`);
// The back rooms are only glimpsed through doorways; they borrow the hall's
const PROBES = ZONES.filter((z) => z !== 'rest');
const PROBE_FILES = PROBES.map((z) => `/light/${z}-probe.webp${V}`);

// Decoded off the main thread, so a 4K lightmap never holds up a scroll
const asBitmap = (loader) => loader.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

/*
  Everything a room needs (textures, shaders, geometry) is handed to the
  graphics chip a little per frame while the landing still covers the house.
  Left to three it all happens the moment a room first comes into view,
  which is a visible stutter at the living room doors and on the patio.
*/
async function warmUp({ gl, scene, camera, house, visibleRef, live }) {
  const meshes = [];
  const textures = new Set();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.frustumCulled) meshes.push(o);
    for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'lightMap']) {
      if (o.material[key]) textures.add(o.material[key]);
    }
  });
  await gl.compileAsync(scene, camera);
  for (const texture of textures) {
    await nextFrame();
    if (!live()) return;
    gl.initTexture(texture);
  }
  for (let i = 0; i < meshes.length; i += 6) {
    await nextFrame();
    if (!live()) return;
    // Someone is already in the house (a #living link): just show it
    if (visibleRef.current) break;
    const batch = new Set(meshes.slice(i, i + 6));
    const were = meshes.map((m) => m.visible);
    house.visible = true;
    meshes.forEach((m) => { m.visible = batch.has(m); m.frustumCulled = false; });
    gl.render(scene, camera);
    meshes.forEach((m, n) => { m.visible = were[n]; m.frustumCulled = true; });
    house.visible = false;
  }
}

function House({ mobile, onReady, visibleRef }) {
  const { scene } = useGLTF(light.model + V, DRACO);
  const { scene: foliage } = useGLTF(light.leaves + V, DRACO);
  const bitmaps = useLoader(THREE.ImageBitmapLoader, lightmapFiles(mobile), asBitmap);
  const maps = useMemo(() => bitmaps.map((b) => new THREE.Texture(b)), [bitmaps]);
  const panoramas = useTexture(PROBE_FILES);
  const { gl, scene: root, camera, invalidate } = useThree();
  const maxAniso = gl.capabilities.getMaxAnisotropy();

  const probes = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const targets = {};
    PROBES.forEach((z, i) => {
      panoramas[i].mapping = THREE.EquirectangularReflectionMapping;
      panoramas[i].colorSpace = THREE.SRGBColorSpace;
      targets[z] = pmrem.fromEquirectangular(panoramas[i]);
    });
    pmrem.dispose();
    return targets;
  }, [gl, panoramas]);
  useEffect(() => () => Object.values(probes).forEach((t) => t.dispose()), [probes]);

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    clone.add(foliage.clone(true));
    maps.forEach((map) => {
      map.flipY = false;
      map.colorSpace = THREE.SRGBColorSpace;
      map.channel = 1;
      map.anisotropy = 4;
      map.needsUpdate = true;
    });
    const probeFor = (zone) => (probes[zone] || probes.gallery).texture;
    clone.traverse((o) => {
      if (!o.isMesh) return;
      let node = o;
      while (node && !/^(Room|Leaf|Glass|Water)/.test(node.name)) node = node.parent;
      const [kind, zone] = (node?.name || '').split('_');
      const original = o.material;

      if (kind === 'Leaf') {
        // Leaves carry their baked light per vertex and are drawn unlit
        o.material = new THREE.MeshBasicMaterial({
          name: original.name,
          map: original.map,
          color: original.color.clone().multiplyScalar(light.peak * 1.25),
          vertexColors: true,
          side: THREE.DoubleSide
        });
        return;
      }

      const m = original.clone();
      if (kind === 'Glass') {
        Object.assign(m, { transmission: 0, transparent: true, opacity: 0.14, depthWrite: false, roughness: 0.03, metalness: 0, side: THREE.DoubleSide });
        m.envMap = probeFor('living');
        m.envMapIntensity = light.probePeak;
        roomShader(m, 'living');
      } else if (kind === 'Water') {
        Object.assign(m, { transmission: 0, roughness: 0.04, metalness: 0.2 });
        m.envMap = probeFor('outside');
        m.envMapIntensity = light.probePeak;
      } else {
        m.lightMap = maps[ZONES.indexOf(zone)];
        // Blender bakes a white wall's radiance; three divides by pi
        m.lightMapIntensity = light.peak * Math.PI;
        m.envMap = probeFor(zone);
        m.envMapIntensity = light.probePeak;
        roomShader(m, zone);
      }
      for (const tex of [m.map, m.normalMap, m.roughnessMap]) {
        if (tex) tex.anisotropy = Math.min(8, maxAniso);
      }
      o.material = m;
    });
    return clone;
  }, [scene, foliage, maps, probes, maxAniso]);

  // Hidden until it is ready to draw without a pause; the still stands in
  useLayoutEffect(() => { prepared.visible = false; }, [prepared]);
  useEffect(() => {
    let alive = true;
    warmUp({ gl, scene: root, camera, house: prepared, visibleRef, live: () => alive })
      .catch(() => {})
      .then(() => {
        if (!alive) return;
        prepared.visible = true;
        invalidate();
        onReady(true);
      });
    return () => {
      alive = false;
      prepared.traverse((o) => { if (o.isMesh) o.material.dispose(); });
    };
  }, [prepared, onReady, gl, root, camera, invalidate, visibleRef]);

  return <primitive object={prepared} />;
}

/* ------------------------------------------------------------------- rig */
function Rig({ progressRef, camProgressRef, visibleRef, invalidateRef, reducedMotion }) {
  const { camera, size, invalidate } = useThree();

  // The page asks for frames through this; the canvas renders on demand
  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => { invalidateRef.current = null; };
  }, [invalidate, invalidateRef]);
  const scratch = useMemo(() => ({
    dummy: new THREE.PerspectiveCamera(),
    target: new THREE.Vector3(),
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
    ahead: new THREE.Vector3(),
    turn: new THREE.Quaternion(),
    euler: new THREE.Euler()
  }), []);

  const smoothed = useRef(0);
  const lastFrame = useRef(0);
  const settle = useRef(0);
  // Where the walk is facing, before the visitor's own glance is added
  const facing = useRef(new THREE.Quaternion());
  const glance = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  /* A turn of the head: the view follows the mouse by a few degrees */
  useEffect(() => {
    if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const onMove = (e) => {
      glance.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      glance.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (visibleRef.current) invalidate();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [invalidate, reducedMotion, visibleRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);

    /* ---------------------------------------------- scroll-bound travel */
    // A light damp only smooths wheel jitter; it still tracks scroll one to one.
    // After a spell unseen (under a sheet or the landing render) the canvas
    // drew nothing, so the damped value is stale: jump to the page rather
    // than sweep across the house to catch up
    const now = performance.now();
    const stale = now - lastFrame.current > 250;
    lastFrame.current = now;
    smoothed.current = reducedMotion || stale
      ? progressRef.current
      : THREE.MathUtils.damp(smoothed.current, progressRef.current, 11, dt);
    camProgressRef.current = smoothed.current;
    const p = THREE.MathUtils.clamp(smoothed.current, 0, N - 1);
    const i = Math.min(N - 2, Math.floor(p));
    const raw = p - i;
    // Arrive, rest while the copy is read, then move on. Through the door
    // the walk waits for the leaves to part before it steps forward.
    const t = i === ENTRY_AT ? smoothstep(0.34, 0.96, raw) : smoothstep(0.2, 0.9, raw);

    const leg = LEGS[i];
    const a = STOPS[JOURNEY_IDS[i]];
    const b = STOPS[JOURNEY_IDS[i + 1]];
    const d = leg.total * t;
    camera.position.fromArray(sampleRoute(leg, d).point);

    // Look where you are going while moving, at the room once you arrive
    // A leg that goes nowhere (Services and the hall share the door view)
    // has no "ahead" to look at: keep looking where the stops look
    const still = leg.total < 0.05;
    const atA = still ? 1 - t : 1 - smoothstep(0.0, 0.22, t);
    const atB = still ? t : smoothstep(0.72, 1.0, t);
    const travelling = Math.max(0, 1 - atA - atB);
    scratch.ahead.fromArray(sampleRoute(leg, Math.min(leg.total, d + 3)).point);
    scratch.target
      .set(0, 0, 0)
      .addScaledVector(scratch.a.fromArray(a.target), atA)
      .addScaledVector(scratch.b.fromArray(b.target), atB)
      .addScaledVector(scratch.ahead, travelling);

    scratch.dummy.position.copy(camera.position);
    scratch.dummy.lookAt(scratch.target);
    facing.current.slerp(scratch.dummy.quaternion, reducedMotion || stale ? 1 : 1 - Math.exp(-dt * 6));
    const g = glance.current;
    g.x = THREE.MathUtils.damp(g.x, g.tx, 3.5, dt);
    g.y = THREE.MathUtils.damp(g.y, g.ty, 3.5, dt);
    camera.quaternion.copy(facing.current).multiply(
      scratch.turn.setFromEuler(scratch.euler.set(-g.y * 0.022, -g.x * 0.045, 0))
    );
    // Footsteps: a centimetre of rise per stride, by distance walked so it
    // stops the moment the scroll does, and never felt while standing
    if (!reducedMotion) camera.position.y += Math.sin((d / 0.72) * Math.PI) ** 2 * 0.012 * travelling;

    const narrow = size.width / size.height < 0.85;
    camera.fov = THREE.MathUtils.lerp(a.fov, b.fov, t) + (narrow ? 12 : 0);
    camera.updateProjectionMatrix();

    // Keep drawing only while the camera is still settling onto the scroll
    // position (plus a short tail for the look-at slerp), and only while the
    // house is actually on screen
    if (Math.abs(smoothed.current - progressRef.current) > 1e-4) settle.current = 45;
    if (settle.current > 0) settle.current -= 1;
    const turning = Math.abs(g.tx - g.x) + Math.abs(g.ty - g.y) > 0.002;
    if (visibleRef.current && (settle.current > 0 || turning)) invalidate();
  });

  return null;
}

/* ------------------------------------------------------------------- sky */
/*
  The backdrop is the same sunset the rooms were lit by, drawn on a far
  sphere rather than as scene.background so it goes through the same film
  response as everything indoors.
*/
function Sky({ file }) {
  const texture = useTexture(file);
  const material = useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return new THREE.ShaderMaterial({
      uniforms: { sky: { value: texture }, gain: { value: light.skyPeak } },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform sampler2D sky; uniform float gain; varying vec3 dir;
        void main() {
          vec3 d = normalize( dir );
          vec2 at = vec2( atan( d.z, d.x ) * 0.15915494 + 0.5, asin( clamp( d.y, -1.0, 1.0 ) ) * 0.31830989 + 0.5 );
          gl_FragColor = vec4( texture2D( sky, at ).rgb * gain, 1.0 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
  }, [texture]);
  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[400, 48, 24]} />
    </mesh>
  );
}

/* ----------------------------------------------------------------- world */
/* ---------------------------------------------------------- pocket doors */
/*
  The living room's two walnut leaves (build_door.py). They meet in the
  opening and slide apart into the wall as you scroll from the hall into the
  room, tied to the camera's own progress so door and step stay in time.
*/
/* Reeded glass: fine vertical ribs, drawn once to a small canvas */
function reededTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 8;
  const g = c.getContext('2d');
  const ribs = 40;
  for (let x = 0; x < c.width; x++) {
    const u = (x / c.width) * ribs;
    const shade = 0.72 + 0.28 * Math.pow(Math.abs(Math.cos(Math.PI * u)), 0.6);
    const v = Math.round(255 * shade);
    g.fillStyle = `rgb(${v},${Math.round(v * 0.97)},${Math.round(v * 0.93)})`;
    g.fillRect(x, 0, 1, c.height);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function Door({ camProgressRef }) {
  const { scene } = useGLTF(DOOR, DRACO);
  const { gl } = useThree();
  const door = useMemo(() => {
    const clone = scene.clone(true);
    const leaves = {};
    const glass = new THREE.MeshStandardMaterial({
      color: '#f4ebdf',
      map: reededTexture(),
      transparent: true,
      opacity: 0.5,
      roughness: 0.18,
      metalness: 0,
      envMapIntensity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const bronze = new THREE.MeshStandardMaterial({ color: '#c49d6b', metalness: 1, roughness: 0.3, envMapIntensity: 1.3 });
    clone.traverse((o) => {
      if (o.isMesh) {
        const name = o.material?.name || '';
        if (name.includes('Glass')) o.material = glass;
        else if (name.includes('Pull')) o.material = bronze;
        else {
          // frames, panels and casing carry their light baked in
          const map = o.material.map;
          if (map) {
            map.colorSpace = THREE.SRGBColorSpace;
            map.anisotropy = gl.capabilities.getMaxAnisotropy();
          }
          o.material = new THREE.MeshBasicMaterial({ map });
        }
      }
      if (o.name === 'DoorLeft' || o.name === 'DoorRight') leaves[o.name] = { node: o, x: o.position.x };
    });
    return { clone, leaves };
  }, [scene, gl]);

  useFrame(() => {
    const p = camProgressRef.current;
    const open = smoothstep(ENTRY_AT + 0.04, ENTRY_AT + 0.44, p);
    const travel = 1.42 * open;
    // DoorLeft is on your left from the hall (larger x) and slides that way
    const { DoorLeft: l, DoorRight: r } = door.leaves;
    if (l) l.node.position.x = l.x + travel;
    if (r) r.node.position.x = r.x - travel;
  });

  return <primitive object={door.clone} />;
}

/*
  On a slower machine, trade a little sharpness for a smooth walk: if a run
  of scrolled frames averages under ~45fps, step the resolution down.
*/
function KeepSmooth({ visibleRef, onSlow }) {
  const run = useRef({ n: 0, ms: 0 });
  useFrame((_, delta) => {
    const ms = delta * 1000;
    const r = run.current;
    // Gaps are the canvas resting between scrolls, not slowness
    if (!visibleRef.current || ms > 120) { r.n = 0; r.ms = 0; return; }
    r.n += 1;
    r.ms += ms;
    if (r.n < 40) return;
    if (r.ms / r.n > 22) onSlow();
    r.n = 0;
    r.ms = 0;
  });
  return null;
}

// A room page keeps its still on top until the scene is ready, so the warm-up
// can always take its time there
const UNDER_STILL = { current: false };

const DPR_STEPS = [1.25, 1, 0.8];

function World({ mobile, onReady, onSlow, ...rig }) {
  return (
    <>
      <Sky file={mobile ? SKY_MOBILE : SKY} />
      {/* Only the live door glass and pulls take these; the house is baked */}
      <hemisphereLight args={['#ffe3c4', '#6b5a48', 1.1]} />
      <House mobile={mobile} onReady={onReady} visibleRef={rig.view ? UNDER_STILL : rig.visibleRef} />
      <Door camProgressRef={rig.camProgressRef} />
      {rig.view ? <RoomRig {...rig} /> : <Rig {...rig} />}
      <KeepSmooth visibleRef={rig.visibleRef} onSlow={onSlow} />
    </>
  );
}

/* ------------------------------------------------------------- one room */
/*
  The room pages (RoomPage): the camera stands in one room and turns its head
  to whatever the dial is pointing at, leaning in a little as it does.
*/
function RoomRig({ view, focusRef, onProject, visibleRef, invalidateRef, reducedMotion }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => { invalidateRef.current = null; };
  }, [invalidate, invalidateRef]);

  const s = useMemo(() => ({
    home: new THREE.Vector3(...view.position),
    look: new THREE.Vector3(...view.target),
    target: new THREE.Vector3(...view.target),
    lean: 0,
    glance: { x: 0, y: 0, tx: 0, ty: 0 },
    turn: new THREE.Quaternion(),
    euler: new THREE.Euler(),
    v: new THREE.Vector3()
  }), [view]);

  useEffect(() => {
    if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const onMove = (e) => {
      s.glance.tx = (e.clientX / window.innerWidth) * 2 - 1;
      s.glance.ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (visibleRef.current) invalidate();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [s, invalidate, reducedMotion, visibleRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const focus = focusRef.current;
    const to = s.v.fromArray(focus || view.target);
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    s.target.lerp(to, ease);
    s.lean += ((focus ? 0.14 : 0) - s.lean) * ease;
    const left = s.target.distanceTo(to) + Math.abs((focus ? 0.14 : 0) - s.lean);
    const g = s.glance;
    g.x = THREE.MathUtils.damp(g.x, g.tx, 3.5, dt);
    g.y = THREE.MathUtils.damp(g.y, g.ty, 3.5, dt);

    camera.position.copy(s.home).lerp(s.target, s.lean);
    camera.position.y = s.home.y;
    camera.lookAt(s.target);
    camera.quaternion.multiply(s.turn.setFromEuler(s.euler.set(-g.y * 0.02, -g.x * 0.04, 0)));
    const tall = size.width / size.height < 0.85;
    camera.fov = view.fov + (tall ? 14 : 0);
    // Slide the picture into the clear space: right of the words on a wide
    // screen, below them on a phone
    const { width: w, height: h } = size;
    if (tall) camera.setViewOffset(w, h, 0, -h * 0.09, w, h);
    else camera.setViewOffset(w, h, -w * 0.4 * s.lean, 0, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    if (focus) {
      s.v.fromArray(focus).project(camera);
      onProject((s.v.x * 0.5 + 0.5) * size.width, (-s.v.y * 0.5 + 0.5) * size.height);
    }
    const turning = Math.abs(g.tx - g.x) + Math.abs(g.ty - g.y) > 0.002;
    if (visibleRef.current && (left > 0.001 || turning)) invalidate();
  });
  return null;
}

// Past the entry, so the living room's doors stand open
const DOORS_OPEN = { current: ENTRY_AT + 1 };

export function RoomScene({ view, mobile, onReady, onError, ...rig }) {
  return (
    <HouseScene mobile={mobile} onReady={onReady} onError={onError} view={view} camProgressRef={DOORS_OPEN} {...rig} />
  );
}

export default function HouseScene({ mobile, onReady, onError, ...rig }) {
  const [step, setStep] = useState(0);
  const onSlow = useCallback(() => setStep((s) => Math.min(s + 1, DPR_STEPS.length - 1)), []);
  return (
    <SceneBoundary onError={onError}>
      <Canvas
        // The walk is fill-rate bound: 1.25x keeps retina scrolling at 60fps
        // (2x held it near 30), and the scrims hide the difference
        dpr={Math.min(window.devicePixelRatio || 1, DPR_STEPS[step])}
        frameloop="demand"
        camera={{ position: STOPS.landing.position, fov: STOPS.landing.fov, near: 0.1, far: 450 }}
        // No logarithmic depth buffer: it stops the GPU skipping hidden surfaces
        // and made every frame three to four times slower
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.CustomToneMapping;
          gl.toneMappingExposure = light.exposure;
        }}
      >
        <Suspense fallback={null}>
          <World mobile={mobile} onReady={onReady} onSlow={onSlow} {...rig} />
        </Suspense>
      </Canvas>
    </SceneBoundary>
  );
}

useGLTF.preload(light.model + V, DRACO);
useGLTF.preload(light.leaves + V, DRACO);
useGLTF.preload(DOOR, DRACO);
