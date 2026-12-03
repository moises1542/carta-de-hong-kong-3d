import { Component, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveEvents, PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import { selectActiveDish, useStore } from '../state/store'
import { CameraRig } from './CameraRig'
import { DiningStage } from './DiningStage'
import { DishShowcase3D } from './DishShowcase3D'
import { disposeAll } from './resources'

/* ──────────────────────────────────────────────────────────────────────────
 *  SceneCanvas — Canvas R3F
 *  · ULTRA: dpr [1, 2] adaptativo, sombras suaves, reflejos y post-procesado
 *  · ECO:   dpr 1, sin sombras ni post-procesado
 *  · PerformanceMonitor baja el dpr si caen los FPS
 *  · Fallback elegante si WebGL no está disponible o el contexto falla
 * ────────────────────────────────────────────────────────────────────────── */

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function Fallback() {
  const dish = useStore(selectActiveDish)
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      <div
        className="absolute inset-0 opacity-70 transition-[background] duration-700"
        style={{
          background: `radial-gradient(60% 50% at 50% 45%, ${dish.primary}55 0%, transparent 70%), radial-gradient(40% 40% at 70% 60%, ${dish.secondary}40 0%, transparent 70%)`,
        }}
      />
      <div className="absolute left-1/2 top-1/2 h-[42vmin] w-[42vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-[radial-gradient(circle_at_40%_35%,#efe7dc_0%,#cbbfae_55%,#6f604f_100%)] shadow-[0_40px_120px_rgba(0,0,0,0.6)]">
        <div
          className="absolute inset-[22%] rounded-full"
          style={{ background: `radial-gradient(circle at 40% 35%, ${dish.secondary}, ${dish.primary} 60%, #2a0d08)` }}
        />
      </div>
      <p className="absolute inset-x-0 top-[14%] text-center font-display text-[clamp(4rem,17vw,15rem)] font-semibold leading-none text-bone/80" aria-hidden>
        HONG KONG,
      </p>
      <p className="absolute bottom-6 left-1/2 -translate-x-1/2 font-grotesk text-[10px] tracking-label text-ash">
        VISTA SIMPLIFICADA · WEBGL NO DISPONIBLE
      </p>
    </div>
  )
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn('[HONG KONG] Escena 3D desactivada:', err)
  }
  render() {
    return this.state.failed ? <Fallback /> : this.props.children
  }
}

function PostFX() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.85} luminanceSmoothing={0.25} radius={0.7} />
      <Vignette offset={0.22} darkness={0.78} eskil={false} />
      <Noise opacity={0.028} blendFunction={BlendFunction.OVERLAY} premultiply />
    </EffectComposer>
  )
}

export function SceneCanvas() {
  const quality = useStore((s) => s.settings.quality)
  const [supported] = useState(hasWebGL)
  const [dpr, setDpr] = useState(() => Math.min(2, window.devicePixelRatio || 1))
  const [lost, setLost] = useState(false)

  useEffect(() => () => disposeAll(), [])

  if (!supported || lost) return <Fallback />

  const ultra = quality === 'ULTRA'
  return (
    <SceneErrorBoundary>
      <Canvas
        className="!absolute inset-0"
        style={{ touchAction: 'pan-y' }}
        shadows={ultra ? 'soft' : false}
        dpr={ultra ? [1, dpr] : 1}
        camera={{ fov: 38, near: 0.1, far: 80, position: [0, 0.25, 5.5] }}
        gl={{ antialias: !ultra, powerPreference: 'high-performance', alpha: false, stencil: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          gl.setClearColor('#090807')
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            setLost(true)
          })
        }}
        fallback={<Fallback />}
      >
        <PerformanceMonitor
          onChange={({ factor }) => setDpr(Math.round((1 + factor) * 10) / 10)}
          onFallback={() => setDpr(1)}
        />
        <AdaptiveEvents />
        <Suspense fallback={null}>
          <DiningStage />
          <DishShowcase3D />
          <CameraRig />
          {ultra && <PostFX />}
        </Suspense>
      </Canvas>
    </SceneErrorBoundary>
  )
}
