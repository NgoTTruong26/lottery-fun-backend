export interface IParsedTicket {
  owner: string;
  roundId: number;
  numbers: number[];
  ptype: number;
  claimed: boolean;
}
