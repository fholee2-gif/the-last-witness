import * as THREE from 'three'
import type { LocationPreset, TimeOfDay, Weather } from '../game/types'

export interface BuiltLocation {
  group: THREE.Group
  spawn: THREE.Vector3
  lookAt: THREE.Vector3
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  update: (elapsed: number, dt: number) => void
  dispose: () => void
}

export interface BuildOptions {
  time?: TimeOfDay
  weather?: Weather
}

interface Ctx {
  root: THREE.Group
  updaters: Array<(elapsed: number, dt: number) => void>
  disposables: Array<{ dispose: () => void }>
}

const geometry = {
  box: new THREE.BoxGeometry(1, 1, 1),
  plane: new THREE.PlaneGeometry(1, 1),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
  sphere: new THREE.SphereGeometry(1, 18, 14),
  cone: new THREE.ConeGeometry(1, 1, 16),
  torus: new THREE.TorusGeometry(1, 0.09, 8, 28),
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>()

interface MatOptions {
  roughness?: number
  metalness?: number
  emissive?: number
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
}

function material(color: number, options: MatOptions = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${options.roughness ?? 0.85}|${options.metalness ?? 0}|${options.emissive ?? 0}|${options.emissiveIntensity ?? 1}|${options.opacity ?? 1}`
  const cached = materialCache.get(key)
  if (cached) return cached
  const created = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.85,
    metalness: options.metalness ?? 0,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 1,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
  })
  materialCache.set(key, created)
  return created
}

interface BoxOptions extends MatOptions {
  ry?: number
  rx?: number
  rz?: number
  parent?: THREE.Object3D
}

function addBox(
  ctx: Ctx,
  size: [number, number, number],
  position: [number, number, number],
  color: number,
  options: BoxOptions = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry.box, material(color, options))
  mesh.scale.set(...size)
  mesh.position.set(...position)
  mesh.rotation.set(options.rx ?? 0, options.ry ?? 0, options.rz ?? 0)
  ;(options.parent ?? ctx.root).add(mesh)
  return mesh
}

function addCylinder(
  ctx: Ctx,
  radius: number,
  height: number,
  position: [number, number, number],
  color: number,
  options: MatOptions & { rx?: number; rz?: number; parent?: THREE.Object3D } = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry.cylinder, material(color, options))
  mesh.scale.set(radius, height, radius)
  mesh.position.set(...position)
  mesh.rotation.set(options.rx ?? 0, 0, options.rz ?? 0)
  ;(options.parent ?? ctx.root).add(mesh)
  return mesh
}

function addSphere(
  ctx: Ctx,
  radius: number,
  position: [number, number, number],
  color: number,
  options: MatOptions & { parent?: THREE.Object3D } = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry.sphere, material(color, options))
  mesh.scale.setScalar(radius)
  mesh.position.set(...position)
  ;(options.parent ?? ctx.root).add(mesh)
  return mesh
}

function addCone(
  ctx: Ctx,
  radius: number,
  height: number,
  position: [number, number, number],
  color: number,
  options: MatOptions & { parent?: THREE.Object3D } = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry.cone, material(color, options))
  mesh.scale.set(radius, height, radius)
  mesh.position.set(...position)
  ;(options.parent ?? ctx.root).add(mesh)
  return mesh
}

function addLight(
  ctx: Ctx,
  kind: 'ambient' | 'point' | 'hemisphere',
  color: number,
  intensity: number,
  position: [number, number, number] = [0, 2, 0],
  distance = 18,
): void {
  if (kind === 'ambient') {
    ctx.root.add(new THREE.AmbientLight(color, intensity))
  } else if (kind === 'hemisphere') {
    ctx.root.add(new THREE.HemisphereLight(color, 0x05070a, intensity))
  } else {
    const light = new THREE.PointLight(color, intensity, distance, 2)
    light.position.set(...position)
    ctx.root.add(light)
  }
}

function addSign(
  ctx: Ctx,
  text: string,
  color: string,
  size: [number, number],
  position: [number, number, number],
  rotationY = 0,
): void {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = Math.round((512 * size[1]) / size[0])
  const g = canvas.getContext('2d')
  if (!g) return
  g.fillStyle = '#05070a'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.strokeStyle = color
  g.lineWidth = 6
  g.strokeRect(8, 8, canvas.width - 16, canvas.height - 16)
  g.fillStyle = color
  g.font = `700 ${Math.round(canvas.height * 0.42)}px Georgia, serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, canvas.width / 2, canvas.height / 2)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true })
  const mesh = new THREE.Mesh(geometry.plane, material)
  mesh.scale.set(size[0], size[1], 1)
  mesh.position.set(...position)
  mesh.rotation.y = rotationY
  ctx.root.add(mesh)
  ctx.disposables.push(texture, material)
}

function room(
  ctx: Ctx,
  width: number,
  depth: number,
  height: number,
  wallColor: number,
  floorColor: number,
  options: { ceiling?: number; floorRoughness?: number } = {},
): void {
  addBox(ctx, [width, 0.2, depth], [0, -0.1, 0], floorColor, { roughness: options.floorRoughness ?? 0.9 })
  addBox(ctx, [width, 0.2, depth], [0, height, 0], options.ceiling ?? 0x1a1a1c)
  addBox(ctx, [width, height, 0.25], [0, height / 2, -depth / 2], wallColor)
  addBox(ctx, [width, height, 0.25], [0, height / 2, depth / 2], wallColor)
  addBox(ctx, [0.25, height, depth], [-width / 2, height / 2, 0], wallColor)
  addBox(ctx, [0.25, height, depth], [width / 2, height / 2, 0], wallColor)
}

function windowPane(
  ctx: Ctx,
  width: number,
  height: number,
  position: [number, number, number],
  rotationY: number,
  time: TimeOfDay = 'night',
): void {
  const glass = time === 'day' ? 0x8aa3b8 : time === 'dusk' ? 0x6a4a3a : 0x14202e
  const glow = time === 'day' ? 0x9fb6c6 : time === 'dusk' ? 0xc9784a : 0x2a4462
  const group = new THREE.Group()
  group.position.set(...position)
  group.rotation.y = rotationY
  ctx.root.add(group)
  addBox(ctx, [width, height, 0.08], [0, 0, 0], glass, {
    parent: group,
    roughness: 0.25,
    metalness: 0.3,
    emissive: glow,
    emissiveIntensity: 0.35,
  })
  addBox(ctx, [width + 0.2, 0.12, 0.16], [0, height / 2, 0.02], 0x101216, { parent: group })
  addBox(ctx, [width + 0.2, 0.12, 0.16], [0, -height / 2, 0.02], 0x101216, { parent: group })
  addBox(ctx, [0.1, height, 0.14], [0, 0, 0.02], 0x101216, { parent: group })
  addBox(ctx, [width + 0.16, 0.08, 0.14], [0, 0, 0.02], 0x101216, { parent: group })
}

function chair(ctx: Ctx, x: number, z: number, rotationY = 0, color = 0x2a2d33): void {
  const group = new THREE.Group()
  group.position.set(x, 0, z)
  group.rotation.y = rotationY
  ctx.root.add(group)
  addBox(ctx, [0.55, 0.08, 0.55], [0, 0.5, 0], color, { parent: group })
  addBox(ctx, [0.55, 0.7, 0.08], [0, 0.85, -0.24], color, { parent: group })
  for (const [dx, dz] of [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ]) {
    addBox(ctx, [0.06, 0.5, 0.06], [dx, 0.25, dz], 0x15171b, { parent: group })
  }
}

function table(ctx: Ctx, x: number, z: number, width: number, depth: number, color = 0x4a3a2a): void {
  addBox(ctx, [width, 0.1, depth], [x, 0.78, z], color)
  for (const [dx, dz] of [
    [-width / 2 + 0.15, -depth / 2 + 0.15],
    [width / 2 - 0.15, -depth / 2 + 0.15],
    [-width / 2 + 0.15, depth / 2 - 0.15],
    [width / 2 - 0.15, depth / 2 - 0.15],
  ]) {
    addBox(ctx, [0.1, 0.78, 0.1], [x + dx, 0.39, z + dz], 0x1a1714)
  }
}

/* --------------------------------- Pier --------------------------------- */

function buildPier(ctx: Ctx): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  addLight(ctx, 'hemisphere', 0x33506e, 0.6)
  addLight(ctx, 'ambient', 0x1a2430, 0.5)
  addLight(ctx, 'point', 0xffb15c, 45, [0, 5, -6], 22)
  addLight(ctx, 'point', 0x5577aa, 30, [-9, 4, 6], 18)

  // Water
  const water = addBox(ctx, [80, 0.1, 80], [0, -0.55, -6], 0x0a1620, { roughness: 0.2, metalness: 0.6 })
  ctx.updaters.push((elapsed) => {
    water.position.y = -0.55 + Math.sin(elapsed * 0.6) * 0.04
  })

  // Dock planks
  for (let i = 0; i < 22; i++) {
    addBox(ctx, [36, 0.12, 0.82], [0, 0, -10 + i * 0.9], i % 2 ? 0x3a3128 : 0x342c24, { roughness: 0.95 })
  }
  addBox(ctx, [36, 0.5, 0.4], [0, -0.25, -10.4], 0x1c1915)
  addBox(ctx, [36, 0.5, 0.4], [0, -0.25, 9], 0x1c1915)

  // Lamp posts
  for (const x of [-11, 0, 11]) {
    addCylinder(ctx, 0.12, 5.2, [x, 2.6, -4], 0x171a1e, { metalness: 0.5, roughness: 0.6 })
    addBox(ctx, [0.9, 0.25, 0.5], [x, 5.1, -4], 0x24282e)
    addSphere(ctx, 0.2, [x, 5.0, -4], 0xffc27a, { emissive: 0xffa64d, emissiveIntensity: 2.5 })
  }

  // Shipping containers in the fog
  const containerColors = [0x3d2f2a, 0x28363d, 0x2e3a2c]
  containerColors.forEach((color, index) => {
    addBox(ctx, [6, 2.6, 2.5], [-14 + index * 7, 1.3, -16 - index * 2], color, { roughness: 0.8 })
    if (index === 1) addBox(ctx, [6, 2.6, 2.5], [-7, 3.9, -18], color, { roughness: 0.8 })
  })

  // Police tape
  addBox(ctx, [14, 0.08, 0.02], [0, 1.1, -1.5], 0xd8b23c, { emissive: 0x4a3a10, emissiveIntensity: 0.4 })
  addCylinder(ctx, 0.04, 1.2, [-7, 0.6, -1.5], 0x2a2a2a)
  addCylinder(ctx, 0.04, 1.2, [7, 0.6, -1.5], 0x2a2a2a)

  // Bicycle near the edge
  const bike = new THREE.Group()
  bike.position.set(5.5, 0, 2.5)
  bike.rotation.y = -0.5
  ctx.root.add(bike)
  for (const dx of [-0.55, 0.55]) {
    const wheel = new THREE.Mesh(geometry.torus, material(0x111316, { metalness: 0.6, roughness: 0.4 }))
    wheel.scale.setScalar(0.42)
    wheel.position.set(dx, 0.42, 0)
    bike.add(wheel)
  }
  addBox(ctx, [1.05, 0.05, 0.05], [0, 0.62, 0], 0x8a2f2a, { parent: bike, rz: 0.15 })
  addBox(ctx, [0.05, 0.4, 0.05], [0.45, 0.55, 0], 0x8a2f2a, { parent: bike })
  addBox(ctx, [0.35, 0.04, 0.04], [-0.3, 0.9, 0], 0x22252a, { parent: bike })

  // Puddle sheen
  addBox(ctx, [5, 0.02, 3], [-3, 0.07, 3], 0x15222c, { roughness: 0.1, metalness: 0.7 })
  addBox(ctx, [3, 0.02, 2], [7, 0.07, -3], 0x15222c, { roughness: 0.1, metalness: 0.7 })

  addSign(ctx, 'KESTREL POINT', '#d8b23c', [4, 1], [0, 3.2, -9.8])

  // Distant city
  for (let i = 0; i < 12; i++) {
    const h = 2 + ((i * 37) % 9)
    addBox(ctx, [2 + (i % 3), h, 2], [-24 + i * 4.5, h / 2 - 0.5, -34], 0x0d151d, { emissive: 0x1a2a36, emissiveIntensity: 0.2 })
  }

  return {
    spawn: new THREE.Vector3(0, 1.6, 6),
    lookAt: new THREE.Vector3(0, 1.5, -4),
    bounds: { minX: -15, maxX: 15, minZ: -8, maxZ: 8 },
  }
}

/* ------------------------------ Hotel lobby ----------------------------- */

function buildHotelLobby(ctx: Ctx, options: BuildOptions): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  const time = options.time ?? 'night'
  room(ctx, 20, 16, 5, 0x1c2624, 0x2a2420, { ceiling: 0x121413 })

  // Checkerboard floor
  for (let x = 0; x < 10; x++) {
    for (let z = 0; z < 8; z++) {
      addBox(ctx, [1.8, 0.02, 1.8], [-8.1 + x * 1.8, 0.02, -6.3 + z * 1.8], (x + z) % 2 ? 0x2c2620 : 0x3b352c, { roughness: 0.6 })
    }
  }

  addLight(ctx, 'ambient', 0x2a2018, 0.7)
  addLight(ctx, 'point', 0xffb46a, 55, [0, 4, 0], 22)
  addLight(ctx, 'point', 0xff9d4a, 30, [-6, 3, -2], 14)
  addLight(ctx, 'point', 0x5577aa, 20, [7, 3, 3], 12)

  // Reception desk
  addBox(ctx, [7, 1.15, 1.1], [0, 0.58, -5.5], 0x3a2a1e, { roughness: 0.55 })
  addBox(ctx, [7.2, 0.12, 1.25], [0, 1.18, -5.5], 0x241a12)
  addBox(ctx, [0.6, 0.25, 0.4], [-1.8, 1.35, -5.5], 0xd8c9a8)
  addBox(ctx, [0.4, 0.18, 0.3], [1.6, 1.32, -5.5], 0x8f2f2a)
  addSphere(ctx, 0.16, [2.4, 1.36, -5.5], 0xffc27a, { emissive: 0xffa64d, emissiveIntensity: 1.6 })

  // Key cubbies
  for (let i = 0; i < 9; i++) {
    addBox(ctx, [0.72, 0.55, 0.35], [-3.2 + i * 0.8, 2.6, -7.6], 0x2a2018, { roughness: 0.7 })
    addBox(ctx, [0.55, 0.04, 0.36], [-3.2 + i * 0.8, 2.32, -7.6], 0x1a120c)
  }

  // Chandelier
  const chandelier = new THREE.Group()
  chandelier.position.set(0, 4.2, 0)
  ctx.root.add(chandelier)
  const ring = new THREE.Mesh(geometry.torus, material(0xc9a45c, { metalness: 0.8, roughness: 0.3, emissive: 0x6a4a12, emissiveIntensity: 0.6 }))
  ring.rotation.x = Math.PI / 2
  ring.scale.setScalar(0.8)
  chandelier.add(ring)
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    addSphere(ctx, 0.09, [Math.cos(angle) * 0.8, -0.1, Math.sin(angle) * 0.8], 0xffd9a0, { parent: chandelier, emissive: 0xffb060, emissiveIntensity: 2 })
  }
  addCylinder(ctx, 0.03, 1.2, [0, 4.8, 0], 0x2a2018)

  // Lounge
  addBox(ctx, [4.2, 0.7, 1.4], [5.5, 0.35, 2.5], 0x3a2a24, { roughness: 0.9 })
  addBox(ctx, [4.2, 0.5, 0.4], [5.5, 0.95, 1.9], 0x3a2a24)
  addBox(ctx, [2, 0.45, 1], [5.5, 0.45, 4], 0x1e2528, { roughness: 0.5 })
  addBox(ctx, [1.2, 0.08, 0.6], [5.5, 0.72, 4], 0x33261c)
  addCylinder(ctx, 0.35, 0.35, [5.5, 0.18, 4], 0x2a1e14)

  // Plants
  for (const x of [-8, 8]) {
    addCylinder(ctx, 0.4, 0.7, [x, 0.35, 5.5], 0x3a2a1e)
    addCone(ctx, 0.9, 2.2, [x, 1.7, 5.5], 0x1e3a24)
    addCone(ctx, 0.6, 1.6, [x, 2.5, 5.5], 0x25452a)
  }

  // Windows
  windowPane(ctx, 3.4, 2.8, [-8.7, 3, 0], Math.PI / 2, time)
  windowPane(ctx, 3.4, 2.8, [8.7, 3, 0], -Math.PI / 2, time)
  windowPane(ctx, 4, 2.8, [0, 3, 7.7], Math.PI, time)

  // Elevator
  addBox(ctx, [2.6, 2.9, 0.15], [-4.5, 1.45, -7.7], 0x3a3730, { metalness: 0.6, roughness: 0.35 })
  addBox(ctx, [1.1, 2.5, 0.05], [-5.1, 1.25, -7.6], 0x1a1c1e, { metalness: 0.8 })
  addBox(ctx, [1.1, 2.5, 0.05], [-3.9, 1.25, -7.6], 0x1a1c1e, { metalness: 0.8 })
  addSphere(ctx, 0.06, [-4.5, 2.9, -7.55], 0xd8b23c, { emissive: 0xd8b23c, emissiveIntensity: 1.4 })

  addSign(ctx, 'THE MERIDIAN', '#c9a45c', [5, 0.9], [0, 4.2, -7.8])

  return {
    spawn: new THREE.Vector3(0, 1.6, 6),
    lookAt: new THREE.Vector3(0, 1.6, -4),
    bounds: { minX: -8.5, maxX: 8.5, minZ: -6.3, maxZ: 6.8 },
  }
}

/* ------------------------------ Hotel office ---------------------------- */

function buildHotelOffice(ctx: Ctx, options: BuildOptions): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  room(ctx, 8, 7, 3.2, 0x23272a, 0x1d1a17, { ceiling: 0x151719 })
  addLight(ctx, 'ambient', 0x2a2620, 0.7)
  addLight(ctx, 'point', 0xffb46a, 26, [-1, 2.4, -1], 10)
  addLight(ctx, 'point', 0x6688aa, 10, [2.5, 2.2, 1], 7)

  // Desk
  table(ctx, 0, -1.6, 3.2, 1.4, 0x3a2a1e)
  addBox(ctx, [0.6, 0.05, 0.9], [-0.8, 0.84, -1.7], 0xd8d0bc) // papers
  addBox(ctx, [0.5, 0.08, 0.7], [0.2, 0.85, -1.5], 0x6a2020) // ledger
  addBox(ctx, [0.5, 0.08, 0.7], [0.32, 0.87, -1.42], 0x8a2f2a)
  addCylinder(ctx, 0.14, 0.08, [1.1, 0.88, -1.9], 0x1a1a1a)
  addCylinder(ctx, 0.03, 0.5, [1.1, 1.15, -1.9], 0x2a2a2a)
  addCone(ctx, 0.3, 0.35, [1.1, 1.5, -1.9], 0xd8a45c, { emissive: 0xffb060, emissiveIntensity: 1.2 })
  chair(ctx, 0, -0.2, Math.PI)

  // Filing cabinets
  for (let i = 0; i < 3; i++) {
    addBox(ctx, [1.1, 1.8, 0.7], [-3.1 + i * 1.2, 0.9, -3.15], 0x3a3d40, { metalness: 0.4, roughness: 0.5 })
    for (let d = 0; d < 3; d++) {
      addBox(ctx, [0.9, 0.45, 0.05], [-3.1 + i * 1.2, 0.4 + d * 0.55, -2.78], 0x2a2d30)
      addBox(ctx, [0.3, 0.04, 0.06], [-3.1 + i * 1.2, 0.4 + d * 0.55, -2.74], 0x77797c, { metalness: 0.7 })
    }
  }

  // Shelving
  addBox(ctx, [2.6, 2.4, 0.5], [2.9, 1.2, -3.1], 0x2a2018)
  for (let s = 0; s < 4; s++) {
    addBox(ctx, [2.4, 0.06, 0.45], [2.9, 0.4 + s * 0.55, -3.1], 0x1a120c)
    for (let b = 0; b < 7; b++) {
      addBox(ctx, [0.18, 0.32 + ((b * 7 + s) % 3) * 0.06, 0.3], [1.95 + b * 0.32, 0.62 + s * 0.55, -3.1], [0x5a3a2a, 0x2a3a4a, 0x4a4a2a][b % 3])
    }
  }

  // Wall clock and corkboard
  addCylinder(ctx, 0.35, 0.06, [0, 2.4, -3.4], 0xd8d0bc, { rx: Math.PI / 2 })
  addBox(ctx, [1.8, 1.1, 0.05], [2.9, 1.9, 3.4], 0x6a5236)
  for (let i = 0; i < 5; i++) {
    addBox(ctx, [0.3, 0.4, 0.02], [2.2 + (i % 3) * 0.5, 1.7 + Math.floor(i / 3) * 0.45, 3.36], 0xd8d0bc)
  }

  windowPane(ctx, 2, 1.4, [3.95, 1.9, 1], -Math.PI / 2, options.time ?? 'night')

  return {
    spawn: new THREE.Vector3(0, 1.6, 2.2),
    lookAt: new THREE.Vector3(0, 1.4, -2),
    bounds: { minX: -3.5, maxX: 3.5, minZ: -2.6, maxZ: 2.8 },
  }
}

/* ------------------------------- Hotel room ----------------------------- */

function buildHotelRoom(ctx: Ctx, options: BuildOptions): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  room(ctx, 10, 9, 3.4, 0x3a3028, 0x2a231d, { ceiling: 0x1a1714 })
  addLight(ctx, 'ambient', 0x2a241c, 0.65)
  addLight(ctx, 'point', 0xffb46a, 28, [-2.5, 2.3, -1.5], 10)
  addLight(ctx, 'point', 0x5577aa, 18, [3.5, 2.4, 2], 10)

  // Bed
  addBox(ctx, [4.2, 0.4, 5.4], [-1.5, 0.3, -1], 0x2a2018)
  addBox(ctx, [4, 0.35, 5.2], [-1.5, 0.62, -1], 0x5a4a3a)
  addBox(ctx, [4, 0.2, 5.2], [-1.5, 0.88, -1], 0x77685a)
  addBox(ctx, [1.4, 0.3, 0.9], [-2.6, 1.02, -3.2], 0xd8d0c0, { rx: 0.08 })
  addBox(ctx, [1.4, 0.3, 0.9], [-0.4, 1.02, -3.2], 0xd8d0c0, { rx: 0.08 })
  addBox(ctx, [4.2, 1.6, 0.25], [-1.5, 1.15, -3.75], 0x2a2018)
  addBox(ctx, [4.4, 0.12, 1.2], [-1.5, 0.98, -3.2], 0x3a2e24)

  // Nightstand and lamp
  addBox(ctx, [1.2, 0.65, 1], [1.4, 0.33, -3.2], 0x2a2018)
  addCylinder(ctx, 0.1, 0.45, [1.4, 0.88, -3.2], 0x1a1a1a)
  addCone(ctx, 0.35, 0.4, [1.4, 1.25, -3.2], 0xd8a45c, { emissive: 0xffb060, emissiveIntensity: 1.4 })
  addBox(ctx, [0.3, 0.05, 0.5], [1.4, 0.7, -2.9], 0x111111)

  // Wardrobe
  addBox(ctx, [2.2, 2.6, 0.8], [3.4, 1.3, -3.6], 0x2a2018)
  addBox(ctx, [0.04, 2.4, 0.05], [3.4, 1.35, -3.18], 0x8a7a5a)
  addSphere(ctx, 0.05, [3.15, 1.35, -3.14], 0xd8b23c, { metalness: 0.8 })
  addSphere(ctx, 0.05, [3.65, 1.35, -3.14], 0xd8b23c, { metalness: 0.8 })

  // Window and curtains
  windowPane(ctx, 3, 2, [2.9, 2.1, 4.4], Math.PI, options.time ?? 'night')
  addBox(ctx, [1, 2.6, 0.12], [1.6, 1.8, 4.3], 0x3a2620)
  addBox(ctx, [1, 2.6, 0.12], [4.2, 1.8, 4.3], 0x3a2620)

  // Desk and chair
  table(ctx, 2.8, 1.4, 2, 1, 0x3a2a1e)
  chair(ctx, 2.8, 2.5, Math.PI)
  addBox(ctx, [0.4, 0.05, 0.3], [2.4, 0.86, 1.4], 0xd8d0bc)

  // Carpet and tv
  addBox(ctx, [6, 0.02, 4], [0, 0.02, 1.5], 0x3a2a2a, { roughness: 1 })
  addBox(ctx, [1.8, 1, 0.1], [-1.5, 1.6, 4.4], 0x0a0a0c)
  addBox(ctx, [2.4, 1.4, 0.06], [0, 1.7, 4.45], 0x0c0c0e)

  // Bathroom door
  addBox(ctx, [1, 2.2, 0.12], [-4.3, 1.1, 1.8], 0x3a2e24, { ry: Math.PI / 2 })
  addSphere(ctx, 0.06, [-4.24, 1.05, 1.4], 0xc9a45c, { metalness: 0.8 })

  return {
    spawn: new THREE.Vector3(0.5, 1.6, 2.8),
    lookAt: new THREE.Vector3(-1, 1.4, -2),
    bounds: { minX: -4.2, maxX: 4.2, minZ: -3.2, maxZ: 3.8 },
  }
}

/* -------------------------------- Precinct ------------------------------ */

function buildPrecinct(ctx: Ctx, options: BuildOptions): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  room(ctx, 22, 15, 4.2, 0x2a2c2e, 0x24262a, { ceiling: 0x17181a })
  addLight(ctx, 'ambient', 0xcfd8e0, 0.55)
  addLight(ctx, 'hemisphere', 0xbcd0e0, 0.5)
  addLight(ctx, 'point', 0xd8e2ea, 40, [-5, 3.6, 0], 20)
  addLight(ctx, 'point', 0xd8e2ea, 40, [6, 3.6, -2], 20)

  // Fluorescent panels
  for (const [x, z] of [
    [-6, -3],
    [0, -3],
    [6, -3],
    [-6, 3],
    [0, 3],
    [6, 3],
  ]) {
    addBox(ctx, [3, 0.08, 0.8], [x, 4.1, z], 0xe8f0f8, { emissive: 0xd8e8f0, emissiveIntensity: 1.4 })
  }

  // Desks
  for (const [x, z, ry] of [
    [-5, -2, 0],
    [0, -2, 0],
    [5, -2, 0],
    [-3, 3, Math.PI],
    [3, 3, Math.PI],
  ]) {
    table(ctx, x, z, 2.8, 1.3, 0x3a3d40)
    chair(ctx, x, z + 1.1, ry)
    addBox(ctx, [0.5, 0.03, 0.7], [x - 0.6, 0.86, z], 0xe0ddd0)
    addBox(ctx, [0.45, 0.3, 0.35], [x + 0.6, 1.0, z], 0x0a0a0c)
    addBox(ctx, [0.42, 0.25, 0.05], [x + 0.6, 1.05, z + 0.22], 0x223344, { emissive: 0x224466, emissiveIntensity: 0.5 })
  }

  // Corkboard with case files
  addBox(ctx, [6, 2.6, 0.1], [0, 2.2, -7.2], 0x6a5236)
  for (let i = 0; i < 9; i++) {
    addBox(ctx, [0.8, 1, 0.02], [-2.3 + (i % 5) * 1.15, 1.8 + Math.floor(i / 5) * 1.1, -7.13], i % 3 === 0 ? 0xd8c9a8 : 0xc0b498, { ry: (i % 2 ? 1 : -1) * 0.03 })
  }
  addBox(ctx, [5.6, 0.03, 0.03], [0, 2.2, -7.08], 0x8a2f2a, { rz: 0.05 })

  // Coffee machine
  addBox(ctx, [1, 1.6, 0.7], [9, 0.8, -5], 0x2a2d30, { metalness: 0.4 })
  addBox(ctx, [0.7, 0.5, 0.5], [9, 1.1, -4.9], 0x111315)
  addBox(ctx, [0.3, 0.3, 0.3], [9, 0.65, -4.6], 0xd8d0c0)
  addCylinder(ctx, 0.18, 0.25, [9, 1.85, -5], 0x3a2a1e)

  // Holding cell door
  addBox(ctx, [2, 2.6, 0.15], [-10.8, 1.3, -4], 0x3a3d40, { metalness: 0.7, roughness: 0.4 })
  addBox(ctx, [1.6, 2.4, 0.05], [-10.8, 1.2, -3.9], 0x1a1c1e)
  for (let i = 0; i < 7; i++) addBox(ctx, [0.08, 2.4, 0.08], [-11.5 + i * 0.24, 1.2, -3.88], 0x4a4d50, { metalness: 0.8 })

  windowPane(ctx, 8, 2, [0, 2.8, 7.4], Math.PI, options.time ?? 'night')
  addBox(ctx, [22, 0.05, 0.05], [0, 1.1, 7.3], 0x3a3d40)

  addSign(ctx, 'HARBOR CITY POLICE', '#9fb6c6', [6, 0.8], [0, 3.6, -7.1])

  return {
    spawn: new THREE.Vector3(0, 1.6, 5.5),
    lookAt: new THREE.Vector3(0, 1.6, -3),
    bounds: { minX: -10, maxX: 10, minZ: -5.8, maxZ: 6.5 },
  }
}

/* ----------------------------- Interrogation ---------------------------- */

function buildInterrogation(ctx: Ctx): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  room(ctx, 7, 6, 3, 0x3a3a36, 0x2a2a26, { ceiling: 0x1e1e1a })
  addLight(ctx, 'ambient', 0xd8d0c0, 0.35)
  addLight(ctx, 'point', 0xffe0b0, 30, [0, 2.5, 0], 9)

  // Cinderblock texture via lines
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 12; col++) {
      addBox(ctx, [0.56, 0.02, 0.02], [-3.36 + col * 0.56 + (row % 2 ? 0.28 : 0), 0.3 + row * 0.28, -2.86], 0x2e2e2a)
    }
  }

  // Table
  table(ctx, 0, 0, 3, 1.4, 0x4a4034)
  addBox(ctx, [0.5, 0.06, 0.7], [0.4, 0.84, 0], 0xd8d0bc)
  addBox(ctx, [0.35, 0.05, 0.55], [-0.4, 0.84, 0.1], 0x8a2f2a)
  addCylinder(ctx, 0.02, 0.35, [0.8, 0.98, -0.2], 0x111111)
  addCone(ctx, 0.22, 0.28, [0.8, 1.2, -0.2], 0xe0c080, { emissive: 0xffe0a0, emissiveIntensity: 1.4 })

  chair(ctx, 0, -1.6, 0)
  chair(ctx, 0, 1.6, Math.PI, 0x22252a)

  // Mirror
  addBox(ctx, [4, 2.2, 0.1], [0, 1.7, -2.86], 0x0a1418, { metalness: 0.9, roughness: 0.1 })
  addBox(ctx, [4.2, 0.12, 0.14], [0, 2.86, -2.84], 0x15171a)
  addBox(ctx, [4.2, 0.12, 0.14], [0, 0.56, -2.84], 0x15171a)
  addBox(ctx, [0.12, 2.4, 0.14], [-2.1, 1.7, -2.84], 0x15171a)
  addBox(ctx, [0.12, 2.4, 0.14], [2.1, 1.7, -2.84], 0x15171a)

  // Door
  addBox(ctx, [1.1, 2.3, 0.12], [3.2, 1.15, 1.5], 0x2a2a26, { ry: -Math.PI / 2 })
  addSphere(ctx, 0.06, [3.14, 1.1, 1.1], 0xc9a45c, { metalness: 0.8 })

  // Evidence box
  addBox(ctx, [0.8, 0.3, 0.5], [-2.2, 0.15, 1.8], 0x8a6a3a)
  addBox(ctx, [0.4, 0.05, 0.3], [-2.2, 0.32, 1.8], 0xd8d0bc)

  return {
    spawn: new THREE.Vector3(0, 1.6, 1.9),
    lookAt: new THREE.Vector3(0, 1.4, -1),
    bounds: { minX: -2.8, maxX: 2.8, minZ: -1.8, maxZ: 2.2 },
  }
}

/* ------------------------------- Corridor ------------------------------- */

function buildCorridor(ctx: Ctx): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  room(ctx, 4, 18, 3, 0x2a2a28, 0x1e1e1c, { ceiling: 0x141412 })
  addLight(ctx, 'ambient', 0xc8c0b0, 0.25)
  addLight(ctx, 'point', 0xffd9a0, 18, [0, 2.4, -4], 8)
  addLight(ctx, 'point', 0xffd9a0, 18, [0, 2.4, 4], 8)

  // Ceiling lights with flicker
  const lamps: THREE.Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const lamp = addBox(ctx, [0.8, 0.08, 0.25], [0, 2.9, -7.5 + i * 3], 0xe0d0b0, { emissive: 0xffe0b0, emissiveIntensity: 1.2 })
    lamps.push(lamp)
  }
  ctx.updaters.push((elapsed) => {
    lamps.forEach((lamp, index) => {
      if (index === 2) {
        const flicker = Math.sin(elapsed * 17 + index) > 0.85 ? 0.3 : 1.3
        const m = lamp.material as THREE.MeshStandardMaterial
        m.emissiveIntensity = flicker
      }
    })
  })

  // Doors
  for (let i = 0; i < 5; i++) {
    const z = -6 + i * 3
    addBox(ctx, [0.12, 2.2, 1], [-1.94, 1.1, z], 0x3a3028)
    addSphere(ctx, 0.05, [-1.85, 1.05, z + 0.35], 0xc9a45c, { metalness: 0.8 })
    addBox(ctx, [0.12, 2.2, 1], [1.94, 1.1, z + 1.5], 0x322a24)
  }

  // Elevator at end
  addBox(ctx, [2.4, 2.8, 0.15], [0, 1.4, -8.9], 0x3a3730, { metalness: 0.7, roughness: 0.35 })
  addBox(ctx, [1, 2.4, 0.05], [-0.55, 1.2, -8.8], 0x15171a, { metalness: 0.9 })
  addBox(ctx, [1, 2.4, 0.05], [0.55, 1.2, -8.8], 0x15171a, { metalness: 0.9 })
  addSphere(ctx, 0.07, [0, 2.6, -8.78], 0xd8b23c, { emissive: 0xd8b23c, emissiveIntensity: 1.2 })

  // Exit sign
  addBox(ctx, [1, 0.35, 0.08], [0, 2.5, 8.9], 0x1a3a1a, { emissive: 0x2a8a2a, emissiveIntensity: 1.5 })

  // Mop bucket
  addBox(ctx, [0.5, 0.5, 0.5], [1.4, 0.25, 3], 0x4a5a2a)
  addCylinder(ctx, 0.03, 1.2, [1.4, 0.9, 3], 0x6a5a3a, { rz: 0.1 })

  return {
    spawn: new THREE.Vector3(0, 1.6, 6.5),
    lookAt: new THREE.Vector3(0, 1.6, -2),
    bounds: { minX: -1.6, maxX: 1.6, minZ: -7.5, maxZ: 7.5 },
  }
}

/* --------------------------------- Docks -------------------------------- */

function buildDocks(ctx: Ctx): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  addLight(ctx, 'hemisphere', 0x22303a, 0.5)
  addLight(ctx, 'ambient', 0x0e1418, 0.6)
  addLight(ctx, 'point', 0xffa64d, 38, [-6, 6, -8], 24)
  addLight(ctx, 'point', 0x4a6a8a, 20, [8, 5, 6], 18)

  // Ground
  addBox(ctx, [60, 0.2, 60], [0, -0.1, 0], 0x1b1c1a, { roughness: 0.7 })
  addBox(ctx, [20, 0.02, 12], [0, 0.02, 4], 0x22282a, { roughness: 0.15, metalness: 0.5 })

  // Containers
  const colors = [0x4a2f2a, 0x26363a, 0x3a3a26, 0x2a2a3a, 0x3a2a36]
  for (let i = 0; i < 8; i++) {
    const x = -18 + (i % 4) * 7
    const z = -8 - Math.floor(i / 4) * 8
    const color = colors[i % colors.length]
    addBox(ctx, [6, 2.6, 2.6], [x, 1.3, z], color)
    addBox(ctx, [6, 2.6, 2.6], [x, 3.9, z], color)
    for (let r = 0; r < 8; r++) addBox(ctx, [0.08, 2.4, 2.62], [x - 2.7 + r * 0.75, 1.3, z], 0x111111)
  }

  // Warehouse
  addBox(ctx, [26, 9, 10], [0, 4.5, -24], 0x1e2224)
  addBox(ctx, [8, 4.5, 0.3], [0, 2.25, -18.9], 0x2a2e30)
  addBox(ctx, [6, 3.5, 0.2], [0, 1.75, -18.7], 0x14181a)
  addSign(ctx, 'NORTHLINE FREIGHT', '#c9a45c', [7, 1.2], [0, 6.5, -18.6])

  // Crane silhouette
  addBox(ctx, [1.4, 18, 1.4], [-14, 9, -12], 0x15181a)
  addBox(ctx, [22, 0.8, 0.8], [-6, 17, -12], 0x15181a)
  addBox(ctx, [0.3, 7, 0.3], [3, 13.5, -12], 0x15181a)
  addBox(ctx, [2, 0.6, 2], [3, 9.8, -12], 0x15181a)
  addCylinder(ctx, 0.08, 6, [3, 6.8, -12], 0x111111)

  // Lamp poles
  for (const x of [-10, 6, 18]) {
    addCylinder(ctx, 0.15, 8, [x, 4, -2], 0x14181a)
    addBox(ctx, [1.2, 0.2, 0.4], [x, 8, -2], 0x24282a)
    addSphere(ctx, 0.25, [x, 7.9, -2], 0xffc27a, { emissive: 0xffa64d, emissiveIntensity: 2.2 })
  }

  // Puddles
  for (const [x, z, w, d] of [
    [-4, 6, 5, 3],
    [8, -2, 4, 2.5],
    [-9, -5, 6, 3],
  ]) {
    addBox(ctx, [w, 0.015, d], [x, 0.03, z], 0x111c22, { roughness: 0.05, metalness: 0.8 })
  }

  // Distant ferry lights
  for (let i = 0; i < 5; i++) {
    addSphere(ctx, 0.15, [-20 + i * 4, 3 + (i % 2), -38], 0xffd9a0, { emissive: 0xffc070, emissiveIntensity: 1.4 })
  }

  return {
    spawn: new THREE.Vector3(0, 1.6, 9),
    lookAt: new THREE.Vector3(0, 2, -8),
    bounds: { minX: -20, maxX: 20, minZ: -6, maxZ: 10 },
  }
}

/* --------------------------------- Ferry -------------------------------- */

function buildFerry(ctx: Ctx): { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] } {
  addLight(ctx, 'hemisphere', 0x2a3a4a, 0.5)
  addLight(ctx, 'point', 0xffc27a, 30, [0, 4, 0], 16)

  // Deck
  addBox(ctx, [18, 0.3, 26], [0, -0.15, 0], 0x2a2a26, { roughness: 0.8 })
  // Water
  const water = addBox(ctx, [80, 0.2, 80], [0, -1.2, 0], 0x0a1620, { roughness: 0.2, metalness: 0.7 })
  ctx.updaters.push((elapsed) => {
    water.position.y = -1.2 + Math.sin(elapsed * 0.5) * 0.06
  })

  // Railings
  for (const x of [-8.8, 8.8]) {
    addBox(ctx, [0.12, 0.12, 26], [x, 1.1, 0], 0x3a3d40)
    addBox(ctx, [0.12, 0.12, 26], [x, 0.55, 0], 0x3a3d40)
    for (let i = 0; i < 12; i++) addCylinder(ctx, 0.05, 1.1, [x, 0.55, -12 + i * 2.2], 0x3a3d40)
  }

  // Cabin
  addBox(ctx, [10, 3.2, 8], [0, 1.6, -6], 0x33302a)
  addBox(ctx, [9, 2.2, 0.2], [0, 1.5, -1.95], 0x1a2026, { emissive: 0xffc070, emissiveIntensity: 0.35 })
  for (let i = 0; i < 5; i++) addBox(ctx, [1.4, 1.6, 0.15], [-3.6 + i * 1.8, 1.5, -2], 0x141a1e, { emissive: 0x6a4a2a, emissiveIntensity: 0.4 })
  addBox(ctx, [3, 2.4, 0.2], [0, 1.2, 2.1], 0x14181c)
  addSign(ctx, 'KESTREL FERRY', '#c9a45c', [4, 0.7], [0, 3.6, -2.1])

  // Benches
  for (const z of [3, 7]) {
    addBox(ctx, [5, 0.15, 0.7], [0, 0.5, z], 0x3a2a1e)
    addBox(ctx, [5, 0.6, 0.1], [0, 0.85, z - 0.3], 0x3a2a1e)
  }

  // Bollards
  for (const x of [-7, 7]) addCylinder(ctx, 0.18, 0.5, [x, 0.25, 10], 0x1a1a1a)

  return {
    spawn: new THREE.Vector3(0, 1.6, 10),
    lookAt: new THREE.Vector3(0, 1.6, 0),
    bounds: { minX: -8, maxX: 8, minZ: -1, maxZ: 12 },
  }
}

/* ------------------------------ Entry point ----------------------------- */

export function buildLocation(preset: LocationPreset, options: BuildOptions = {}): BuiltLocation {
  const ctx: Ctx = { root: new THREE.Group(), updaters: [], disposables: [] }
  let result: { spawn: THREE.Vector3; lookAt: THREE.Vector3; bounds: BuiltLocation['bounds'] }

  switch (preset) {
    case 'pier':
      result = buildPier(ctx)
      break
    case 'hotel-lobby':
      result = buildHotelLobby(ctx, options)
      break
    case 'hotel-office':
      result = buildHotelOffice(ctx, options)
      break
    case 'hotel-room':
      result = buildHotelRoom(ctx, options)
      break
    case 'precinct':
      result = buildPrecinct(ctx, options)
      break
    case 'interrogation':
      result = buildInterrogation(ctx)
      break
    case 'corridor':
      result = buildCorridor(ctx)
      break
    case 'docks':
      result = buildDocks(ctx)
      break
    case 'ferry':
      result = buildFerry(ctx)
      break
  }

  return {
    group: ctx.root,
    ...result,
    update: (elapsed, dt) => {
      for (const updater of ctx.updaters) updater(elapsed, dt)
    },
    dispose: () => {
      for (const item of ctx.disposables) item.dispose()
    },
  }
}
