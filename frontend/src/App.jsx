import React, { Suspense, lazy, useLayoutEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AstryxProvider from './components/AstryxProvider';
import AppLayout from './components/AppLayout';
import PageTransition from './components/PageTransition';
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

// Opens every page at its top, unless the link points at a part of the page.
// Back and forward ("POP") are left alone, so the browser can return to where you were.
const ScrollToTop = () => {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  useLayoutEffect(() => {
    if (navigationType !== 'POP' && !window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, navigationType]);
  return null;
};

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <Router>
            <ScrollToTop />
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
                      <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
                      <Route path="/register" element={<PageTransition><Register /></PageTransition>} />
                      <Route path="/verify-email" element={<PageTransition><VerifyEmail /></PageTransition>} />
                      <Route path="/forgot-password" element={<PageTransition><ForgotPassword /></PageTransition>} />
                      <Route path="/reset-password" element={<PageTransition><ResetPassword /></PageTransition>} />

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
    </MotionConfig>
  );
}

export default App;
