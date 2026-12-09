import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LabBackground from './components/LabBackground.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage.jsx';
import TermsPage from './pages/TermsPage.jsx';

// Patient Dashboard Pages
import DashboardPage from './pages/DashboardPage.jsx';
import UploadReportPage from './pages/UploadReportPage.jsx';
import ReportAnalysisPage from './pages/ReportAnalysisPage.jsx';
import AIAssistantPage from './pages/AIAssistantPage.jsx';
import ReportHistoryPage from './pages/ReportHistoryPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

// Hospital Dashboard Pages
import HospitalLoginPage from './pages/hospital/HospitalLoginPage.jsx';
import HospitalRegisterPage from './pages/hospital/HospitalRegisterPage.jsx';
import HospitalDashboardPage from './pages/hospital/HospitalDashboardPage.jsx';
import HospitalPatientsPage from './pages/hospital/HospitalPatientsPage.jsx';
import HospitalPatientDetailPage from './pages/hospital/HospitalPatientDetailPage.jsx';
import HospitalReportsPage from './pages/hospital/HospitalReportsPage.jsx';
import HospitalReportDetailPage from './pages/hospital/HospitalReportDetailPage.jsx';
import HospitalAuditLogsPage from './pages/hospital/HospitalAuditLogsPage.jsx';
import HospitalProfilePage from './pages/hospital/HospitalProfilePage.jsx';

// Super Admin Dashboard Pages
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminHospitalsPage from './pages/admin/AdminHospitalsPage.jsx';
import AdminUsersPage from './pages/admin/AdminUsersPage.jsx';
import AdminReportsPage from './pages/admin/AdminReportsPage.jsx';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage.jsx';

export default function App() {
  return (
    <AccessibilityProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="relative min-h-screen text-[#0B1F33]">
            <LabBackground />
            <Navbar />
            <main className="relative z-10">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/hospital/login" element={<HospitalLoginPage />} />
                <Route path="/hospital/register" element={<HospitalRegisterPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />

                {/* Patient / User Protected Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['USER']}>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/upload"
                  element={
                    <ProtectedRoute allowedRoles={['USER']}>
                      <UploadReportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reports/:id"
                  element={
                    <ProtectedRoute allowedRoles={['USER']}>
                      <ReportAnalysisPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/assistant"
                  element={
                    <ProtectedRoute allowedRoles={['USER']}>
                      <AIAssistantPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/assistant/:reportId"
                  element={
                    <ProtectedRoute allowedRoles={['USER']}>
                      <AIAssistantPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/history"
                  element={
                    <ProtectedRoute allowedRoles={['USER']}>
                      <ReportHistoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['USER']}>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* Hospital Protected Routes */}
                <Route
                  path="/hospital/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL']}>
                      <HospitalDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/hospital/patients"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL']}>
                      <HospitalPatientsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/hospital/patients/:patientId"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL']}>
                      <HospitalPatientDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/hospital/reports"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL']}>
                      <HospitalReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/hospital/reports/:reportId"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL']}>
                      <HospitalReportDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/hospital/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL']}>
                      <HospitalAuditLogsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/hospital/profile"
                  element={
                    <ProtectedRoute allowedRoles={['HOSPITAL']}>
                      <HospitalProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* Super Admin Protected Routes */}
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/hospitals"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <AdminHospitalsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <AdminUsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <AdminReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <AdminAuditLogsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </AccessibilityProvider>
  );
}
