import { BadRequestException, Injectable } from '@nestjs/common';
import { DeckService } from './deck.service';
import { RoomService } from './room.service';
import { GameLogEntry, GameRoom, RowRule } from './types';

@Injectable()
export class GameService {
  constructor(
    private readonly roomService: RoomService,
    private readonly deckService: DeckService,
  ) {}

  startGame(code: string): void {
    const room = this.roomService.getRoom(code);
    if (room.status !== 'LOBBY') {
      throw new BadRequestException('La partida ya esta en curso.');
    }
    if (room.players.length < 2) {
      throw new BadRequestException(
        'Se necesitan al menos 2 jugadores para iniciar.',
      );
    }

    room.players.forEach((player) => {
      player.hand = [];
    });

    let deck = this.deckService.shuffle(this.deckService.buildDeck());
    const { hands, remainingDeck } = this.deckService.deal(
      deck,
      room.players.length,
      room.config.cardsPerPlayer,
    );

    room.players.forEach((player, index) => {
      player.hand = hands[index];
    });

    const pyramidResult = this.deckService.buildPyramid(
      remainingDeck,
      room.config.pyramidRows,
    );
    deck = pyramidResult.remainingDeck;

    room.pyramid = pyramidResult.pyramid;
    room.deck = deck;
    room.currentFlipIndex = 0;
    room.status = 'IN_PROGRESS';
    room.pendingAction = null;
    room.log = [];
    this.pushLog(
      room,
      'SYSTEM',
      `Partida iniciada con ${room.players.length} jugadores.`,
    );
  }

  flipNextCard(code: string): void {
    const room = this.roomService.getRoom(code);
    if (room.status !== 'IN_PROGRESS') {
      throw new BadRequestException('La partida no esta en curso.');
    }

    const totalCards = this.getTotalPyramidCards(room);
    if (room.currentFlipIndex >= totalCards) {
      throw new BadRequestException('La piramide ya se completo.');
    }

    const next = this.getCardByFlipIndex(room, room.currentFlipIndex);
    if (!next) {
      throw new BadRequestException('No se pudo encontrar la proxima carta.');
    }

    const { card, row, position } = next;
    card.faceUp = true;

    const rowRule = this.getRowRule(row, room.config.pyramidRows);
    const shots = room.config.initialShots + row * room.config.shotsIncrement;
    const matchingPlayerIds = room.players
      .filter((player) =>
        player.hand.some((handCard) => handCard.value === card.card.value),
      )
      .map((player) => player.id);

    const flipId = `flip_${Date.now()}_${room.currentFlipIndex}`;
    room.pendingAction = {
      flipId,
      cardValue: card.card.value,
      rule: rowRule,
      shots,
      matchingPlayerIds,
    };
    room.currentFlipIndex += 1;

    this.pushLog(
      room,
      'FLIP',
      `Se volteo ${card.card.value}${card.card.suit} (fila ${row + 1}).`,
      {
        row,
        position,
        rule: rowRule,
        shots,
        matchingPlayerIds,
      },
    );
  }

  replaceLatestFlipCard(code: string): void {
    const room = this.roomService.getRoom(code);
    if (room.status !== 'IN_PROGRESS') {
      throw new BadRequestException('La partida no esta en curso.');
    }
    if (room.currentFlipIndex <= 0 || !room.pendingAction) {
      throw new BadRequestException('Aun no hay una carta para reemplazar.');
    }
    if (room.pendingAction.matchingPlayerIds.length > 0) {
      throw new BadRequestException('No puedes reemplazar: alguien si tiene esta carta.');
    }
    if (!room.deck.length) {
      throw new BadRequestException('No quedan cartas para reemplazar.');
    }

    const latest = this.getCardByFlipIndex(room, room.currentFlipIndex - 1);
    if (!latest || !latest.card.faceUp) {
      throw new BadRequestException('No se encontro la carta actual para reemplazar.');
    }

    const previousCard = latest.card.card;
    const nextCard = room.deck.pop();
    if (!nextCard) {
      throw new BadRequestException('No quedan cartas para reemplazar.');
    }

    latest.card.card = nextCard;

    const rowRule = this.getRowRule(latest.row, room.config.pyramidRows);
    const shots = room.config.initialShots + latest.row * room.config.shotsIncrement;
    const matchingPlayerIds = room.players
      .filter((player) =>
        player.hand.some((handCard) => handCard.value === nextCard.value),
      )
      .map((player) => player.id);

    const flipId = `replace_${Date.now()}_${latest.row}_${latest.position}`;
    room.pendingAction = {
      flipId,
      cardValue: nextCard.value,
      rule: rowRule,
      shots,
      matchingPlayerIds,
    };

    this.pushLog(
      room,
      'FLIP',
      `Carta reemplazada ${previousCard.value}${previousCard.suit} -> ${nextCard.value}${nextCard.suit}.`,
      {
        row: latest.row,
        position: latest.position,
        rule: rowRule,
        shots,
        matchingPlayerIds,
        replaced: true,
      },
    );
  }

  getRowRule(rowIndex: number, totalRows: number): RowRule {
    if (rowIndex === totalRows - 1) {
      return 'TOMA_SECO+REGALA_SECO';
    }
    return rowIndex % 2 === 0 ? 'TOMA' : 'REGALA';
  }

  finishGame(code: string): void {
    const room = this.roomService.getRoom(code);
    if (room.status !== 'IN_PROGRESS') {
      throw new BadRequestException('La partida no esta en curso.');
    }
    if (room.currentFlipIndex < this.getTotalPyramidCards(room)) {
      throw new BadRequestException('Todavia quedan cartas por voltear.');
    }

    room.players.forEach((player) => {
      player.hand = [];
    });
    room.pyramid = [];
    room.deck = [];
    room.currentFlipIndex = 0;
    room.pendingAction = null;
    room.log = [];
    room.status = 'LOBBY';
  }

  private getTotalPyramidCards(room: GameRoom): number {
    return room.pyramid.reduce((acc, row) => acc + row.length, 0);
  }

  private getCardByFlipIndex(
    room: GameRoom,
    flipIndex: number,
  ): { card: GameRoom['pyramid'][number][number]; row: number; position: number } | null {
    let index = 0;
    for (let row = 0; row < room.pyramid.length; row += 1) {
      for (let position = 0; position < room.pyramid[row].length; position += 1) {
        if (index === flipIndex) {
          return {
            card: room.pyramid[row][position],
            row,
            position,
          };
        }
        index += 1;
      }
    }
    return null;
  }

  private pushLog(
    room: GameRoom,
    type: GameLogEntry['type'],
    message: string,
    payload?: Record<string, unknown>,
  ): void {
    room.log.push({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type,
      message,
      timestamp: Date.now(),
      payload,
    });
  }
}
