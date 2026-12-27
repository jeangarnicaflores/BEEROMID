import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { PyramidCardPublic } from '../types/game';
import PlayingCard from './PlayingCard';

interface PyramidBoardProps {
  pyramid: PyramidCardPublic[][];
}

const BASE_CARD_WIDTH = 58;
const BASE_CARD_HEIGHT = 82;
const BASE_GAP = 8;
const BOARD_VERTICAL_PADDING = 8;

function PyramidCell({
  card,
  boardScale,
}: {
  card: PyramidCardPublic;
  boardScale: number;
}): React.ReactElement {
  const scale = useSharedValue(card.faceUp ? 1 : 0.92);

  useEffect(() => {
    scale.value = withSpring(card.faceUp ? 1 : 0.92, {
      damping: 9,
      stiffness: 120,
    });
  }, [card.faceUp, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value * boardScale }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <PlayingCard card={card.faceUp ? card.card : null} faceUp={card.faceUp} size="md" />
    </Animated.View>
  );
}

export default function PyramidBoard({ pyramid }: PyramidBoardProps): React.ReactElement {
  const [board, setBoard] = useState({ width: 0, height: 0 });

  if (!pyramid.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Esperando inicio de partida...</Text>
      </View>
    );
  }

  const maxCardsInRow = pyramid.reduce((max, row) => Math.max(max, row.length), 0);
  const neededWidth = maxCardsInRow * (BASE_CARD_WIDTH + BASE_GAP) - BASE_GAP;
  const neededHeight = pyramid.length * (BASE_CARD_HEIGHT + BASE_GAP) - BASE_GAP;
  const boardScale = Math.max(
    0,
    Math.min(
      1,
      board.width / neededWidth,
      (board.height - BOARD_VERTICAL_PADDING * 2) / neededHeight,
    ),
  );
  const gap = BASE_GAP * boardScale;
  // transform no cambia el layout, asi que cada celda reserva el tamano ya escalado.
  const cellSize = {
    width: BASE_CARD_WIDTH * boardScale,
    height: BASE_CARD_HEIGHT * boardScale,
  };

  return (
    <View
      style={[styles.container, { gap }]}
      onLayout={({ nativeEvent: { layout } }) =>
        setBoard({ width: layout.width, height: layout.height })
      }
    >
      {pyramid.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={[styles.row, { gap }]}>
          {row.map((card) => (
            <View key={`${card.row}-${card.position}`} style={[styles.cardWrap, cellSize]}>
              <PyramidCell card={card} boardScale={boardScale} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: BOARD_VERTICAL_PADDING,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  cardWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.35)',
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(26,26,46,0.35)',
  },
  emptyText: {
    color: theme.colors.muted,
    fontSize: 16,
  },
});
