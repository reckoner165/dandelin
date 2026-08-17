import { forwardRef } from 'react'
import type { CSSProperties } from 'react'
import type { TextureParams } from './App'
import { toHex } from './App'

interface Props {
  params: TextureParams
  image: string | null
  width: number
  height: number
}

const TexturePreview = forwardRef<HTMLDivElement, Props>(
  ({ params, image, width, height }, ref) => {
    const c1 = toHex(params.color1)
    const c2 = toHex(params.color2)
    const stops = `${c1} 0 ${params.percent1}%, ${c2} 0 ${params.percent2}%`
    const sz = `${params.bgSize}px ${params.bgSize}px`
    const conicLayer = `repeating-conic-gradient(${stops}) ${params.centerX}% ${params.centerY}% / ${sz}`
    const gradient = params.phase > 0
      ? `repeating-radial-gradient(${stops}) ${params.phase}% ${params.phase}% / ${sz}, ${conicLayer}`
      : conicLayer
    const blurInset = Math.max(50, Math.ceil(params.blur * 5))

    return (
      <div
        ref={ref}
        style={{
          width,
          height,
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
          border: '1px solid hsla(102, 20%, 68%, 0.3)',
        }}
      >
        {/* Background image */}
        {image && (
          <img
            src={image}
            alt=""
            crossOrigin="anonymous"
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        )}

        {/* Texture stack: outer overflow clip + optional blend mode */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            opacity: image ? params.opacity : 1,
            mixBlendMode: image
              ? (params.blendMode as CSSProperties['mixBlendMode'])
              : 'normal',
          }}
        >
          {/*
            Filter div extends beyond the clip boundary by blurInset px on each side.
            The blur's soft edges land outside the parent overflow:hidden, giving
            clean hard edges on the visible texture without bleed.
          */}
          <div
            style={{
              position: 'absolute',
              inset: `-${blurInset}px`,
              overflow: 'hidden',
              filter: `blur(${params.blur}px) contrast(${params.contrast})`,
            }}
          >
            {/* Conic gradient texture, with optional radial phaser layer */}
            <div
              style={{
                width: '100%',
                height: '100%',
                background: gradient,
                ...(params.phase > 0 ? { backgroundBlendMode: 'difference' } : {}),
              }}
            />
          </div>
        </div>
      </div>
    )
  }
)

TexturePreview.displayName = 'TexturePreview'
export default TexturePreview
