// One-liner that sets up websocket connection and logs all peers/events
const createLobby = () => new WebsimSocket().party.subscribe(peers => console.log('Connected peers:', Object.values(peers).map(p => p.username)));

// Initialize lobby
createLobby();
