import React, { useEffect, useRef, useState } from "react";
import * as fabricModule from "fabric";

const fabric = fabricModule.fabric || fabricModule.default || fabricModule;

export default function CanvasEditor() {
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const imageRef = useRef(null);
  const cropRectRef = useRef(null);
  const originalImageDataRef = useRef(null);

  const isRestoringRef = useRef(false); // avoid saving history while we undo/redo

  const [hasImage, setHasImage] = useState(false);
  const [isCropping, setIsCropping] = useState(false);

  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [blur, setBlur] = useState(0);
  const [stylize, setStylize] = useState(false);
  const [rotation, setRotation] = useState(0);

  const [selectionInfo, setSelectionInfo] = useState("No active object.");

  // history = array of PNG dataURLs
  const [historyState, setHistoryState] = useState({
    stack: [],
    index: -1,
  });

  // ---------- init Fabric canvas ----------
  useEffect(() => {
    if (!canvasRef.current) return;

    const fabricCanvas = new fabric.Canvas(canvasRef.current, {
      preserveObjectStacking: true,
      selection: false,
      backgroundColor: "#020617",

      uniformScaling: false,
      uniScaleKey: null,
    });

    fabricCanvasRef.current = fabricCanvas;
    fabricCanvas.setWidth(900);
    fabricCanvas.setHeight(500);

    const updateSelection = () => {
      const obj = fabricCanvas.getActiveObject();
      if (!obj) {
        setSelectionInfo("No active object.");
        return;
      }
      const type = obj.type || "object";
      const left = Math.round(obj.left || 0);
      const top = Math.round(obj.top || 0);
      setSelectionInfo(`${type} at (${left}, ${top})`);
    };

    const clearSelection = () => {
      setSelectionInfo("No active object.");
    };

    fabricCanvas.on("selection:created", updateSelection);
    fabricCanvas.on("selection:updated", updateSelection);
    fabricCanvas.on("selection:modified", updateSelection);
    fabricCanvas.on("selection:cleared", clearSelection);

    return () => {
      fabricCanvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, []);

  // ---------- history helpers (PNG snapshots) ----------

  const saveHistory = () => {
    if (isRestoringRef.current) return; // don't save while undo/redo

    const canvas = fabricCanvasRef.current;
    if (!canvas || !imageRef.current) return;

    const dataURL = canvas.toDataURL({
      format: "png",
      quality: 1,
      enableRetinaScaling: true,
    });

    setHistoryState((prev) => {
      const trimmed = prev.stack.slice(0, prev.index + 1);
      const newStack = [...trimmed, dataURL];
      return {
        stack: newStack,
        index: newStack.length - 1,
      };
    });
  };

  const restoreFromSnapshot = (dataURL) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    isRestoringRef.current = true;

    const imgElement = new Image();
    imgElement.onload = () => {
      const FabricImageClass = fabric.FabricImage || fabric.Image;
      const img = new FabricImageClass(imgElement);

      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const imgRatio = imgElement.width / imgElement.height;
      const canvasRatio = canvasWidth / canvasHeight;

      let scale = 1;
      if (imgRatio > canvasRatio) {
        scale = canvasWidth / imgElement.width;
      } else {
        scale = canvasHeight / imgElement.height;
      }
      if (scale > 1) scale = 1;

      const scaledWidth = imgElement.width * scale;
      const scaledHeight = imgElement.height * scale;

      img.set({
        left: (canvasWidth - scaledWidth) / 2,
        top: (canvasHeight - scaledHeight) / 2,
        scaleX: scale,
        scaleY: scale,
        selectable: true,
      });

      canvas.clear();
      canvas.add(img);
      canvas.renderAll();

      imageRef.current = img;
      cropRectRef.current = null;
      setIsCropping(false);
      setHasImage(true);

      // filters are now baked into pixels, so reset UI sliders
      setBrightness(0);
      setContrast(0);
      setBlur(0);
      setStylize(false);
      setRotation(0);

      isRestoringRef.current = false;
    };

    imgElement.src = dataURL;
  };

  const handleUndo = () => {
    const { stack, index } = historyState;
    if (index <= 0) return;

    const newIndex = index - 1;
    const snapshot = stack[newIndex];
    restoreFromSnapshot(snapshot);

    setHistoryState((prev) => ({ ...prev, index: newIndex }));
  };

  const handleRedo = () => {
    const { stack, index } = historyState;
    if (index < 0 || index >= stack.length - 1) return;

    const newIndex = index + 1;
    const snapshot = stack[newIndex];
    restoreFromSnapshot(snapshot);

    setHistoryState((prev) => ({ ...prev, index: newIndex }));
  };

  const canUndo = historyState.index > 0;
  const canRedo =
    historyState.index >= 0 &&
    historyState.index < historyState.stack.length - 1;

  // ---------- upload image ----------
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const reader = new FileReader();

    reader.onload = (event) => {
      const imgElement = new Image();

      imgElement.onload = () => {
        const FabricImageClass = fabric.FabricImage || fabric.Image;
        const img = new FabricImageClass(imgElement);

        originalImageDataRef.current = {
          element: imgElement,
          width: imgElement.width,
          height: imgElement.height,
        };

        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const imgRatio = imgElement.width / imgElement.height;
        const canvasRatio = canvasWidth / canvasHeight;

        let scale = 1;
        if (imgRatio > canvasRatio) {
          scale = canvasWidth / imgElement.width;
        } else {
          scale = canvasHeight / imgElement.height;
        }

        if (scale > 1) scale = 1;

        const scaledWidth = imgElement.width * scale;
        const scaledHeight = imgElement.height * scale;

        img.set({
          left: (canvasWidth - scaledWidth) / 2,
          top: (canvasHeight - scaledHeight) / 2,
          scaleX: scale,
          scaleY: scale,
          selectable: true,
        });

        canvas.clear();
        canvas.add(img);
        canvas.renderAll();

        imageRef.current = img;
        cropRectRef.current = null;
        setIsCropping(false);
        setHasImage(true);

        setBrightness(0);
        setContrast(0);
        setBlur(0);
        setStylize(false);
        setRotation(0);

        // reset history and push first snapshot
        setHistoryState({ stack: [], index: -1 });
        saveHistory();
      };

      imgElement.src = event.target.result;
    };

    reader.readAsDataURL(file);
  };

  // ---------- filters ----------
  const applyFilters = () => {
    const img = imageRef.current;
    const canvas = fabricCanvasRef.current;
    if (!img || !canvas) return;

    const Filters = fabric.Image?.filters || fabric.filters;
    const filters = [];

    if (brightness !== 0) filters.push(new Filters.Brightness({ brightness }));
    if (contrast !== 0) filters.push(new Filters.Contrast({ contrast }));
    if (blur > 0) filters.push(new Filters.Blur({ blur }));
    if (stylize) filters.push(new Filters.Sepia());

    img.filters = filters;
    img.applyFilters();
    canvas.renderAll();
  };

  useEffect(() => {
    if (!imageRef.current || isRestoringRef.current) return;
    applyFilters();
    saveHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brightness, contrast, blur, stylize]);

  useEffect(() => {
    const img = imageRef.current;
    const canvas = fabricCanvasRef.current;
    if (!img || !canvas || isRestoringRef.current) return;

    img.rotate(rotation);
    canvas.renderAll();
    saveHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotation]);

  // ---------- crop mode ----------
  const enterCropMode = () => {
    const canvas = fabricCanvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    if (cropRectRef.current) canvas.remove(cropRectRef.current);

    const imgBounds = img.getBoundingRect();
    const cropWidth = imgBounds.width * 0.7;
    const cropHeight = imgBounds.height * 0.7;

  const cropRect = new fabric.Rect({
    left: imgBounds.left + (imgBounds.width - cropWidth) / 2,
    top: imgBounds.top + (imgBounds.height - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
    fill: "rgba(255,255,255,0.1)",
    stroke: "#ec4899",
    strokeWidth: 3,
    strokeDashArray: [10, 5],
    cornerStyle: "circle",
    cornerColor: "#f97316",
    cornerSize: 12,
    transparentCorners: false,
    borderColor: "#06b6d4",
    hasRotatingPoint: false,
    lockRotation: true,

    lockUniScaling: false,  
    lockScalingX: false,
    lockScalingY: false,
  });

    // enable side handles so you can drag only width or only height
  cropRect.setControlsVisibility({
      tl: true,
      tr: true,
      bl: true,
      br: true,
      ml: true, // middle left
      mr: true, // middle right
      mt: true, // middle top
      mb: true, // middle bottom
      mtr: false, // no rotation handle
  });


    cropRectRef.current = cropRect;
    canvas.add(cropRect);
    canvas.setActiveObject(cropRect);
    canvas.renderAll();
    setIsCropping(true);
  };

  const applyCrop = () => {
    const canvas = fabricCanvasRef.current;
    const img = imageRef.current;
    const cropRect = cropRectRef.current;
    if (!canvas || !img || !cropRect) return;

    const imgBounds = img.getBoundingRect();
    const rectBounds = cropRect.getBoundingRect();

    const cropX = (rectBounds.left - imgBounds.left) / img.scaleX;
    const cropY = (rectBounds.top - imgBounds.top) / img.scaleY;
    const cropWidth = rectBounds.width / img.scaleX;
    const cropHeight = rectBounds.height / img.scaleY;

    const FabricImageClass = fabric.FabricImage || fabric.Image;
    const croppedImg = new FabricImageClass(img.getElement(), {
      left: canvas.width / 2,
      top: canvas.height / 2,
      originX: "center",
      originY: "center",
      cropX: cropX + (img.cropX || 0),
      cropY: cropY + (img.cropY || 0),
      width: cropWidth,
      height: cropHeight,
      selectable: true,
    });

    croppedImg.filters = img.filters ? [...img.filters] : [];
    croppedImg.angle = img.angle || 0;

    const scale = Math.min(canvas.width / cropWidth, canvas.height / cropHeight, 1);
    croppedImg.scaleX = scale;
    croppedImg.scaleY = scale;

    canvas.clear();
    canvas.add(croppedImg);
    canvas.renderAll();

    imageRef.current = croppedImg;
    cropRectRef.current = null;
    setIsCropping(false);

    saveHistory();
  };

  const cancelCrop = () => {
    const canvas = fabricCanvasRef.current;
    const cropRect = cropRectRef.current;
    if (!canvas || !cropRect) return;

    canvas.remove(cropRect);
    cropRectRef.current = null;
    setIsCropping(false);
    canvas.renderAll();
  };

  // ---------- export ----------
  const handleExportPNG = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !hasImage) return;

    const dataURL = canvas.toDataURL({
      format: "png",
      quality: 1,
      enableRetinaScaling: true,
    });

    const link = document.createElement("a");
    link.href = dataURL;
    link.download = "vibecanvas-export.png";
    link.click();
  };

  // ---------- render ----------
  return (
    <>
      {/* LEFT SIDEBAR */}
      <section className="controls-panel">
        <div className="panel-section">
          <label className="file-input-label control-button">
            <span>📥 Upload Image</span>
            <input type="file" accept="image/*" onChange={handleFileChange} />
          </label>

          <div className="button-row">
            <button
              className="control-button secondary"
              onClick={enterCropMode}
              disabled={!hasImage || isCropping}
            >
              ✂️ Crop
            </button>
            <button
              className="control-button"
              onClick={applyCrop}
              disabled={!isCropping}
            >
              ✅
            </button>
            <button
              className="control-button danger"
              onClick={cancelCrop}
              disabled={!isCropping}
            >
              ❌
            </button>
          </div>

          <div className="button-row">
            <button
              className="control-button icon"
              onClick={handleUndo}
              disabled={!canUndo}
              title="Undo"
            >
              ⟲
            </button>
            <button
              className="control-button icon"
              onClick={handleRedo}
              disabled={!canRedo}
              title="Redo"
            >
              ⟳
            </button>
          </div>
        </div>

        <div className="panel-section sliders">
          <div className="slider-group">
            <div className="slider-label">
              <span>Rotation</span>
              <span className="slider-value">{rotation}°</span>
            </div>
            <input
              type="range"
              min="-180"
              max="180"
              value={rotation}
              onChange={(e) => setRotation(parseInt(e.target.value, 10))}
              disabled={!hasImage}
            />
          </div>

          <div className="slider-group">
            <div className="slider-label">
              <span>Brightness</span>
              <span className="slider-value">{brightness.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="-0.5"
              max="0.5"
              step="0.01"
              value={brightness}
              onChange={(e) => setBrightness(parseFloat(e.target.value))}
              disabled={!hasImage}
            />
          </div>

          <div className="slider-group">
            <div className="slider-label">
              <span>Contrast</span>
              <span className="slider-value">{contrast.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="-0.5"
              max="0.5"
              step="0.01"
              value={contrast}
              onChange={(e) => setContrast(parseFloat(e.target.value))}
              disabled={!hasImage}
            />
          </div>

          <div className="slider-group">
            <div className="slider-label">
              <span>Blur</span>
              <span className="slider-value">{blur.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="0.5"
              step="0.01"
              value={blur}
              onChange={(e) => setBlur(parseFloat(e.target.value))}
              disabled={!hasImage}
            />
          </div>

          <button
            className={
              "control-button full-width" + (stylize ? " active" : "")
            }
            onClick={() => setStylize(!stylize)}
            disabled={!hasImage}
          >
            🎨 Stylize (Sepia {stylize ? "On" : "Off"})
          </button>
        </div>

        <div className="panel-section">
          <div className="slider-label">
            <span>Selection</span>
          </div>
          <p
            style={{
              fontSize: "0.78rem",
              color: "#cbd5f5",
              margin: 0,
              minHeight: "1.2rem",
            }}
          >
            {selectionInfo}
          </p>
        </div>
      </section>

      {/* CENTER CANVAS */}
      <section className="canvas-panel">
        <div className="canvas-container">
          <canvas ref={canvasRef} />
        </div>
      </section>

      {/* RIGHT PANEL: just export */}
      <section className="controls-panel">
        <div className="panel-section">
          <h3 style={{ margin: 0, fontSize: "1rem" }}>Canvas</h3>
          <p
            style={{
              margin: "0.2rem 0 0",
              fontSize: "0.78rem",
              color: "#9ca3af",
            }}
          >
            Export your edited image.
          </p>
        </div>

        <div className="panel-section">
          <button
            className="control-button full-width export"
            onClick={handleExportPNG}
            disabled={!hasImage}
          >
            ⬇ Export as PNG
          </button>
          <p
            style={{
              margin: "0.35rem 0 0",
              fontSize: "0.75rem",
              color: "#9ca3af",
            }}
          >
            What you see on the canvas is exactly what will be saved.
          </p>
        </div>
      </section>
    </>
  );
}
