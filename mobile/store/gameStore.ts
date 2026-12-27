import { create } from 'zustand';
import { Card, Player, RoomPublic } from '../types/game';

interface GameState {
  roomCode: string;
  hostId: string;
  myPlayer: {
    id: string;
    name: string;
    emoji: string;
  } | null;
  players: Player[];
  isHost: boolean;
  myHand: Card[];
  pyramid: RoomPublic['pyramid'];
  gameLog: Array<{
    id: string;
    type: string;
    message: string;
    timestamp: number;
  }>;
  roomStatus: RoomPublic['status'] | 'IDLE';
  pendingAction: RoomPublic['pendingAction'];
  hydrateRoom: (room: RoomPublic) => void;
  setMyPlayer: (player: { id: string; name: string; emoji: string }) => void;
  setMyHand: (hand: Card[]) => void;
  resetRoom: () => void;
}

const initialState = {
  roomCode: '',
  hostId: '',
  myPlayer: null,
  players: [],
  isHost: false,
  myHand: [],
  pyramid: [],
  gameLog: [],
  roomStatus: 'IDLE' as const,
  pendingAction: null,
};

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState,
  hydrateRoom: (room) => {
    const me = get().myPlayer;
    set({
      roomCode: room.code,
      hostId: room.hostId,
      players: room.players,
      pyramid: room.pyramid,
      gameLog: room.log,
      roomStatus: room.status,
      pendingAction: room.pendingAction,
      isHost: me ? room.hostId === me.id : false,
    });
  },
  setMyPlayer: (player) => {
    set((state) => ({
      myPlayer: player,
      isHost: state.hostId === player.id,
    }));
  },
  setMyHand: (hand) => set({ myHand: hand }),
  resetRoom: () => set(initialState),
}));
