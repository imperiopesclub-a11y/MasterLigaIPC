

"use client";

import type { Player, Participant, Championship, PlayerPack, Auction, TransferEvent, Offer, NewsItem, Notification, DraftResult } from '@/hooks/use-championships-manager';

export interface ShieldData {
  id: string; // The ID from sortitoutsi, used in the URL
  name: string;
  abbreviation: string;
  order: number;
}

export interface FlagData {
  id: string;
  name: string;
  order: number;
}

export interface UniformData {
  id: string;
  name: string;
  uniformHomeUrl?: string;
  uniformAwayUrl?: string;
  uniformThirdUrl?: string;
  order: number;
}

export interface TrophyData {
    id: string;
    name: string;
    order: number;
}

export interface CompetitionData {
    id: string;
    name: string;
    url: string;
    order: number;
}

export interface NewsSourceData {
    id: string;
    name: string;
    url: string;
}

export interface StadiumData {
    id: string; // Team ID from CSV
    name: string;
    capacity: number;
    stadiumName: string;
    imageUrl?: string; // Add the imageUrl field
    order: number;
}



const DB_NAME = 'FutebolManagerDB';
const DB_VERSION = 11; // Incremented version
const STORES = {
    participants: 'participants',
    championships: 'championships',
    playerPacks: 'playerPacks',
    auctions: 'auctions',
    transferHistory: 'transferHistory',
    offers: 'offers',
    news: 'news',
    notifications: 'notifications',
    draftResult: 'draftResult',
    freeAgents: 'freeAgents',
    auctionPlayers: 'auctionPlayers',
    shields: 'shields',
    flags: 'flags',
    uniforms: 'uniforms',
    trophies: 'trophies',
    competitions: 'competitions',
    stadiums: 'stadiums',
    newsSources: 'newsSources',
}

let db: IDBDatabase | null = null;
let dbPromise: Promise<IDBDatabase> | null = null;

const openDB = (): Promise<IDBDatabase> => {
  if (db) return Promise.resolve(db);
  if (dbPromise) return dbPromise;

  if (typeof window === 'undefined') {
    // Return a mock DB object for SSR
    return Promise.resolve({
      transaction: () => ({ objectStore: () => ({}) } as any),
      close: () => {},
    } as IDBDatabase);
  }

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      const existingStores = dbInstance.objectStoreNames;

      // Iterate over the required stores and create them if they don't exist.
      Object.values(STORES).forEach(storeName => {
        if (!existingStores.contains(storeName)) {
            // Use 'id' as the keyPath. For draftResult, it will be 'singleton'.
            const keyPath = 'id';
            dbInstance.createObjectStore(storeName, { keyPath });
        }
      });
    };

    request.onsuccess = (event) => {
      db = (event.target as IDBOpenDBRequest).result;
      
      // Post-initialization check for draftResult to ensure it exists.
      const transaction = db.transaction(STORES.draftResult, 'readwrite');
      const store = transaction.objectStore(STORES.draftResult);
      const getRequest = store.get('singleton');
      
      getRequest.onsuccess = () => {
          if (!getRequest.result) {
              store.put({ id: 'singleton', packs: [], assignments: {} });
          }
      };

      transaction.oncomplete = () => {
        resolve(db as IDBDatabase);
      };

      transaction.onerror = (e) => {
          console.error("Transaction error during initial check", e);
          reject("Transaction error during initial check");
      }
    };

    request.onerror = (event) => {
      console.error('IndexedDB error:', (event.target as IDBOpenDBRequest).error);
      reject('IndexedDB error');
    };
  });

  return dbPromise;
};

const getStore = async (storeName: string, mode: IDBTransactionMode): Promise<IDBObjectStore> => {
    const db = await openDB();
    if (!db.transaction) { 
        return {
            get: () => ({}), getAll: () => ({}), put: () => ({}),
            delete: () => ({}), clear: () => ({}), transaction: {}
        } as unknown as IDBObjectStore;
    }
    const transaction = db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
};

const getAllFromStore = async <T>(storeName: string): Promise<T[]> => {
    try {
        const store = await getStore(storeName, 'readonly');
        if (!store.getAll) return [];
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = (event) => {
                console.error(`Error fetching from ${storeName}:`, request.error);
                reject(request.error);
            };
        });
    } catch (e) {
        console.error(`Failed to get data from ${storeName}`, e);
        return [];
    }
};

const saveAllToStore = async <T extends { id?: any }>(storeName: string, data: T | T[]): Promise<void> => {
    try {
        const store = await getStore(storeName, 'readwrite');
        if (!store.put) return;
        const transaction = store.transaction;

        if (Array.isArray(data)) {
            const clearRequest = store.clear();
            clearRequest.onsuccess = () => {
                data.forEach(item => {
                    if (item && (item.id !== undefined || storeName === 'draftResult')) {
                         store.put(item);
                    } else {
                        console.warn(`Attempted to save an invalid item to ${storeName}:`, item);
                    }
                });
            };
        } else {
             if(data && (data.id !== undefined || storeName === 'draftResult')) {
                store.put(data);
             }
        }
        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => {
                 console.error(`Transaction error on ${storeName}:`, transaction.error);
                 reject(transaction.error)
            };
        });
    } catch (e) {
        console.error(`Failed to save data to ${storeName}`, e);
    }
};


const getSingleItem = async <T>(storeName: string, key: string): Promise<T | undefined> => {
    try {
        const store = await getStore(storeName, 'readonly');
        if (!store.get) return undefined;
        return new Promise((resolve, reject) => {
            const request = store.get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (event) => {
                console.error(`Error fetching single item from ${storeName}:`, request.error);
                reject(request.error);
            };
        });
    } catch (e) {
        console.error(`Failed to get single data from ${storeName}`, e);
        return undefined;
    }
}

export const dbManager = {
  // Participants
  getParticipants: (): Promise<Participant[]> => getAllFromStore<Participant>(STORES.participants),
  saveParticipants: (data: Participant[]): Promise<void> => saveAllToStore(STORES.participants, data),

  // Championships
  getChampionships: (): Promise<Championship[]> => getAllFromStore<Championship>(STORES.championships),
  saveChampionships: (data: Championship[]): Promise<void> => saveAllToStore(STORES.championships, data),
  clearChampionships: (): Promise<void> => saveAllToStore(STORES.championships, []),

  // Player Packs
  getPlayerPacks: (): Promise<PlayerPack[]> => getAllFromStore<PlayerPack>(STORES.playerPacks),
  savePlayerPacks: (data: PlayerPack[]): Promise<void> => saveAllToStore(STORES.playerPacks, data),

  // Auctions
  getAuctions: (): Promise<Auction[]> => getAllFromStore<Auction>(STORES.auctions),
  saveAuctions: (data: Auction[]): Promise<void> => saveAllToStore(STORES.auctions, data),

  // Transfer History
  getTransferHistory: (): Promise<TransferEvent[]> => getAllFromStore<TransferEvent>(STORES.transferHistory),
  saveTransferHistory: (data: TransferEvent[]): Promise<void> => saveAllToStore(STORES.transferHistory, data),
  clearTransferHistory: (): Promise<void> => saveAllToStore(STORES.transferHistory, []),

  // Offers
  getOffers: (): Promise<Offer[]> => getAllFromStore<Offer>(STORES.offers),
  saveOffers: (data: Offer[]): Promise<void> => saveAllToStore(STORES.offers, data),
  clearOffers: (): Promise<void> => saveAllToStore(STORES.offers, []),

  // News
  getNews: (): Promise<NewsItem[]> => getAllFromStore<NewsItem>(STORES.news),
  saveNews: (data: NewsItem[]): Promise<void> => saveAllToStore(STORES.news, data),
  clearNews: (): Promise<void> => saveAllToStore(STORES.news, []),

  // Notifications
  getNotifications: (): Promise<Notification[]> => getAllFromStore<Notification>(STORES.notifications),
  saveNotifications: (data: Notification[]): Promise<void> => saveAllToStore(STORES.notifications, data),
  clearNotifications: (): Promise<void> => saveAllToStore(STORES.notifications, []),

  // Draft Result (Single Object)
  getDraftResult: (): Promise<DraftResult | undefined> => getSingleItem<DraftResult>(STORES.draftResult, 'singleton'),
  saveDraftResult: (data: DraftResult): Promise<void> => saveAllToStore(STORES.draftResult, data),

  // Free Agents
  getFreeAgents: (): Promise<Player[]> => getAllFromStore<Player>(STORES.freeAgents),
  saveFreeAgents: (players: Player[]): Promise<void> => saveAllToStore(STORES.freeAgents, players),
  addFreeAgents: (players: Player[]): Promise<void> => saveAllToStore(STORES.freeAgents, players),
  getFreeAgent: (id: string): Promise<Player | undefined> => getSingleItem<Player>(STORES.freeAgents, id),
  deleteFreeAgent: async (id: string): Promise<void> => {
    const players = await getAllFromStore<Player>(STORES.freeAgents);
    const updatedPlayers = players.filter(p => p.id !== id);
    return saveAllToStore(STORES.freeAgents, updatedPlayers);
  },
  deleteFreeAgents: async (ids: string[]): Promise<void> => {
    const players = await getAllFromStore<Player>(STORES.freeAgents);
    const updatedPlayers = players.filter(p => !ids.includes(p.id));
    return saveAllToStore(STORES.freeAgents, updatedPlayers);
  },
  clearFreeAgents: (): Promise<void> => saveAllToStore(STORES.freeAgents, []),

  // Auction Players
  getAuctionPlayers: (): Promise<Player[]> => getAllFromStore<Player>(STORES.auctionPlayers),
  addAuctionPlayers: (players: Player[]): Promise<void> => saveAllToStore(STORES.auctionPlayers, players),
  deleteAuctionPlayers: async (ids: string[]): Promise<void> => {
    const players = await getAllFromStore<Player>(STORES.auctionPlayers);
    const updatedPlayers = players.filter(p => !ids.includes(p.id));
    return saveAllToStore(STORES.auctionPlayers, updatedPlayers);
  },

  // Shields
  getShields: (): Promise<ShieldData[]> => getAllFromStore<ShieldData>(STORES.shields),
  addShields: (shields: ShieldData[]): Promise<void> => saveAllToStore(STORES.shields, shields),
  clearShields: (): Promise<void> => saveAllToStore(STORES.shields, []),

  // Flags
  getFlags: (): Promise<FlagData[]> => getAllFromStore<FlagData>(STORES.flags),
  addFlags: (flags: FlagData[]): Promise<void> => saveAllToStore(STORES.flags, flags),
  clearFlags: (): Promise<void> => saveAllToStore(STORES.flags, []),

  // Uniforms
  getUniforms: (): Promise<UniformData[]> => getAllFromStore<UniformData>(STORES.uniforms),
  addUniforms: (uniforms: UniformData[]): Promise<void> => saveAllToStore(STORES.uniforms, uniforms),
  clearUniforms: (): Promise<void> => saveAllToStore(STORES.uniforms, []),

  // Trophies
  getTrophies: (): Promise<TrophyData[]> => getAllFromStore<TrophyData>(STORES.trophies),
  addTrophies: (trophies: TrophyData[]): Promise<void> => saveAllToStore(STORES.trophies, trophies),
  clearTrophies: (): Promise<void> => saveAllToStore(STORES.trophies, []),

  // Competitions
  getCompetitions: (): Promise<CompetitionData[]> => getAllFromStore<CompetitionData>(STORES.competitions),
  addCompetitions: (competitions: CompetitionData[]): Promise<void> => saveAllToStore(STORES.competitions, competitions),
  clearCompetitions: (): Promise<void> => saveAllToStore(STORES.competitions, []),

  // Stadiums
  getStadiums: (): Promise<StadiumData[]> => getAllFromStore<StadiumData>(STORES.stadiums),
  addStadiums: (stadiums: StadiumData[]): Promise<void> => saveAllToStore(STORES.stadiums, stadiums),
  clearStadiums: (): Promise<void> => saveAllToStore(STORES.stadiums, []),
  
  // News Sources
  getNewsSources: (): Promise<NewsSourceData[]> => getAllFromStore<NewsSourceData>(STORES.newsSources),
  addNewsSources: (sources: NewsSourceData[]): Promise<void> => saveAllToStore(STORES.newsSources, sources),
  clearNewsSources: (): Promise<void> => saveAllToStore(STORES.newsSources, []),
};
