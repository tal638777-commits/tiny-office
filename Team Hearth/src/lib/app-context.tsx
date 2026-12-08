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
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Login failed");
    }
  }, []);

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

  const sendMessage = useCallback((content: string, channel?: string) => {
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
  }, [currentUser]);

  const createTask = useCallback((task: Omit<Task, "id">) => {
    const newTask: Task = { ...task, id: Date.now().toString() };
    setTasks((prev) => [...prev, newTask]);
  }, []);

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const createProject = useCallback((project: Omit<Project, "id">) => {
    const newProject: Project = { ...project, id: Date.now().toString() };
    setProjects((prev) => [...prev, newProject]);
  }, []);

  const updateProject = useCallback((id: string, updates: Partial<Project>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const createEvent = useCallback((event: Omit<Event, "id">) => {
    const newEvent: Event = { ...event, id: Date.now().toString() };
    setEvents((prev) => [...prev, newEvent]);
  }, []);

  const uploadFile = useCallback((file: File) => {
    const newFile: File = {
      id: Date.now().toString(),
      name: file.name,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      uploadedBy: currentUser?.username || "Unknown",
    };
    setFiles((prev) => [...prev, newFile]);
  }, [currentUser]);

  const deleteFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const addStroke = useCallback((stroke: { points: { x: number; y: number }[]; color: string; width: number }) => {
    setWhiteboardStrokes((prev) => [...prev, stroke]);
  }, []);

  const clearWhiteboard = useCallback(() => {
    setWhiteboardStrokes([]);
  }, []);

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
    // Mock screen share - would need WebRTC implementation
  }, []);

  const sendEdithMessage = useCallback(async (content: string) => {
    setEdithLoading(true);
    const userMsg = { id: Date.now().toString(), role: "user" as const, content, timestamp: new Date() };
    setEdithMessages((prev) => [...prev, userMsg]);
    // Mock AI response - would need actual AI provider integration
    setTimeout(() => {
      const aiMsg = { id: Date.now().toString(), role: "assistant" as const, content: `I received: ${content}`, timestamp: new Date() };
      setEdithMessages((prev) => [...prev, aiMsg]);
      setEdithLoading(false);
    }, 1000);
  }, []);

  const inviteUser = useCallback(async (email: string) => {
    // Mock invite - would need actual API
  }, []);

  const removeUser = useCallback(async (id: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
  }, []);

  const updateUserRole = useCallback(async (id: string, role: string) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, isAdmin: role === "admin" } : u)));
  }, []);

  const updateProfile = useCallback(async (data: { username?: string; avatar?: string }) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...data } : null));
  }, []);

  const changePassword = useCallback(async (current: string, newPass: string) => {
    // Mock password change - would need actual API
  }, []);

  const updateAdminConfig = useCallback(async (config: Partial<AdminConfig>) => {
    setAdminConfig((prev) => ({ ...prev, ...config }));
  }, []);

  const testGoogleDrive = useCallback(async () => {
    // Mock test - would need actual Google Drive API
  }, []);

  const testIntegration = useCallback(async (id: string) => {
    // Mock test - would need actual integration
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