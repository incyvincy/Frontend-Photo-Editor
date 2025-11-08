import { useCallback, useState } from "react";

const SERIALIZE_PROPS = [
  "name",
  "id",
  "clipPath",
  "cropX",
  "cropY",
  "width",
  "height",
  "scaleX",
  "scaleY",
  "angle",
  "left",
  "top",
  "selectable",
  "evented",
  "rx",
  "ry",
  "fill",
  "stroke",
  "strokeWidth",
  "strokeDashArray",
];

export function useCanvasHistory() {
  const [history, setHistory] = useState({ stack: [], index: -1 });

  const record = useCallback((canvas) => {
    if (!canvas) return;

    const json = canvas.toJSON(SERIALIZE_PROPS);
    setHistory((prev) => {
      const trimmed = prev.stack.slice(0, prev.index + 1);
      const nextStack = [...trimmed, json];
      return {
        stack: nextStack,
        index: nextStack.length - 1,
      };
    });
  }, []);

  const reset = useCallback(() => {
    setHistory({ stack: [], index: -1 });
  }, []);

  const undo = useCallback((canvas, onLoaded) => {
    setHistory((prev) => {
      if (!canvas || prev.index <= 0) return prev;
      const newIndex = prev.index - 1;
      const snapshot = prev.stack[newIndex];
      if (snapshot) {
        canvas.loadFromJSON(snapshot, () => {
          canvas.renderAll();
          onLoaded?.(canvas);
        });
      }
      return { ...prev, index: newIndex };
    });
  }, []);

  const redo = useCallback((canvas, onLoaded) => {
    setHistory((prev) => {
      if (!canvas || prev.index >= prev.stack.length - 1) return prev;
      const newIndex = prev.index + 1;
      const snapshot = prev.stack[newIndex];
      if (snapshot) {
        canvas.loadFromJSON(snapshot, () => {
          canvas.renderAll();
          onLoaded?.(canvas);
        });
      }
      return { ...prev, index: newIndex };
    });
  }, []);

  return {
    record,
    reset,
    undo,
    redo,
    canUndo: history.index > 0,
    canRedo: history.index < history.stack.length - 1,
    history,
  };
}
