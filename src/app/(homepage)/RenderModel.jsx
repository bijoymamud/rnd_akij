'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls, useGLTF, useTexture } from '@react-three/drei';
import { Brush, Layers, RotateCcw } from 'lucide-react';
import * as THREE from 'three';

const MODEL_URL = '/models/building_office_room_window.glb';
const TILE_WORLD_SIZE = 0.14;
const TILE_SURFACE_OFFSET = 0.035;
const MODEL_SCALE = 1;
const MODEL_POSITION = [-6.441, 0.964, -12.203];
const CAMERA_POSITION = [5.2, 3.2, 7.4];
const CAMERA_TARGET = [0, 1.2, 0];

const TILE_STYLES = [
  {
    id: 'tile-avif',
    name: 'Tile 1',
    textureUrl: '/tile.avif',
  },
  {
    id: 'tile-2',
    name: 'Tile 2',
    textureUrl: '/tile2.avif',
  },
  {
    id: 'tile-3',
    name: 'Tile 3',
    textureUrl: '/tile3.webp',
  },
  {
    id: 'tile-4',
    name: 'Tile 4',
    textureUrl: '/tile4.jpg',
  },
];

const TILEABLE_KEYWORDS = ['wall', 'floor'];
const BLOCKED_KEYWORDS = [
  'baseboard',
  'ceilling',
  'ceiling',
  'curtain',
  'door',
  'emissive',
  'frame',
  'furniture',
  'glass',
  'leather',
  'light',
  'metal',
  'monitor',
  'painting',
  'picture',
  'plastic',
  'prop',
  'rubber',
  'sign',
  'table',
  'window',
];

function normalizeName(name = '') {
  return name.toLowerCase();
}

function roundForKey(value) {
  return Math.round(value * 10) / 10;
}

function getNameChain(object) {
  const names = [];
  let current = object;

  while (current) {
    if (current.name) {
      names.push(normalizeName(current.name));
    }

    current = current.parent;
  }

  return names;
}

function getTileableLabel(object) {
  const names = getNameChain(object);
  const match = names.find((name) => TILEABLE_KEYWORDS.some((keyword) => name.includes(keyword)));

  return match || 'surface';
}

function isTileableObject(object) {
  const names = getNameChain(object);
  const joinedNames = names.join(' ');
  const hasTileableName = TILEABLE_KEYWORDS.some((keyword) => joinedNames.includes(keyword));
  const hasBlockedName = BLOCKED_KEYWORDS.some((keyword) => joinedNames.includes(keyword));

  return hasTileableName && !hasBlockedName;
}

function readVertex(positionAttribute, vertexIndex) {
  return new THREE.Vector3().fromBufferAttribute(positionAttribute, vertexIndex);
}

function getSurfaceAxes(worldNormal) {
  const up = new THREE.Vector3(0, 1, 0);
  const isHorizontal = Math.abs(worldNormal.dot(up)) > 0.82;

  if (isHorizontal) {
    const worldU = new THREE.Vector3(1, 0, 0).projectOnPlane(worldNormal).normalize();
    const fallbackU = new THREE.Vector3(0, 0, 1).projectOnPlane(worldNormal).normalize();
    const u = worldU.lengthSq() > 0.0001 ? worldU : fallbackU;
    const v = new THREE.Vector3().crossVectors(worldNormal, u).normalize();

    return { worldU: u, worldV: v };
  }

  const worldV = up.clone().projectOnPlane(worldNormal).normalize();
  const fallbackV = new THREE.Vector3(0, 0, 1).projectOnPlane(worldNormal).normalize();
  const v = worldV.lengthSq() > 0.0001 ? worldV : fallbackV;
  const u = new THREE.Vector3().crossVectors(v, worldNormal).normalize();

  return { worldU: u, worldV: v };
}

function createTileSurface(event, selectedTileId) {
  if (!isTileableObject(event.object)) {
    return null;
  }

  const geometry = event.object.geometry;
  const positionAttribute = geometry.attributes.position;
  const face = event.face;

  if (!positionAttribute || !face) {
    return null;
  }

  if (!geometry.boundingBox) {
    geometry.computeBoundingBox();
  }

  const boundingSize = new THREE.Vector3();
  geometry.boundingBox.getSize(boundingSize);

  const planeEpsilon = Math.max(boundingSize.length() * 0.0015, 0.01);
  const localPoint = event.object.worldToLocal(event.point.clone());
  const localNormal = face.normal.clone().normalize();
  const localPlaneConstant = localNormal.dot(localPoint);
  const index = geometry.index;
  const triangleCount = index ? index.count : positionAttribute.count;
  const selectedTriangles = [];

  for (let i = 0; i < triangleCount; i += 3) {
    const aIndex = index ? index.getX(i) : i;
    const bIndex = index ? index.getX(i + 1) : i + 1;
    const cIndex = index ? index.getX(i + 2) : i + 2;
    const a = readVertex(positionAttribute, aIndex);
    const b = readVertex(positionAttribute, bIndex);
    const c = readVertex(positionAttribute, cIndex);
    const triangleNormal = new THREE.Vector3()
      .crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a))
      .normalize();
    const sameDirection = Math.abs(triangleNormal.dot(localNormal)) > 0.94;
    const samePlane = [a, b, c].every((vertex) => Math.abs(localNormal.dot(vertex) - localPlaneConstant) < planeEpsilon);

    if (sameDirection && samePlane) {
      selectedTriangles.push([a, b, c]);
    }
  }

  if (!selectedTriangles.length) {
    return null;
  }

  const matrixWorld = event.object.matrixWorld;
  const worldNormal = localNormal.clone().transformDirection(matrixWorld).normalize();
  const { worldU, worldV } = getSurfaceAxes(worldNormal);
  const worldVertices = selectedTriangles.flat().map((vertex) => vertex.clone().applyMatrix4(matrixWorld));
  const projectedVertices = worldVertices.map((vertex) => ({
    u: vertex.dot(worldU),
    v: vertex.dot(worldV),
  }));
  const minU = Math.min(...projectedVertices.map((point) => point.u));
  const maxU = Math.max(...projectedVertices.map((point) => point.u));
  const minV = Math.min(...projectedVertices.map((point) => point.v));
  const maxV = Math.max(...projectedVertices.map((point) => point.v));
  const centerWorld = new THREE.Vector3()
    .addScaledVector(worldU, (minU + maxU) * 0.5)
    .addScaledVector(worldV, (minV + maxV) * 0.5)
    .addScaledVector(worldNormal, worldNormal.dot(event.point));
  const patchPosition = centerWorld.clone().addScaledVector(worldNormal, TILE_SURFACE_OFFSET);
  const rotationMatrix = new THREE.Matrix4().makeBasis(worldU, worldV, worldNormal);
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(rotationMatrix);
  const positions = [];
  const uvs = [];

  worldVertices.forEach((vertex) => {
    const relative = vertex.sub(centerWorld);
    const x = relative.dot(worldU);
    const y = relative.dot(worldV);

    positions.push(x, y, 0);
    uvs.push((x + (maxU - minU) * 0.5) / TILE_WORLD_SIZE, (y + (maxV - minV) * 0.5) / TILE_WORLD_SIZE);
  });

  const surfaceLabel = getTileableLabel(event.object);
  const surfaceKey = [
    surfaceLabel,
    ...worldNormal.toArray().map(roundForKey),
    roundForKey(worldNormal.dot(event.point)),
  ].join('|');

  return {
    id: surfaceKey,
    surfaceKey,
    meshName: surfaceLabel,
    position: patchPosition.toArray(),
    quaternion: quaternion.toArray(),
    positions,
    uvs,
    styleId: selectedTileId,
  };
}

function TilePatch({ patch }) {
  const style = TILE_STYLES.find((tileStyle) => tileStyle.id === patch.styleId) ?? TILE_STYLES[0];
  const sourceTexture = useTexture(style.textureUrl);
  const texture = useMemo(() => {
    const clonedTexture = sourceTexture.clone();
    clonedTexture.colorSpace = THREE.SRGBColorSpace;
    clonedTexture.wrapS = THREE.RepeatWrapping;
    clonedTexture.wrapT = THREE.RepeatWrapping;
    clonedTexture.repeat.set(1, 1);
    clonedTexture.anisotropy = 12;
    clonedTexture.minFilter = THREE.LinearMipmapLinearFilter;
    clonedTexture.magFilter = THREE.LinearFilter;
    clonedTexture.needsUpdate = true;

    return clonedTexture;
  }, [sourceTexture]);
  const geometry = useMemo(() => {
    const surfaceGeometry = new THREE.BufferGeometry();
    surfaceGeometry.setAttribute('position', new THREE.Float32BufferAttribute(patch.positions, 3));
    surfaceGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(patch.uvs, 2));
    surfaceGeometry.computeVertexNormals();

    return surfaceGeometry;
  }, [patch.positions, patch.uvs]);

  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh
      geometry={geometry}
      position={patch.position}
      quaternion={patch.quaternion}
      renderOrder={3}
      raycast={() => null}
    >
      <meshStandardMaterial
        map={texture}
        roughness={0.78}
        metalness={0}
        side={THREE.DoubleSide}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-12}
        polygonOffsetUnits={-12}
      />
    </mesh>
  );
}

function TileRoom({ selectedTileId, onPlaceTile }) {
  const { scene } = useGLTF(MODEL_URL);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      if (!child.isMesh) {
        return;
      }

      child.castShadow = false;
      child.receiveShadow = false;
      child.material = child.material.clone();
    });

    return clone;
  }, [scene]);

  return (
    <primitive
      object={clonedScene}
      onClick={(event) => {
        event.stopPropagation();
        onPlaceTile(createTileSurface(event, selectedTileId));
      }}
    />
  );
}

function TileStyleButton({ style, isSelected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(style.id)}
      className={`flex h-16 min-w-0 items-center gap-3 rounded-md border px-3 text-left transition ${
        isSelected
          ? 'border-cyan-300 bg-cyan-300/15 text-white'
          : 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
      }`}
    >
      <span
        className="h-10 w-10 shrink-0 rounded border border-white/20 bg-cover bg-center"
        style={{ backgroundImage: `url(${style.textureUrl})` }}
      />
      <span className="truncate text-sm font-medium">{style.name}</span>
    </button>
  );
}

const RenderModel = () => {
  const [selectedTileId, setSelectedTileId] = useState(TILE_STYLES[0].id);
  const [patches, setPatches] = useState([]);
  const [selectedSurface, setSelectedSurface] = useState('Click a wall or floor');

  const selectedTile = TILE_STYLES.find((style) => style.id === selectedTileId) ?? TILE_STYLES[0];

  const handlePlaceTile = (patch) => {
    if (!patch) {
      setSelectedSurface('Select only a wall or floor');
      return;
    }

    setPatches((currentPatches) => [
      ...currentPatches.filter((currentPatch) => currentPatch.surfaceKey !== patch.surfaceKey),
      patch,
    ]);
    setSelectedSurface(`${patch.meshName} covered`);
  };

  const handleReset = () => {
    setPatches([]);
    setSelectedSurface('Click a wall or floor');
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-neutral-950">
      <div className="pointer-events-none absolute left-4 top-4 z-10 w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-white/10 bg-neutral-950/85 p-4 text-white shadow-2xl backdrop-blur">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-300">
              Tile trial preview
            </p>
            <h1 className="mt-1 text-xl font-semibold">Room surface tester</h1>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-cyan-300/15 text-cyan-200">
            <Brush size={19} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-md border border-white/10 bg-white/5 p-3">
            <p className="text-zinc-400">Selected tile</p>
            <p className="mt-1 truncate font-semibold">{selectedTile.name}</p>
          </div>
          <div className="rounded-md border border-white/10 bg-white/5 p-3">
            <p className="text-zinc-400">Covered surfaces</p>
            <p className="mt-1 font-semibold">{patches.length}</p>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {TILE_STYLES.map((style) => (
            <div key={style.id} className="pointer-events-auto">
              <TileStyleButton
                style={style}
                isSelected={style.id === selectedTileId}
                onSelect={setSelectedTileId}
              />
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-md border border-white/10 bg-white/5 p-3 text-sm text-zinc-300">
          <Layers size={17} className="shrink-0 text-cyan-200" />
          <span className="min-w-0 truncate">{selectedSurface}</span>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={!patches.length}
          className="pointer-events-auto mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-white/10 bg-white/10 px-3 text-sm font-medium text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
          title="Clear tile previews"
        >
          <RotateCcw size={16} />
          Clear previews
        </button>
      </div>

      <Canvas
        camera={{ position: CAMERA_POSITION, fov: 52, near: 0.04, far: 80 }}
        dpr={[1, 1.25]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#111827']} />
        <hemisphereLight args={['#ffffff', '#6b7280', 1.8]} />
        <ambientLight intensity={1.15} />
        <directionalLight position={[4, 7, 6]} intensity={2.4} />
        <directionalLight position={[-5, 4, -4]} intensity={0.9} />
        <pointLight position={[0, 2.4, 2.5]} intensity={1.2} />

        <Suspense
          fallback={
            <Html center>
              <span className="rounded-md bg-black/70 px-3 py-2 text-sm text-white">Loading model</span>
            </Html>
          }
        >
          <group scale={MODEL_SCALE} position={MODEL_POSITION}>
            <TileRoom selectedTileId={selectedTileId} onPlaceTile={handlePlaceTile} />
          </group>
          {patches.map((patch) => (
            <TilePatch key={patch.id} patch={patch} />
          ))}
        </Suspense>

        <OrbitControls
          makeDefault
          target={CAMERA_TARGET}
          enableDamping
          dampingFactor={0.08}
          enablePan
          minDistance={0.18}
          maxDistance={18}
          zoomSpeed={1.25}
          panSpeed={0.85}
        />
      </Canvas>
    </div>
  );
};

useGLTF.preload(MODEL_URL);
TILE_STYLES.forEach((style) => {
  useTexture.preload(style.textureUrl);
});

export default RenderModel;


