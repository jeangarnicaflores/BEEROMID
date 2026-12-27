import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import { PendingAction, Player } from '../types/game';

interface RoundActionProps {
  action: PendingAction | null;
  players: Player[];
  myPlayerId: string;
}

function getInstruction(action: PendingAction, plural: boolean): string {
  if (action.rule === 'TOMA_SECO+REGALA_SECO') {
    return plural ? 'TOMAN AL SECO Y REGALAN AL SECO' : 'TOMA AL SECO Y REGALA AL SECO';
  }
  const verb = action.rule === 'TOMA' ? 'TOMA' : 'REGALA';
  return `${verb}${plural ? 'N' : ''} ${action.shots} ${action.shots === 1 ? 'TRAGO' : 'TRAGOS'}${
    plural ? ' CADA UNO' : ''
  }`;
}

/** Indica quien debe tomar o regalar con la carta actual. Los tragos se llevan en persona. */
export default function RoundAction({
  action,
  players,
  myPlayerId,
}: RoundActionProps): React.ReactElement {
  if (!action) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>Esperando la primera carta...</Text>
      </View>
    );
  }

  const matching = players.filter((player) => action.matchingPlayerIds.includes(player.id));
  if (!matching.length) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>Nadie tiene {action.cardValue}</Text>
      </View>
    );
  }

  const isMe = action.matchingPlayerIds.includes(myPlayerId);
  return (
    <View style={[styles.container, isMe && styles.mine]}>
      <Text style={styles.names}>
        {matching
          .map((player) => `${player.emoji} ${player.name}${player.id === myPlayerId ? ' (tú)' : ''}`)
          .join('  ·  ')}
      </Text>
      <Text style={styles.instruction}>{getInstruction(action, matching.length > 1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 72,
    marginHorizontal: 6,
    marginBottom: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.35)',
    backgroundColor: 'rgba(26,26,46,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  mine: {
    borderColor: theme.colors.gold,
    backgroundColor: 'rgba(201,168,76,0.22)',
  },
  names: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  instruction: {
    color: theme.colors.gold,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  muted: {
    color: theme.colors.muted,
    fontSize: 15,
  },
});
