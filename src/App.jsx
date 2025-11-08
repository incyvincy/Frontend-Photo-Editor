import React, { useCallback, useEffect, useRef, useState } from "react";
import * as fabricModule from "fabric";
import Header from "./components/Header";
import Footer from "./components/Footer";
import LeftSidebar from "./components/LeftSidebar";
import Settings from "./components/Settings";
import { useCanvasHistory } from "./hooks/useCanvasHistory";
import { applySnappingHelpers } from "./helpers/snapping";

const fabric = fabricModule;

export default function App() {
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const imageRef = useRef(null);
  const frameRef = useRef(null);
  const snappingCleanupRef = useRef(null);
  const filterSyncGuardRef = useRef(false);
  const rotationSyncGuardRef = useRef(false);

  const [canvasWidth, setCanvasWidth] = useState(900);
  const [canvasHeight, setCanvasHeight] = useState(500);
  const [hasImage, setHasImage] = useState(false);
  const [isFrameActive, setIsFrameActive] = useState(false);
  const [selectionInfo, setSelectionInfo] = useState(null);

  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [blur, setBlur] = useState(0);
  const [rotation, setRotation] = useState(0);

  const { record, reset, undo, redo, canUndo, canRedo } = useCanvasHistory();

  const syncControlsFromImage = useCallback((image) => {
    if (!image) return;

    filterSyncGuardRef.current = true;
    rotationSyncGuardRef.current = true;

    let nextBrightness = 0;
    let nextContrast = 0;
    let nextBlur = 0;

    (image.filters || []).forEach((filter) => {
      const type = (filter.type || "").toLowerCase();
      if (type === "brightness") nextBrightness = filter.brightness || 0;
      if (type === "contrast") nextContrast = filter.contrast || 0;
      if (type === "blur") nextBlur = filter.blur || 0;
    });

    setBrightness(nextBrightness);
    setContrast(nextContrast);
    setBlur(nextBlur);
    setRotation(image.angle || 0);

    requestAnimationFrame(() => {
      filterSyncGuardRef.current = false;
      rotationSyncGuardRef.current = false;
    });
  }, []);

  const updateSelectionInfo = useCallback((target) => {
    if (!target) {
      setSelectionInfo(null);
      return;
    }

    const label = target.name === "crop-frame" ? "Frame" : target.type;
    const width = Math.round(target.getScaledWidth?.() ?? target.width ?? 0);
    const height = Math.round(target.getScaledHeight?.() ?? target.height ?? 0);
    const angle = Math.round(target.angle || 0);

    setSelectionInfo({ type: label, width, height, angle });
  }, []);

  const syncCanvasState = useCallback((canvas) => {
    if (!canvas) return;
    const objects = canvas.getObjects();
    const image = objects.find((obj) => obj.type === "image") || null;
    const frame = objects.find((obj) => obj.name === "crop-frame") || null;

    imageRef.current = image;
    frameRef.current = frame;

    setHasImage(Boolean(image));
    setIsFrameActive(Boolean(frame));

    if (image) {
      syncControlsFromImage(image);
    } else {
      filterSyncGuardRef.current = true;
      rotationSyncGuardRef.current = true;
      setBrightness(0);
      setContrast(0);
      setBlur(0);
      setRotation(0);
      requestAnimationFrame(() => {
        filterSyncGuardRef.current = false;
        rotationSyncGuardRef.current = false;
      });
    }
  }, [syncControlsFromImage]);

  useEffect(() => {
    const canvasElement = canvasRef.current;
    if (!canvasElement) return;

    const fabricCanvas = new fabric.Canvas(canvasElement, {
      preserveObjectStacking: true,
      backgroundColor: "#0f172a",
      selection: true,
    });

    fabricCanvasRef.current = fabricCanvas;
    fabricCanvas.setWidth(canvasWidth);
    fabricCanvas.setHeight(canvasHeight);

    snappingCleanupRef.current = applySnappingHelpers(fabricCanvas, {
      threshold: 12,
    });

    const handleSelectionCreated = (event) => {
      updateSelectionInfo(event?.selected?.[0] ?? event?.target ?? null);
    };
    const handleSelectionUpdated = (event) => {
      updateSelectionInfo(event?.selected?.[0] ?? event?.target ?? null);
    };
    const handleSelectionCleared = () => {
      updateSelectionInfo(null);
    };
    const handleSelectionModified = (event) => {
      updateSelectionInfo(event?.target ?? null);
      if (event?.target?.type === "image") {
        syncControlsFromImage(event.target);
        record(fabricCanvas);
      }
      if (event?.target?.name === "crop-frame") {
        frameRef.current = event.target;
        setIsFrameActive(true);
      }
    };
    const handleSelectionScaling = (event) => {
      updateSelectionInfo(event?.target ?? null);
      if (event?.target?.name === "crop-frame") {
        frameRef.current = event.target;
        setIsFrameActive(true);
      }
    };
    const handleObjectRotating = (event) => {
      const target = event?.target;
      if (target?.type === "image") {
        rotationSyncGuardRef.current = true;
        setRotation(target.angle || 0);
        requestAnimationFrame(() => {
          rotationSyncGuardRef.current = false;
        });
      }
    };
    const handleObjectModified = (event) => {
      if (event?.target?.type === "image") {
        record(fabricCanvas);
      }
    };

    fabricCanvas.on("selection:created", handleSelectionCreated);
    fabricCanvas.on("selection:updated", handleSelectionUpdated);
    fabricCanvas.on("selection:cleared", handleSelectionCleared);
    fabricCanvas.on("selection:modified", handleSelectionModified);
    fabricCanvas.on("selection:scaling", handleSelectionScaling);
    fabricCanvas.on("object:rotating", handleObjectRotating);
    fabricCanvas.on("object:modified", handleObjectModified);

    return () => {
      fabricCanvas.off("selection:created", handleSelectionCreated);
      fabricCanvas.off("selection:updated", handleSelectionUpdated);
      fabricCanvas.off("selection:cleared", handleSelectionCleared);
      fabricCanvas.off("selection:modified", handleSelectionModified);
      fabricCanvas.off("selection:scaling", handleSelectionScaling);
      fabricCanvas.off("object:rotating", handleObjectRotating);
      fabricCanvas.off("object:modified", handleObjectModified);
      snappingCleanupRef.current?.();
      fabricCanvas.dispose();
    };
  }, [record, syncControlsFromImage, updateSelectionInfo]);

  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    canvas.setWidth(canvasWidth);
    canvas.setHeight(canvasHeight);
    canvas.renderAll();
  }, [canvasHeight, canvasWidth]);

  useEffect(() => {
    if (filterSyncGuardRef.current) return;
    const canvas = fabricCanvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image) return;

    const filters = [];
    if (brightness !== 0) {
      filters.push(new fabric.Image.filters.Brightness({ brightness }));
    }
    if (contrast !== 0) {
      filters.push(new fabric.Image.filters.Contrast({ contrast }));
    }
    if (blur !== 0) {
      filters.push(new fabric.Image.filters.Blur({ blur }));
    }

    image.filters = filters;
    image.applyFilters();
    canvas.requestRenderAll();
    record(canvas);
  }, [blur, brightness, contrast, record]);

  useEffect(() => {
    if (rotationSyncGuardRef.current) return;
    const canvas = fabricCanvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image) return;

    image.rotate(rotation);
    image.setCoords();
    canvas.requestRenderAll();
    record(canvas);
  }, [record, rotation]);

  const handleFileChange = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const imgElement = new Image();
      imgElement.onload = () => {
        const FabricImage = fabric.Image;
        const fabricImage = new FabricImage(imgElement, {
          selectable: true,
          evented: true,
        });

        const availableWidth = canvas.getWidth();
        const availableHeight = canvas.getHeight();
        const imageRatio = imgElement.width / imgElement.height;
        const canvasRatio = availableWidth / availableHeight;

        let scale = 1;
        if (imageRatio > canvasRatio) {
          scale = availableWidth / imgElement.width;
        } else {
          scale = availableHeight / imgElement.height;
        }
        if (scale > 1) scale = 1;

        fabricImage.set({
          scaleX: scale,
          scaleY: scale,
          left: (availableWidth - imgElement.width * scale) / 2,
          top: (availableHeight - imgElement.height * scale) / 2,
        });

        canvas.clear();
        canvas.add(fabricImage);
        canvas.setActiveObject(fabricImage);
        canvas.requestRenderAll();

        imageRef.current = fabricImage;
        frameRef.current = null;
        setIsFrameActive(false);
        setHasImage(true);
        updateSelectionInfo(fabricImage);
        syncControlsFromImage(fabricImage);
        reset();
        record(canvas);
      };
      imgElement.src = loadEvent.target.result;
    };
    reader.readAsDataURL(file);
  }, [record, reset, syncControlsFromImage, updateSelectionInfo]);

  const handleToggleFrame = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !hasImage) return;

    const existingFrame = frameRef.current;
    if (existingFrame) {
      canvas.remove(existingFrame);
      frameRef.current = null;
      setIsFrameActive(false);
      canvas.requestRenderAll();
      return;
    }

    const frameWidth = canvas.getWidth() * 0.6;
    const frameHeight = canvas.getHeight() * 0.6;

    const frame = new fabric.Rect({
      name: "crop-frame",
      width: frameWidth,
      height: frameHeight,
      left: (canvas.getWidth() - frameWidth) / 2,
      top: (canvas.getHeight() - frameHeight) / 2,
      fill: "rgba(14, 165, 233, 0.12)",
      stroke: "#38bdf8",
      strokeWidth: 2,
      strokeDashArray: [10, 6],
      selectable: true,
      evented: true,
      hasRotatingPoint: false,
      lockRotation: true,
      cornerColor: "#f472b6",
      cornerStrokeColor: "#f472b6",
      transparentCorners: false,
      originX: "left",
      originY: "top",
    });

    frameRef.current = frame;
    canvas.add(frame);
    canvas.setActiveObject(frame);
    canvas.requestRenderAll();
    setIsFrameActive(true);
  }, [hasImage]);

  const handleApplyCrop = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;

    const bounds = frame.getBoundingRect(true);
    const dataUrl = canvas.toDataURL({
      format: "png",
      left: bounds.left,
      top: bounds.top,
      width: bounds.width,
      height: bounds.height,
      multiplier: 1,
      enableRetinaScaling: true,
    });

    fabric.Image.fromURL(dataUrl, (croppedImage) => {
      canvas.clear();

      const availableWidth = canvas.getWidth();
      const availableHeight = canvas.getHeight();
      const imgWidth = croppedImage.width;
      const imgHeight = croppedImage.height;
      const ratio = imgWidth / imgHeight;
      const canvasRatio = availableWidth / availableHeight;

      let scale = 1;
      if (ratio > canvasRatio) {
        scale = availableWidth / imgWidth;
      } else {
        scale = availableHeight / imgHeight;
      }
      if (scale > 1) scale = 1;

      croppedImage.set({
        left: (availableWidth - imgWidth * scale) / 2,
        top: (availableHeight - imgHeight * scale) / 2,
        scaleX: scale,
        scaleY: scale,
        selectable: true,
        evented: true,
      });

      canvas.add(croppedImage);
      canvas.setActiveObject(croppedImage);
      canvas.requestRenderAll();

      imageRef.current = croppedImage;
      frameRef.current = null;
      setIsFrameActive(false);
      syncControlsFromImage(croppedImage);
      record(canvas);
    });
  }, [record, syncControlsFromImage]);

  const handleResetAdjustments = useCallback(() => {
    setBrightness(0);
    setContrast(0);
    setBlur(0);
    setRotation(0);
  }, []);

  const handleUndo = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    undo(canvas, syncCanvasState);
  }, [syncCanvasState, undo]);

  const handleRedo = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    redo(canvas, syncCanvasState);
  }, [redo, syncCanvasState]);

  const handleExport = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !hasImage) return;

    const frame = frameRef.current;
    let exportUrl;

    if (frame) {
      const bounds = frame.getBoundingRect(true);
      exportUrl = canvas.toDataURL({
        format: "png",
        left: bounds.left,
        top: bounds.top,
        width: bounds.width,
        height: bounds.height,
        multiplier: 2,
      });
    } else {
      exportUrl = canvas.toDataURL({ format: "png", multiplier: 2 });
    }

    const link = document.createElement("a");
    link.download = `vibecanvas-${Date.now()}.png`;
    link.href = exportUrl;
    link.click();
  }, [hasImage]);

  const handleWidthChange = useCallback((value) => {
    if (Number.isNaN(value) || value <= 0) return;
    setCanvasWidth(Math.min(Math.max(value, 200), 2000));
  }, []);

  const handleHeightChange = useCallback((value) => {
    if (Number.isNaN(value) || value <= 0) return;
    setCanvasHeight(Math.min(Math.max(value, 200), 2000));
  }, []);

  return (
    <div className="app-root">
      <Header />

      <main className="editor-layout">
        <LeftSidebar
          onFileChange={handleFileChange}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
          hasImage={hasImage}
          brightness={brightness}
          contrast={contrast}
          blur={blur}
          rotation={rotation}
          onBrightnessChange={setBrightness}
          onContrastChange={setContrast}
          onBlurChange={setBlur}
          onRotationChange={setRotation}
          onToggleFrame={handleToggleFrame}
          isFrameActive={isFrameActive}
          onApplyCrop={handleApplyCrop}
          onResetAdjustments={handleResetAdjustments}
        />

        <section className="canvas-panel glass-card">
          <div className="canvas-container">
            <canvas ref={canvasRef} />
          </div>
        </section>

        <Settings
          width={canvasWidth}
          height={canvasHeight}
          onWidthChange={handleWidthChange}
          onHeightChange={handleHeightChange}
          selectionInfo={selectionInfo}
          onExport={handleExport}
          hasImage={hasImage}
        />
      </main>

      <Footer />
    </div>
  );
}
