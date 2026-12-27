import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { connectSocket, getSocket } from '../services/socket';
import { useGameStore } from '../store/gameStore';
import { Card, RoomPublic } from '../types/game';

/**
 * Mantiene la pantalla sincronizada con su sala. Se une en cada `connect`,
 * porque tras un corte el servidor ve un socket nuevo que no esta en la sala.
 */
export function useRoomSocket(): void {
  const router = useRouter();
  const roomCode = useGameStore((state) => state.roomCode);
  const playerId = useGameStore((state) => state.myPlayer?.id);
  const hydrateRoom = useGameStore((state) => state.hydrateRoom);
  const setMyHand = useGameStore((state) => state.setMyHand);

  useEffect(() => {
    if (!roomCode || !playerId) {
      router.replace('/');
      return;
    }

    const socket = getSocket();
    const joinRoom = () => {
      socket.emit('room:join', { code: roomCode, playerId });
    };
    const onRoomUpdated = (payload: { room: RoomPublic }) => {
      if (payload.room.code === roomCode) {
        hydrateRoom(payload.room);
      }
    };
    const onHand = (payload: { roomCode: string; playerId: string; hand: Card[] }) => {
      if (payload.roomCode === roomCode && payload.playerId === playerId) {
        setMyHand(payload.hand);
      }
    };
    const onError = (payload: { message: string }) => {
      Alert.alert('Error', payload.message);
    };

    socket.on('connect', joinRoom);
    socket.on('room:updated', onRoomUpdated);
    socket.on('player:hand', onHand);
    socket.on('error:message', onError);

    if (socket.connected) {
      joinRoom();
    } else {
      connectSocket();
    }

    return () => {
      socket.off('connect', joinRoom);
      socket.off('room:updated', onRoomUpdated);
      socket.off('player:hand', onHand);
      socket.off('error:message', onError);
    };
  }, [roomCode, playerId, hydrateRoom, setMyHand, router]);
}
