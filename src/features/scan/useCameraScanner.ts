import { useCallback, useEffect, useRef, useState } from 'react'
import { decodeFrame, preloadDecoder } from './decoder'

export type CameraState = 'idle' | 'starting' | 'scanning' | 'denied' | 'unavailable' | 'error'

/**
 * Camera loop: getUserMedia (rear camera), grab a centred square of each frame onto a canvas,
 * decode with zxing-wasm. Repeats of the same value within `cooldown` ms are ignored. Torch is
 * offered when the track supports it.
 */
export function useCameraScanner(onDecode: (text: string) => void, cooldown = 2500) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const raf = useRef<number | null>(null)
  const busy = useRef(false)
  const last = useRef<{ text: string; at: number } | null>(null)
  const onDecodeRef = useRef(onDecode)
  // Bumped by stop(): a start() still awaiting the camera must not attach afterwards.
  const generation = useRef(0)
  const [state, setState] = useState<CameraState>('idle')
  const [torch, setTorch] = useState<{ supported: boolean; on: boolean }>({ supported: false, on: false })

  useEffect(() => {
    onDecodeRef.current = onDecode
  }, [onDecode])

  const stop = useCallback(() => {
    generation.current += 1
    if (raf.current) cancelAnimationFrame(raf.current)
    raf.current = null
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    if (video.current) video.current.srcObject = null
    setTorch({ supported: false, on: false })
    setState((s) => (s === 'scanning' || s === 'starting' ? 'idle' : s))
  }, [])

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setState('unavailable')
    setState('starting')
    preloadDecoder()
    const gen = ++generation.current
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      if (gen !== generation.current || !video.current) {
        s.getTracks().forEach((track) => track.stop())
        return
      }
      stream.current = s
      const v = video.current
      v.srcObject = s
      await v.play()
      const track = s.getVideoTracks()[0]
      const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean }
      setTorch({ supported: !!caps.torch, on: false })
      setState('scanning')

      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      const tick = async () => {
        raf.current = requestAnimationFrame(tick)
        if (busy.current || v.readyState < 2) return
        busy.current = true
        try {
          // Decode a centred square: faster than the full frame and matches the on-screen guide.
          const size = Math.min(v.videoWidth, v.videoHeight) * 0.7
          canvas.width = canvas.height = Math.round(Math.min(size, 640))
          ctx.drawImage(v, (v.videoWidth - size) / 2, (v.videoHeight - size) / 2, size, size, 0, 0, canvas.width, canvas.height)
          const text = await decodeFrame(ctx.getImageData(0, 0, canvas.width, canvas.height))
          const now = Date.now()
          if (gen === generation.current && text && !(last.current?.text === text && now - last.current.at < cooldown)) {
            last.current = { text, at: now }
            navigator.vibrate?.(60)
            onDecodeRef.current(text)
          }
        } catch {
          // A failed frame is normal (blur, glare); keep scanning.
        } finally {
          busy.current = false
        }
      }
      raf.current = requestAnimationFrame(tick)
    } catch (e) {
      stop()
      const name = (e as DOMException)?.name
      setState(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'unavailable' : 'error')
    }
  }, [cooldown, stop])

  const toggleTorch = useCallback(async () => {
    const track = stream.current?.getVideoTracks()[0]
    if (!track) return
    const on = !torch.on
    try {
      await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] })
      setTorch((t) => ({ ...t, on }))
    } catch {
      setTorch({ supported: false, on: false })
    }
  }, [torch.on])

  // Release the camera when the page unmounts or the tab is hidden.
  useEffect(() => {
    const onHide = () => document.hidden && stop()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      stop()
    }
  }, [stop])

  return { video, state, start, stop, torch, toggleTorch }
}
