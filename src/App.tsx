import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ControlV2 } from "./components/control-v2/ControlV2";
import { Modern } from "./components/overlays/modern";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./components/overlays/modern/styles";
import QualifyingResults from "./components/overlays/modern/results/QualifyingResults";
import RaceResults from "./components/overlays/modern/results/RaceResults";
import { ControlPage } from "./pages/ControlPage";
import { OverlayPage } from "./pages/OverlayPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/control" replace />} />
        <Route path="/overlay/stencil" element={<OverlayPage />} />
        <Route path="/overlay/modern" element={<OverlayPage Overlay={Modern} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} />} />
        <Route path="/control" element={<ControlPage />} />
        <Route path="/control/v2" element={<ControlV2 />} />
        <Route path="/result/qualifying" element={<QualifyingResults />} />
        <Route path="/result/race" element={<RaceResults />} />
      </Routes>
    </BrowserRouter>
  );
}
