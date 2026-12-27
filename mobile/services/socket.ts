import { Alert } from 'react-native';
import { io, Socket } from 'socket.io-client';
import { Card, RoomPublic } from '../types/game';
import { BACKEND_URL } from './backendUrl';

export type ServerToClientEvents = {
  'socket:ready': (payload: { socketId: string }) => void;
  'room:joined': (payload: { roomCode: string; playerId: string }) => void;
  'room:updated': (payload: { room: RoomPublic }) => void;
  'player:hand': (payload: { roomCode: string; playerId: string; hand: Card[] }) => void;
  'error:message': (payload: { message: string }) => void;
};

export type ClientToServerEvents = {
  'room:join': (payload: {
    code: string;
    playerId?: string;
    name?: string;
    emoji?: string;
  }) => void;
  'game:start': (payload: { code: string; playerId: string }) => void;
  'pyramid:flip': (payload: { code: string; playerId: string }) => void;
  'pyramid:replace': (payload: { code: string; playerId: string }) => void;
  'game:finish': (payload: { code: string; playerId: string }) => void;
};

export type PiramideSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socketInstance: PiramideSocket | null = null;

function buildSocket(): PiramideSocket {
  return io(BACKEND_URL, {
    transports: ['websocket'],
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 700,
  }) as PiramideSocket;
}

export function getSocket(): PiramideSocket {
  if (!socketInstance) {
    socketInstance = buildSocket();
  }
  return socketInstance;
}

export function connectSocket(): PiramideSocket {
  const socket = getSocket();
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

export function disconnectSocket(): void {
  // Tambien cancela una reconexion en curso.
  socketInstance?.disconnect();
}

type HostAction = 'game:start' | 'game:finish' | 'pyramid:flip' | 'pyramid:replace';

/** Evita que socket.io encole toques sin conexion y los ejecute todos juntos al volver. */
export function emitWhenConnected(
  event: HostAction,
  payload: { code: string; playerId: string },
): void {
  const socket = getSocket();
  if (!socket.connected) {
    Alert.alert('Sin conexion', 'Reconectando con la sala. Intenta de nuevo en unos segundos.');
    return;
  }
  socket.emit(event, payload);
}
