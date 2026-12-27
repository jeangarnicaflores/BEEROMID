export type CardSuit = '♠' | '♥' | '♦' | '♣';

export type CardValue =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface Card {
  id: string;
  value: CardValue;
  suit: CardSuit;
}

export interface Player {
  id: string;
  socketId: string;
  name: string;
  emoji: string;
  hand: Card[];
  connected: boolean;
}

export interface PyramidCard {
  card: Card;
  faceUp: boolean;
  row: number;
  position: number;
}

export interface GameConfig {
  cardsPerPlayer: number;
  pyramidRows: number;
  initialShots: number;
  shotsIncrement: 1 | 2;
}

export type GameStatus = 'LOBBY' | 'IN_PROGRESS';

export type RowRule =
  | 'TOMA'
  | 'REGALA'
  | 'TOMA_SECO+REGALA_SECO';

export interface PendingDrinkAction {
  flipId: string;
  cardValue: CardValue;
  rule: RowRule;
  shots: number;
  matchingPlayerIds: string[];
}

export interface GameLogEntry {
  id: string;
  type: 'SYSTEM' | 'FLIP';
  message: string;
  timestamp: number;
  payload?: Record<string, unknown>;
}

export interface GameRoom {
  code: string;
  hostId: string;
  players: Player[];
  config: GameConfig;
  status: GameStatus;
  pyramid: PyramidCard[][];
  currentFlipIndex: number;
  deck: Card[];
  log: GameLogEntry[];
  pendingAction: PendingDrinkAction | null;
}
