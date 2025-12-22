// BoardGameGeek XML API 2 wrapper using Supabase Edge Function proxy
// Documentation: https://boardgamegeek.com/wiki/page/BGG_XML_API2

import { supabase } from '@/integrations/supabase/client';

export interface BGGSearchResult {
  id: string;
  name: string;
  yearPublished?: string;
  type: string;
}

export interface BGGGameDetails {
  id: string;
  name: string;
  yearPublished: string;
  description: string;
  image: string;
  thumbnail: string;
  minPlayers: number;
  maxPlayers: number;
  playingTime: number;
  minPlayTime: number;
  maxPlayTime: number;
  minAge: number;
  rating: number;
  weight: number;
  categories: string[];
  mechanics: string[];
  designers: string[];
  publishers: string[];
}

// Parse XML response to JSON
function parseXML(xmlString: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(xmlString, 'text/xml');
}

// Call BGG API through edge function proxy
async function callBGGProxy(endpoint: string, params: Record<string, string | number | boolean>): Promise<string> {
  const { data, error } = await supabase.functions.invoke('bgg-proxy', {
    body: { endpoint, params },
  });

  if (error) {
    console.error('BGG proxy error:', error);
    throw new Error(error.message || 'Failed to call BGG API');
  }

  if (data.error) {
    throw new Error(data.error);
  }

  return data.xml;
}

// Search for board games
export async function searchBoardGames(query: string, exact: boolean = false): Promise<BGGSearchResult[]> {
  if (!query.trim()) return [];
  
  const params: Record<string, string | number | boolean> = {
    query: query,
    type: 'boardgame,boardgameexpansion',
  };
  
  if (exact) {
    params.exact = 1;
  }
  
  const xmlText = await callBGGProxy('search', params);
  const doc = parseXML(xmlText);
  
  const items = doc.querySelectorAll('item');
  const results: BGGSearchResult[] = [];
  
  items.forEach((item) => {
    const id = item.getAttribute('id') || '';
    const type = item.getAttribute('type') || 'boardgame';
    const nameEl = item.querySelector('name[type="primary"]') || item.querySelector('name');
    const name = nameEl?.getAttribute('value') || '';
    const yearEl = item.querySelector('yearpublished');
    const yearPublished = yearEl?.getAttribute('value');
    
    if (id && name) {
      results.push({ id, name, yearPublished, type });
    }
  });
  
  return results;
}

// Get detailed game information
export async function getGameDetails(gameId: string): Promise<BGGGameDetails | null> {
  const xmlText = await callBGGProxy('thing', { id: gameId, stats: 1 });
  const doc = parseXML(xmlText);
  
  const item = doc.querySelector('item');
  if (!item) return null;
  
  const getValue = (selector: string, attr: string = 'value'): string => {
    const el = item.querySelector(selector);
    return el?.getAttribute(attr) || el?.textContent || '';
  };
  
  const getNumber = (selector: string, attr: string = 'value'): number => {
    return parseFloat(getValue(selector, attr)) || 0;
  };
  
  const getLinks = (type: string): string[] => {
    const links = item.querySelectorAll(`link[type="${type}"]`);
    return Array.from(links).map(link => link.getAttribute('value') || '').filter(Boolean);
  };
  
  const primaryName = item.querySelector('name[type="primary"]');
  
  return {
    id: item.getAttribute('id') || gameId,
    name: primaryName?.getAttribute('value') || '',
    yearPublished: getValue('yearpublished'),
    description: getValue('description', 'textContent').replace(/&#10;/g, '\n'),
    image: getValue('image', 'textContent'),
    thumbnail: getValue('thumbnail', 'textContent'),
    minPlayers: getNumber('minplayers'),
    maxPlayers: getNumber('maxplayers'),
    playingTime: getNumber('playingtime'),
    minPlayTime: getNumber('minplaytime'),
    maxPlayTime: getNumber('maxplaytime'),
    minAge: getNumber('minage'),
    rating: getNumber('statistics ratings average'),
    weight: getNumber('statistics ratings averageweight'),
    categories: getLinks('boardgamecategory'),
    mechanics: getLinks('boardgamemechanic'),
    designers: getLinks('boardgamedesigner'),
    publishers: getLinks('boardgamepublisher'),
  };
}

// Get multiple games at once (more efficient for collections)
export async function getMultipleGameDetails(gameIds: string[]): Promise<BGGGameDetails[]> {
  if (gameIds.length === 0) return [];
  
  const xmlText = await callBGGProxy('thing', { id: gameIds.join(','), stats: 1 });
  const doc = parseXML(xmlText);
  
  const items = doc.querySelectorAll('item');
  const results: BGGGameDetails[] = [];
  
  items.forEach((item) => {
    const getValue = (selector: string, attr: string = 'value'): string => {
      const el = item.querySelector(selector);
      return el?.getAttribute(attr) || el?.textContent || '';
    };
    
    const getNumber = (selector: string, attr: string = 'value'): number => {
      return parseFloat(getValue(selector, attr)) || 0;
    };
    
    const getLinks = (type: string): string[] => {
      const links = item.querySelectorAll(`link[type="${type}"]`);
      return Array.from(links).map(link => link.getAttribute('value') || '').filter(Boolean);
    };
    
    const primaryName = item.querySelector('name[type="primary"]');
    
    results.push({
      id: item.getAttribute('id') || '',
      name: primaryName?.getAttribute('value') || '',
      yearPublished: getValue('yearpublished'),
      description: getValue('description', 'textContent').replace(/&#10;/g, '\n'),
      image: getValue('image', 'textContent'),
      thumbnail: getValue('thumbnail', 'textContent'),
      minPlayers: getNumber('minplayers'),
      maxPlayers: getNumber('maxplayers'),
      playingTime: getNumber('playingtime'),
      minPlayTime: getNumber('minplaytime'),
      maxPlayTime: getNumber('maxplaytime'),
      minAge: getNumber('minage'),
      rating: getNumber('statistics ratings average'),
      weight: getNumber('statistics ratings averageweight'),
      categories: getLinks('boardgamecategory'),
      mechanics: getLinks('boardgamemechanic'),
      designers: getLinks('boardgamedesigner'),
      publishers: getLinks('boardgamepublisher'),
    });
  });
  
  return results;
}
