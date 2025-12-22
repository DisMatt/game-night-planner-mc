import { BGGGameDetails } from './bgg-api';

export interface GameInCollection extends BGGGameDetails {
  addedAt: string;
  folders: string[];
  notes?: string;
}

export interface Folder {
  id: string;
  name: string;
  color: string;
  icon?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  avatar?: string;
  bio?: string;
  createdAt: string;
}

export interface GameEvent {
  id: string;
  title: string;
  description?: string;
  date: string;
  time?: string;
  location?: string;
  hostId: string;
  maxParticipants?: number;
  privacy: 'public' | 'friends' | 'invite-only';
  participants: Participant[];
  suggestedGames: string[];
  createdAt: string;
}

export interface Participant {
  id: string;
  name: string;
  status: 'going' | 'maybe' | 'not-going';
  isGuest: boolean;
  bringing?: string[];
}

const STORAGE_KEYS = {
  COLLECTION: 'boardgame_collection',
  FOLDERS: 'boardgame_folders',
  PROFILE: 'user_profile',
  EVENTS: 'game_events',
};

// Collection management
export function getCollection(): GameInCollection[] {
  const data = localStorage.getItem(STORAGE_KEYS.COLLECTION);
  return data ? JSON.parse(data) : [];
}

export function saveCollection(collection: GameInCollection[]): void {
  localStorage.setItem(STORAGE_KEYS.COLLECTION, JSON.stringify(collection));
}

export function addGameToCollection(game: BGGGameDetails, folders: string[] = []): GameInCollection {
  const collection = getCollection();
  const existingIndex = collection.findIndex(g => g.id === game.id);
  
  const gameInCollection: GameInCollection = {
    ...game,
    addedAt: new Date().toISOString(),
    folders,
  };
  
  if (existingIndex >= 0) {
    collection[existingIndex] = gameInCollection;
  } else {
    collection.push(gameInCollection);
  }
  
  saveCollection(collection);
  return gameInCollection;
}

export function removeGameFromCollection(gameId: string): void {
  const collection = getCollection();
  const filtered = collection.filter(g => g.id !== gameId);
  saveCollection(filtered);
}

export function updateGameFolders(gameId: string, folders: string[]): void {
  const collection = getCollection();
  const index = collection.findIndex(g => g.id === gameId);
  if (index >= 0) {
    collection[index].folders = folders;
    saveCollection(collection);
  }
}

export function isGameInCollection(gameId: string): boolean {
  const collection = getCollection();
  return collection.some(g => g.id === gameId);
}

// Folder management
export function getFolders(): Folder[] {
  const data = localStorage.getItem(STORAGE_KEYS.FOLDERS);
  if (!data) {
    // Create default folders
    const defaultFolders: Folder[] = [
      { id: 'unplayed', name: 'Unplayed', color: '#f59e0b', createdAt: new Date().toISOString() },
      { id: 'favorites', name: 'Favorites', color: '#ef4444', createdAt: new Date().toISOString() },
      { id: 'wishlist', name: 'Wishlist', color: '#8b5cf6', createdAt: new Date().toISOString() },
    ];
    saveFolders(defaultFolders);
    return defaultFolders;
  }
  return JSON.parse(data);
}

export function saveFolders(folders: Folder[]): void {
  localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
}

export function createFolder(name: string, color: string): Folder {
  const folders = getFolders();
  const folder: Folder = {
    id: crypto.randomUUID(),
    name,
    color,
    createdAt: new Date().toISOString(),
  };
  folders.push(folder);
  saveFolders(folders);
  return folder;
}

export function deleteFolder(folderId: string): void {
  const folders = getFolders();
  const filtered = folders.filter(f => f.id !== folderId);
  saveFolders(filtered);
  
  // Remove folder from all games
  const collection = getCollection();
  collection.forEach(game => {
    game.folders = game.folders.filter(f => f !== folderId);
  });
  saveCollection(collection);
}

// Profile management
export function getProfile(): UserProfile | null {
  const data = localStorage.getItem(STORAGE_KEYS.PROFILE);
  return data ? JSON.parse(data) : null;
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
}

export function createProfile(displayName: string): UserProfile {
  const profile: UserProfile = {
    id: crypto.randomUUID(),
    displayName,
    createdAt: new Date().toISOString(),
  };
  saveProfile(profile);
  return profile;
}

// Event management
export function getEvents(): GameEvent[] {
  const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
  return data ? JSON.parse(data) : [];
}

export function saveEvents(events: GameEvent[]): void {
  localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
}

export function createEvent(event: Omit<GameEvent, 'id' | 'createdAt' | 'participants'>): GameEvent {
  const events = getEvents();
  const newEvent: GameEvent = {
    ...event,
    id: crypto.randomUUID(),
    participants: [],
    createdAt: new Date().toISOString(),
  };
  events.push(newEvent);
  saveEvents(events);
  return newEvent;
}

export function updateEvent(eventId: string, updates: Partial<GameEvent>): void {
  const events = getEvents();
  const index = events.findIndex(e => e.id === eventId);
  if (index >= 0) {
    events[index] = { ...events[index], ...updates };
    saveEvents(events);
  }
}

export function deleteEvent(eventId: string): void {
  const events = getEvents();
  const filtered = events.filter(e => e.id !== eventId);
  saveEvents(filtered);
}

export function addParticipant(eventId: string, participant: Participant): void {
  const events = getEvents();
  const event = events.find(e => e.id === eventId);
  if (event) {
    event.participants.push(participant);
    saveEvents(events);
  }
}

// Export to CSV
export function exportCollectionToCSV(): string {
  const collection = getCollection();
  const headers = ['Name', 'Year', 'Players', 'Play Time', 'Rating', 'Weight', 'Categories', 'Added At'];
  
  const rows = collection.map(game => [
    game.name,
    game.yearPublished,
    `${game.minPlayers}-${game.maxPlayers}`,
    `${game.playingTime} min`,
    game.rating.toFixed(1),
    game.weight.toFixed(1),
    game.categories.join('; '),
    new Date(game.addedAt).toLocaleDateString(),
  ]);
  
  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');
  
  return csvContent;
}

export function downloadCSV(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
