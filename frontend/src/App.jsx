import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Feed from './pages/Feed';
import Schedule from './pages/Schedule';
import Events from './pages/Events';
import Notes from './pages/Notes';
import Marketplace from './pages/Marketplace';
import LostFound from './pages/LostFound';
import ComponentsPage from './pages/ComponentsShowcase';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public marketing site */}
        <Route
          path="/"
          element={
            <PublicRoute>
              <Landing />
            </PublicRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Authenticated application */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="feed" element={<Feed />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="events" element={<Events />} />
            <Route path="notes" element={<Notes />} />
            <Route path="market" element={<Marketplace />} />
            <Route path="lost-found" element={<LostFound />} />
            <Route path="test" element={<ComponentsPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
