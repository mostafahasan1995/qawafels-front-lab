import { describe, expect, it, vi } from 'vitest';
import { subscribeAuctionPrice } from './auctionPriceStore';
function socketMock() {
 const handlers = new Map<string, Set<(...args: any[])=>void>>();
 return { connected: true, emit: vi.fn(), connect: vi.fn(),
 on: (event: string, fn: (...args:any[])=>void) => { if(!handlers.has(event)) handlers.set(event,new Set()); handlers.get(event)!.add(fn); },
 off: (event: string, fn: (...args:any[])=>void) => { handlers.get(event)?.delete(fn); },
 receive: (event:string, payload?: unknown) => handlers.get(event)?.forEach(fn=>fn(payload)),
 };
}
describe('auction card prices',()=>{
 it('shares rooms, updates only matching cards and restores a fresh snapshot after reconnect',()=>{
  const socket=socketMock(), first=vi.fn(), duplicate=vi.fn(), other=vi.fn();
  const stop=subscribeAuctionPrice(socket,'a',first), stopDuplicate=subscribeAuctionPrice(socket,'a',duplicate), stopOther=subscribeAuctionPrice(socket,'b',other);
  expect(socket.emit.mock.calls.filter(([e,p])=>e==='auction:join'&&p.auctionId==='a')).toHaveLength(1);
  socket.receive('auction:state',{auctionId:'a',currentPrice:65000});
  socket.receive('bid:created',{auctionId:'a',amount:67000});
  socket.receive('bid:created',{auctionId:'a',amount:66000});
  expect(first).toHaveBeenLastCalledWith(67000);expect(duplicate).toHaveBeenLastCalledWith(67000);expect(other).not.toHaveBeenCalled();
  stop();expect(socket.emit).not.toHaveBeenCalledWith('auction:leave',{auctionId:'a'});
  socket.receive('connect');socket.receive('auction:state',{auctionId:'a',currentPrice:68000});expect(duplicate).toHaveBeenLastCalledWith(68000);
  socket.receive('auction:closed',{auctionId:'a',finalPrice:69000});expect(duplicate).toHaveBeenLastCalledWith(69000);
  stopDuplicate();stopOther();const count=duplicate.mock.calls.length;socket.receive('bid:created',{auctionId:'a',amount:70000});expect(duplicate).toHaveBeenCalledTimes(count);
 });
});
