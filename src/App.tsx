import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from 'react';
import { Layout } from '@/components/layout/Layout';
import { useAppStore } from '@/store';
import Dashboard from '@/pages/Dashboard';
import TaskList from '@/pages/TaskList';
import TaskConfig from '@/pages/TaskConfig';
import RuleSelector from '@/pages/RuleSelector';
import CheckResults from '@/pages/CheckResults';
import Suggestions from '@/pages/Suggestions';
import ReportExport from '@/pages/ReportExport';
import SharePage from '@/pages/SharePage';

export default function App() {
  const { initializeMockData, tasks } = useAppStore();

  useEffect(() => {
    if (tasks.length === 0) {
      initializeMockData();
    }
  }, [tasks.length, initializeMockData]);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        <Route element={<Layout title="商品检查工具" subtitle="自动化合规检查" />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/tasks" element={<TaskList />} />
          <Route path="/tasks/new" element={<TaskConfig />} />
          <Route path="/tasks/:taskId/config" element={<TaskConfig />} />
          <Route path="/tasks/:taskId/rules" element={<RuleSelector />} />
          <Route path="/tasks/:taskId/results" element={<CheckResults />} />
          <Route path="/tasks/:taskId/suggestions" element={<Suggestions />} />
          <Route path="/tasks/:taskId/export" element={<ReportExport />} />
        </Route>

        <Route path="/share/:taskId" element={<SharePage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}
