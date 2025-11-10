import Header from "./components/Header.jsx";
import CanvasEditor from "./components/CanvasEditor.jsx";

export default function App() {
  return (
    <div className="app-root">
      <Header />

      {/* this main + className is exactly what your old App used */}
      <main className="editor-layout">
        <CanvasEditor />
      </main>
    </div>
  );
}

