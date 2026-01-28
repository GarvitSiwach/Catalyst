import { useState, useEffect } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import Sidebar from './Sidebar';
import Header from './Header';
import { supabase } from '../../lib/supabase';

export default function DashboardLayout() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [workspaceName, setWorkspaceName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (workspaceId) {
      loadWorkspace();
    }
  }, [workspaceId]);

  const loadWorkspace = async () => {
    try {
      const { data } = await supabase
        .from('workspaces')
        .select('name')
        .eq('id', workspaceId!)
        .single();

      if (data) {
        setWorkspaceName(data.name);
      }
    } catch (err) {
      console.error('Error loading workspace:', err);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-gray-50 to-gray-100">
      <Header
        workspaceName={workspaceName}
        onMenuClick={() => setSidebarOpen(true)}
      />

      <div className="flex-1 flex overflow-hidden">
        <div className="hidden lg:block">
          <Sidebar workspaceId={workspaceId!} />
        </div>

        {sidebarOpen && (
          <>
            <div
              className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 z-30 lg:hidden">
              <div className="relative">
                <Sidebar
                  workspaceId={workspaceId!}
                  onClose={() => setSidebarOpen(false)}
                />
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="absolute top-4 right-4 p-1 hover:bg-slate-700 rounded"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>
          </>
        )}

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
