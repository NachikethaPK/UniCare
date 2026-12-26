import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Home from "../pages/Home/Home";
import Login from "../pages/Login/Login";
import Signup from "../pages/Signup/Signup";
import ProtectedRoute from "./ProtectedRoute";

const Dashboard = lazy(() => import("../pages/Dashboard/Dashboard"));
const Appointments = lazy(() => import("../pages/Appointments/Appointments"));
const HealthRecords = lazy(() => import("../pages/HealthRecords/HealthRecords"));
const BloodDonation = lazy(() => import("../pages/BloodDonation/BloodDonation"));
const PetDashboard = lazy(() => import("../pages/PetProfile/PetDashboard"));
const AIAssistant = lazy(() => import("../pages/AIAssistant/AIAssistant"));
const Profile = lazy(() => import("../pages/HumanProfile/Profile"));
const PersonalDetails = lazy(() => import("../pages/PersonalDetails/PersonalDetails"));
const AdminPortal = lazy(() => import("../pages/Admin/AdminPortal"));
const DoctorPortal = lazy(() => import("../pages/Doctor/DoctorPortal"));
const HospitalPortal = lazy(() => import("../pages/Hospital/HospitalPortal"));

function RouteLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* Protected Healthcare Features & Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointments"
        element={
          <ProtectedRoute>
            <Appointments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/records"
        element={
          <ProtectedRoute>
            <HealthRecords />
          </ProtectedRoute>
        }
      />
      <Route
        path="/blood"
        element={
          <ProtectedRoute>
            <BloodDonation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/blood-donation"
        element={
          <ProtectedRoute>
            <BloodDonation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pets"
        element={
          <ProtectedRoute>
            <PetDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pet-dashboard"
        element={
          <ProtectedRoute>
            <PetDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai"
        element={
          <ProtectedRoute>
            <AIAssistant />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-assistant"
        element={
          <ProtectedRoute>
            <AIAssistant />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/personal-details"
        element={
          <ProtectedRoute>
            <PersonalDetails />
          </ProtectedRoute>
        }
      />

      {/* Doctor & Specialist Portal */}
      <Route
        path="/doctor-portal"
        element={
          <ProtectedRoute allowedRoles={["doctor", "admin"]}>
            <DoctorPortal />
          </ProtectedRoute>
        }
      />
      <Route path="/doctor" element={<Navigate to="/doctor-portal" replace />} />
      <Route path="/doctor-login" element={<Navigate to="/login?role=doctor" replace />} />

      {/* Dedicated Hospital Operations Portal (Only Emergency Blood & Available Doctors) */}
      <Route
        path="/hospital-portal"
        element={
          <ProtectedRoute allowedRoles={["hospital", "admin"]}>
            <HospitalPortal />
          </ProtectedRoute>
        }
      />
      <Route path="/hospital" element={<Navigate to="/hospital-portal" replace />} />
      <Route path="/hospital-login" element={<Navigate to="/login?role=hospital" replace />} />

      {/* Admin Maintenance Portal (Has built-in master access gate) */}
      <Route path="/admin" element={<AdminPortal />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;
