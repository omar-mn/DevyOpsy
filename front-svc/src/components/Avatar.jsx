import { useState } from 'react'
import './Avatar.css'
import { initials } from '../auth/userDisplay'
import { USERS_API_URL } from '../config/env'

// profileImage can be absolute or a /media/... path relative to the Users service.
function resolveUrl(src) {
  if (!src || typeof src !== 'string') return ''
  try {
    return new URL(src, USERS_API_URL).href
  } catch {
    return ''
  }
}

// Profile picture, falling back to initials when there is none or it fails to load.
export default function Avatar({ name, src }) {
  const url = resolveUrl(src)
  const [failedUrl, setFailedUrl] = useState('')
  const showImage = url !== '' && failedUrl !== url

  return (
    <span className="avatar" aria-hidden="true">
      {showImage ? <img src={url} alt="" onError={() => setFailedUrl(url)} /> : initials(name)}
    </span>
  )
}
