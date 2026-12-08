import { User, Task, Project, Event, File } from "@/lib/app-context";

export const sampleUsers: User[] = [
  { id: "1", username: "Arjun", email: "arjun@example.com", status: "online", designation: "Team Lead", isAdmin: true },
  { id: "2", username: "Aviral", email: "aviral@example.com", status: "online", designation: "Developer" },
  { id: "3", username: "Pradhuman", email: "pradhuman@example.com", status: "offline", designation: "Designer" },
  { id: "4", username: "Sara", email: "sara@example.com", status: "online", designation: "Secretary" },
  { id: "5", username: "Max", email: "max@example.com", status: "offline", designation: "Project Manager" },
];

export const sampleTasks: Task[] = [
  { id: "1", title: "Design new dashboard UI", description: "Create mockups for the new analytics dashboard", status: "in_progress", priority: "High", dueDate: "2024-01-15", assignee: "Aviral" },
  { id: "2", title: "Fix login bug", description: "Users unable to login with Google OAuth", status: "review", priority: "High", dueDate: "2024-01-10", assignee: "Arjun" },
  { id: "3", title: "Write documentation", description: "Document the new API endpoints", status: "todo", priority: "Medium", dueDate: "2024-01-20", assignee: "Sara" },
  { id: "4", title: "Refactor auth module", description: "Clean up the authentication logic", status: "done", priority: "Low", assignee: "Pradhuman" },
  { id: "5", title: "Setup CI/CD pipeline", description: "Configure GitHub Actions for deployment", status: "in_progress", priority: "Medium", dueDate: "2024-01-18", assignee: "Max" },
];

export const sampleProjects: Project[] = [
  { id: "1", name: "Website Redesign", description: "Complete overhaul of the company website", status: "active", members: [{ id: "1", username: "Arjun" }, { id: "3", username: "Pradhuman" }] },
  { id: "2", name: "Mobile App", description: "Native mobile app for iOS and Android", status: "active", members: [{ id: "2", username: "Aviral" }, { id: "4", username: "Sara" }] },
  { id: "3", name: "API v2", description: "Next generation REST API", status: "completed", members: [{ id: "1", username: "Arjun" }, { id: "5", username: "Max" }] },
];

export const sampleEvents: Event[] = [
  { id: "1", title: "Team Standup", date: "2024-01-15", time: "09:00" },
  { id: "2", title: "Sprint Planning", date: "2024-01-16", time: "10:00" },
  { id: "3", title: "Client Demo", date: "2024-01-18", time: "14:00" },
  { id: "4", title: "Retrospective", date: "2024-01-19", time: "15:00" },
];

export const sampleFiles: File[] = [
  { id: "1", name: "design-spec.pdf", size: 2048576, uploadedAt: "2024-01-10T10:00:00Z", uploadedBy: "Pradhuman" },
  { id: "2", name: "api-docs.md", size: 51200, uploadedAt: "2024-01-12T14:30:00Z", uploadedBy: "Arjun" },
  { id: "3", name: "mockups.fig", size: 10485760, uploadedAt: "2024-01-13T09:15:00Z", uploadedBy: "Pradhuman" },
  { id: "4", name: "meeting-notes.txt", size: 2048, uploadedAt: "2024-01-14T16:00:00Z", uploadedBy: "Sara" },
];
