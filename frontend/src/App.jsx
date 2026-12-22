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
import LandingPage from "./features/public/LandingPage";
import { WordmarkPreloader } from "./components/brand/WordmarkPreloader";

import StudentLayout from "./layouts/StudentLayout";
import StudentDashboard from "./features/student/StudentDashboard";
import OpportunityExplorer from "./features/student/OpportunityExplorer";
import OpportunityDetailPage from "./features/student/OpportunityDetailPage";
import MyApplications from "./features/student/MyApplications";
import SavedOpportunities from "./features/student/SavedOpportunities";
import StudentProfile from "./features/student/StudentProfile";
import Recommendations from "./features/student/Recommendations";
import LearningWorkspace from "./features/learning/LearningWorkspace";

import IndustryLayout from "./layouts/IndustryLayout";
import IndustryDashboard from "./features/industry/IndustryDashboard";
import OpportunityManager from "./features/industry/OpportunityManager";
import ApplicantReview from "./features/industry/ApplicantReview";
import TalentDiscovery from "./features/industry/TalentDiscovery";
import CompanyProfile from "./features/industry/CompanyProfile";

import AdminLayout from "./layouts/AdminLayout";
import AdminOverview from "./features/admin/AdminOverview";
import AdminOpportunities from "./features/admin/AdminOpportunities";
import AdminCompanies from "./features/admin/AdminCompanies";
import AdminReports from "./features/admin/AdminReports";
import AdminSettings from "./features/admin/AdminSettings";

export default function App() {
  return (
    <ToastProvider>
      <WordmarkPreloader />
      <AuthProvider>
        <Routes>
          {/* Public Landing, Auth & Design Concepts Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/design-concepts" element={<DesignConceptsPage />} />

          {/* Student Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<RoleRoute allowedRoles={["student"]} />}>
              <Route element={<StudentLayout />}>
                <Route path="/dashboard" element={<StudentDashboard />} />
                <Route path="/dashboard/profile" element={<StudentProfile />} />
                <Route
                  path="/dashboard/*"
                  element={<Navigate to="/dashboard" replace />}
                />
                <Route path="/student/profile" element={<StudentProfile />} />
                <Route
                  path="/student/view"
                  element={<Navigate to="/student/profile" replace />}
                />
                <Route
                  path="/student/opportunities"
                  element={<OpportunityExplorer />}
                />
                <Route
                  path="/student/opportunities/:id"
                  element={<OpportunityDetailPage />}
                />
                <Route path="/projects" element={<OpportunityExplorer />} />
                <Route
                  path="/student/applications"
                  element={<MyApplications />}
                />
                <Route path="/student/saved" element={<SavedOpportunities />} />
                <Route path="/student/recommend" element={<Recommendations />} />
                <Route path="/recommendations" element={<Recommendations />} />
                <Route path="/student/gemini" element={<LearningWorkspace />} />
                <Route path="/gemini-hub" element={<LearningWorkspace />} />
                <Route path="/learning" element={<LearningWorkspace />} />
              </Route>
            </Route>

            {/* Industry Routes */}
            <Route element={<RoleRoute allowedRoles={["industry"]} />}>
              <Route element={<IndustryLayout />}>
                <Route
                  path="/industry/dashboard"
                  element={<IndustryDashboard />}
                />
                <Route
                  path="/industry/opportunities"
                  element={<OpportunityManager />}
                />
                <Route
                  path="/industry/post"
                  element={<OpportunityManager initialCreateOpen />}
                />
                <Route
                  path="/industry/project"
                  element={<Navigate to="/industry/post" replace />}
                />
                <Route
                  path="/industry/view"
                  element={<Navigate to="/industry/opportunities" replace />}
                />
                <Route
                  path="/industry/opportunities/:id/applications"
                  element={<ApplicantReview />}
                />
                <Route
                  path="/industry/applicants"
                  element={<ApplicantReview />}
                />
                <Route
                  path="/industry/talent"
                  element={<TalentDiscovery />}
                />
                <Route
                  path="/industry/students"
                  element={<Navigate to="/industry/talent" replace />}
                />
                <Route
                  path="/industry/view/:email"
                  element={<Navigate to="/industry/talent" replace />}
                />
                <Route path="/industry/profile" element={<CompanyProfile />} />
                <Route
                  path="/industry/*"
                  element={<Navigate to="/industry/dashboard" replace />}
                />
              </Route>
            </Route>

            {/* Admin Routes */}
            <Route element={<RoleRoute allowedRoles={["admin"]} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminOverview />} />
                <Route path="/admin/students" element={<AdminOverview usersOnly />} />
                <Route path="/admin/projects" element={<AdminOpportunities />} />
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
