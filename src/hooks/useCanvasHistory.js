import { useState } from "react";

/**
 * Simple history hook that stores full canvas JSON snapshots.
 * Call save(canvas) whenever you want a new undo point.
 */
export default function useCanvasHistory() {
  const [history, setHistory] = useState([]);
  const [pointer, setPointer] = useState(-1);

  const save = (canvas) => {
    if (!canvas) return;

    const json = canvas.toJSON();

    setHistory((prev) => {
      const trimmed = prev.slice(0, pointer + 1);
      return [...trimmed, json];
    });

    setPointer(pointer + 1);
  };

  const undo = (canvas) => {
    if (!canvas) return;
    if (pointer <= 0) return;

    const newPointer = pointer - 1;
    const snapshot = history[newPointer];
    if (!snapshot) return;

    canvas.loadFromJSON(snapshot, () => {
      canvas.renderAll();
    });

    setPointer(newPointer);
  };

  const redo = (canvas) => {
    if (!canvas) return;
    if (pointer < 0 || pointer >= history.length - 1) return;

    const newPointer = pointer + 1;
    const snapshot = history[newPointer];
    if (!snapshot) return;

    canvas.loadFromJSON(snapshot, () => {
      canvas.renderAll();
    });

    setPointer(newPointer);
  };

  const canUndo = pointer > 0;
  const canRedo = pointer >= 0 && pointer < history.length - 1;

  return { save, undo, redo, canUndo, canRedo };
}
