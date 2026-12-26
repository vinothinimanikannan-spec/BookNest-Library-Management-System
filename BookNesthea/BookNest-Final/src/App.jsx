import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import Books from "./pages/Books";
import BookDetails from "./pages/BookDetails";
import BrowseBooks from "./pages/BrowseBooks";
import Students from "./pages/Students";
import Issued from "./pages/Issued";
import Returned from "./pages/Returned";
import Requests from "./pages/Requests";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";

import UserDashboard from "./pages/UserDashboard";
import MyRequests from "./pages/MyRequests";
import MyIssuedBooks from "./pages/MyIssuedBooks";
import MyProfile from "./pages/MyProfile";
import Activity from "./pages/Activity";

// Protected Route
function ProtectedRoute({ allowedRole, children }) {
  const currentUser = JSON.parse(
    localStorage.getItem("currentUser") || "null"
  );

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser.role !== allowedRole) {
    return (
      <Navigate
        to={
          currentUser.role === "Administrator"
            ? "/dashboard"
            : "/user-dashboard"
        }
        replace
      />
    );
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Admin Routes */}
        <Route
          element={
            <ProtectedRoute allowedRole="Administrator">
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/books" element={<Books />} />
          <Route path="/books/:id" element={<BookDetails />} />
          <Route path="/students" element={<Students />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/issued" element={<Issued />} />
          <Route path="/returned" element={<Returned />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/activity" element={<Activity />} />
        </Route>

        {/* User Dashboard */}
        <Route
          path="/user-dashboard"
          element={
            <ProtectedRoute allowedRole="User">
              <UserDashboard />
            </ProtectedRoute>
          }
        />

        {/* User Browse Books */}
        <Route
          path="/user-books"
          element={
            <ProtectedRoute allowedRole="User">
              <BrowseBooks />
            </ProtectedRoute>
          }
        />

        {/* User My Requests */}
        <Route
          path="/my-requests"
          element={
            <ProtectedRoute allowedRole="User">
              <MyRequests />
            </ProtectedRoute>
          }
        />

        {/* User My Issued Books */}
        <Route
          path="/my-issued-books"
          element={
            <ProtectedRoute allowedRole="User">
              <MyIssuedBooks />
            </ProtectedRoute>
          }
        />

        {/* User My Profile */}
        <Route
          path="/my-profile"
          element={
            <ProtectedRoute allowedRole="User">
              <MyProfile />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;