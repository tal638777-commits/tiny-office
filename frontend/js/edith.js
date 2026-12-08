/* global console, document, window, navigator, fetch, localStorage */
// Edith AI chat for vanilla frontend
class EdithChat {
  constructor(socket, apiUrl) {
    this.socket = socket;
    this.apiUrl = apiUrl;
    this.messages = [];
    this.loading = false;
  }

  async sendMessage(content) {
    if (!content.trim() || this.loading) return;
    this.loading = true;
    this.addMessage({ role: 'user', content, timestamp: new Date() });
    try {
      const res = await fetch(`${this.apiUrl}/api/edith/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ message: content })
      });
      const data = await res.json();
      this.addMessage({ role: 'assistant', content: data.response, timestamp: new Date() });
    } catch (err) {
      console.error('Edith chat error:', err);
      this.addMessage({ role: 'assistant', content: 'Sorry, I encountered an error.', timestamp: new Date() });
    } finally {
      this.loading = false;
    }
  }

  addMessage(msg) {
    this.messages.push(msg);
    this.render();
  }

  render() { /* ... */ }
}

window.EdithChat = EdithChat;
