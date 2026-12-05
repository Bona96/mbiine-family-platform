"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Html,
  OrbitControls,
  Sparkles,
  Float,
  Environment,
} from "@react-three/drei";
import {
  buildLivingTreeGraph,
  PositionedBranch,
  PositionedNode,
  TreeMemberInput,
  TreeUnionInput,
} from "@/lib/tree-3d-layout";
import { ShieldCheck, UserPlus, Trees } from "lucide-react";

interface MbiineTreeSceneProps {
  members: TreeMemberInput[];
  unions: TreeUnionInput[];
  newlyAddedIds?: string[];
  onSelectMember: (member: TreeMemberInput) => void;
  onQuickAddRelative: (member: TreeMemberInput) => void;
}

/** Procedural bark texture so branches look like real timber without external assets */
function useBarkTexture() {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#3b281c";
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const w = 1 + Math.random() * 3;
      const h = 14 + Math.random() * 44;
      ctx.fillStyle =
        Math.random() > 0.45 ? "rgba(24, 15, 10, 0.45)" : "rgba(92, 66, 48, 0.28)";
      ctx.fillRect(x, y, w, h);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 6);
    return tex;
  }, []);
}

/** Tapered 3D wooden branch that grows organically when newly added */
function OrganicBranch({
  branch,
  barkTexture,
  goldColor,
}: {
  branch: PositionedBranch;
  barkTexture: THREE.CanvasTexture | null;
  goldColor: string;
}) {
  const [growth, setGrowth] = useState(branch.isNew ? 0.08 : 1);
  const isSpouse = branch.kind === "SPOUSE_LINK";

  useFrame((_, delta) => {
    if (growth < 1) {
      setGrowth((g) => Math.min(1, g + delta * 1.15));
    }
  });

  const geometry = useMemo(() => {
    const rawVectors = branch.points.map((p) => new THREE.Vector3(...p));
    // Add a subtle organic mid-point bow so limbs curve naturally like real wood
    if (rawVectors.length >= 2) {
      const start = rawVectors[0];
      const end = rawVectors[rawVectors.length - 1];
      const mid = start.clone().lerp(end, 0.5);
      const hash =
        branch.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 7;
      mid.x += (hash - 3) * 0.08;
      mid.z += ((hash % 3) - 1) * 0.1;
      rawVectors.splice(1, 0, mid);
    }

    const curve = new THREE.CatmullRomCurve3(rawVectors);
    const tubularSegments = 28;
    const radialSegments = 10;
    const baseRadius = isSpouse ? 0.045 : 0.095;
    const tipRadius = isSpouse ? 0.028 : 0.036;

    const geom = new THREE.TubeGeometry(
      curve,
      tubularSegments,
      baseRadius,
      radialSegments,
      false
    );

    // Taper radius along the branch length so limbs narrow toward the tips
    const pos = geom.attributes.position;
    const ringSize = radialSegments + 1;
    const center = new THREE.Vector3();
    const vertex = new THREE.Vector3();

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      curve.getPointAt(t, center);
      const taper = THREE.MathUtils.lerp(1, tipRadius / baseRadius, t);

      for (let j = 0; j < ringSize; j++) {
        const idx = i * ringSize + j;
        vertex.fromBufferAttribute(pos, idx);
        vertex.sub(center).multiplyScalar(taper).add(center);
        pos.setXYZ(idx, vertex.x, vertex.y, vertex.z);
      }
    }

    geom.computeVertexNormals();
    return geom;
  }, [branch.id, branch.points, isSpouse]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <mesh geometry={geometry} scale={[1, growth, 1]} castShadow receiveShadow>
      {isSpouse ? (
        <meshStandardMaterial
          color={goldColor}
          emissive={goldColor}
          emissiveIntensity={0.28}
          roughness={0.45}
          metalness={0.25}
        />
      ) : (
        <meshStandardMaterial
          color="#5c3d28"
          map={barkTexture ?? undefined}
          bumpMap={barkTexture ?? undefined}
          bumpScale={0.03}
          roughness={0.88}
          metalness={0.04}
        />
      )}
    </mesh>
  );
}

/** Cluster of natural leaves & blossoms around each family member node */
function FoliageCluster({
  count,
  radius,
  leafColor,
  blossomColor,
  isPartnerOrRoot,
  seedOffset,
}: {
  count: number;
  radius: number;
  leafColor: string;
  blossomColor: string;
  isPartnerOrRoot: boolean;
  seedOffset: number;
}) {
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const leafData = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + seedOffset;
      const elevation = ((i * 37) % 10) / 10 - 0.35;
      const dist = radius * (0.65 + ((i * 19) % 10) / 16);
      return {
        pos: new THREE.Vector3(
          Math.cos(angle) * dist,
          elevation * radius * 0.85,
          Math.sin(angle) * dist
        ),
        rot: new THREE.Euler(
          Math.sin(i + seedOffset) * 0.8,
          angle,
          Math.cos(i) * 0.6
        ),
        scale: 0.7 + ((i * 13) % 10) / 18,
      };
    });
  }, [count, radius, seedOffset]);

  useFrame(({ clock }) => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;

    leafData.forEach((leaf, i) => {
      dummy.position.copy(leaf.pos);
      dummy.rotation.set(
        leaf.rot.x + Math.sin(t * 1.8 + i + seedOffset) * 0.08,
        leaf.rot.y + Math.cos(t * 1.3 + i) * 0.06,
        leaf.rot.z
      );
      dummy.scale.setScalar(leaf.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={instancedRef} args={[undefined, undefined, count]}>
      <coneGeometry args={[0.11, 0.28, 5]} />
      <meshStandardMaterial
        color={isPartnerOrRoot ? blossomColor : leafColor}
        emissive={isPartnerOrRoot ? blossomColor : "#064e3b"}
        emissiveIntensity={isPartnerOrRoot ? 0.22 : 0.14}
        roughness={0.55}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
}

function LivingMemberNode({
  node,
  cyanColor,
  goldColor,
  isSelected,
  onSelect,
}: {
  node: PositionedNode;
  cyanColor: string;
  goldColor: string;
  isSelected: boolean;
  onSelect: (m: TreeMemberInput) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const scaleRef = useRef(node.isNewlyAdded ? 0.01 : 1);

  const isRoot = node.roleInUnion === "ROOT";
  const isPartner = node.roleInUnion === "PARTNER";

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    scaleRef.current = THREE.MathUtils.lerp(
      scaleRef.current,
      isSelected ? 1.22 : 1,
      delta * 5
    );

    // Gentle breeze sway proportional to height in the canopy
    const heightFactor = Math.max(0.15, (node.position[1] + 3.5) * 0.12);
    const swayX =
      Math.sin(state.clock.elapsedTime * 1.1 + node.position[0] * 0.7) *
      0.04 *
      heightFactor;
    const swayZ =
      Math.cos(state.clock.elapsedTime * 0.9 + node.position[2] * 0.7) *
      0.03 *
      heightFactor;

    groupRef.current.position.set(
      node.position[0] + swayX,
      node.position[1],
      node.position[2] + swayZ
    );
    groupRef.current.scale.setScalar(scaleRef.current);
  });

  const radius = isRoot ? 0.48 : isPartner ? 0.32 : 0.35;
  const seedOffset = node.position[0] * 1.7 + node.position[1];

  return (
    <group ref={groupRef} position={node.position}>
      <Float speed={1.2} rotationIntensity={0.04} floatIntensity={0.08}>
        {/* Organic wooden knot / fruit core */}
        <mesh
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.member);
          }}
        >
          <dodecahedronGeometry args={[radius, 1]} />
          <meshStandardMaterial
            color={isRoot || isPartner ? goldColor : "#15803d"}
            emissive={isRoot || isPartner ? goldColor : cyanColor}
            emissiveIntensity={isSelected ? 0.65 : 0.25}
            roughness={0.48}
            metalness={0.15}
          />
        </mesh>

        {/* Surrounding living leaves / golden blossoms */}
        <FoliageCluster
          count={isRoot ? 26 : 16}
          radius={radius + 0.22}
          leafColor="#16a34a"
          blossomColor={goldColor}
          isPartnerOrRoot={isRoot || isPartner}
          seedOffset={seedOffset}
        />
      </Float>

      <Html distanceFactor={11} position={[0, radius + 0.52, 0]} center>
        <button
          type="button"
          onClick={() => onSelect(node.member)}
          className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium text-white shadow-lg backdrop-blur-md transition hover:scale-105 ${
            isSelected
              ? "border-amber-300 bg-emerald-950/95 ring-2 ring-amber-400/50"
              : "border-emerald-300/30 bg-slate-950/80"
          }`}
        >
          <span className="font-semibold">{node.member.fullName}</span>
          {node.member.isRootAncestor && (
            <span className="ml-1.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-300">
              Patriarch
            </span>
          )}
        </button>
      </Html>
    </group>
  );
}

/** Main grounded trunk rising from the earth mound up to Grandfather Mbiine */
function RootTrunk({ barkTexture }: { barkTexture: THREE.CanvasTexture | null }) {
  const trunkGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -3.4, 0),
      new THREE.Vector3(-0.08, -2.5, 0.06),
      new THREE.Vector3(0.05, -1.6, -0.04),
      new THREE.Vector3(0, -0.8, 0),
    ]);
    const geom = new THREE.TubeGeometry(curve, 24, 0.42, 14, false);
    const pos = geom.attributes.position;
    const ringSize = 15;
    const center = new THREE.Vector3();
    const vertex = new THREE.Vector3();

    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      curve.getPointAt(t, center);
      // Flare out at the roots (t=0) and taper smoothly toward the crown
      const flare = 1.45 * Math.pow(1 - t, 2) + THREE.MathUtils.lerp(0.95, 0.48, t);
      for (let j = 0; j < ringSize; j++) {
        const idx = i * ringSize + j;
        vertex.fromBufferAttribute(pos, idx);
        vertex.sub(center).multiplyScalar(flare).add(center);
        pos.setXYZ(idx, vertex.x, vertex.y, vertex.z);
      }
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => {
    return () => trunkGeometry.dispose();
  }, [trunkGeometry]);

  return (
    <mesh geometry={trunkGeometry} castShadow receiveShadow>
      <meshStandardMaterial
        color="#4a2e1b"
        map={barkTexture ?? undefined}
        bumpMap={barkTexture ?? undefined}
        bumpScale={0.045}
        roughness={0.92}
      />
    </mesh>
  );
}

export function MbiineTreeScene({
  members,
  unions,
  newlyAddedIds = [],
  onSelectMember,
  onQuickAddRelative,
}: MbiineTreeSceneProps) {
  const [selected, setSelected] = useState<TreeMemberInput | null>(null);
  const [palette, setPalette] = useState({
    cyan: "#06b6d4",
    gold: "#eab308",
    white: "#f8fafc",
  });
  const barkTexture = useBarkTexture();

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const cyan = styles.getPropertyValue("--mbiine-cyan").trim();
    const gold = styles.getPropertyValue("--mbiine-gold").trim();
    const white = styles.getPropertyValue("--mbiine-white").trim();
    if (cyan || gold || white) {
      setPalette({
        cyan: cyan || "#06b6d4",
        gold: gold || "#eab308",
        white: white || "#f8fafc",
      });
    }
  }, []);

  const newSet = useMemo(() => new Set(newlyAddedIds), [newlyAddedIds]);
  const { nodes, branches } = useMemo(
    () => buildLivingTreeGraph(members, unions, newSet),
    [members, unions, newSet]
  );

  const handleSelect = (member: TreeMemberInput) => {
    setSelected(member);
    onSelectMember(member);
  };

  return (
    <div className="relative h-[72vh] min-h-[520px] w-full overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-b from-slate-950 via-emerald-950/35 to-stone-950 shadow-2xl">
      {/* Top Status & Legend */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-slate-950/80 px-3 py-1 text-xs font-medium text-emerald-200 backdrop-blur">
          <Trees className="h-3.5 w-3.5 text-emerald-400" />
          Living Mbiine Tree ({members.length} Members)
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-slate-950/80 px-3 py-1 text-xs text-amber-200 backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Patriarch &amp; Spouses
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-slate-950/80 px-3 py-1 text-xs text-emerald-200 backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> Descendant Canopy
        </span>
      </div>

      {/* 3D Canvas */}
      <Canvas shadows camera={{ position: [0, 3.2, 13.5], fov: 46 }}>
        <fog attach="fog" args={["#071412", 14, 34]} />
        <hemisphereLight args={["#bae6fd", "#291d12", 0.75]} />
        <directionalLight
          castShadow
          position={[8, 16, 10]}
          intensity={1.65}
          color="#fef3c7"
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[-8, 4, -6]} intensity={0.6} color={palette.cyan} />

        <Environment preset="forest" />

        {/* Rooted Earth & Moss Mound */}
        <group position={[0, -3.35, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[5.5, 48]} />
            <meshStandardMaterial color="#1f2d1e" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.08, 0]} scale={[1.8, 0.25, 1.8]} receiveShadow>
            <sphereGeometry args={[1.35, 32, 16]} />
            <meshStandardMaterial color="#362417" roughness={0.95} />
          </mesh>
        </group>

        {/* Grounded Root Trunk */}
        <RootTrunk barkTexture={barkTexture} />

        {/* Sunlit Pollen Motes */}
        <Sparkles
          count={55}
          scale={[14, 11, 14]}
          size={1.8}
          speed={0.28}
          opacity={0.65}
          color="#fde68a"
        />

        {branches.map((branch) => (
          <OrganicBranch
            key={branch.id}
            branch={branch}
            barkTexture={barkTexture}
            goldColor={palette.gold}
          />
        ))}

        {nodes.map((node) => (
          <LivingMemberNode
            key={node.member.id}
            node={node}
            cyanColor={palette.cyan}
            goldColor={palette.gold}
            isSelected={selected?.id === node.member.id}
            onSelect={handleSelect}
          />
        ))}

        <OrbitControls
          enablePan
          enableZoom
          minDistance={4}
          maxDistance={26}
          maxPolarAngle={Math.PI * 0.49}
        />
      </Canvas>

      {/* Selected Relative Action Drawer */}
      {selected && (
        <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-col justify-between gap-3 rounded-xl border border-emerald-400/30 bg-slate-950/90 p-4 text-white shadow-xl backdrop-blur-md sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">
                {selected.fullName}
              </h3>
              {selected.verifiedByElder && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> Elder Verified
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              Generation {selected.generation}
              {selected.birthYear ? ` • Born ${selected.birthYear}` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onQuickAddRelative(selected)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <UserPlus className="h-4 w-4" />
            Add Child or Spouse Under {selected.fullName.split(" ")[0]}
          </button>
        </div>
      )}
    </div>
  );
}