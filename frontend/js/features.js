/* global console, document, window, navigator, fetch, localStorage */
// Tasks, Projects, Calendar, Whiteboard for vanilla frontend
class FeaturesManager {
  constructor(socket, apiUrl) {
    this.socket = socket;
    this.apiUrl = apiUrl;
    this.tasks = [];
    this.projects = [];
    this.events = [];
    this.whiteboardStrokes = [];
  }

  async loadTasks() {
    const res = await fetch(`${this.apiUrl}/api/tasks`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
    const data = await res.json();
    this.tasks = data.tasks || [];
    this.renderTasks();
  }

  async createTask(task) {
    const res = await fetch(`${this.apiUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify(task)
    });
    return res.json();
  }

  async updateTask(id, updates) {
    const res = await fetch(`${this.apiUrl}/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify(updates)
    });
    return res.json();
  }

  async deleteTask(id) {
    await fetch(`${this.apiUrl}/api/tasks/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
  }

  renderTasks() { /* ... */ }
  renderProjects() { /* ... */ }
  renderCalendar() { /* ... */ }
  setupWhiteboard() { /* ... */ }
}

window.FeaturesManager = FeaturesManager;
