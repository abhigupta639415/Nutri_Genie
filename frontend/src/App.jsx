import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AstryxProvider from './components/AstryxProvider';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import { isApiConfigured, API_CONFIG_ERROR } from './api';

// Loaded when first opened, so the home page stays light.
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const DietPlan = lazy(() => import('./pages/DietPlan'));
const Workout = lazy(() => import('./pages/Workout'));
const Progress = lazy(() => import('./pages/Progress'));
const Todos = lazy(() => import('./pages/Todos'));
const Chatbot = lazy(() => import('./pages/Chatbot'));
const FoodAnalyzer = lazy(() => import('./pages/FoodAnalyzer'));

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AstryxProvider>
            <div className="app-root min-h-screen bg-page text-ink">
              <AppLayout>
                {process.env.NODE_ENV === 'production' && !isApiConfigured && (
                  <div
                    role="alert"
                    className="relative z-20 bg-beetroot-600 text-white text-center text-sm font-semibold px-4 py-2.5"
                  >
                    {API_CONFIG_ERROR}
                  </div>
                )}

                <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
                  <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/verify-email" element={<VerifyEmail />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <Dashboard />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/diet"
                      element={
                        <ProtectedRoute>
                          <DietPlan />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/diet-plan" element={<Navigate to="/diet" replace />} />

                    <Route
                      path="/workout"
                      element={
                        <ProtectedRoute>
                          <Workout />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/progress"
                      element={
                        <ProtectedRoute>
                          <Progress />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/todos"
                      element={
                        <ProtectedRoute>
                          <Todos />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/chatbot"
                      element={
                        <ProtectedRoute>
                          <Chatbot />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/food-analyzer"
                      element={
                        <ProtectedRoute>
                          <FoodAnalyzer />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </AppLayout>
            </div>
          </AstryxProvider>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
