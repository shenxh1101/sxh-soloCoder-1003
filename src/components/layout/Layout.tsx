import React from 'react';
import { Outlet, useParams } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

interface LayoutProps {
  title: string;
  subtitle?: string;
}

export function Layout({ title, subtitle }: LayoutProps) {
  const { taskId } = useParams<{ taskId: string }>();

  return (
    <div className="min-h-screen bg-neutral-50">
      <Sidebar taskId={taskId} />
      <div className="ml-64">
        <Header title={title} subtitle={subtitle} />
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
