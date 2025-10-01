export interface IGetRound {
  start: number;
  end: number;
}

export interface IParsedRound {
  _randomUsed: string;
  _winningNumbers: number[];
  _winningCounts: number[];
  _poolBalance: number;
  isPublicWinner: boolean;
  ptype: number;
  roundId: number;
}
