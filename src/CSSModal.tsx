import { useState } from 'react'
import type { TextureParams } from './App'
import { toHex } from './App'

interface Props {
  params: TextureParams
  image: string | null
  onClose: () => void
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        })
      }}
      style={{
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '10px',
        padding: '4px 10px',
        borderRadius: '2px',
        border: `1px solid ${copied ? 'hsla(102, 40%, 55%, 0.7)' : 'hsla(102, 20%, 68%, 0.5)'}`,
        background: copied ? 'hsla(102, 59%, 76%, 1)' : 'transparent',
        color: 'hsla(102, 30%, 22%, 1)',
        cursor: 'pointer',
        transition: 'all 0.12s',
        letterSpacing: '0.04em',
        lineHeight: 1,
      }}
    >
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  )
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 7,
        }}
      >
        <span
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: '10px',
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
            color: 'hsla(102, 30%, 40%, 1)',
          }}
        >
          {label}
        </span>
        <CopyButton text={code} />
      </div>
      <pre
        style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: '11px',
          lineHeight: 1.7,
          background: 'hsla(46, 40%, 95%, 1)',
          border: '1px solid hsla(102, 15%, 78%, 0.45)',
          borderRadius: '2px',
          padding: '14px 16px',
          margin: 0,
          overflowX: 'auto',
          color: 'hsla(102, 30%, 14%, 1)',
          whiteSpace: 'pre',
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  )
}

export default function CSSModal({ params, image, onClose }: Props) {
  const blurInset = Math.max(50, Math.ceil(params.blur * 5))
  const c1 = toHex(params.color1)
  const c2 = toHex(params.color2)
  const stops = `${c1} 0 ${params.percent1}%, ${c2} 0 ${params.percent2}%`
  const sz = `${params.bgSize}px ${params.bgSize}px`
  const conicLayer = `repeating-conic-gradient(${stops}) ${params.centerX}% ${params.centerY}% / ${sz}`
  const gradient = params.phase > 0
    ? `repeating-radial-gradient(${stops}) ${params.phase}% ${params.phase}% / ${sz},\n    ${conicLayer}`
    : conicLayer

  const wrapperCSS = `/* Outer container — set your own size */
.texture-outer {
  position: relative;
  overflow: hidden;
  width: 640px;
  height: 400px;
}

/* Texture overlay${image ? ' — place over your image' : ''} */
.texture-overlay {
  position: absolute;
  inset: 0;
  overflow: hidden;${
    image
      ? `
  opacity: ${params.opacity};
  mix-blend-mode: ${params.blendMode};`
      : ''
  }
}

/* Filter layer — negative inset hides blur edge bleed */
.texture-filter {
  position: absolute;
  inset: -${blurInset}px;
  overflow: hidden;
  filter: blur(${params.blur}px) contrast(${params.contrast});
}`

  const textureCSS = `.texture {
  width: 100%;
  height: 100%;
  background: ${gradient};${params.phase > 0 ? '\n  background-blend-mode: difference;' : ''}
}`

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(20, 30, 15, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        backdropFilter: 'blur(3px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'hsla(46, 100%, 97%, 1)',
          border: '1px solid hsla(102, 20%, 72%, 0.45)',
          borderRadius: '2px',
          padding: '24px 26px',
          width: 'min(660px, calc(100vw - 48px))',
          maxHeight: 'calc(100vh - 64px)',
          overflowY: 'auto',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 22,
            paddingBottom: 14,
            borderBottom: '1px solid hsla(102, 20%, 80%, 0.4)',
          }}
        >
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: '12px',
              fontWeight: 600,
              color: 'hsla(102, 40%, 14%, 1)',
              letterSpacing: '0.01em',
            }}
          >
            CSS Output
          </span>
          <button
            onClick={onClose}
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: '11px',
              padding: '5px 12px',
              borderRadius: '2px',
              border: '1px solid hsla(102, 20%, 70%, 0.45)',
              background: 'transparent',
              color: 'hsla(102, 30%, 30%, 1)',
              cursor: 'pointer',
              letterSpacing: '0.02em',
            }}
          >
            Close ✕
          </button>
        </div>

        <CodeBlock label="Wrapper structure" code={wrapperCSS} />
        <CodeBlock label="Texture div" code={textureCSS} />

        <p
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: '10px',
            color: 'hsla(102, 20%, 50%, 1)',
            lineHeight: 1.65,
            marginTop: 2,
          }}
        >
          HTML: .texture-outer &gt; .texture-overlay &gt; .texture-filter &gt; .texture
        </p>
      </div>
    </div>
  )
}
