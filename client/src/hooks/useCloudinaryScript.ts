import { useEffect, useState } from 'react'

const WIDGET_SCRIPT = 'https://upload-widget.cloudinary.com/global/all.js'

export function useCloudinaryScript() {
  const [ready, setReady] = useState(Boolean(window.cloudinary))

  useEffect(() => {
    if (window.cloudinary) {
      setReady(true)
      return
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${WIDGET_SCRIPT}"]`,
    )

    function onLoad() {
      setReady(Boolean(window.cloudinary))
    }

    if (existing) {
      existing.addEventListener('load', onLoad)
      return () => existing.removeEventListener('load', onLoad)
    }

    const script = document.createElement('script')
    script.src = WIDGET_SCRIPT
    script.async = true
    script.onload = onLoad
    document.body.appendChild(script)

    return () => {
      script.onload = null
    }
  }, [])

  return ready
}
