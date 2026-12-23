"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ASSISTANT } from "@/lib/assistantTypes";
import { BAY_DEPTH, FRAMES, PHARMACIST_POS, toWorld } from "@/lib/layout";
import { useAssistant } from "@/store/useAssistant";
import { useShop } from "@/store/useShop";
import { setCursor } from "./PartInstances";
import {
  coatPoint,
  facePoint,
  makeBadgeTexture,
  makeCoatGeometry,
  makeHairGeometry,
  makeHairTexture,
  makeHeadGeometry,
  makeIrisTexture,
  makeKurtaGeometry,
  makeLapelGeometry,
  makeLipGeometry,
  makeTaperedTube,
  headPoint,
  solveArm,
} from "./meena/shapes";

const SKIN = "#A46B4A";
const LIP = "#7A3B38";
const COAT = "#F6F6F2";
const KURTA = "#1F6E69";
const TROUSERS = "#2F3A4C";

const damp = THREE.MathUtils.damp;
const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;

// Arm lengths: shoulder to elbow, elbow to the middle of the palm.
const L1 = 0.25;
const L2 = 0.238;
const SHOULDER_Y = 1.2;
const SHOULDER_X = 0.165;
const HIP_Y = 0.72; // the torso leans and breathes about the hips

// Face landmarks (head-group space), taken from the sculpted head so features sit on it.
const EYE_R = 0.0118;
const eyeCentre = (s: number) => facePoint(s * 0.43, 0.06).add(new THREE.Vector3(0, 0, -0.0074));
const MOUTH = facePoint(0, -0.56);
const NOSE_TIP = facePoint(0, -0.3).add(new THREE.Vector3(0, -0.001, 0.0095));
const NOSE_ROOT = facePoint(0, 0.1, 0.001);
const BINDI = facePoint(0, 0.3, 0.0004);
const EAR = (s: number) => headPoint(s * 0.995, -0.02, 0.06);

type IdleKind = "none" | "glance" | "look" | "tuck" | "glasses";
type HandRig = { fingers: THREE.Group[]; thumb: THREE.Group[]; wrist: THREE.Group | null };
type Goal = { target: THREE.Vector3; pole: THREE.Vector3; roll: number; curl: number; index: number };

function useMaterials() {
  return useMemo(() => {
    const hairMap = makeHairTexture();
    return {
      skin: new THREE.MeshPhysicalMaterial({
        color: SKIN,
        roughness: 0.56,
        sheen: 0.35,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color("#f2b597"),
      }),
      face: new THREE.MeshPhysicalMaterial({
        color: SKIN,
        roughness: 0.52,
        sheen: 0.35,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color("#f2b597"),
        vertexColors: true,
      }),
      hair: new THREE.MeshPhysicalMaterial({
        map: hairMap,
        roughness: 0.66,
        sheen: 0.22,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color("#7a5a48"),
        side: THREE.DoubleSide,
      }),
      brow: new THREE.MeshStandardMaterial({ color: "#1a110c", roughness: 0.8 }),
      lash: new THREE.MeshStandardMaterial({ color: "#0b0705", roughness: 0.6 }),
      sclera: new THREE.MeshPhysicalMaterial({ color: "#e6dacd", roughness: 0.3, clearcoat: 0.6 }),
      iris: new THREE.MeshStandardMaterial({ map: makeIrisTexture(), roughness: 0.35, alphaTest: 0.5 }),
      cornea: new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        roughness: 0.02,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        clearcoat: 1,
      }),
      lip: new THREE.MeshPhysicalMaterial({ color: LIP, roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
      mouth: new THREE.MeshBasicMaterial({ color: "#2a0f0d" }),
      teeth: new THREE.MeshStandardMaterial({ color: "#efe8dc", roughness: 0.35 }),
      bindi: new THREE.MeshStandardMaterial({ color: "#8e1424", roughness: 0.45 }),
      coat: new THREE.MeshPhysicalMaterial({ color: COAT, roughness: 0.82, sheen: 0.2, sheenColor: new THREE.Color("#ffffff") }),
      kurta: new THREE.MeshPhysicalMaterial({ color: KURTA, roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color("#7fd1c6") }),
      trousers: new THREE.MeshStandardMaterial({ color: TROUSERS, roughness: 0.85 }),
      shoe: new THREE.MeshStandardMaterial({ color: "#3a2418", roughness: 0.5 }),
      gold: new THREE.MeshStandardMaterial({ color: "#d6a945", metalness: 0.85, roughness: 0.28 }),
      jasmine: new THREE.MeshStandardMaterial({ color: "#fbf8ee", roughness: 0.6 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#4e7a3a", roughness: 0.6 }),
      frame: new THREE.MeshStandardMaterial({ color: "#b98a5e", metalness: 0.7, roughness: 0.3 }),
      lens: new THREE.MeshPhysicalMaterial({
        color: "#e7eef2",
        roughness: 0.02,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
      }),
      badge: new THREE.MeshStandardMaterial({ map: makeBadgeTexture(ASSISTANT.name, ASSISTANT.role), roughness: 0.4 }),
      pen: new THREE.MeshStandardMaterial({ color: "#1d4f8f", roughness: 0.35 }),
      steel: new THREE.MeshStandardMaterial({ color: "#9aa3ab", metalness: 0.7, roughness: 0.35 }),
      seat: new THREE.MeshStandardMaterial({ color: "#2F6F66", roughness: 0.5 }),
    };
  }, []);
}
type Mats = ReturnType<typeof useMaterials>;

function useGeometries() {
  return useMemo(() => {
    const brow = (s: 1 | -1) =>
      makeTaperedTube(
        [
          facePoint(s * 0.15, 0.205, 0.0014),
          facePoint(s * 0.3, 0.238, 0.0014),
          facePoint(s * 0.48, 0.243, 0.0014),
          facePoint(s * 0.66, 0.205, 0.0012),
        ],
        0.0021,
        0.0009,
        0.35,
      );
    return {
      head: makeHeadGeometry(),
      hair: makeHairGeometry(),
      coat: makeCoatGeometry(),
      kurta: makeKurtaGeometry(),
      lapelL: makeLapelGeometry(1),
      lapelR: makeLapelGeometry(-1),
      browL: brow(1),
      browR: brow(-1),
      upperLip: makeLipGeometry(0.0165, 0.0031, 0.005, 8),
      lowerLip: makeLipGeometry(0.0145, 0.0042, 0.0058, 6),
      parting: makeTaperedTube(
        [0.48, 0.62, 0.76, 0.86, 0.95].map((uy) => headPoint(0, uy, Math.sqrt(1 - uy * uy), 0.0045)),
        0.0011,
        0.0007,
        0.5,
      ),
    };
  }, []);
}
type Geos = ReturnType<typeof useGeometries>;

/** Hand modelled hanging down local −y, palm towards the body's midline, thumb forward. */
function Hand({ side, mats, rig }: { side: 1 | -1; mats: Mats; rig: HandRig }) {
  const FINGERS = [
    { z: 0.0152, len: 1.0, r: 0.0058 },
    { z: 0.0051, len: 1.1, r: 0.006 },
    { z: -0.0052, len: 1.02, r: 0.0057 },
    { z: -0.0148, len: 0.82, r: 0.0051 },
  ];
  return (
    <group position={[0, -0.196, 0]} ref={(g) => void (rig.wrist = g)}>
      <mesh position={[0, -0.034, 0]} scale={[0.5, 1, 1.08]} material={mats.skin}>
        <capsuleGeometry args={[0.02, 0.026, 6, 14]} />
      </mesh>
      {FINGERS.map((f, i) => (
        <group key={i} position={[0, -0.062, f.z]} ref={(g) => void (g && (rig.fingers[i * 2] = g))}>
          <mesh position={[0, -0.011 * f.len, 0]} material={mats.skin}>
            <capsuleGeometry args={[f.r, 0.013 * f.len, 4, 10]} />
          </mesh>
          <group position={[0, -0.024 * f.len, 0]} ref={(g) => void (g && (rig.fingers[i * 2 + 1] = g))}>
            <mesh position={[0, -0.0095 * f.len, 0]} material={mats.skin}>
              <capsuleGeometry args={[f.r * 0.9, 0.012 * f.len, 4, 10]} />
            </mesh>
          </group>
        </group>
      ))}
      <group position={[-side * 0.006, -0.018, 0.017]} rotation={[0.55, 0, 0]} ref={(g) => void (g && (rig.thumb[0] = g))}>
        <mesh position={[0, -0.012, 0]} material={mats.skin}>
          <capsuleGeometry args={[0.0068, 0.014, 4, 10]} />
        </mesh>
        <group position={[0, -0.025, 0]} ref={(g) => void (g && (rig.thumb[1] = g))}>
          <mesh position={[0, -0.008, 0]} material={mats.skin}>
            <capsuleGeometry args={[0.006, 0.01, 4, 10]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Arm({
  side,
  mats,
  rig,
  shoulderRef,
  elbowRef,
  bangles,
}: {
  side: 1 | -1;
  mats: Mats;
  rig: HandRig;
  shoulderRef: (g: THREE.Group | null) => void;
  elbowRef: (g: THREE.Group | null) => void;
  bangles?: boolean;
}) {
  return (
    <group position={[side * SHOULDER_X, SHOULDER_Y, -0.004]} ref={shoulderRef}>
      <mesh material={mats.coat} position={[-0.004 * side, -0.006, 0]} scale={[0.95, 0.82, 0.9]}>
        <sphereGeometry args={[0.047, 20, 14]} />
      </mesh>
      <mesh position={[0, -0.125, 0]} material={mats.coat}>
        <cylinderGeometry args={[0.046, 0.04, 0.24, 18]} />
      </mesh>
      <group position={[0, -L1, 0]} ref={elbowRef}>
        <mesh material={mats.coat}>
          <sphereGeometry args={[0.04, 16, 12]} />
        </mesh>
        <mesh position={[0, -0.085, 0]} material={mats.coat}>
          <cylinderGeometry args={[0.039, 0.034, 0.17, 18]} />
        </mesh>
        <mesh position={[0, -0.168, 0]} rotation-x={Math.PI / 2} material={mats.coat}>
          <torusGeometry args={[0.033, 0.0045, 8, 22]} />
        </mesh>
        <mesh position={[0, -0.183, 0]} material={mats.skin}>
          <cylinderGeometry args={[0.0215, 0.0205, 0.03, 14]} />
        </mesh>
        {bangles &&
          [-0.178, -0.186].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2} material={mats.gold}>
              <torusGeometry args={[0.0245, 0.0017, 6, 24]} />
            </mesh>
          ))}
        <Hand side={side} mats={mats} rig={rig} />
      </group>
    </group>
  );
}

function Eye({ s, mats, eyeRef, upperRef, lowerRef }: {
  s: 1 | -1;
  mats: Mats;
  eyeRef: (g: THREE.Group | null) => void;
  upperRef: (g: THREE.Group | null) => void;
  lowerRef: (g: THREE.Group | null) => void;
}) {
  const c = useMemo(() => eyeCentre(s), [s]);
  return (
    <group position={c}>
      <group ref={eyeRef}>
        <mesh material={mats.sclera}>
          <sphereGeometry args={[EYE_R, 24, 18]} />
        </mesh>
        <mesh position={[0, 0, EYE_R * 1.003]} material={mats.iris}>
          <circleGeometry args={[0.0056, 32]} />
        </mesh>
        <mesh material={mats.cornea}>
          <sphereGeometry args={[EYE_R * 1.03, 24, 18]} />
        </mesh>
      </group>
      {/* Upper lid with its lash line, lower lid */}
      <group ref={upperRef}>
        <mesh material={mats.skin}>
          <sphereGeometry args={[EYE_R * 1.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} material={mats.lash} scale={[1, 1, 0.6]}>
          <torusGeometry args={[EYE_R * 1.075, 0.00085, 5, 28, Math.PI]} />
        </mesh>
      </group>
      <group ref={lowerRef}>
        <mesh material={mats.skin}>
          <sphereGeometry args={[EYE_R * 1.06, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} material={mats.lash} scale={[1, 1, 0.4]}>
          <torusGeometry args={[EYE_R * 1.065, 0.0004, 4, 28, Math.PI]} />
        </mesh>
      </group>
    </group>
  );
}

function Glasses({ mats }: { mats: Mats }) {
  const parts = useMemo(() => {
    const rims = ([1, -1] as const).map((s) => eyeCentre(s).add(new THREE.Vector3(0, 0.0005, 0.0245)));
    const temples = ([1, -1] as const).map((s, i) => {
      const a = rims[i].clone().add(new THREE.Vector3(s * 0.0155, 0.002, -0.002));
      const b = EAR(s).add(new THREE.Vector3(s * 0.0045, 0.012, 0.0));
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      return { mid, q, len: dir.length() };
    });
    return { rims, temples };
  }, []);
  return (
    <group>
      {parts.rims.map((p, i) => (
        <group key={i} position={p} scale={[1.1, 0.78, 1]}>
          <mesh material={mats.frame}>
            <torusGeometry args={[0.0132, 0.0006, 6, 40]} />
          </mesh>
          <mesh material={mats.lens}>
            <circleGeometry args={[0.0132, 32]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, parts.rims[0].y + 0.002, parts.rims[0].z - 0.001]} material={mats.frame}>
        <torusGeometry args={[0.0062, 0.0006, 6, 16, Math.PI]} />
      </mesh>
      {parts.temples.map((t, i) => (
        <mesh key={i} position={t.mid} quaternion={t.q} material={mats.frame}>
          <cylinderGeometry args={[0.0006, 0.0006, t.len, 6]} />
        </mesh>
      ))}
    </group>
  );
}

function Head({
  mats,
  geos,
  refs,
}: {
  mats: Mats;
  geos: Geos;
  refs: {
    eyes: THREE.Group[];
    upper: THREE.Group[];
    lower: THREE.Group[];
    brows: THREE.Group[];
    lowerLip: React.RefObject<THREE.Mesh | null>;
    upperLip: React.RefObject<THREE.Mesh | null>;
    mouth: React.RefObject<THREE.Mesh | null>;
    teeth: React.RefObject<THREE.Mesh | null>;
  };
}) {
  const bun = useMemo(() => headPoint(0, -0.28, -0.96, 0.024), []);
  const flowers = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 17; i++) {
      const a = -1.5 + (3 * i) / 16;
      out.push([Math.sin(a) * 0.04, Math.cos(a) * 0.034 + 0.004, -0.012 + Math.cos(a) * -0.006]);
    }
    // a short string hanging over her right shoulder
    for (let i = 1; i <= 5; i++) out.push([-0.041 - i * 0.002, -0.004 - i * 0.0085, -0.006 + i * 0.002]);
    return out;
  }, []);
  const nose = useMemo(() => {
    const mid = NOSE_ROOT.clone().lerp(NOSE_TIP, 0.5);
    const dir = NOSE_TIP.clone().sub(NOSE_ROOT);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    return { mid, q, len: dir.length() };
  }, []);

  return (
    <group>
      <mesh geometry={geos.head} material={mats.face} />
      <mesh geometry={geos.hair} material={mats.hair} />
      <mesh geometry={geos.parting} material={mats.skin} />
      {/* Low bun with a string of jasmine */}
      <group position={bun}>
        <mesh scale={[1.2, 0.95, 0.85]} material={mats.hair}>
          <sphereGeometry args={[0.034, 28, 20]} />
        </mesh>
        {flowers.map((p, i) => (
          <mesh key={i} position={p} material={mats.jasmine}>
            <sphereGeometry args={[0.0046, 8, 6]} />
          </mesh>
        ))}
      </group>

      {([1, -1] as const).map((s, i) => (
        <group key={s}>
          <Eye
            s={s}
            mats={mats}
            eyeRef={(g) => void (g && (refs.eyes[i] = g))}
            upperRef={(g) => void (g && (refs.upper[i] = g))}
            lowerRef={(g) => void (g && (refs.lower[i] = g))}
          />
          <group ref={(g) => void (g && (refs.brows[i] = g))}>
            <mesh geometry={s === 1 ? geos.browL : geos.browR} material={mats.brow} />
          </group>
          {/* Ear with a jhumka */}
          <group position={EAR(s)} rotation={[0, s * 0.25, 0]}>
            <mesh scale={[0.45, 1, 0.68]} material={mats.skin}>
              <sphereGeometry args={[0.017, 16, 12]} />
            </mesh>
            <group position={[s * 0.002, -0.017, 0.004]}>
              <mesh material={mats.gold}>
                <sphereGeometry args={[0.0026, 8, 6]} />
              </mesh>
              <mesh position={[0, -0.0115, 0]} material={mats.gold}>
                <sphereGeometry args={[0.0058, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
              <mesh position={[0, -0.0118, 0]} rotation-x={Math.PI / 2} material={mats.gold}>
                <torusGeometry args={[0.0058, 0.0008, 5, 16]} />
              </mesh>
            </group>
          </group>
        </group>
      ))}

      {/* Nose: bridge, tip and the wings either side */}
      <mesh position={nose.mid} quaternion={nose.q} scale={[1, 1, 0.8]} material={mats.skin}>
        <cylinderGeometry args={[0.0028, 0.0056, nose.len, 14]} />
      </mesh>
      <mesh position={NOSE_ROOT} material={mats.skin}>
        <sphereGeometry args={[0.0029, 10, 8]} />
      </mesh>
      <mesh position={NOSE_TIP} scale={[1.12, 0.86, 0.9]} material={mats.skin}>
        <sphereGeometry args={[0.0062, 16, 12]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * 0.0082, NOSE_TIP.y - 0.0028, NOSE_TIP.z - 0.0085]} scale={[1, 0.8, 1.1]} material={mats.skin}>
          <sphereGeometry args={[0.0046, 12, 10]} />
        </mesh>
      ))}
      <mesh position={BINDI} rotation-x={-0.35} material={mats.bindi}>
        <circleGeometry args={[0.0026, 16]} />
      </mesh>

      {/* Mouth */}
      <mesh ref={refs.mouth} position={[0, MOUTH.y - 0.0005, MOUTH.z + 0.0006]} scale={[0.0115, 0.002, 1]} material={mats.mouth}>
        <circleGeometry args={[1, 24]} />
      </mesh>
      <mesh ref={refs.teeth} position={[0, MOUTH.y + 0.0012, MOUTH.z + 0.0012]} material={mats.teeth}>
        <planeGeometry args={[0.016, 0.0032]} />
      </mesh>
      <mesh ref={refs.upperLip} geometry={geos.upperLip} position={[0, MOUTH.y + 0.0036, MOUTH.z + 0.0012]} material={mats.lip} />
      <mesh ref={refs.lowerLip} geometry={geos.lowerLip} position={[0, MOUTH.y - 0.0042, MOUTH.z + 0.0004]} material={mats.lip} />

      <Glasses mats={mats} />
    </group>
  );
}

export function Pharmacist() {
  const mats = useMaterials();
  const geos = useGeometries();

  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Group>(null);
  const face = useRef({
    eyes: [] as THREE.Group[],
    upper: [] as THREE.Group[],
    lower: [] as THREE.Group[],
    brows: [] as THREE.Group[],
  });
  const lowerLip = useRef<THREE.Mesh>(null);
  const upperLip = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const teeth = useRef<THREE.Mesh>(null);
  const arms = useRef<THREE.Group[]>([]);
  const hands = useRef<HandRig[]>([
    { fingers: [], thumb: [], wrist: null },
    { fingers: [], thumb: [], wrist: null },
  ]);

  const st = useRef({
    init: false,
    yaw: 0,
    pitch: 0,
    tilt: 0,
    lean: 0,
    eyeYaw: 0,
    eyePitch: 0,
    sacc: { x: 0, y: 0, next: 0 },
    blink: { next: 1.5, start: -10, again: false },
    open: 0,
    smile: 0.6,
    brow: 0,
    knit: 0,
    idle: { kind: "none" as IdleKind, start: 0, dur: 0, next: 5, side: 1 },
    q: [new THREE.Quaternion(), new THREE.Quaternion()],
    bend: [0, 0],
    roll: [0, 0],
    curl: [0.5, 0.5],
    index: [0.5, 0.5],
  });

  const tmp = useMemo(
    () => ({
      look: new THREE.Vector3(),
      v: new THREE.Vector3(),
      w: new THREE.Vector3(),
      S: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      headWorld: new THREE.Vector3(PHARMACIST_POS[0], 1.43, PHARMACIST_POS[2]),
      eyeL: eyeCentre(1),
    }),
    [],
  );

  useFrame(({ camera, clock }, delta) => {
    if (!root.current || !inner.current || !head.current) return;
    const t = clock.elapsedTime;
    const now = performance.now();
    const a = useAssistant.getState();
    const shop = useShop.getState();
    const c = st.current;
    const dt = Math.min(delta, 0.1);

    // ---- What's going on -----------------------------------------------------------------
    const fetching = shop.tour?.then === "counter" ? shop.tour.ids[shop.tour.index] : null;
    const rack = fetching ? null : a.pointAt;
    const pointing = a.gesture === "point" && (now - a.gestureAt < 2600 || !!fetching);
    const frame = pointing ? FRAMES[shop.focusBay ?? rack ?? ""] : undefined;
    const waving = a.gesture === "wave" && now - a.gestureAt < 2400;
    const thinking = a.status === "thinking";
    const listening = a.status === "listening";
    const talking = a.speaking;
    const nodding = a.gesture === "nod" && now - a.gestureAt < 900;

    // Idle moments: glance down at the counter, look round the shop, tuck her hair, push up her glasses.
    const idle = c.idle;
    const busy = thinking || listening || talking || waving || !!frame || !!fetching;
    if (busy) {
      if (idle.kind !== "none") idle.dur = Math.min(idle.dur, t - idle.start + 0.4);
      idle.next = Math.max(idle.next, t + 4 + Math.random() * 3);
    }
    if (idle.kind !== "none" && t > idle.start + idle.dur) idle.kind = "none";
    if (!busy && idle.kind === "none" && t > idle.next) {
      const kinds: IdleKind[] = ["glance", "look", "glance", "tuck", "glasses", "look"];
      idle.kind = kinds[Math.floor(Math.random() * kinds.length)];
      idle.start = t;
      idle.dur = idle.kind === "look" ? 1.8 : idle.kind === "glance" ? 2.2 : 1.7;
      idle.side = Math.random() < 0.5 ? 1 : -1;
      idle.next = t + idle.dur + 6 + Math.random() * 6;
    }
    const env = idle.kind === "none" ? 0 : smooth(Math.min(t - idle.start, idle.start + idle.dur - t), 0, 0.45);

    // ---- Where she looks -----------------------------------------------------------------
    const look = tmp.look.copy(camera.position);
    if (frame) look.set(...toWorld(frame, 0, 1.3, BAY_DEPTH));
    else if (idle.kind === "glance") look.lerp(root.current.localToWorld(tmp.v.set(0.06, 0.99, 0.32)), env);
    else if (idle.kind === "look") look.lerp(root.current.localToWorld(tmp.v.set(idle.side * 1.3, 1.45, 0.9)), env);

    const d = tmp.v.copy(look).sub(tmp.headWorld);
    const handNearFace = idle.kind === "tuck" || idle.kind === "glasses" ? env : 0;
    const yawT = clamp(Math.atan2(d.x, d.z), -1.0, 1.0) * (1 - 0.6 * handNearFace);
    const pitchT = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.35, 0.45) * (1 - 0.5 * handNearFace);
    const nod = nodding ? Math.sin(((now - a.gestureAt) / 900) * Math.PI * 2) * 0.12 : 0;
    const speechBob = talking ? Math.sin(t * 4.3) * 0.025 + Math.sin(t * 2.1) * 0.015 : 0;
    const listenNod = listening ? Math.max(0, Math.sin(t * 1.4)) ** 6 * 0.08 : 0;

    c.yaw = damp(c.yaw, yawT, 4.5, dt);
    c.pitch = damp(c.pitch, pitchT + nod + speechBob + listenNod, 6, dt);
    c.tilt = damp(
      c.tilt,
      thinking ? 0.14 : listening ? -0.1 : idle.kind === "tuck" ? idle.side * 0.0 - 0.12 * env : Math.sin(t * 0.43) * 0.035,
      3.5,
      dt,
    );
    c.lean = damp(c.lean, listening ? 0.08 : thinking ? -0.03 : idle.kind === "glance" ? 0.05 * env : 0.015, 3, dt);

    head.current.rotation.set(c.pitch * 0.75, c.yaw * 0.72, c.tilt);
    if (neck.current) neck.current.rotation.set(c.pitch * 0.25, c.yaw * 0.15, 0);
    if (torso.current) {
      const breath = Math.sin(t * 1.55);
      torso.current.rotation.set(c.lean + breath * 0.006, c.yaw * 0.13, Math.sin(t * 0.31) * 0.01);
      torso.current.scale.set(1 + breath * 0.004, 1, 1 + breath * 0.008);
    }

    // ---- Eyes: they lead the head, with small saccades -----------------------------------
    if (t > c.sacc.next) {
      const far = Math.random() < 0.2;
      c.sacc.x = (Math.random() - 0.5) * (far ? 0.18 : 0.07);
      c.sacc.y = (Math.random() - 0.5) * (far ? 0.1 : 0.04);
      c.sacc.next = t + 0.5 + Math.random() * 2.2;
    }
    head.current.updateWorldMatrix(true, false);
    const eyeT = head.current.worldToLocal(tmp.w.copy(look)).sub(tmp.eyeL);
    const eyeYawT = clamp(Math.atan2(eyeT.x, eyeT.z) + c.sacc.x, -0.42, 0.42);
    const eyePitchT = clamp(-Math.atan2(eyeT.y, Math.hypot(eyeT.x, eyeT.z)) + c.sacc.y, -0.3, 0.38);
    c.eyeYaw = damp(c.eyeYaw, eyeYawT, 28, dt);
    c.eyePitch = damp(c.eyePitch, eyePitchT, 28, dt);
    face.current.eyes.forEach((e) => e.rotation.set(c.eyePitch, c.eyeYaw, 0, "YXZ"));

    // Blink every few seconds, sometimes twice; also on a big head turn.
    const b = c.blink;
    if (t > b.next || Math.abs(yawT - c.yaw) > 0.6) {
      if (t - b.start > 0.3) {
        b.start = t;
        b.again = Math.random() < 0.18;
        b.next = t + (b.again ? 0.32 : 2.2 + Math.random() * 3.6);
      }
    }
    const bt = (t - b.start) / 0.17;
    const closed = bt < 0 || bt > 1 ? 0 : bt < 0.4 ? bt / 0.4 : 1 - (bt - 0.4) / 0.6;

    // ---- Expression ----------------------------------------------------------------------
    c.smile = damp(
      c.smile,
      waving ? 1 : thinking ? 0.15 : listening ? 0.7 : talking ? 0.45 + 0.2 * Math.sin(t * 0.9) : 0.62,
      4,
      dt,
    );
    c.brow = damp(
      c.brow,
      waving ? 1 : listening ? 0.55 : talking ? Math.max(0, Math.sin(t * 1.7)) ** 3 * 0.6 : idle.kind === "look" ? 0.3 * env : 0.05,
      6,
      dt,
    );
    c.knit = damp(c.knit, thinking ? 1 : 0, 5, dt);

    const lidOpen = -0.33 - 0.12 * c.brow + 0.1 * c.knit + (idle.kind === "glance" ? 0.25 * env : 0);
    face.current.upper.forEach((u) => (u.rotation.x = THREE.MathUtils.lerp(lidOpen + c.eyePitch * 0.6, 0.48, closed)));
    face.current.lower.forEach((l) => (l.rotation.x = 0.5 - 0.14 * c.smile + Math.max(0, c.eyePitch) * 0.25 - 0.06 * closed));
    face.current.brows.forEach((g, i) => {
      const s = i === 0 ? 1 : -1;
      g.position.y = 0.0028 * c.brow - 0.0012 * c.knit;
      g.position.x = -s * 0.0012 * c.knit;
      g.rotation.z = s * (0.06 * c.knit - 0.02 * c.brow);
    });

    // Mouth: syllable-like opening while she talks.
    const syll = talking
      ? clamp(0.5 + 0.5 * Math.sin(t * 12.3) * Math.sin(t * 3.7 + 1.1) + 0.2 * Math.sin(t * 21.7), 0, 1)
      : 0;
    c.open = damp(c.open, syll, 22, dt);
    if (lowerLip.current) lowerLip.current.position.y = MOUTH.y - 0.0042 - 0.0048 * c.open;
    if (upperLip.current) {
      upperLip.current.position.y = MOUTH.y + 0.0036 + 0.0006 * c.open;
      upperLip.current.scale.x = 1 + 0.05 * c.smile - 0.08 * c.open * (0.5 + 0.5 * Math.sin(t * 5.3));
    }
    if (lowerLip.current) lowerLip.current.scale.x = 1 + 0.06 * c.smile - 0.06 * c.open;
    if (mouth.current) {
      mouth.current.scale.y = 0.0012 + 0.0052 * c.open;
      mouth.current.visible = c.open > 0.03;
    }
    if (teeth.current) teeth.current.visible = c.open > 0.22;

    // ---- Arms (IK) -----------------------------------------------------------------------
    const goals: Goal[] = [
      { target: new THREE.Vector3(0.075, 1.003, 0.335), pole: new THREE.Vector3(1, -0.7, -0.5), roll: 0, curl: 0.55, index: 0.5 },
      { target: new THREE.Vector3(-0.075, 1.003, 0.335), pole: new THREE.Vector3(-1, -0.7, -0.5), roll: 0, curl: 0.55, index: 0.5 },
    ];
    // Fingers idly tapping on the counter.
    goals[0].index = 0.45 + Math.max(0, Math.sin(t * 2.7)) ** 8 * 0.35;

    if (waving) {
      goals[1] = {
        target: new THREE.Vector3(-0.3 + Math.sin(t * 8) * 0.035, 1.5, 0.16),
        pole: new THREE.Vector3(-1, -1, -0.3),
        roll: -1.2,
        curl: 0.08,
        index: 0.05,
      };
    } else if (frame) {
      const target = toWorld(frame, 0, 1.3, BAY_DEPTH);
      const dir = new THREE.Vector3(target[0] - PHARMACIST_POS[0], target[1] - SHOULDER_Y, target[2] - PHARMACIST_POS[2]);
      dir.z = Math.max(dir.z, -0.15);
      dir.normalize();
      const i = dir.x >= 0 ? 0 : 1;
      const s = i === 0 ? 1 : -1;
      goals[i] = {
        target: new THREE.Vector3(s * SHOULDER_X, SHOULDER_Y, 0).addScaledVector(dir, 0.75),
        pole: new THREE.Vector3(0, -1, 0),
        roll: -s * 0.4,
        curl: 1.25,
        index: 0.02,
      };
    } else if (thinking) {
      goals[0] = { target: new THREE.Vector3(0.012, 1.305, 0.112), pole: new THREE.Vector3(0.7, -1, 0.2), roll: 0, curl: 0.95, index: 0.7 };
    }
    if (idle.kind === "tuck" && !busy) {
      goals[1].target.lerp(new THREE.Vector3(-0.088, 1.455, 0.0), env);
      goals[1].pole.lerp(new THREE.Vector3(-1, 0.1, 0.1), env);
      goals[1].curl = THREE.MathUtils.lerp(goals[1].curl, 0.25, env);
    }
    if (idle.kind === "glasses" && !busy) {
      goals[0].target.lerp(new THREE.Vector3(0.005, 1.425, 0.122), env);
      goals[0].pole.lerp(new THREE.Vector3(1, -1, 0.3), env);
      goals[0].curl = THREE.MathUtils.lerp(goals[0].curl, 1.1, env);
      goals[0].index = THREE.MathUtils.lerp(goals[0].index, 0.08, env);
    }

    const k = 1 - Math.exp(-9 * dt);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      const g = goals[i];
      // Targets are given relative to her feet; turn them into the torso's frame.
      root.current.localToWorld(tmp.v.copy(g.target));
      inner.current.worldToLocal(tmp.v);
      tmp.S.set(s * SHOULDER_X, SHOULDER_Y, -0.004);
      const bend = solveArm(tmp.S, tmp.v, g.pole, L1, L2, tmp.q);
      if (!c.init) {
        c.q[i].copy(tmp.q);
        c.bend[i] = bend;
      } else {
        c.q[i].slerp(tmp.q, k);
        c.bend[i] = damp(c.bend[i], bend, 9, dt);
      }
      c.roll[i] = damp(c.roll[i], g.roll, 8, dt);
      c.curl[i] = damp(c.curl[i], g.curl, 10, dt);
      c.index[i] = damp(c.index[i], g.index, 12, dt);
      arms.current[i * 2]?.quaternion.copy(c.q[i]);
      if (arms.current[i * 2 + 1]) arms.current[i * 2 + 1].rotation.set(-c.bend[i], 0, 0);
      const h = hands.current[i];
      if (h.wrist) h.wrist.rotation.set(0, c.roll[i] + s * 0.0, 0);
      h.fingers.forEach((f, j) => {
        const finger = j >> 1;
        const amt = finger === 0 ? c.index[i] : c.curl[i] * (1 + finger * 0.06);
        f.rotation.z = -s * amt * (j % 2 === 0 ? 0.9 : 1.2);
      });
      h.thumb.forEach((th, j) => (th.rotation.z = -s * (0.25 + c.curl[i] * (j === 0 ? 0.35 : 0.6))));
    }
    c.init = true;
  });

  const open = () => {
    const s = useShop.getState();
    if (s.focusBay || s.selectedId) s.goHome();
    s.setPanel("talk");
  };

  const badge = useMemo(() => {
    const p = coatPoint(0.5, 1.115, 0.0025);
    return { p, ry: Math.atan2(p.x, p.z / 0.66) * 0.9 };
  }, []);
  const pocket = useMemo(() => coatPoint(-0.5, 1.1, 0.002), []);
  const neckBase = useMemo(() => coatPoint(0, 1.235, 0.003), []);

  return (
    <group
      ref={root}
      position={PHARMACIST_POS}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        open();
      }}
      onPointerOver={(e) => (e.stopPropagation(), setCursor(true))}
      onPointerOut={() => setCursor(false)}
    >
      {/* Stool */}
      <mesh position={[0, 0.655, 0]} material={mats.seat}>
        <cylinderGeometry args={[0.17, 0.16, 0.05, 28]} />
      </mesh>
      <mesh position={[0, 0.32, 0]} material={mats.steel}>
        <cylinderGeometry args={[0.022, 0.022, 0.62, 12]} />
      </mesh>
      <mesh position={[0, 0.012, 0]} material={mats.steel}>
        <cylinderGeometry args={[0.2, 0.2, 0.024, 24]} />
      </mesh>

      {/* Legs, mostly hidden by the counter */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.075, 0.72, 0.12]} rotation-x={Math.PI / 2} material={mats.trousers}>
            <capsuleGeometry args={[0.068, 0.2, 6, 14]} />
          </mesh>
          <mesh position={[s * 0.075, 0.43, 0.26]} material={mats.trousers}>
            <capsuleGeometry args={[0.05, 0.42, 6, 14]} />
          </mesh>
          <mesh position={[s * 0.075, 0.035, 0.3]} scale={[1, 0.6, 1.9]} material={mats.shoe}>
            <sphereGeometry args={[0.048, 14, 10]} />
          </mesh>
        </group>
      ))}

      <group ref={torso} position-y={HIP_Y}>
        <group ref={inner} position-y={-HIP_Y}>
          {/* White coat open over a teal kurta */}
          <mesh geometry={geos.coat} material={mats.coat} />
          <mesh geometry={geos.kurta} material={mats.kurta} />
          <mesh geometry={geos.lapelL} material={mats.coat} />
          <mesh geometry={geos.lapelR} material={mats.coat} />
          <group position={[0, 1.252, -0.012]} rotation-x={-0.12}>
            <mesh rotation-x={-Math.PI / 2} material={mats.coat}>
              <torusGeometry args={[0.058, 0.009, 8, 28, Math.PI * 1.15]} />
            </mesh>
          </group>
          {[0.97, 1.03].map((y) => (
            <mesh key={y} position={coatPoint(0.05, y, 0.003)} material={mats.steel}>
              <sphereGeometry args={[0.0055, 10, 8]} />
            </mesh>
          ))}
          {/* Name badge and a pen in the pocket */}
          <mesh position={badge.p} rotation-y={badge.ry} material={mats.badge}>
            <planeGeometry args={[0.066, 0.02]} />
          </mesh>
          <group position={pocket} rotation-y={-0.42}>
            <mesh position={[0, -0.012, 0.001]} material={mats.coat}>
              <boxGeometry args={[0.05, 0.004, 0.003]} />
            </mesh>
            <mesh position={[0.012, -0.004, -0.002]} material={mats.pen}>
              <cylinderGeometry args={[0.0035, 0.0035, 0.03, 8]} />
            </mesh>
            <mesh position={[0.012, 0.008, 0.0]} material={mats.steel}>
              <boxGeometry args={[0.0015, 0.014, 0.003]} />
            </mesh>
          </group>
          {/* Gold chain at the collarbone */}
          <mesh position={[0, 1.252, 0.0]} rotation-x={Math.PI / 2 - 0.55} scale={[1, 0.78, 1]} material={mats.gold}>
            <torusGeometry args={[0.05, 0.0011, 5, 40]} />
          </mesh>
          <mesh position={[0, neckBase.y - 0.012, neckBase.z + 0.003]} material={mats.gold}>
            <sphereGeometry args={[0.0035, 8, 6]} />
          </mesh>

          {([1, -1] as const).map((side, i) => (
            <Arm
              key={side}
              side={side}
              mats={mats}
              rig={hands.current[i]}
              bangles={side === -1}
              shoulderRef={(g) => void (g && (arms.current[i * 2] = g))}
              elbowRef={(g) => void (g && (arms.current[i * 2 + 1] = g))}
            />
          ))}

          <group ref={neck} position={[0, 1.235, -0.008]}>
            <mesh position={[0, 0.045, 0]} material={mats.skin}>
              <cylinderGeometry args={[0.033, 0.042, 0.1, 18]} />
            </mesh>
            <group ref={head} position={[0, 0.06, 0.012]}>
              <Head
                mats={mats}
                geos={geos}
                refs={{ ...face.current, lowerLip, upperLip, mouth, teeth }}
              />
            </group>
          </group>
        </group>
      </group>

      <SpeechBubble />
    </group>
  );
}

/** Her last line above her head while you're at the counter and the chat is closed. */
function SpeechBubble() {
  const stage = useShop((s) => s.stage);
  const panel = useShop((s) => s.panel);
  const away = useShop((s) => !!(s.focusBay || s.selectedId || s.tour));
  const line = useAssistant((s) => [...s.lines].reverse().find((l) => l.role === "meena"));
  const thinking = useAssistant((s) => s.status === "thinking");
  if (stage !== "inside" || away || panel || !line) return null;
  const text = line.text.length > 110 ? `${line.text.slice(0, 107)}…` : line.text;
  return (
    <Html position={[0, 1.78, 0]} center zIndexRange={[15, 0]}>
      <button
        onClick={() => useShop.getState().setPanel("talk")}
        className="glass block w-[240px] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-left shadow-sm transition-transform hover:-translate-y-0.5"
      >
        <span className="label block text-muted">
          {ASSISTANT.name} · {ASSISTANT.role}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-ink">{thinking ? "…" : text}</span>
        <span className="label mt-1.5 block text-ok">Tap to talk →</span>
      </button>
    </Html>
  );
}
