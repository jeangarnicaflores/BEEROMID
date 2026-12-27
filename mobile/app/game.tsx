import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import PlayerHand from '../components/PlayerHand';
import PyramidBoard from '../components/PyramidBoard';
import RoundAction from '../components/RoundAction';
import { theme } from '../constants/theme';
import { useRoomSocket } from '../hooks/useRoomSocket';
import { emitWhenConnected } from '../services/socket';
import { useGameStore } from '../store/gameStore';

export default function GameScreen(): React.ReactElement {
  const router = useRouter();
  const topPadding = (StatusBar.currentHeight ?? 0) + 18;

  const { roomCode, myPlayer, isHost, players, myHand, pyramid, pendingAction, roomStatus } =
    useGameStore(
      useShallow((state) => ({
        roomCode: state.roomCode,
        myPlayer: state.myPlayer,
        isHost: state.isHost,
        players: state.players,
        myHand: state.myHand,
        pyramid: state.pyramid,
        pendingAction: state.pendingAction,
        roomStatus: state.roomStatus,
      })),
    );

  useRoomSocket();

  useEffect(() => {
    if (roomStatus === 'LOBBY') {
      router.replace('/lobby');
    }
  }, [roomStatus, router]);

  const flipId = pendingAction?.flipId;
  useEffect(() => {
    if (flipId) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [flipId]);

  const canHostControl = isHost && roomStatus === 'IN_PROGRESS';
  const canReplace = canHostControl && pendingAction?.matchingPlayerIds.length === 0;
  const allFlipped =
    pyramid.length > 0 && pyramid.every((row) => row.every((card) => card.faceUp));

  const emitHostAction = (event: 'pyramid:flip' | 'pyramid:replace' | 'game:finish'): void => {
    if (myPlayer) {
      emitWhenConnected(event, { code: roomCode, playerId: myPlayer.id });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.content, { paddingTop: topPadding }]}>
        <View style={styles.boardSection}>
          <PyramidBoard pyramid={pyramid} />
        </View>

        <RoundAction action={pendingAction} players={players} myPlayerId={myPlayer?.id ?? ''} />

        <View style={styles.controlsSection}>
          {isHost ? (
            <View style={styles.actionRow}>
              <Pressable
                style={[styles.actionButton, styles.flipButton, !canHostControl && styles.disabled]}
                onPress={() => emitHostAction(allFlipped ? 'game:finish' : 'pyramid:flip')}
                disabled={!canHostControl}
              >
                <Text style={styles.actionText}>{allFlipped ? 'TERMINAR' : 'VOLTEAR'}</Text>
              </Pressable>
              <Pressable
                style={[styles.actionButton, styles.replaceButton, !canReplace && styles.disabled]}
                onPress={() => emitHostAction('pyramid:replace')}
                disabled={!canReplace}
              >
                <Text style={styles.actionText}>REEMPLAZAR</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <PlayerHand hand={myHand} matchValue={pendingAction?.cardValue ?? null} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  boardSection: {
    flex: 1,
  },
  controlsSection: {
    paddingHorizontal: 6,
    paddingTop: 2,
    paddingBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  actionText: {
    color: '#101021',
    fontWeight: '800',
    fontSize: 15,
  },
  flipButton: {
    backgroundColor: theme.colors.gold,
  },
  replaceButton: {
    backgroundColor: '#E3B94A',
  },
  disabled: {
    opacity: 0.42,
  },
});
