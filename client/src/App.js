import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import DashboardPage from './pages/DashboardPage';
import ProgramPage from './pages/ProgramPage';
import ProgramDetailPage from './pages/ProgramDetailPage';
import WorkoutLogPage from './pages/WorkoutLogPage';
import BodyAnalysisPage from './pages/BodyAnalysisPage';
import NutritionPage from './pages/NutritionPage';
import ExpertConsultPage from './pages/ExpertConsultPage';
import ExpertQuickReplyPage from './pages/ExpertQuickReplyPage';
import PremiumRegisterPage from './pages/PremiumRegisterPage';
import PremiumCheckoutPage from './pages/PremiumCheckoutPage';
import PremiumSuccessPage from './pages/PremiumSuccessPage';
import ExerciseLibraryPage from './pages/ExerciseLibraryPage';
import PrivateRoute from './components/PrivateRoute';
import ExpertConsultMessageFab from './components/ExpertConsultMessageFab';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/premium/register" element={<PremiumCheckoutPage />} />
            <Route path="/premium/register/details" element={<PremiumRegisterPage />} />
            <Route path="/premium/success" element={<PremiumSuccessPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <DashboardPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <ProfilePage />
                </PrivateRoute>
              }
            />
            <Route
              path="/programs"
              element={
                <PrivateRoute>
                  <ProgramPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/programs/:id"
              element={
                <PrivateRoute>
                  <ProgramDetailPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/workout-log"
              element={
                <PrivateRoute>
                  <WorkoutLogPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/body-analysis"
              element={
                <PrivateRoute>
                  <BodyAnalysisPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/exercise-library"
              element={
                <PrivateRoute>
                  <ExerciseLibraryPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/nutrition"
              element={
                <PrivateRoute>
                  <NutritionPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/uzmana-sor"
              element={
                <PrivateRoute>
                  <ExpertConsultPage />
                </PrivateRoute>
              }
            />
            <Route path="/pt-reply/:id" element={<ExpertQuickReplyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ExpertConsultMessageFab />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;

