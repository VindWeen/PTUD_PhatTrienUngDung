import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './hooks/useTheme';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './context/AuthContext';
import { BackgroundJobsProvider } from './context/BackgroundJobsContext';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <BackgroundJobsProvider>
            <AppRoutes />
          </BackgroundJobsProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
