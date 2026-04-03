export const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8008/api/v1";

export const ENDPOINTS = {
  // Auth
  LOGIN: "/auth/login/",
  REFRESH: "/auth/refresh/",
  LOGOUT: "/auth/logout/",

  // Workspace
  SETTINGS: "/workspace/settings/",
  TEST_SMTP: "/workspace/settings/test-smtp/",

  // Members
  MEMBERS: "/members/",
  MEMBER: (id: string) => `/members/${id}/`,

  // Projects
  PROJECTS: "/projects/",
  PROJECT: (id: string) => `/projects/${id}/`,
  PROJECT_MEMBERS: (id: string) => `/projects/${id}/members/`,
  PROJECT_MEMBER_REMOVE: (id: string, mid: string) => `/projects/${id}/members/${mid}/`,
  MAGIC_LINK: (id: string) => `/projects/${id}/magic-link/`,
  MAGIC_LINK_REVOKE: (id: string) => `/projects/${id}/magic-link/revoke/`,

  // Tasks
  TASKS: "/tasks/",
  TASK: (id: string) => `/tasks/${id}/`,

  // Bugs
  BUGS: "/bugs/",
  BUG: (id: string) => `/bugs/${id}/`,

  // Features
  FEATURES: "/features/",
  FEATURE: (id: string) => `/features/${id}/`,

  // Deliveries
  DELIVERIES: "/deliveries/",
  DELIVERY: (id: string) => `/deliveries/${id}/`,

  // Attachments
  ATTACHMENTS: "/attachments/",
  ATTACHMENT: (id: string) => `/attachments/${id}/`,
  LINKS: "/attachments/links/",
  LINK: (id: string) => `/attachments/links/${id}/`,

  // AI
  AI_TASK_CREATE: "/ai/task-create/",
  AI_TASK_CONFIRM: (logId: string) => `/ai/task-confirm/${logId}/`,
  AI_EMAIL_DRAFT: "/ai/email-draft/",
  AI_EMAIL_LOGS: "/ai/email-logs/",

  // Portal
  PORTAL_PROJECT: "/portal/project/",
  PORTAL_DELIVERIES: "/portal/deliveries/",
  PORTAL_ACKNOWLEDGE: (id: string) => `/portal/deliveries/${id}/acknowledge/`,
  PORTAL_BUGS: "/portal/bugs/",
  PORTAL_FEATURES: "/portal/features/",
};
