import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import {
  loginRequest,
  connectSocket,
  getToken,
  setToken,
  getApiBase,
  setHqAddress,
  getDeviceId,
  apiFetch,
  toTeamUser,
  toTask,
  toProject,
  toEvent,
  toFile,
  type BackendUser,
  type BackendTask,
  type BackendProject,
  type BackendEvent,
  type BackendFile,
  type BackendMessage,
} from "./api";

interface User {
  id: string;
  username: string;
  email?: string;
  avatar?: string;
  status: "online" | "offline";
  designation?: string;
  isAdmin?: boolean;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  isOwn: boolean;
  channel?: string;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: "todo" | "in_progress" | "review" | "done";
  priority?: "Low" | "Medium" | "High";
  dueDate?: string;
  assignee?: string;
  projectId?: string;
}

interface Project {
  id: string;
  name: string;
  description?: string;
  status: "active" | "completed" | "archived";
  members?: User[];
}

interface Event {
  id: string;
  title: string;
  date: string;
  time?: string;
  location?: string;
}

interface File {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
}

interface WhiteboardStroke {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

interface CallState {
  participants: { id: string; name: string }[];
  muted: boolean;
  videoOff: boolean;
}

interface AdminConfig {
  teamBackdrop: string;
  teamBackdropImage?: string;
  googleDrive?: {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
    folderId: string;
  };
}

interface AppContextType {
  currentUser: User | null;
  users: User[];
  messages: Message[];
  tasks: Task[];
  projects: Project[];
  events: Event[];
  files: File[];
  whiteboardStrokes: { points: { x: number; y: number }[]; color: string; width: number }[];
  callState: CallState;
  adminConfig: AdminConfig;
  theme: "light" | "dark" | "system";
  activeView: string;
  setActiveView: (view: string) => void;
  toggleTheme: () => void;
  login: (username: string, password: string, serverUrl: string) => Promise<void>;
  logout: () => void;
  sendMessage: (content: string, channel?: string) => void;
  createTask: (task: Omit<Task, "id">) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  createProject: (project: Omit<Project, "id">) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  createEvent: (event: Omit<Event, "id">) => void;
  uploadFile: (file: File) => void;
  deleteFile: (id: string) => void;
  addStroke: (stroke: { points: { x: number; y: number }[]; color: string; width: number }) => void;
  clearWhiteboard: () => void;
  toggleMic: () => void;
  toggleVideo: () => void;
  leaveCall: () => void;
  shareScreen: () => void;
  sendEdithMessage: (content: string) => void;
  edithMessages: { id: string; role: "user" | "assistant"; content: string; timestamp: Date }[];
  edithLoading: boolean;
  inviteUser: (email: string) => void;
  removeUser: (id: string) => void;
  updateUserRole: (id: string, role: string) => void;
  updateProfile: (data: { username?: string; avatar?: string }) => void;
  changePassword: (current: string, newPass: string) => void;
  updateAdminConfig: (config: Partial<AdminConfig>) => Promise<void>;
  testGoogleDrive: () => Promise<void>;
  testIntegration: (id: string) => Promise<void>;
  fetchUsers: () => Promise<void>;
  fetchTasks: () => Promise<void>;
  fetchProjects: () => Promise<void>;
  fetchEvents: () => Promise<void>;
  fetchFiles: () => Promise<void>;
  fetchMessages: (channel?: string) => Promise<void>;
  fetchWhiteboard: () => Promise<void>;
  fetchSettings: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const BACKDROP_OPTIONS = [
  { id: "none", name: "None", css: "transparent" },
  { id: "grid", name: "Grid", css: "linear-gradient(to right, #1e1e2e 1px, transparent 1px), linear-gradient(to bottom, #1e1e2e 1px, transparent 1px)" },
  { id: "dots", name: "Dots", css: "radial-gradient(#1e1e2e 1px, transparent 1px)" },
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [whiteboardStrokes, setWhiteboardStrokes] = useState<{ points: { x: number; y: number }[]; color: string; width: number }[]>([]);
  const [callState, setCallState] = useState<CallState>({ participants: [], muted: false, videoOff: false });
  const [adminConfig, setAdminConfig] = useState<AdminConfig>({ teamBackdrop: "none" });
  const [theme, setTheme] = useState<"light" | "dark" | "system">("dark");
  const [activeView, setActiveView] = useState("office");
  const [edithMessages, setEdithMessages] = useState<{ id: string; role: "user" | "assistant"; content: string; timestamp: Date }[]>([]);
  const [edithLoading, setEdithLoading] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const login = useCallback(async (username: string, password: string, serverUrl: string) => {
    try {
      const result = await loginRequest(username, password, serverUrl);
      const user: User = {
        id: String(result.user.id),
        username: result.user.username,
        email: result.user.username,
        avatar: result.user.avatar,
        status: result.user.status as "online" | "offline",
        designation: result.user.designation,
        isAdmin: result.user.role === "admin",
      };
      setCurrentUser(user);
      setUsers([user]);

      // Connect Socket.IO after login
      const socketInstance = connectSocket();
      socketInstance.on("connect", () => {
        console.log("Socket.IO connected");
      });
      socketInstance.on("user_status_change", (data: any) => {
        setUsers(prev => prev.map(u => u.id === String(data.id) ? { ...u, status: data.status } : u));
      });
      socketInstance.on("new_message", (msg: BackendMessage) => {
        setMessages(prev => [...prev, {
          id: String(msg.id),
          senderId: String(msg.sender_id),
          senderName: msg.username || "Unknown",
          content: msg.content,
          timestamp: new Date(msg.timestamp || Date.now()),
          isOwn: String(msg.sender_id) === currentUser?.id,
          channel: msg.channel,
        }]);
      });
      setSocket(socketInstance);

      // Fetch initial data
      await fetchUsers();
      await fetchTasks();
      await fetchProjects();
      await fetchEvents();
      await fetchFiles();
      await fetchMessages();
      await fetchWhiteboard();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Login failed");
    }
  }, [currentUser]);

  const logout = useCallback(() => {
    setCurrentUser(null);
    setUsers([]);
    setMessages([]);
    setTasks([]);
    setProjects([]);
    setEvents([]);
    setFiles([]);
    setWhiteboardStrokes([]);
    setCallState({ participants: [], muted: false, videoOff: false });
    setToken(null);
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
  }, [socket]);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await apiFetch<{ users: BackendUser[] }>("/api/users");
      setUsers(data.users.map(toTeamUser));
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    try {
      const data = await apiFetch<BackendTask[]>("/api/tasks");
      setTasks(data.map(toTask));
    } catch (err) {
      console.error("Failed to fetch tasks:", err);
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    try {
      const data = await apiFetch<{ projects: BackendProject[] }>("/api/projects");
      setProjects(data.projects.map(toProject));
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    }
  }, []);

  const fetchEvents = useCallback(async () => {
    try {
      const data = await apiFetch<{ events: BackendEvent[] }>("/api/events");
      setEvents(data.events.map(toEvent));
    } catch (err) {
      console.error("Failed to fetch events:", err);
    }
  }, []);

  const fetchFiles = useCallback(async () => {
    try {
      const data = await apiFetch<{ files: BackendFile[] }>("/api/files");
      setFiles(data.files.map(toFile));
    } catch (err) {
      console.error("Failed to fetch files:", err);
    }
  }, []);

  const fetchMessages = useCallback(async (channel?: string) => {
    try {
      const path = channel ? `/api/messages?channel=${encodeURIComponent(channel)}` : "/api/messages";
      const data = await apiFetch<{ messages: BackendMessage[] }>(path);
      setMessages(data.messages.map(msg => ({
        id: String(msg.id),
        senderId: String(msg.sender_id),
        senderName: msg.username || "Unknown",
        content: msg.content,
        timestamp: new Date(msg.timestamp || Date.now()),
        isOwn: String(msg.sender_id) === currentUser?.id,
        channel: msg.channel,
      })));
    } catch (err) {
      console.error("Failed to fetch messages:", err);
    }
  }, [currentUser]);

  const fetchWhiteboard = useCallback(async () => {
    try {
      const data = await apiFetch<{ strokes: any[] }>("/api/whiteboard");
      setWhiteboardStrokes(data.strokes.map((s: any) => ({
        points: s.data?.points || [],
        color: s.data?.color || "#6366f1",
        width: s.data?.width || 2,
      })));
    } catch (err) {
      console.error("Failed to fetch whiteboard:", err);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const data = await apiFetch<{ settings: Record<string, string> }>("/api/settings");
      if (data.settings.teamBackdrop) {
        setAdminConfig(prev => ({ ...prev, teamBackdrop: data.settings.teamBackdrop }));
      }
      if (data.settings.teamBackdropImage) {
        setAdminConfig(prev => ({ ...prev, teamBackdropImage: data.settings.teamBackdropImage }));
      }
    } catch (err) {
      console.error("Failed to fetch settings:", err);
    }
  }, []);

  const sendMessage = useCallback((content: string, channel?: string) => {
    if (!socket) return;
    socket.emit("send_message", { content, type: "text", channel: channel || "general" });
    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: currentUser?.id || "1",
      senderName: currentUser?.username || "You",
      content,
      timestamp: new Date(),
      isOwn: true,
      channel,
    };
    setMessages((prev) => [...prev, newMessage]);
  }, [currentUser, socket]);

  const createTask = useCallback(async (task: Omit<Task, "id">) => {
    try {
      const backendTask: BackendTask = {
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        due_date: task.dueDate,
        assignee_id: task.assignee ? Number(task.assignee) : undefined,
        project_id: task.projectId ? Number(task.projectId) : undefined,
      };
      const data = await apiFetch<BackendTask>("/api/tasks", {
        method: "POST",
        body: JSON.stringify(backendTask),
      });
      setTasks((prev) => [...prev, toTask(data)]);
    } catch (err) {
      console.error("Failed to create task:", err);
      throw err;
    }
  }, []);

  const updateTask = useCallback(async (id: string, updates: Partial<Task>) => {
    try {
      const backendUpdates: Record<string, unknown> = {};
      if (updates.title !== undefined) backendUpdates.title = updates.title;
      if (updates.description !== undefined) backendUpdates.description = updates.description;
      if (updates.status !== undefined) backendUpdates.status = updates.status;
      if (updates.priority !== undefined) backendUpdates.priority = updates.priority;
      if (updates.dueDate !== undefined) backendUpdates.due_date = updates.dueDate;
      if (updates.assignee !== undefined) backendUpdates.assignee_id = updates.assignee ? Number(updates.assignee) : null;
      if (updates.projectId !== undefined) backendUpdates.project_id = updates.projectId ? Number(updates.projectId) : null;

      await apiFetch(`/api/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(backendUpdates),
      });
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    } catch (err) {
      console.error("Failed to update task:", err);
      throw err;
    }
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    try {
      await apiFetch(`/api/tasks/${id}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      console.error("Failed to delete task:", err);
      throw err;
    }
  }, []);

  const createProject = useCallback(async (project: Omit<Project, "id">) => {
    try {
      const backendProject: BackendProject = {
        name: project.name,
        description: project.description,
        status: project.status,
      };
      const data = await apiFetch<BackendProject>("/api/projects", {
        method: "POST",
        body: JSON.stringify(backendProject),
      });
      setProjects((prev) => [...prev, toProject(data)]);
    } catch (err) {
      console.error("Failed to create project:", err);
      throw err;
    }
  }, []);

  const updateProject = useCallback(async (id: string, updates: Partial<Project>) => {
    try {
      const backendUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) backendUpdates.name = updates.name;
      if (updates.description !== undefined) backendUpdates.description = updates.description;
      if (updates.status !== undefined) backendUpdates.status = updates.status;

      await apiFetch(`/api/projects/${id}`, {
        method: "PATCH",
        body: JSON.stringify(backendUpdates),
      });
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    } catch (err) {
      console.error("Failed to update project:", err);
      throw err;
    }
  }, []);

  const deleteProject = useCallback(async (id: string) => {
    try {
      await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error("Failed to delete project:", err);
      throw err;
    }
  }, []);

  const createEvent = useCallback(async (event: Omit<Event, "id">) => {
    try {
      const backendEvent: BackendEvent = {
        title: event.title,
        date: event.date,
        time: event.time,
      };
      const data = await apiFetch<BackendEvent>("/api/events", {
        method: "POST",
        body: JSON.stringify(backendEvent),
      });
      setEvents((prev) => [...prev, toEvent(data)]);
    } catch (err) {
      console.error("Failed to create event:", err);
      throw err;
    }
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    try {
      const formData = new FormData();
      formData.append("file", new Blob([file.name]), file.name);
      const data = await apiFetch<{ fileId: number; driveId: string; link: string }>("/api/upload", {
        method: "POST",
        body: formData,
      });
      const newFile: File = {
        id: String(data.fileId),
        name: file.name,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        uploadedBy: currentUser?.username || "Unknown",
      };
      setFiles((prev) => [...prev, newFile]);
    } catch (err) {
      console.error("Failed to upload file:", err);
      throw err;
    }
  }, [currentUser]);

  const deleteFile = useCallback(async (id: string) => {
    try {
      await apiFetch(`/api/files/${id}`, { method: "DELETE" });
      setFiles((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      console.error("Failed to delete file:", err);
      throw err;
    }
  }, []);

  const addStroke = useCallback((stroke: { points: { x: number; y: number }[]; color: string; width: number }) => {
    if (!socket) return;
    socket.emit("wb_stroke", stroke);
    setWhiteboardStrokes((prev) => [...prev, stroke]);
  }, [socket]);

  const clearWhiteboard = useCallback(() => {
    if (!socket) return;
    socket.emit("wb_clear");
    setWhiteboardStrokes([]);
  }, [socket]);

  const toggleMic = useCallback(() => {
    setCallState((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const toggleVideo = useCallback(() => {
    setCallState((prev) => ({ ...prev, videoOff: !prev.videoOff }));
  }, []);

  const leaveCall = useCallback(() => {
    setCallState({ participants: [], muted: false, videoOff: false });
  }, []);

  const shareScreen = useCallback(() => {
    // Screen sharing is handled via WebRTC through Socket.IO
    console.log("Screen share requested");
  }, []);

  const sendEdithMessage = useCallback(async (content: string) => {
    setEdithLoading(true);
    const userMsg = { id: Date.now().toString(), role: "user" as const, content, timestamp: new Date() };
    setEdithMessages((prev) => [...prev, userMsg]);
    try {
      // Call the AI provider through the backend
      const response = await apiFetch<{ content: string }>("/api/agents/sara/chat", {
        method: "POST",
        body: JSON.stringify({ message: content }),
      });
      const aiMsg = { id: Date.now().toString(), role: "assistant" as const, content: response.content || "I received your message.", timestamp: new Date() };
      setEdithMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const aiMsg = { id: Date.now().toString(), role: "assistant" as const, content: "Sorry, I'm having trouble connecting to the AI service. Please check your configuration.", timestamp: new Date() };
      setEdithMessages((prev) => [...prev, aiMsg]);
    } finally {
      setEdithLoading(false);
    }
  }, []);

  const inviteUser = useCallback(async (email: string) => {
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ username: email, password: email }),
      });
    } catch (err) {
      console.error("Failed to invite user:", err);
      throw err;
    }
  }, []);

  const removeUser = useCallback(async (id: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
  }, []);

  const updateUserRole = useCallback(async (id: string, role: string) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, isAdmin: role === "admin" } : u)));
  }, []);

  const updateProfile = useCallback(async (data: { username?: string; avatar?: string }) => {
    try {
      const updates: Record<string, unknown> = {};
      if (data.username !== undefined) updates.username = data.username;
      if (data.avatar !== undefined) updates.avatar = data.avatar;
      await apiFetch("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      setCurrentUser((prev) => (prev ? { ...prev, ...data } : null));
    } catch (err) {
      console.error("Failed to update profile:", err);
      throw err;
    }
  }, []);

  const changePassword = useCallback(async (current: string, newPass: string) => {
    try {
      await apiFetch("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({ current_password: current, new_password: newPass }),
      });
    } catch (err) {
      console.error("Failed to change password:", err);
      throw err;
    }
  }, []);

  const updateAdminConfig = useCallback(async (config: Partial<AdminConfig>) => {
    try {
      const updates: Record<string, string> = {};
      if (config.teamBackdrop !== undefined) updates.teamBackdrop = config.teamBackdrop;
      if (config.teamBackdropImage !== undefined) updates.teamBackdropImage = config.teamBackdropImage;
      for (const [key, value] of Object.entries(updates)) {
        await apiFetch("/api/settings", {
          method: "POST",
          body: JSON.stringify({ key, value }),
        });
      }
      setAdminConfig((prev) => ({ ...prev, ...config }));
    } catch (err) {
      console.error("Failed to update admin config:", err);
      throw err;
    }
  }, []);

  const testGoogleDrive = useCallback(async () => {
    try {
      await apiFetch("/api/admin/google-drive/test", { method: "POST" });
    } catch (err) {
      console.error("Google Drive test failed:", err);
      throw err;
    }
  }, []);

  const testIntegration = useCallback(async (id: string) => {
    try {
      await apiFetch(`/api/integrations/${id}/test`, { method: "POST" });
    } catch (err) {
      console.error(`Integration test ${id} failed:`, err);
      throw err;
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        messages,
        tasks,
        projects,
        events,
        files,
        whiteboardStrokes,
        callState,
        adminConfig,
        theme,
        activeView,
        setActiveView,
        toggleTheme,
        login,
        logout,
        sendMessage,
        createTask,
        updateTask,
        deleteTask,
        createProject,
        updateProject,
        deleteProject,
        createEvent,
        uploadFile,
        deleteFile,
        addStroke,
        clearWhiteboard,
        toggleMic,
        toggleVideo,
        leaveCall,
        shareScreen,
        sendEdithMessage,
        edithMessages,
        edithLoading,
        inviteUser,
        removeUser,
        updateUserRole,
        updateProfile,
        changePassword,
        updateAdminConfig,
        testGoogleDrive,
        testIntegration,
        fetchUsers,
        fetchTasks,
        fetchProjects,
        fetchEvents,
        fetchFiles,
        fetchMessages,
        fetchWhiteboard,
        fetchSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider");
  return context;
}

export { BACKDROP_OPTIONS };
