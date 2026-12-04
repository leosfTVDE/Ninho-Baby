import { useEffect, useState } from 'react'

export function Thumb({ blob, color, icon, className = 'h-14 w-14' }: { blob?: Blob; color?: string; icon?: string; className?: string }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  if (url) return <img src={url} alt="" className={`${className} shrink-0 rounded-xl object-cover`} />
  return (
    <div className={`${className} grid shrink-0 place-items-center rounded-xl text-2xl`} style={{ background: color ? `${color}33` : undefined }}>
      {icon ?? '👕'}
    </div>
  )
}
