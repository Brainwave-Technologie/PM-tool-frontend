/**
 * WhatsApp notification utility.
 * Routes through the Django backend proxy → Baileys wa-server.
 * All calls are fire-and-forget — never throws.
 */
import api from "@/lib/api";
import type { User, Project, Task, Bug } from "@/types";

const WA_ENDPOINT = "/notify/whatsapp/send/";
const PORTAL_URL = "https://pm.safentro.com";

function cleanMobile(mobile: string): string {
  let number = mobile.replace(/[\s\-+]/g, "");
  if (number.length === 10) number = "91" + number;
  return number;
}

async function sendWA(mobile: string | null | undefined, message: string): Promise<void> {
  if (!mobile) return;
  try {
    await api.post(WA_ENDPOINT, { number: cleanMobile(mobile), message });
    console.log(`✅ WA sent to ${mobile}`);
  } catch (err: any) {
    console.warn(`⚠️ WA failed to ${mobile}:`, err?.response?.data || err.message);
  }
}

// ── Footer with dynamic email ──────────────────────────────────────────────

function footer(email?: string): string {
  return (
    `🔗 Portal: ${PORTAL_URL}\n` +
    (email ? `📧 Email: ${email}\n` : "") +
    `🛡️ Xenocipher | Shield · Signal · Survive`
  );
}

// ── Change detector ────────────────────────────────────────────────────────

function detectTaskChanges(prev: Partial<Task>, next: Task): string {
  const changes: string[] = [];

  if (prev.status && prev.status !== next.status)
    changes.push(`  • Status: ${prev.status} → *${next.status}*`);

  if (prev.priority && prev.priority !== next.priority)
    changes.push(`  • Priority: ${prev.priority} → *${next.priority}*`);

  if (prev.assignee !== undefined && prev.assignee !== next.assignee)
    changes.push(`  • Assignee changed`);

  if (prev.due_date !== undefined && prev.due_date !== next.due_date)
    changes.push(`  • Due date: ${prev.due_date || "none"} → *${next.due_date || "none"}*`);

  if (prev.title && prev.title !== next.title)
    changes.push(`  • Title: "${prev.title}" → *"${next.title}"*`);

  return changes.length > 0
    ? `\n📝 *What changed:*\n${changes.join("\n")}`
    : "";
}

function detectBugChanges(prev: Partial<Bug>, next: Bug): string {
  const changes: string[] = [];

  if (prev.status && prev.status !== next.status)
    changes.push(`  • Status: ${prev.status} → *${next.status}*`);

  if (prev.severity && prev.severity !== next.severity)
    changes.push(`  • Severity: ${prev.severity} → *${next.severity}*`);

  if (prev.assignee !== undefined && prev.assignee !== next.assignee)
    changes.push(`  • Assignee changed`);

  return changes.length > 0
    ? `\n📝 *What changed:*\n${changes.join("\n")}`
    : "";
}

// ── Formatters ─────────────────────────────────────────────────────────────

function formatTaskDetails(
  task: { title: string; status: string; priority: string; due_date?: string | null; tag?: string | null; ai_created?: boolean },
  projectName?: string,
  assigneeName?: string
): string {
  return (
    `📌 Title: ${task.title}\n` +
    `📊 Status: ${task.status.replace("_", " ")}\n` +
    `🔥 Priority: ${task.priority}\n` +
    `📅 Due: ${task.due_date || "Not set"}\n` +
    `🏗️ Project: ${projectName || "N/A"}\n` +
    `👤 Assignee: ${assigneeName || "N/A"}` +
    (task.tag ? `\n🏷️ Tag: ${task.tag}` : "") +
    (task.ai_created ? `\n✨ AI created` : "")
  );
}

function formatBugDetails(
  bug: { title: string; description?: string; severity: string; status: string },
  projectName?: string,
  assigneeName?: string
): string {
  return (
    `📌 Title: ${bug.title}\n` +
    `🚨 Severity: ${bug.severity}\n` +
    `📊 Status: ${bug.status.replace("_", " ")}\n` +
    `🏗️ Project: ${projectName || "N/A"}\n` +
    `👤 Assignee: ${assigneeName || "N/A"}` +
    (bug.description ? `\n📝 Description: ${bug.description.slice(0, 100)}${bug.description.length > 100 ? "..." : ""}` : "")
  );
}

// ── Notify functions ───────────────────────────────────────────────────────

export function notifyTaskAssigned(
  assignee: User | null | undefined,
  task: Task,
  projectName?: string
) {
  if (!assignee?.mobile) return;

  const details = formatTaskDetails(task, projectName, assignee.full_name);
  const msg =
    `━━━━━━━━━━━━━━━━━━━\n` +
    `📋 *New Task Assigned to You*\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `${details}\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    footer(assignee.email);

  sendWA(assignee.mobile, msg);
}

export function notifyTaskUpdated(
  assignee: User | null | undefined,
  task: Task,
  projectName?: string,
  prevTask?: Partial<Task>
) {
  if (!assignee?.mobile) return;

  const changes = prevTask ? detectTaskChanges(prevTask, task) : "";
  const details = formatTaskDetails(task, projectName, assignee.full_name);

  const msg =
    `━━━━━━━━━━━━━━━━━━━\n` +
    `🔄 *Task Updated*\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `${details}` +
    `${changes}\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    footer(assignee.email);

  sendWA(assignee.mobile, msg);
}

export function notifyBugAssigned(
  assignee: User | null | undefined,
  bug: Bug,
  projectName?: string,
  prevBug?: Partial<Bug>
) {
  if (!assignee?.mobile) return;

  const isUpdate = !!prevBug;
  const changes = prevBug ? detectBugChanges(prevBug, bug) : "";
  const details = formatBugDetails(bug, projectName, assignee.full_name);

  const msg =
    `━━━━━━━━━━━━━━━━━━━\n` +
    `🐛 *Bug ${isUpdate ? "Updated" : "Assigned to You"}*\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `${details}` +
    `${changes}\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    footer(assignee.email);

  sendWA(assignee.mobile, msg);
}

export function notifyUATBugSubmitted(
  pm: User,
  bug: Bug,
  projectName?: string
) {
  if (!pm.mobile) return;

  const msg =
    `━━━━━━━━━━━━━━━━━━━\n` +
    `🚨 *New UAT Bug from Client*\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `📌 Title: ${bug.title}\n` +
    `🚨 Severity: ${bug.severity}\n` +
    `👤 Client: ${bug.client_name || "Unknown"}\n` +
    `🏗️ Project: ${projectName || "N/A"}\n` +
    (bug.description ? `📝 Description: ${bug.description.slice(0, 120)}${bug.description.length > 120 ? "..." : ""}\n` : "") +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `⚡ Please assign this to a developer\n` +
    footer(pm.email);

  sendWA(pm.mobile, msg);
}

export function notifyDeliveryLogged(
  project: Project,
  delivery: { version: string; delivery_date: string; changelog?: string }
) {
  if (!project.client_mobile || !project.whatsapp_enabled) return;

  const token = project.magic_link?.token;
  const portalUrl = token ? `${PORTAL_URL}/portal/${token}` : PORTAL_URL;
  const changelog = delivery.changelog
    ? `\n📋 *Changelog:*\n${delivery.changelog.slice(0, 200)}${delivery.changelog.length > 200 ? "..." : ""}\n`
    : "";

  const msg =
    `━━━━━━━━━━━━━━━━━━━\n` +
    `📦 *New Delivery Ready*\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `🏗️ Project: ${project.name}\n` +
    `🔖 Version: ${delivery.version}\n` +
    `📅 Date: ${delivery.delivery_date}\n` +
    `${changelog}` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `✅ Review & acknowledge:\n${portalUrl}\n` +
    (project.client_email ? `📧 Email: ${project.client_email}\n` : "") +
    `🛡️ Xenocipher | Shield · Signal · Survive`;

  sendWA(project.client_mobile, msg);
}

export function notifyMemberWelcome(member: { mobile: string; full_name: string; role: string; email: string }) {
  if (!member.mobile) return;

  const msg =
    `━━━━━━━━━━━━━━━━━━━\n` +
    `👋 *Welcome to Xenocipher Portal!*\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `Hi *${member.full_name}*,\n` +
    `Your account has been created.\n\n` +
    `👤 Role: ${member.role}\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    footer(member.email);

  sendWA(member.mobile, msg);
}

export function notifyPMsFeatureSubmitted(
  pms: User[],
  feature: { title: string; priority: string; description?: string; requested_by?: string; is_client_request?: boolean },
  projectName?: string
) {
  pms.forEach((pm) => {
    if (!pm.mobile) return;

    const msg =
      `━━━━━━━━━━━━━━━━━━━\n` +
      `💡 *New Feature Request*\n` +
      `━━━━━━━━━━━━━━━━━━━\n` +
      `📌 Title: ${feature.title}\n` +
      `🔥 Priority: ${feature.priority}\n` +
      `👤 Requested by: ${feature.requested_by || "Team"}\n` +
      `🏗️ Project: ${projectName || "N/A"}\n` +
      `🏷️ Source: ${feature.is_client_request ? "Client" : "Internal"}\n` +
      (feature.description ? `📝 Details: ${feature.description.slice(0, 120)}${feature.description.length > 120 ? "..." : ""}\n` : "") +
      `━━━━━━━━━━━━━━━━━━━\n` +
      footer(pm.email);

    sendWA(pm.mobile, msg);
  });
}