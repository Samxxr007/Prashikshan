import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./app/ProtectedRoute";
import RoleRoute from "./app/RoleRoute";
import { ToastProvider } from "./components/ui";
import { AuthProvider } from "./lib/authContext";

import Login from "./features/auth/Login";
import Register from "./features/auth/Register";
import ForgotPassword from "./features/auth/ForgotPassword";
import ResetPassword from "./features/auth/ResetPassword";
import DesignConceptsPage from "./features/design-concepts/DesignConceptsPage";

import StudentLayout from "./layouts/StudentLayout";
import Dashboard from "./pages/Dashboard";
import StudentProfile from "./pages/StudentProfile";
import ViewStudentProfile from "./pages/ViewStudentProfile";
import Recommendations from "./pages/Recommendations";
import ViewProjects from "./pages/ViewProjects";
import GeminiHub from "./pages/GeminiHub";

import IndustryLayout from "./layouts/IndustryLayout";
import IndustryDashboard from "./pages/IndustryDashboard";
import PostProject from "./pages/PostProject";
import IndustryProfile from "./pages/IndustryProfile";
import Students from "./pages/Students";

import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProjects from "./pages/AdminProjects";
import AdminCompanies from "./pages/AdminCompanies";
import AdminReports from "./pages/AdminReports";
import AdminSettings from "./pages/AdminSettings";

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
        {/* Public Auth & Design Concepts Routes */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/design-concepts" element={<DesignConceptsPage />} />

        {/* Student Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allowedRoles={["student"]} />}>
            <Route element={<StudentLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route
                path="/dashboard/*"
                element={<Navigate to="/dashboard" replace />}
              />
              <Route path="/student/profile" element={<StudentProfile />} />
              <Route path="/student/view" element={<ViewStudentProfile />} />
              <Route
                path="/student/view/:email"
                element={<ViewStudentProfile />}
              />
              <Route path="/student/recommend" element={<Recommendations />} />
              <Route path="/recommendations" element={<Recommendations />} />
              <Route path="/student/gemini" element={<GeminiHub />} />
              <Route path="/gemini-hub" element={<GeminiHub />} />
              <Route path="/learning" element={<GeminiHub />} />
              <Route path="/projects" element={<ViewProjects />} />
            </Route>
          </Route>

          {/* Industry Routes */}
          <Route element={<RoleRoute allowedRoles={["industry"]} />}>
            <Route element={<IndustryLayout />}>
              <Route
                path="/industry/dashboard"
                element={<IndustryDashboard />}
              />
              <Route path="/industry/project" element={<PostProject />} />
              <Route path="/industry/profile" element={<IndustryProfile />} />
              <Route path="/industry/view" element={<ViewProjects />} />
              <Route path="/industry/students" element={<Students />} />
              <Route
                path="/industry/view/:email"
                element={<ViewStudentProfile />}
              />
              <Route path="/industry/companies" element={<AdminCompanies />} />
              <Route
                path="/industry/*"
                element={<Navigate to="/industry/dashboard" replace />}
              />
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<RoleRoute allowedRoles={["admin"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/students" element={<AdminDashboard />} />
              <Route path="/admin/projects" element={<AdminProjects />} />
              <Route path="/admin/companies" element={<AdminCompanies />} />
              <Route path="/admin/reports" element={<AdminReports />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
              <Route
                path="/admin/*"
                element={<Navigate to="/admin" replace />}
              />
            </Route>
          </Route>
        </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
