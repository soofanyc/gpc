export const assets = [
  ['coast', '海岸等高线', 'coast.svg', 208, 144, '110px auto'],
  ['port', '港区夜景', 'port-coldchain.webp', 720, 408],
  ['cup', '陶杯插画', 'cup-original.svg', 800, 600],
  ['dots', '点阵底图', 'dots.svg', 24, 24, '22px 22px'],
  ['linen', '斜纹底图', 'linen.svg', 24, 24, '21px 21px'],
  ['grid', '工程方格', 'blueprint.svg', 48, 48, '34px 34px']
].map(([id, label, path, width, height, tileSize]) => ({
  id,
  label,
  path,
  src: './' + path,
  width,
  height,
  tileSize
}));

export function picture(item) {
  const thumb = document.createElement('span');
  thumb.style.backgroundColor = item.id === 'cup' ? '#e8e4d8' : '#18383c';
  thumb.style.backgroundImage = 'url("' + item.src + '")';
  thumb.style.backgroundPosition = 'center';
  thumb.style.backgroundSize = item.tileSize ?? (item.id === 'cup' ? 'contain' : 'cover');
  thumb.style.backgroundRepeat = item.tileSize ? 'repeat' : 'no-repeat';
  return thumb;
}
