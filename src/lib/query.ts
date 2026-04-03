import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const QUERY_KEYS = {
  tasks: (filters?: object) => ["tasks", filters],
  task: (id: string) => ["tasks", id],
  bugs: (filters?: object) => ["bugs", filters],
  bug: (id: string) => ["bugs", id],
  projects: () => ["projects"],
  project: (id: string) => ["projects", id],
  members: () => ["members"],
  features: (filters?: object) => ["features", filters],
  deliveries: (filters?: object) => ["deliveries", filters],
  settings: () => ["settings"],
  aiLogs: () => ["ai_email_logs"],
  portalProject: () => ["portal_project"],
  portalDeliveries: () => ["portal_deliveries"],
  portalBugs: () => ["portal_bugs"],
  portalFeatures: () => ["portal_features"],
};
