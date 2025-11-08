export function applySnappingHelpers(canvas, options = {}) {
  if (!canvas) return () => {};

  const threshold = options.threshold ?? 10;

  const handleObjectMoving = (event) => {
    const target = event?.target;
    if (!target) return;

    const isImage = target.type === "image";
    const isFrame = target.name === "crop-frame";
    if (!isImage && !isFrame) return;

    const canvasWidth = canvas.getWidth();
    const canvasHeight = canvas.getHeight();

    const bounds = target.getBoundingRect(true);
    const width = bounds.width;
    const height = bounds.height;

    let { left, top } = target;
    let changed = false;

    const snapLeft = 0;
    const snapRight = canvasWidth - width;
    const snapTop = 0;
    const snapBottom = canvasHeight - height;
    const snapCenterX = (canvasWidth - width) / 2;
    const snapCenterY = (canvasHeight - height) / 2;

    const maybeSnap = (value, snapValue) =>
      Math.abs(value - snapValue) <= threshold ? snapValue : null;

    const snappedLeft =
      maybeSnap(bounds.left, snapLeft) ??
      maybeSnap(bounds.left, snapCenterX) ??
      maybeSnap(bounds.left, snapRight);
    if (snappedLeft !== null) {
      left += snappedLeft - bounds.left;
      changed = true;
    }

    const snappedTop =
      maybeSnap(bounds.top, snapTop) ??
      maybeSnap(bounds.top, snapCenterY) ??
      maybeSnap(bounds.top, snapBottom);
    if (snappedTop !== null) {
      top += snappedTop - bounds.top;
      changed = true;
    }

    if (changed) {
      target.set({ left, top });
      target.setCoords();
    }
  };

  canvas.on("object:moving", handleObjectMoving);

  return () => {
    canvas.off("object:moving", handleObjectMoving);
  };
}
