import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Calendar, User, Trophy, Flame, CheckCircle, Circle, Clock, Archive, Trash2, MoreVertical } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getTasks, createTask, updateTask, completeTask, archiveTask, deleteTask, isUserWorkspaceAdmin } from '../lib/tasks';
import { getWorkspaceMembers } from '../lib/workspace';
import type { Database } from '../lib/database.types';

type Task = Database['public']['Tables']['tasks']['Row'] & {
  assigned_user?: any;
  created_user?: any;
};

type WorkspaceMember = {
  id: string;
  role: string;
  users: Database['public']['Tables']['users']['Row'];
};

export default function TasksPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTaskMenu, setActiveTaskMenu] = useState<string | null>(null);
  const [deleteConfirmTask, setDeleteConfirmTask] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    exp_reward: 10,
    assigned_to: '',
    deadline: '',
  });

  useEffect(() => {
    loadData();
    checkAdminStatus();
  }, [workspaceId, user]);

  const checkAdminStatus = async () => {
    if (!workspaceId || !user) return;
    try {
      const adminStatus = await isUserWorkspaceAdmin(workspaceId, user.id);
      setIsAdmin(adminStatus);
    } catch (err) {
      console.error('Error checking admin status:', err);
    }
  };

  const loadData = async () => {
    try {
      const [tasksData, membersData] = await Promise.all([
        getTasks(workspaceId!),
        getWorkspaceMembers(workspaceId!),
      ]);
      setTasks(tasksData);
      setMembers(membersData);
    } catch (err) {
      console.error('Error loading tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await createTask({
        workspace_id: workspaceId!,
        title: newTask.title,
        description: newTask.description,
        priority: newTask.priority,
        exp_reward: newTask.exp_reward,
        assigned_to: newTask.assigned_to || undefined,
        created_by: user!.id,
        deadline: newTask.deadline || undefined,
      });

      setShowCreateModal(false);
      setNewTask({
        title: '',
        description: '',
        priority: 'medium',
        exp_reward: 10,
        assigned_to: '',
        deadline: '',
      });
      loadData();
    } catch (err) {
      console.error('Error creating task:', err);
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      if (newStatus === 'completed') {
        if (!isAdmin) {
          alert('Only admins can mark tasks as completed');
          return;
        }
        await completeTask(taskId, user!.id, workspaceId!);
      } else {
        await updateTask(taskId, { status: newStatus });
      }
      loadData();
    } catch (err) {
      console.error('Error updating task:', err);
      if (err instanceof Error) {
        alert(err.message);
      }
    }
  };

  const handleArchiveTask = async (taskId: string) => {
    try {
      await archiveTask(taskId);
      loadData();
      setActiveTaskMenu(null);
    } catch (err) {
      console.error('Error archiving task:', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId, workspaceId!, user!.id);
      loadData();
      setDeleteConfirmTask(null);
      setActiveTaskMenu(null);
    } catch (err) {
      console.error('Error deleting task:', err);
      if (err instanceof Error) {
        alert(err.message);
      }
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'critical': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'todo': return <Circle className="w-5 h-5 text-gray-400" />;
      case 'in_progress': return <Clock className="w-5 h-5 text-blue-500" />;
      case 'completed': return <CheckCircle className="w-5 h-5 text-green-500" />;
      default: return <Circle className="w-5 h-5" />;
    }
  };

  const columns = [
    { id: 'todo', title: 'To Do', color: 'border-gray-300' },
    { id: 'in_progress', title: 'In Progress', color: 'border-blue-300' },
    { id: 'completed', title: 'Completed', color: 'border-green-300' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-600">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">Tasks</h1>
            <p className="text-gray-600 mt-1">Manage and track your team's tasks</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 shadow-lg shadow-blue-500/30 hover:shadow-xl transition-all"
            >
              <Plus className="w-5 h-5" />
              New Task
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full">
          {columns.map((column) => (
            <div key={column.id} className="flex flex-col">
              <div className={`bg-white/90 backdrop-blur-sm rounded-xl border-t-4 ${column.color} p-4 mb-4 shadow-md`}>
                <h3 className="font-semibold text-gray-900">{column.title}</h3>
                <span className="text-sm text-gray-600">
                  {tasks.filter(t => t.status === column.id).length} tasks
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto">
                {tasks
                  .filter((task) => task.status === column.id)
                  .map((task) => (
                    <div
                      key={task.id}
                      className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-lg hover:border-gray-300 transition-all relative"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-gray-900 flex-1">{task.title}</h4>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(task.status)}
                          {isAdmin && (
                            <div className="relative">
                              <button
                                onClick={() => setActiveTaskMenu(activeTaskMenu === task.id ? null : task.id)}
                                className="p-1 hover:bg-gray-100 rounded transition-colors"
                              >
                                <MoreVertical className="w-4 h-4 text-gray-500" />
                              </button>
                              {activeTaskMenu === task.id && (
                                <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[150px]">
                                  {task.status === 'completed' && (
                                    <button
                                      onClick={() => handleArchiveTask(task.id)}
                                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                                    >
                                      <Archive className="w-4 h-4" />
                                      Archive
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setDeleteConfirmTask(task.id)}
                                    className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 flex items-center gap-2 text-red-600 rounded-b-lg"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {task.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{task.description}</p>
                      )}

                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-600 flex items-center gap-1">
                          <Trophy className="w-3 h-3" />
                          {task.exp_reward} EXP
                        </span>
                      </div>

                      {task.assigned_user && (
                        <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                          <User className="w-4 h-4" />
                          <span>{task.assigned_user.username}</span>
                        </div>
                      )}

                      {task.deadline && (
                        <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(task.deadline).toLocaleDateString()}</span>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {task.status !== 'in_progress' && task.status !== 'completed' && (
                          <button
                            onClick={() => handleStatusChange(task.id, 'in_progress')}
                            className="flex-1 px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                          >
                            Start
                          </button>
                        )}
                        {task.status === 'in_progress' && isAdmin && (
                          <button
                            onClick={() => handleStatusChange(task.id, 'completed')}
                            className="flex-1 px-3 py-1 text-sm bg-green-50 text-green-600 rounded hover:bg-green-100"
                          >
                            Complete
                          </button>
                        )}
                        {task.status === 'in_progress' && (
                          <button
                            onClick={() => handleStatusChange(task.id, 'todo')}
                            className="flex-1 px-3 py-1 text-sm bg-gray-50 text-gray-600 rounded hover:bg-gray-100"
                          >
                            Back to Todo
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {deleteConfirmTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Delete Task</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this task? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirmTask(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteTask(deleteConfirmTask)}
                className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New Task</h2>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter task title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Describe the task..."
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    EXP Reward
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newTask.exp_reward}
                    onChange={(e) => setNewTask({ ...newTask, exp_reward: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assign To
                  </label>
                  <select
                    value={newTask.assigned_to}
                    onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.users.id} value={member.users.id}>
                        {member.users.username}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={newTask.deadline}
                    onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
