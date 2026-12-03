import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { runtime } from '../state/runtime'
import { sampleChoreography } from './choreography'

/* ──────────────────────────────────────────────────────────────────────────
 *  CameraRig
 *  · Trayectoria por sección (keyframes + smootherstep) con un arco suave
 *    entre secciones para que la cámara "respire" en cada transición
 *  · Interpolación con THREE.MathUtils.damp (λ = 5 → delta * 5)
 *  · Parallax sutil con el puntero (se atenúa mientras se inspecciona)
 * ────────────────────────────────────────────────────────────────────────── */

export function CameraRig() {
  const look = useRef(new THREE.Vector3(0, -0.15, 0))
  const goal = useRef(new THREE.Vector3())
  const first = useRef(true)

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const cam = state.camera
    const aspect = state.size.width / state.size.height
    const stage = runtime.scroll.stage
    const c = sampleChoreography(stage, aspect)

    // arco entre secciones: eleva y separa levemente la cámara a mitad de tramo
    const frac = stage - Math.floor(stage)
    const arc = Math.sin(Math.PI * frac) * (stage < 5 ? 1 : 0)
    const parallax = runtime.drag.active ? 0.2 : 1
    const px = runtime.pointer.x * 0.28 * parallax
    const py = runtime.pointer.y * 0.16 * parallax

    goal.current.set(c.cam[0] + px, c.cam[1] + py + arc * 0.35, c.cam[2] + arc * 0.45)

    if (first.current) {
      cam.position.copy(goal.current)
      look.current.set(...c.target)
      first.current = false
    }

    cam.position.x = THREE.MathUtils.damp(cam.position.x, goal.current.x, 5, delta)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, goal.current.y, 5, delta)
    cam.position.z = THREE.MathUtils.damp(cam.position.z, goal.current.z, 5, delta)
    look.current.x = THREE.MathUtils.damp(look.current.x, c.target[0], 5, delta)
    look.current.y = THREE.MathUtils.damp(look.current.y, c.target[1], 5, delta)
    look.current.z = THREE.MathUtils.damp(look.current.z, c.target[2], 5, delta)
    cam.lookAt(look.current)
  })

  return null
}
