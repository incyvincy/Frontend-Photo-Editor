import React from "react";

export default function LeftSidebar({
  onFileChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  hasImage,
  brightness,
  contrast,
  blur,
  rotation,
  onBrightnessChange,
  onContrastChange,
  onBlurChange,
  onRotationChange,
  onToggleFrame,
  isFrameActive,
  onApplyCrop,
  onResetAdjustments,
}) {
  return (
    <aside className="controls-panel glass-card">
      <section className="panel-section">
        <h2 className="panel-title">Workspace</h2>
        <label className="control-button file-input-label">
          <span role="img" aria-label="upload">
            📁
          </span>
          Upload Image
          <input type="file" accept="image/*" onChange={onFileChange} />
        </label>
        <div className="button-row">
          <button
            type="button"
            className="control-button secondary"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo"
          >
            ↺ Undo
          </button>
          <button
            type="button"
            className="control-button secondary"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo"
          >
            ↻ Redo
          </button>
        </div>
      </section>

      <section className="panel-section">
        <h2 className="panel-title">Image Adjustments</h2>
        <div className="sliders">
          <div className="slider-group">
            <div className="slider-label">
              <span>Brightness</span>
              <span className="slider-value">{brightness.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="-1"
              max="1"
              step="0.01"
              value={brightness}
              onChange={(event) => onBrightnessChange(Number(event.target.value))}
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
              min="-1"
              max="1"
              step="0.01"
              value={contrast}
              onChange={(event) => onContrastChange(Number(event.target.value))}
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
              max="1"
              step="0.01"
              value={blur}
              onChange={(event) => onBlurChange(Number(event.target.value))}
              disabled={!hasImage}
            />
          </div>

          <div className="slider-group">
            <div className="slider-label">
              <span>Rotation</span>
              <span className="slider-value">{rotation.toFixed(0)}°</span>
            </div>
            <input
              type="range"
              min="-180"
              max="180"
              step="1"
              value={rotation}
              onChange={(event) => onRotationChange(Number(event.target.value))}
              disabled={!hasImage}
            />
          </div>
        </div>
        <button
          type="button"
          className="control-button full-width"
          onClick={onResetAdjustments}
          disabled={!hasImage}
        >
          Reset Adjustments
        </button>
      </section>

      <section className="panel-section">
        <h2 className="panel-title">Crop &amp; Frame</h2>
        <p className="panel-help">
          Enable a single smart frame to define your crop window. Resize or move it
          anywhere on the canvas.
        </p>
        <div className="button-row">
          <button
            type="button"
            className={`control-button ${isFrameActive ? "active" : ""}`}
            onClick={onToggleFrame}
            disabled={!hasImage}
          >
            {isFrameActive ? "Hide Frame" : "Show Frame"}
          </button>
          <button
            type="button"
            className="control-button danger"
            onClick={onApplyCrop}
            disabled={!hasImage || !isFrameActive}
          >
            Apply Crop
          </button>
        </div>
      </section>
    </aside>
  );
}
