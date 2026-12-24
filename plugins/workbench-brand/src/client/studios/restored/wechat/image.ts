/**
 * Browser-local image compression for WeChat inline illustrations. The result
 * is a local data URL only; nothing is uploaded or persisted remotely.
 */

/** 浏览器本地压缩图片（最长边 1080px，JPEG 0.82），返回 data URL；失败返回空串。 */
export async function compressImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('图片读取失败'))
      element.src = objectUrl
    })
    const maxSide = 1080
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight, 1))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.82)
  } catch {
    return ''
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
