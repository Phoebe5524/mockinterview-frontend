import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import InterviewPage from "./pages/InterviewPage";
import FinishedPage from "./pages/FinishedPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/interview" element={<InterviewPage />} />
      <Route path="/finished" element={<FinishedPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
