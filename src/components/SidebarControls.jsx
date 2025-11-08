import React from "react";

export default function SidebarControls({
  hasImage,
  rotation,
  brightness,
  contrast,
  blur,
  onUploadImage,
  onRotateChange,
  onBrightnessChange,
  onContrastChange,
  onBlurChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onToggleCropFrame,
  isCropFrameActive,
  selectionInfo,
}) {
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onUploadImage(file);
  };

  return (
    <section className="controls-panel">
      <div className="panel-section">
        <label className="file-input-label control-button">
          <span>📥 Upload Image</span>
          <input type="file" accept="image/*" onChange={handleFileChange} />
        </label>

        <div className="button-row">
          <button
            className="control-button secondary"
            onClick={onToggleCropFrame}
            disabled={!hasImage}
          >
            {isCropFrameActive ? "🧹 Remove frame" : "✂️ Add crop frame"}
          </button>
        </div>

        <div className="button-row">
          <button
            className="control-button"
            onClick={onUndo}
            disabled={!canUndo}
          >
            ⬅️ Undo
          </button>
          <button
            className="control-button"
            onClick={onRedo}
            disabled={!canRedo}
          >
            ➡️ Redo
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
            onChange={(e) => onRotateChange(parseInt(e.target.value, 10))}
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
            onChange={(e) => onBrightnessChange(parseFloat(e.target.value))}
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
            onChange={(e) => onContrastChange(parseFloat(e.target.value))}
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
            onChange={(e) => onBlurChange(parseFloat(e.target.value))}
            disabled={!hasImage}
          />
        </div>
      </div>

      <div className="panel-section">
        <div className="slider-label">
          <span>Selection</span>
        </div>
        <p style={{ fontSize: "0.78rem", color: "#cbd5f5", margin: 0 }}>
          {selectionInfo || "No active object."}
        </p>
      </div>
    </section>
  );
}
