import React from "react";

export default function Settings({
  width,
  height,
  onWidthChange,
  onHeightChange,
  selectionInfo,
  onExport,
  hasImage,
}) {
  return (
    <aside className="settings-panel glass-card">
      <div className="panel-section">
        <h2 className="panel-title">Canvas Size</h2>
        <div className="dimension-inputs">
          <label>
            Width
            <input
              type="number"
              value={width}
              min={200}
              max={2000}
              onChange={(event) => onWidthChange(Number(event.target.value))}
            />
          </label>
          <label>
            Height
            <input
              type="number"
              value={height}
              min={200}
              max={2000}
              onChange={(event) => onHeightChange(Number(event.target.value))}
            />
          </label>
        </div>
      </div>

      <div className="panel-section">
        <h2 className="panel-title">Selection Insight</h2>
        {selectionInfo ? (
          <ul className="selection-stats">
            <li>
              <strong>Type:</strong> {selectionInfo.type}
            </li>
            <li>
              <strong>Size:</strong> {selectionInfo.width} × {selectionInfo.height}px
            </li>
            <li>
              <strong>Angle:</strong> {selectionInfo.angle}°
            </li>
          </ul>
        ) : (
          <p className="panel-help">No active selection.</p>
        )}
      </div>

      <div className="panel-section export-section">
        <h2 className="panel-title">Export</h2>
        <p className="panel-help">
          Download the current canvas or the active frame crop as a PNG snapshot.
        </p>
        <button
          type="button"
          className="control-button full-width"
          onClick={onExport}
          disabled={!hasImage}
        >
          ⬇️ Export PNG
        </button>
      </div>
    </aside>
  );
}
