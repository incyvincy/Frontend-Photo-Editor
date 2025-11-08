import React from "react";

export default function CanvasSettingsPanel({
  canvasWidth,
  canvasHeight,
  onCanvasSizeChange,
  onExportPNG,
  hasImage,
}) {
  return (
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
          Resize &amp; export.
        </p>
      </div>

      <div className="panel-section">
        <div className="settings-row">
          <span className="settings-label">Width (px)</span>
          <input
            className="settings-input"
            type="number"
            min="200"
            max="2000"
            value={canvasWidth}
            onChange={(e) =>
              onCanvasSizeChange("width", Number(e.target.value) || 0)
            }
          />
        </div>

        <div className="settings-row">
          <span className="settings-label">Height (px)</span>
          <input
            className="settings-input"
            type="number"
            min="200"
            max="2000"
            value={canvasHeight}
            onChange={(e) =>
              onCanvasSizeChange("height", Number(e.target.value) || 0)
            }
          />
        </div>
      </div>

      <div className="panel-section">
        <button
          className="control-button full-width export"
          onClick={onExportPNG}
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
          If a crop frame exists, only that region is exported. Otherwise the
          whole canvas is used.
        </p>
      </div>
    </section>
  );
}
