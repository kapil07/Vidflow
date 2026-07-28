import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { Home } from './pages/Home';
import { WatchPage } from './pages/WatchPage';
import { StudioPage } from './pages/StudioPage';
import { UploadModal } from './components/upload/UploadModal';
import { AuthModal } from './components/auth/AuthModal';

export const AppContent: React.FC = () => {
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleUploadSuccess = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Sticky Top Navbar */}
      <Navbar
        onOpenUpload={() => setIsUploadOpen(true)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      {/* Main Content Area with Sidebar */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <Sidebar />
        <main className="flex-1 min-w-0 md:pl-6">
          <Routes>
            <Route
              path="/"
              element={
                <Home
                  key={refreshKey}
                  searchQuery={searchQuery}
                  onOpenUpload={() => setIsUploadOpen(true)}
                />
              }
            />
            <Route path="/watch/:id" element={<WatchPage />} />
            <Route
              path="/studio"
              element={<StudioPage onOpenUpload={() => setIsUploadOpen(true)} />}
            />
          </Routes>
        </main>
      </div>

      {/* Upload Workflow Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={handleUploadSuccess}
      />

      {/* Authentication Modal */}
      <AuthModal />
    </div>
  );
};

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
