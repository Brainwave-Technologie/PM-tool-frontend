// ── Auth ──────────────────────────────────────────────────
export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

// ── User / Member ─────────────────────────────────────────
export type Role = "admin" | "pm" | "developer";

export interface User {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

// ── Workspace ─────────────────────────────────────────────
export interface Workspace {
  id: string;
  name: string;
  logo_url: string | null;
  timezone: string;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_sender: string;
  spur_sender: string;
  llm_provider: "openai" | "anthropic";
  llm_model: string;
  llm_enabled: boolean;
  openai_configured: boolean;
  anthropic_configured: boolean;
  whatsapp_enabled: boolean;
  created_at: string;
}

// ── Project ───────────────────────────────────────────────
export interface Project {
  id: string;
  name: string;
  client_name: string;
  client_email: string | null;
  client_mobile: string | null;
  start_date: string;
  end_date: string | null;
  whatsapp_enabled: boolean;
  created_at: string;
  members: User[];
  magic_link: {
    token: string;
    is_active: boolean;
    created_at: string;
    revoked_at: string | null;
  } | null;
}

// ── Task ──────────────────────────────────────────────────
export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "critical";

export interface Task {
  id: string;
  project: string | null;
  assignee: string | null;
  assignee_detail: User | null;
  created_by: string | null;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  tag: string | null;
  due_date: string | null;
  ai_created: boolean;
  created_at: string;
  updated_at: string;
}

// ── Bug ───────────────────────────────────────────────────
export type BugSeverity = "critical" | "major" | "minor";
export type BugStatus = "open" | "in_progress" | "resolved" | "closed";

export interface Bug {
  id: string;
  project: string | null;
  assignee: string | null;
  assignee_detail: User | null;
  reporter: string | null;
  reporter_detail: User | null;
  title: string;
  description: string;
  severity: BugSeverity;
  status: BugStatus;
  is_uat: boolean;
  client_name: string | null;
  created_at: string;
  updated_at: string;
}

// ── Feature Request ───────────────────────────────────────
export type FeatureStatus = "requested" | "planned" | "in_sprint" | "shipped";

export interface FeatureRequest {
  id: string;
  project: string;
  created_by: string | null;
  title: string;
  description: string;
  requested_by: string;
  is_client_request: boolean;
  priority: "low" | "medium" | "high";
  status: FeatureStatus;
  created_at: string;
  updated_at: string;
}

// ── Delivery ──────────────────────────────────────────────
export interface Delivery {
  id: string;
  project: string;
  logged_by: string | null;
  logged_by_detail: User | null;
  version: string;
  delivery_date: string;
  changelog: string;
  client_acknowledged: boolean;
  acknowledged_at: string | null;
  created_at: string;
}

// ── Attachment / Link ─────────────────────────────────────
export interface Attachment {
  id: string;
  entity_type: "task" | "bug";
  entity_id: string;
  file_url: string;
  file_name: string;
  file_type: string;
  file_size_kb: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface Link {
  id: string;
  entity_type: "task" | "bug";
  entity_id: string;
  label: string | null;
  url: string;
  added_by: string | null;
  created_at: string;
}

// ── AI ────────────────────────────────────────────────────
export interface AITaskDraft {
  log_id: string;
  draft: {
    title: string;
    priority: TaskPriority;
    due_date: string | null;
    assignee_id: string | null;
    assignee_name_matched: string | null;
    project_id: string | null;
    project_name_matched: string | null;
    ambiguous: Array<{
      field: string;
      query: string;
      matches: Array<{ id: string; name: string }>;
    }>;
  };
  ambiguous: Array<{
    field: string;
    query: string;
    matches: Array<{ id: string; name: string }>;
  }>;
}

export interface AIEmailLog {
  id: string;
  project: string;
  range_start: string;
  range_end: string;
  draft_content: string;
  created_at: string;
}

// ── Pagination ────────────────────────────────────────────
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
