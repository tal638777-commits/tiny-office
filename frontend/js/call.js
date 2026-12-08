/* global console, document, window, navigator, RTCPeerConnection, io */
// WebRTC call handling for vanilla frontend
class CallManager {
  constructor(socket, apiUrl) {
    this.socket = socket;
    this.apiUrl = apiUrl;
    this.localStream = null;
    this.peerConnections = new Map();
    this.screenStream = null;
    this.isSharing = false;
    this.setupSocketListeners();
  }

  setupSocketListeners() {
    this.socket.on('webrtc_offer', (data) => this.handleOffer(data));
    this.socket.on('webrtc_answer', (data) => this.handleAnswer(data));
    this.socket.on('webrtc_ice_candidate', (data) => this.handleIceCandidate(data));
    this.socket.on('peer_stopped_sharing', (data) => this.handlePeerStoppedSharing(data));
    this.socket.on('call_peer_joined', (data) => this.handleCallPeerJoined(data));
    this.socket.on('call_peer_left', (data) => this.handleCallPeerLeft(data));
    this.socket.on('call_signal', (data) => this.handleCallSignal(data));
    this.socket.on('call_ringing', (data) => this.handleCallRinging(data));
    this.socket.on('call_declined', (data) => this.handleCallDeclined(data));
  }

  async startCall(targets) {
    this.socket.emit('call_start', { targets });
  }

  async joinCall() {
    this.socket.emit('call_join');
  }

  async leaveCall() {
    this.socket.emit('call_leave');
    this.cleanup();
  }

  async shareScreen() {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      this.isSharing = true;
      this.screenStream.getVideoTracks()[0].onended = () => this.stopScreenShare();
      this.socket.emit('webrtc_offer', { target_id: 'all', offer: await this.createOffer() });
    } catch (err) {
      console.error('Screen share failed:', err);
    }
  }

  stopScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(t => t.stop());
      this.screenStream = null;
      this.isSharing = false;
      this.socket.emit('stop_screen_share');
    }
  }

  async createOffer() {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(t => pc.addTrack(t, this.screenStream));
    } else if (this.localStream) {
      this.localStream.getTracks().forEach(t => pc.addTrack(t, this.localStream));
    }
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    return offer;
  }

  handleOffer(data) { /* ... */ }
  handleAnswer(data) { /* ... */ }
  handleIceCandidate(data) { /* ... */ }
  handlePeerStoppedSharing(data) { /* ... */ }
  handleCallPeerJoined(data) { /* ... */ }
  handleCallPeerLeft(data) { /* ... */ }
  handleCallSignal(data) { /* ... */ }
  handleCallRinging(data) { /* ... */ }
  handleCallDeclined(data) { /* ... */ }
  cleanup() { /* ... */ }
}

window.CallManager = CallManager;
