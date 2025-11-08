export const SNAP_THRESHOLD = 10;

/**
 * Returns snapped left / top if an object is close to
 * canvas edges or center.
 */
export function getSnappedPosition(object, canvas) {
  if (!object || !canvas) return { left: object.left, top: object.top };

  const canvasWidth = canvas.getWidth();
  const canvasHeight = canvas.getHeight();

  const objWidth = object.getScaledWidth();
  const objHeight = object.getScaledHeight();

  const centerX = object.left + objWidth / 2;
  const centerY = object.top + objHeight / 2;

  const canvasCenterX = canvasWidth / 2;
  const canvasCenterY = canvasHeight / 2;

  let { left, top } = object;

  // Snap to left / top edges
  if (Math.abs(left) < SNAP_THRESHOLD) left = 0;
  if (Math.abs(top) < SNAP_THRESHOLD) top = 0;

  // Snap to right / bottom edges
  const rightGap = canvasWidth - (left + objWidth);
  if (Math.abs(rightGap) < SNAP_THRESHOLD)
    left = canvasWidth - objWidth;

  const bottomGap = canvasHeight - (top + objHeight);
  if (Math.abs(bottomGap) < SNAP_THRESHOLD)
    top = canvasHeight - objHeight;

  // Snap to center lines
  if (Math.abs(centerX - canvasCenterX) < SNAP_THRESHOLD)
    left = canvasCenterX - objWidth / 2;

  if (Math.abs(centerY - canvasCenterY) < SNAP_THRESHOLD)
    top = canvasCenterY - objHeight / 2;

  return { left, top };
}
