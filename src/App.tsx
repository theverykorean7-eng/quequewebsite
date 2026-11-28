import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DisplayBoardPage } from './pages/DisplayBoardPage';
import { JoinQueuePage } from './pages/JoinQueuePage';
import { StaffDashboardPage } from './pages/StaffDashboardPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/join" element={<JoinQueuePage />} />
        <Route path="/staff" element={<StaffDashboardPage />} />
        <Route path="/display" element={<DisplayBoardPage />} />
        <Route path="*" element={<Navigate to="/join" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
