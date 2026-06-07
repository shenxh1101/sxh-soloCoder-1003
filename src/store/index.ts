import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Task, Product, CheckResult, CheckRule, ExportConfig, ShareLink, TaskStats, ResultStatus } from '@/types';
import { generateId, encodeShareData, createShareTaskData } from '@/lib/utils';
import { DEFAULT_RULES, getRulesByPlatform } from '@/data/defaultRules';
import { generateMockTasks } from '@/utils/mock';
import { checkAllProducts } from '@/utils/checker';

interface AppState {
  tasks: Task[];
  currentTaskId: string | null;
  selectedProducts: string[];
  filterSeverity: string[];
  filterStatus: string[];
  searchQuery: string;
  isChecking: boolean;
  checkProgress: { processed: number; total: number };
  shareLinks: ShareLink[];

  getTask: (id: string) => Task | undefined;
  getCurrentTask: () => Task | undefined;
  getTaskStats: (taskId: string) => TaskStats;
  getProductResults: (taskId: string, productId: string) => CheckResult[];

  createTask: (name: string, platform: Task['platform'], category: string) => Task;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  setCurrentTask: (id: string | null) => void;

  addProducts: (taskId: string, products: Product[]) => void;
  removeProduct: (taskId: string, productId: string) => void;
  clearProducts: (taskId: string) => void;

  updateRules: (taskId: string, rules: CheckRule[]) => void;
  toggleRule: (taskId: string, ruleId: string) => void;
  updateRuleThreshold: (taskId: string, ruleId: string, threshold: any) => void;
  resetRulesToDefault: (taskId: string) => void;

  runCheck: (taskId: string) => Promise<void>;
  updateResultStatus: (taskId: string, resultId: string, status: ResultStatus) => void;
  batchUpdateStatus: (taskId: string, resultIds: string[], status: ResultStatus) => void;

  toggleProductSelection: (productId: string) => void;
  clearSelection: () => void;
  selectAll: (productIds: string[]) => void;

  setFilterSeverity: (severities: string[]) => void;
  setFilterStatus: (statuses: string[]) => void;
  setSearchQuery: (query: string) => void;

  generateShareLink: (taskId: string, assignee?: string, note?: string) => ShareLink;
  exportReport: (taskId: string, config: ExportConfig, format: 'excel' | 'pdf' | 'csv') => Promise<void>;

  initializeMockData: () => void;
  clearAllData: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      tasks: [],
      currentTaskId: null,
      selectedProducts: [],
      filterSeverity: [],
      filterStatus: [],
      searchQuery: '',
      isChecking: false,
      checkProgress: { processed: 0, total: 0 },
      shareLinks: [],

      getTask: (id) => get().tasks.find(t => t.id === id),
      
      getCurrentTask: () => {
        const { currentTaskId, tasks } = get();
        return tasks.find(t => t.id === currentTaskId);
      },

      getTaskStats: (taskId) => {
        const task = get().tasks.find(t => t.id === taskId);
        if (!task) {
          return { total: 0, critical: 0, warning: 0, info: 0, pass: 0, resolved: 0, pending: 0 };
        }

        const results = task.results;
        const issues = results.filter(r => r.severity !== 'pass');
        
        return {
          total: issues.length,
          critical: results.filter(r => r.severity === 'critical').length,
          warning: results.filter(r => r.severity === 'warning').length,
          info: results.filter(r => r.severity === 'info').length,
          pass: results.filter(r => r.severity === 'pass').length,
          resolved: issues.filter(r => r.status === 'resolved').length,
          pending: issues.filter(r => r.status === 'pending' || r.status === 'confirmed').length,
        };
      },

      getProductResults: (taskId, productId) => {
        const task = get().tasks.find(t => t.id === taskId);
        return task?.results.filter(r => r.productId === productId) || [];
      },

      createTask: (name, platform, category) => {
        const now = new Date().toISOString();
        const newTask: Task = {
          id: generateId(),
          name,
          createdAt: now,
          updatedAt: now,
          status: 'draft',
          platform,
          category,
          products: [],
          rules: getRulesByPlatform(platform),
          results: [],
          progress: 0,
        };

        set(state => ({
          tasks: [...state.tasks, newTask],
          currentTaskId: newTask.id,
        }));

        return newTask;
      },

      updateTask: (id, updates) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === id
              ? { ...t, ...updates, updatedAt: new Date().toISOString() }
              : t
          ),
        }));
      },

      deleteTask: (id) => {
        set(state => ({
          tasks: state.tasks.filter(t => t.id !== id),
          currentTaskId: state.currentTaskId === id ? null : state.currentTaskId,
        }));
      },

      setCurrentTask: (id) => {
        set({ currentTaskId: id });
      },

      addProducts: (taskId, products) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? { ...t, products: [...t.products, ...products], updatedAt: new Date().toISOString() }
              : t
          ),
        }));
      },

      removeProduct: (taskId, productId) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? { ...t, products: t.products.filter(p => p.id !== productId) }
              : t
          ),
        }));
      },

      clearProducts: (taskId) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? { ...t, products: [], results: [] }
              : t
          ),
        }));
      },

      updateRules: (taskId, rules) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? { ...t, rules, updatedAt: new Date().toISOString() }
              : t
          ),
        }));
      },

      toggleRule: (taskId, ruleId) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  rules: t.rules.map(r =>
                    r.id === ruleId ? { ...r, enabled: !r.enabled } : r
                  ),
                }
              : t
          ),
        }));
      },

      updateRuleThreshold: (taskId, ruleId, threshold) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  rules: t.rules.map(r =>
                    r.id === ruleId ? { ...r, threshold: { ...r.threshold, ...threshold } } : r
                  ),
                }
              : t
          ),
        }));
      },

      resetRulesToDefault: (taskId) => {
        const task = get().tasks.find(t => t.id === taskId);
        if (!task) return;
        
        const defaultRules = getRulesByPlatform(task.platform);
        get().updateRules(taskId, defaultRules);
      },

      runCheck: async (taskId) => {
        const task = get().tasks.find(t => t.id === taskId);
        if (!task || task.products.length === 0) return;

        set({ isChecking: true, checkProgress: { processed: 0, total: task.products.length } });
        
        get().updateTask(taskId, { status: 'checking' });

        const results = await checkAllProducts(
          task.products,
          task.rules,
          (processed, total) => {
            set({ checkProgress: { processed, total } });
          }
        );

        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  results,
                  status: 'completed',
                  progress: 100,
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
          isChecking: false,
        }));
      },

      updateResultStatus: (taskId, resultId, status) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  results: t.results.map(r =>
                    r.id === resultId ? { ...r, status } : r
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
        }));
      },

      batchUpdateStatus: (taskId, resultIds, status) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  results: t.results.map(r =>
                    resultIds.includes(r.id) ? { ...r, status } : r
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
        }));
      },

      toggleProductSelection: (productId) => {
        set(state => ({
          selectedProducts: state.selectedProducts.includes(productId)
            ? state.selectedProducts.filter(id => id !== productId)
            : [...state.selectedProducts, productId],
        }));
      },

      clearSelection: () => {
        set({ selectedProducts: [] });
      },

      selectAll: (productIds) => {
        set({ selectedProducts: productIds });
      },

      setFilterSeverity: (severities) => {
        set({ filterSeverity: severities });
      },

      setFilterStatus: (statuses) => {
        set({ filterStatus: statuses });
      },

      setSearchQuery: (query) => {
        set({ searchQuery: query });
      },

      generateShareLink: (taskId, assignee, note) => {
        const task = get().tasks.find(t => t.id === taskId);
        const shareData = task ? createShareTaskData(task) : null;
        const encodedData = shareData ? encodeShareData({
          task: shareData,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          assignee,
          note,
        }) : '';
        
        const baseUrl = `${window.location.origin}/share/${taskId}`;
        const url = encodedData ? `${baseUrl}?d=${encodedData}` : baseUrl;

        const link: ShareLink = {
          id: generateId(),
          taskId,
          url,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          assignee,
          note,
          encodedData,
        };

        set(state => ({
          shareLinks: [...state.shareLinks, link],
        }));

        return link;
      },

      exportReport: async (taskId, config, format) => {
        const task = get().tasks.find(t => t.id === taskId);
        if (!task) return;

        if (format === 'excel') {
          const { exportToExcel } = await import('@/utils/excel');
          exportToExcel(task, config);
        } else if (format === 'pdf') {
          const { exportToPDF } = await import('@/utils/pdf');
          await exportToPDF(task, config);
        } else if (format === 'csv') {
          const { exportToCSV } = await import('@/utils/excel');
          exportToCSV(task, config);
        }
      },

      initializeMockData: () => {
        const mockTasks = generateMockTasks(5);
        set({ tasks: mockTasks });
      },

      clearAllData: () => {
        set({
          tasks: [],
          currentTaskId: null,
          selectedProducts: [],
          filterSeverity: [],
          filterStatus: [],
          searchQuery: '',
          shareLinks: [],
        });
      },
    }),
    {
      name: 'product-checker-storage',
      partialize: (state) => ({
        tasks: state.tasks,
        shareLinks: state.shareLinks,
      }),
    }
  )
);
