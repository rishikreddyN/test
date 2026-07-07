import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ProtectedRoute } from "../components/ProtectedRoute";
import LandingPage from "../pages/LandingPage";
import HomePage from "../pages/HomePage";
import TeacherLoginPage from "../pages/TeacherLoginPage";
import TeacherDashboardPage from "../pages/TeacherDashboardPage";
import StudentLoginPage from "../pages/StudentLoginPage";
import StudentDashboardPage from "../pages/StudentDashboardPage";
import JoinSubjectPage from "../pages/JoinSubjectPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,       // 30 seconds
      retry: 1,
    },
  },
});

export function AppRouter() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/portal" element={<HomePage />} />
          <Route path="/teacher/login" element={<TeacherLoginPage />} />
          <Route path="/student/login" element={<StudentLoginPage />} />
          <Route path="/join/:subjectCode" element={<JoinSubjectPage />} />

          {/* Protected — Teacher */}
          <Route
            path="/teacher/dashboard"
            element={
              <ProtectedRoute role="teacher" redirectTo="/teacher/login">
                <TeacherDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Protected — Student */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute role="student" redirectTo="/student/login">
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
