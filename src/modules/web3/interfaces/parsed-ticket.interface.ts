export interface IGetTicket {
  start: number;
  end: number;
}

export interface IParsedTicket {
  owner: string;
  roundId: number;
  numbers: number[];
  ptype: number;
  claimed: boolean;
  buyTime: number;
}
