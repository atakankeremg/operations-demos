import React, { useEffect, useRef } from 'react'

/**
 * Saha zemininde akan rüzgâr alanı.
 *
 * Parçacıklar tek bir canvas'a çizilir; türbin başına DOM düğümü eklemek
 * yerine burada toplanması, on iki türbinli sahada bile kare süresini
 * sabit tutar. Parçacık sayısı alanla ölçeklenir ve üst sınırı vardır:
 * geniş ekranda da kare başına iş aynı kalır.
 */
export function WindField({ speed, paused }: { speed: number; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const speedRef = useRef(speed)
  speedRef.current = speed

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let width = 0
    let height = 0
    let particles: { x: number; y: number; len: number; drift: number; alpha: number }[] = []
    let frame = 0

    const seed = () => {
      const area = width * height
      const count = Math.min(150, Math.max(40, Math.round(area / 9000)))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 22 + Math.random() * 62,
        drift: 0.55 + Math.random() * 0.9,
        alpha: 0.1 + Math.random() * 0.26
      }))
    }

    const paint = () => {
      context.clearRect(0, 0, width, height)
      context.lineCap = 'round'
      context.lineWidth = 1.1
      for (const particle of particles) {
        context.strokeStyle = `rgba(20, 112, 124, ${particle.alpha})`
        context.beginPath()
        context.moveTo(particle.x, particle.y)
        context.lineTo(particle.x - particle.len, particle.y + particle.len * 0.17)
        context.stroke()
      }
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      // Retina'da iki kat piksel yerine 1.5 ile sınırlanır: netlik yeterli,
      // doldurulacak piksel sayısı belirgin biçimde az.
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      seed()
      // Durdurulmuşsa tek kare burada çizilir: ölçü sonradan gelse de alan boş kalmaz
      if (paused) paint()
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const draw = () => {
      paint()
      const push = 0.35 + speedRef.current * 0.11
      for (const particle of particles) {
        particle.x += push * particle.drift
        particle.y -= push * particle.drift * 0.17
        if (particle.x - particle.len > width || particle.y < -20) {
          particle.x = -particle.len
          particle.y = Math.random() * (height + 60)
        }
      }
      frame = requestAnimationFrame(draw)
    }

    if (!paused) frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [paused])

  return <canvas ref={canvasRef} className="yk-windfield" aria-hidden="true" />
}
