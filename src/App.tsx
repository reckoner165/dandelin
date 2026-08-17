import { useEffect, useRef, useState, useCallback } from 'react'
import { ArrowRightIcon } from '@radix-ui/react-icons'
import { Pane } from 'tweakpane'
import { toPng } from 'html-to-image'
import TexturePreview from './TexturePreview'
import CSSModal from './CSSModal'

export interface RgbaColor { r: number; g: number; b: number; a: number }

export interface TextureParams {
  color1: RgbaColor
  color2: RgbaColor
  percent1: number
  percent2: number
  centerX: number
  centerY: number
  bgSize: number
  blur: number
  contrast: number
  phase: number
  blendMode: string
  opacity: number
}

export function toHex(c: RgbaColor): string {
  const h = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  const a = Math.round(c.a * 255)
  return a >= 255
    ? `#${h(c.r)}${h(c.g)}${h(c.b)}`
    : `#${h(c.r)}${h(c.g)}${h(c.b)}${h(a)}`
}

const DEFAULT_PARAMS: TextureParams = {
  color1: { r: 0, g: 0, b: 0, a: 1 },
  color2: { r: 0, g: 0, b: 0, a: 0 },
  percent1: 0.0001,
  percent2: 0.0002,
  centerX: 50,
  centerY: 50,
  bgSize: 600,
  blur: 0,
  contrast: 1,
  phase: 0,
  blendMode: 'normal',
  opacity: 0.8,
}

const BLEND_MODES: Record<string, string> = {
  Normal: 'normal',
  Multiply: 'multiply',
  Screen: 'screen',
  Overlay: 'overlay',
  Darken: 'darken',
  Lighten: 'lighten',
  'Color Dodge': 'color-dodge',
  'Color Burn': 'color-burn',
  'Hard Light': 'hard-light',
  'Soft Light': 'soft-light',
  Difference: 'difference',
  Exclusion: 'exclusion',
  Hue: 'hue',
  Saturation: 'saturation',
  Color: 'color',
  Luminosity: 'luminosity',
}

const btn: React.CSSProperties = {
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: '11px',
  fontWeight: 500,
  padding: '7px 14px',
  borderRadius: '2px',
  cursor: 'pointer',
  letterSpacing: '0.03em',
  lineHeight: 1,
  transition: 'opacity 0.1s',
  border: '1px solid transparent',
}

export default function App() {
  const paneContainerRef = useRef<HTMLDivElement>(null)
  const paneRef = useRef<Pane | null>(null)
  const paneParamsRef = useRef<TextureParams>(structuredClone(DEFAULT_PARAMS))
  const imageFolderRef = useRef<ReturnType<Pane['addFolder']> | null>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [params, setParams] = useState<TextureParams>(structuredClone(DEFAULT_PARAMS))
  const [image, setImage] = useState<string | null>(null)
  const [imageSize, setImageSize] = useState({ width: 640, height: 400 })
  const [showCSS, setShowCSS] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  const syncParams = useCallback(() => {
    setParams({ ...paneParamsRef.current })
  }, [])

  // Initialize Tweakpane on mount
  useEffect(() => {
    if (!paneContainerRef.current) return
    const p = paneParamsRef.current

    const pane = new Pane({
      container: paneContainerRef.current,
    })
    paneRef.current = pane

    const gf = pane.addFolder({ title: 'Gradient', expanded: true })
    gf.addBinding(p, 'color1', { label: 'Color 1', color: { alpha: true } })
    gf.addBinding(p, 'color2', { label: 'Color 2', color: { alpha: true } })
    gf.addBlade({ view: 'separator' })
    gf.addBinding(p, 'percent1', { label: 'Stop 1 (%)', min: 0.00001, max: 0.1, step: 0.00001 })
    gf.addBinding(p, 'percent2', { label: 'Stop 2 (%)', min: 0.00001, max: 0.1, step: 0.00001 })
    gf.addBinding(p, 'centerX', { label: 'Position X (%)', min: 0, max: 100, step: 0.5 })
    gf.addBinding(p, 'centerY', { label: 'Position Y (%)', min: 0, max: 100, step: 0.5 })
    gf.addBinding(p, 'bgSize', { label: 'Size (px)', min: 300, max: 1200, step: 10 })

    const pf = pane.addFolder({ title: 'Phaser', expanded: true })
    pf.addBinding(p, 'phase', { label: 'Phase (%)', min: 0, max: 100, step: 1 })

    const ff = pane.addFolder({ title: 'Filter', expanded: true })
    ff.addBinding(p, 'blur', { label: 'Blur (px)', min: 0, max: 20, step: 0.1 })
    ff.addBinding(p, 'contrast', { label: 'Contrast', min: 0, max: 30, step: 0.1 })

    pane.on('change', syncParams)

    return () => {
      pane.dispose()
      paneRef.current = null
    }
  }, [syncParams])

  // Add / remove Image Blend folder when image state changes
  useEffect(() => {
    const pane = paneRef.current
    if (!pane) return

    if (image && !imageFolderRef.current) {
      const bf = pane.addFolder({ title: 'Image Blend', expanded: true })
      bf.addBinding(paneParamsRef.current, 'blendMode', {
        label: 'Mode',
        options: BLEND_MODES,
      })
      bf.addBinding(paneParamsRef.current, 'opacity', {
        label: 'Opacity',
        min: 0,
        max: 1,
        step: 0.01,
      })
      bf.on('change', syncParams)
      imageFolderRef.current = bf
    } else if (!image && imageFolderRef.current) {
      imageFolderRef.current.dispose()
      imageFolderRef.current = null
    }
  }, [image, syncParams])

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const MAX_W = 800
      const MAX_H = 600
      const ratio = Math.min(MAX_W / img.naturalWidth, MAX_H / img.naturalHeight, 1)
      setImageSize({
        width: Math.round(img.naturalWidth * ratio),
        height: Math.round(img.naturalHeight * ratio),
      })
      if (image) URL.revokeObjectURL(image)
      setImage(url)
    }
    img.src = url
    e.target.value = ''
  }

  const handleRemoveImage = () => {
    if (image) URL.revokeObjectURL(image)
    setImage(null)
  }

  const handleDownload = async () => {
    if (!previewRef.current) return
    setIsDownloading(true)
    try {
      const dataUrl = await toPng(previewRef.current, { pixelRatio: 2 })
      const link = document.createElement('a')
      link.download = 'dandelin-texture.png'
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('Download failed:', err)
    } finally {
      setIsDownloading(false)
    }
  }

  const previewW = image ? imageSize.width : 640
  const previewH = image ? imageSize.height : 400

  return (
    <div style={{ height: '100vh', background: 'hsla(46, 100%, 94%, 1)', overflow: 'hidden', display: 'flex' }}>

      {/* ── Left: title pinned top, preview+actions centered ── */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: '20px 40px 24px 56px',
          overflow: 'auto',
          minWidth: 0,
        }}
      >
        <span
          style={{
            fontFamily: "'DandelinDisplay', 'IBM Plex Mono', monospace",
            fontSize: '24px',
            fontWeight: 'normal',
            letterSpacing: '0.05em',
            color: 'hsla(102, 40%, 18%, 1)',
            lineHeight: 1,
            flexShrink: 0,
            paddingBottom: 16,
          }}
        >
          Dandelin
        </span>

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
            gap: 16,
          }}
        >

          <TexturePreview
            ref={previewRef}
            params={params}
            image={image}
            width={previewW}
            height={previewH}
          />

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleImageUpload}
            />
            <button
              style={{
                ...btn,
                background: 'hsla(102, 59%, 76%, 1)',
                color: 'hsla(102, 40%, 12%, 1)',
                borderColor: 'hsla(102, 40%, 60%, 0.55)',
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              {image ? 'Change Image' : 'Upload Image'}
            </button>
            {image && (
              <button
                style={{
                  ...btn,
                  background: 'transparent',
                  color: 'hsla(102, 25%, 38%, 1)',
                  borderColor: 'hsla(102, 20%, 65%, 0.5)',
                }}
                onClick={handleRemoveImage}
              >
                Remove Image
              </button>
            )}
            <button
              style={{
                ...btn,
                background: 'transparent',
                color: 'hsla(102, 25%, 38%, 1)',
                borderColor: 'hsla(102, 20%, 65%, 0.5)',
              }}
              onClick={() => setShowCSS(true)}
            >
              {'</> Show CSS'}
            </button>
            <button
              style={{
                ...btn,
                background: 'hsla(102, 40%, 22%, 1)',
                color: 'hsla(46, 100%, 96%, 1)',
                borderColor: 'transparent',
                opacity: isDownloading ? 0.55 : 1,
                cursor: isDownloading ? 'not-allowed' : 'pointer',
              }}
              onClick={handleDownload}
              disabled={isDownloading}
            >
              {isDownloading ? 'Exporting…' : '↓ Download PNG'}
            </button>
          </div>
        </div>

      </div>

      {/* ── Right: Tweakpane panel — pinned to viewport right edge ── */}
      <div
        style={{
          width: '360px',
          flexShrink: 0,
          borderLeft: '1px solid hsla(102, 25%, 72%, 0.35)',
          background: 'hsla(46, 100%, 97%, 0.65)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          paddingTop: '20px',
        }}
      >
        <div
          ref={paneContainerRef}
          className="tp-light"
          style={{ padding: '0 16px', flex: 1, overflowY: 'auto', overflowX: 'hidden' }}
        />
        <a
          href="https://www.acrosspolyethylene.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="footer-link"
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: '10px',
            color: 'hsla(102, 25%, 48%, 1)',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            textDecoration: 'none',
            flexShrink: 0,
            padding: '14px 16px 20px',
          }}
        >
          Across Polyethylene <ArrowRightIcon width={9} height={9} style={{ display: 'inline', verticalAlign: 'middle' }} />
        </a>
      </div>

      {showCSS && (
        <CSSModal params={params} image={image} onClose={() => setShowCSS(false)} />
      )}
    </div>
  )
}
