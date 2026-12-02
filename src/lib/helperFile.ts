// Download file

export function downloadFile(data, fileName) {
  const url = window.URL.createObjectURL(data)
  const a = document.createElement('a')
  document.body.appendChild(a)
  a.setAttribute('style', 'display: none')
  a.href = url
  a.download = fileName
  a.click()
  window.URL.revokeObjectURL(url)
  a.remove() // remove the element
}
