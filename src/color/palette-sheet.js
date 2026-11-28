/** Keep a native popover or dialog inside the visible part of the host inspector. */
export function fitPaletteSheet(surface, panel) {
  if (!surface || !panel?.isConnected) return false;
  const box = panel.getBoundingClientRect();
  const left = Math.max(0,box.left), top = Math.max(0,box.top);
  const width = Math.min(innerWidth,box.right)-left, height = Math.min(innerHeight,box.bottom)-top;
  if (width<=0 || height<=0) return false;
  Object.assign(surface.style,{margin:'0',inset:'auto',left:left+'px',top:top+'px',
    width:width+'px',height:height+'px',maxWidth:'none',maxHeight:height+'px'});
  return true;
}
