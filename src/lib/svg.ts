/** 把画好的 SVG 片段变成图片地址，可以当普通图片用 */
export const svgImage = (content: string, viewBox = '0 0 200 200') =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="${viewBox}">${content}</svg>`,
  )}`
