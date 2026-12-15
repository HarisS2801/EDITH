import React from 'react';
import { EdithProvider } from './stores/useEdithStore';
import { DashboardPage } from './pages/DashboardPage';

export const App: React.FC = () => {
  return (
    <EdithProvider>
      <DashboardPage />
    </EdithProvider>
  );
};

export default App;
