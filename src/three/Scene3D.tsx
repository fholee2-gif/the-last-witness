import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import * as THREE from 'three'
import type { CameraShot, LocationDef } from '../game/types'
import { buildLocation, type BuiltLocation } from './builders'

export interface HotspotMarker {
  id: string
  label: string
  position: [number, number, number]
  done?: boolean
}

interface Scene3DProps {
  location: LocationDef
  mode: 'cinematic' | 'explore'
  shot?: CameraShot
  hotspots?: HotspotMarker[]
  onHotspot?: (id: string) => void
  cameraMode: 'first' | 'third'
  reduceMotion?: boolean
  paused?: boolean
  className?: string
}

interface World {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  built: BuiltLocation
  player: THREE.Group
  avatar: THREE.Group
  markers: THREE.Group
  markerMeshes: THREE.Object3D[]
  yaw: number
  pitch: number
  keys: Set<string>
  joystick: { x: number; y: number }
  raycaster: THREE.Raycaster
  pointer: THREE.Vector2
  elapsed: number
  moveAmount: number
  setMarkers: (list: HotspotMarker[]) => void
  setCameraMode: (mode: 'first' | 'third') => void
  dispose: () => void
}

function buildAvatar(): THREE.Group {
  const group = new THREE.Group()
  const coat = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0x1c232b, roughness: 0.9 }),
  )
  coat.position.y = 0.72
  group.add(coat)
  const shoulders = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.22, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x232b34, roughness: 0.9 }),
  )
  shoulders.position.y = 1.22
  group.add(shoulders)
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x9a7a62, roughness: 0.8 }),
  )
  head.position.y = 1.42
  group.add(head)
  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0x11151a, roughness: 0.8 }),
  )
  brim.position.y = 1.5
  group.add(brim)
  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.13, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0x151a20, roughness: 0.8 }),
  )
  hat.position.y = 1.58
  group.add(hat)
  return group
}

function makeMarkers(world: World, list: HotspotMarker[]): void {
  for (const child of [...world.markers.children]) {
    world.markers.remove(child)
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      }
    })
  }
  world.markerMeshes = []
  list.forEach((marker, index) => {
    if (marker.done) return
    const group = new THREE.Group()
    group.position.set(...marker.position)
    group.userData.hotspotId = marker.id
    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xe0b45c, transparent: true, opacity: 0.9, depthTest: false })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 32), ringMaterial)
    ring.userData.hotspotId = marker.id
    ring.renderOrder = 10
    const coreMaterial = new THREE.MeshBasicMaterial({ color: 0xffe6b0, transparent: true, opacity: 1, depthTest: false })
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), coreMaterial)
    core.userData.hotspotId = marker.id
    core.renderOrder = 11
    group.add(ring, core)
    group.userData.phase = index * 0.9
    world.markers.add(group)
    world.markerMeshes.push(group)
  })
}

export function Scene3D({
  location,
  mode,
  shot,
  hotspots,
  onHotspot,
  cameraMode,
  reduceMotion = false,
  paused = false,
  className,
}: Scene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<World | null>(null)
  const propsRef = useRef({ mode, shot, onHotspot, cameraMode, reduceMotion, paused })
  propsRef.current = { mode, shot, onHotspot, cameraMode, reduceMotion, paused }
  const joystickRef = useRef<HTMLDivElement>(null)
  const knobRef = useRef<HTMLDivElement>(null)
  const isTouchRef = useRef(false)

  useEffect(() => {
    isTouchRef.current = window.matchMedia('(pointer: coarse)').matches
  }, [])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    const scene = new THREE.Scene()
    const preset = location.preset
    const time = location.time ?? 'night'
    const weather = location.weather ?? (preset === 'pier' || preset === 'docks' || preset === 'ferry' ? 'rain' : 'clear')
    const exterior = preset === 'pier' || preset === 'docks' || preset === 'ferry'
    const background = new THREE.Color(exterior ? (time === 'dusk' ? 0x2a1c22 : 0x090d12) : 0x0c0d0e)
    scene.background = background
    scene.fog = new THREE.Fog(background.getHex(), exterior ? 10 : 7, exterior ? 46 : 32)

    const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 140)
    camera.rotation.order = 'YXZ'
    const renderer = new THREE.WebGLRenderer({
      antialias: !isTouchRef.current,
      powerPreference: 'high-performance',
      alpha: false,
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    mount.appendChild(renderer.domElement)

    const built = buildLocation(preset, { time, weather })
    scene.add(built.group)

    const spawn = location.spawn ? new THREE.Vector3(...location.spawn) : built.spawn
    const lookAt = location.look ? new THREE.Vector3(...location.look) : built.lookAt
    const bounds = location.bounds ?? built.bounds

    const player = new THREE.Group()
    player.position.set(spawn.x, 0, spawn.z)
    scene.add(player)

    const avatar = buildAvatar()
    player.add(avatar)
    avatar.visible = propsRef.current.cameraMode === 'third'

    const markers = new THREE.Group()
    scene.add(markers)

    const dx = lookAt.x - spawn.x
    const dz = lookAt.z - spawn.z
    const horizontal = Math.hypot(dx, dz) || 1
    const yaw = Math.atan2(-dx, -dz)
    const pitch = Math.atan2(lookAt.y - 1.6, horizontal)

    const world: World = {
      scene,
      camera,
      renderer,
      built,
      player,
      avatar,
      markers,
      markerMeshes: [],
      yaw,
      pitch,
      keys: new Set(),
      joystick: { x: 0, y: 0 },
      raycaster: new THREE.Raycaster(),
      pointer: new THREE.Vector2(),
      elapsed: 0,
      moveAmount: 0,
      setMarkers: (list) => makeMarkers(world, list),
      setCameraMode: (next) => {
        avatar.visible = next === 'third' && propsRef.current.mode === 'explore'
      },
      dispose: () => {
        built.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      },
    }
    worldRef.current = world
    makeMarkers(world, hotspots ?? [])

    // Rain
    let rain: THREE.Points | null = null
    let rainPositions: Float32Array | null = null
    if (weather === 'rain') {
      const count = 900
      const positions = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 30
        positions[i * 3 + 1] = Math.random() * 16
        positions[i * 3 + 2] = (Math.random() - 0.5) * 30
      }
      const rainGeometry = new THREE.BufferGeometry()
      rainGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const rainMaterial = new THREE.PointsMaterial({ color: 0x9fb6c6, size: 0.045, transparent: true, opacity: 0.5, depthWrite: false })
      rain = new THREE.Points(rainGeometry, rainMaterial)
      rainPositions = positions
      scene.add(rain)
    }

    // Lightning
    const lightning = new THREE.PointLight(0xbfd4ff, 0, 60, 2)
    lightning.position.set(0, 14, 0)
    scene.add(lightning)
    let nextFlash = 8 + Math.random() * 14
    let flashPower = 0

    const resize = () => {
      const width = mount.clientWidth || 1
      const height = mount.clientHeight || 1
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(mount)

    const forward = new THREE.Vector3()
    const right = new THREE.Vector3()
    const move = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const fromVec = new THREE.Vector3()
    const toVec = new THREE.Vector3()
    const lookFromVec = new THREE.Vector3()
    const lookToVec = new THREE.Vector3()
    const lookTarget = new THREE.Vector3()

    let dragging = false
    let dragMoved = 0
    let dragStart = 0
    let lastX = 0
    let lastY = 0

    const onPointerDown = (event: PointerEvent) => {
      dragging = true
      dragMoved = 0
      dragStart = performance.now()
      lastX = event.clientX
      lastY = event.clientY
      renderer.domElement.setPointerCapture(event.pointerId)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return
      const dx = event.clientX - lastX
      const dy = event.clientY - lastY
      lastX = event.clientX
      lastY = event.clientY
      dragMoved += Math.abs(dx) + Math.abs(dy)
      if (propsRef.current.mode !== 'explore') return
      world.yaw -= dx * 0.0036
      world.pitch = THREE.MathUtils.clamp(world.pitch - dy * 0.0032, -1.15, 1.15)
    }
    const onPointerUp = (event: PointerEvent) => {
      const wasDragging = dragging
      dragging = false
      if (!wasDragging || dragMoved > 9 || performance.now() - dragStart > 700) return
      if (propsRef.current.mode !== 'explore') return
      const rect = renderer.domElement.getBoundingClientRect()
      world.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      world.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      world.raycaster.setFromCamera(world.pointer, camera)
      const hits = world.raycaster.intersectObjects(world.markerMeshes, true)
      if (hits.length > 0) {
        let target: THREE.Object3D | null = hits[0].object
        while (target && !target.userData.hotspotId) target = target.parent
        const id = target?.userData.hotspotId as string | undefined
        if (id) propsRef.current.onHotspot?.(id)
      }
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointercancel', () => {
      dragging = false
    })

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        world.keys.add(key)
        event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      world.keys.delete(event.key.toLowerCase())
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let frame = 0
    let lastTime = performance.now()
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      if (propsRef.current.paused) return
      world.elapsed += dt
      built.update(world.elapsed, dt)

      // Rain fall
      if (rain && rainPositions) {
        for (let i = 0; i < rainPositions.length; i += 3) {
          rainPositions[i + 1] -= dt * 11
          if (rainPositions[i + 1] < 0) rainPositions[i + 1] += 16
        }
        ;(rain.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
        rain.position.x = camera.position.x
        rain.position.z = camera.position.z
      }

      // Lightning
      nextFlash -= dt
      if (nextFlash <= 0) {
        flashPower = 1
        nextFlash = 10 + Math.random() * 18
      }
      flashPower = Math.max(0, flashPower - dt * 3)
      lightning.intensity = flashPower * 140

      const current = propsRef.current
      if (current.mode === 'cinematic' && current.shot) {
        const cameraShot = current.shot
        const seconds = Math.max(0.5, cameraShot.seconds ?? 10)
        const t = current.reduceMotion ? 1 : Math.min(1, world.elapsed / seconds)
        const ease = t * t * (3 - 2 * t)
        fromVec.set(...cameraShot.from)
        toVec.set(...cameraShot.to)
        lookFromVec.set(...cameraShot.lookFrom)
        lookToVec.set(...cameraShot.lookTo)
        camera.position.lerpVectors(fromVec, toVec, ease)
        lookTarget.lerpVectors(lookFromVec, lookToVec, ease)
        if (!current.reduceMotion) {
          camera.position.y += Math.sin(world.elapsed * 0.7) * 0.015
          lookTarget.x += Math.sin(world.elapsed * 0.4) * 0.02
        }
        camera.lookAt(lookTarget)
      } else {
        // Explore movement
        const keys = world.keys
        const inputX = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + world.joystick.x
        const inputZ = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - world.joystick.y
        camera.getWorldDirection(forward)
        forward.y = 0
        if (forward.lengthSq() < 0.0001) forward.set(0, 0, -1)
        forward.normalize()
        right.crossVectors(forward, up).normalize()
        move.set(0, 0, 0).addScaledVector(forward, inputZ).addScaledVector(right, inputX)
        if (move.lengthSq() > 1) move.normalize()
        const moving = move.lengthSq() > 0.01
        world.moveAmount = THREE.MathUtils.lerp(world.moveAmount, moving ? 1 : 0, dt * 8)
        if (moving) {
          player.position.addScaledVector(move, dt * 2.5)
          player.position.x = THREE.MathUtils.clamp(player.position.x, bounds.minX, bounds.maxX)
          player.position.z = THREE.MathUtils.clamp(player.position.z, bounds.minZ, bounds.maxZ)
          const targetYaw = Math.atan2(-move.x, -move.z)
          let delta = targetYaw - player.rotation.y
          while (delta > Math.PI) delta -= Math.PI * 2
          while (delta < -Math.PI) delta += Math.PI * 2
          player.rotation.y += delta * Math.min(1, dt * 10)
        }
        avatar.position.y = Math.abs(Math.sin(world.elapsed * 9)) * 0.05 * world.moveAmount

        camera.rotation.set(world.pitch, world.yaw, 0)
        if (current.cameraMode === 'third') {
          const offset = new THREE.Vector3(0, 0, 3.4).applyEuler(camera.rotation)
          camera.position.set(player.position.x - offset.x, 1.75 - offset.y, player.position.z - offset.z)
        } else {
          camera.position.set(player.position.x, 1.6 + Math.sin(world.elapsed * 9) * 0.025 * world.moveAmount, player.position.z)
        }
      }

      // Marker pulse and billboard
      for (const marker of world.markerMeshes) {
        const phase = (marker.userData.phase as number) ?? 0
        const pulse = 1 + Math.sin(world.elapsed * 3 + phase) * 0.14
        marker.scale.setScalar(pulse)
        marker.quaternion.copy(camera.quaternion)
      }

      renderer.render(scene, camera)
    }
    frame = requestAnimationFrame(loop)

    world.dispose = () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      if (rain) {
        rain.geometry.dispose()
        ;(rain.material as THREE.Material).dispose()
        scene.remove(rain)
      }
      for (const marker of markers.children) {
        marker.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose()
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
            else obj.material.dispose()
          }
        })
      }
      avatar.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
      built.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      worldRef.current = null
    }

    return () => world.dispose()
    // The 3D world is rebuilt only when the location itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.preset, location.time, location.weather])

  // Update markers without rebuilding the world
  useEffect(() => {
    worldRef.current?.setMarkers(hotspots ?? [])
  }, [hotspots])

  useEffect(() => {
    worldRef.current?.setCameraMode(cameraMode)
  }, [cameraMode, mode])

  // Touch joystick
  const joystickPointer = useRef<number | null>(null)
  const handleJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!joystickRef.current || !knobRef.current) return
    const rect = joystickRef.current.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    let dx = (event.clientX - cx) / (rect.width / 2)
    let dy = (event.clientY - cy) / (rect.height / 2)
    const length = Math.hypot(dx, dy)
    if (length > 1) {
      dx /= length
      dy /= length
    }
    knobRef.current.style.transform = `translate(${dx * 28}px, ${dy * 28}px)`
    const world = worldRef.current
    if (world) {
      world.joystick.x = dx
      world.joystick.y = dy
    }
  }
  const resetJoystick = () => {
    joystickPointer.current = null
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)'
    const world = worldRef.current
    if (world) {
      world.joystick.x = 0
      world.joystick.y = 0
    }
  }

  return (
    <div className={`scene3d ${className ?? ''}`} ref={mountRef}>
      {mode === 'explore' && (
        <div
          className="joystick"
          ref={joystickRef}
          onPointerDown={(event) => {
            joystickPointer.current = event.pointerId
            event.currentTarget.setPointerCapture(event.pointerId)
            handleJoystick(event)
          }}
          onPointerMove={(event) => {
            if (joystickPointer.current === event.pointerId) handleJoystick(event)
          }}
          onPointerUp={resetJoystick}
          onPointerCancel={resetJoystick}
          aria-hidden="true"
        >
          <div className="joystick-knob" ref={knobRef} />
        </div>
      )}
    </div>
  )
}
