/* The house robot: Stockfish 10 (GPL-3, see stockfish-license.txt) in a worker, spoken to over UCI.
   Fish.ask(fen) starts a search; Fish.move is null until the answer arrives, then "e2e4" style.
   If the worker can't start, Fish.ok turns false and chess-robot.js falls back on its own small search. */
window.Fish=(()=>{
const F={ok:false,move:null,ask(fen){F.move=null; if(open++)w.postMessage('stop');w.postMessage('position fen '+fen);w.postMessage('go movetime 600')}}; let w, open=0; // open: answers still to come, only the last one counts
try{ w=new Worker('chess/stockfish.js'); w.onerror=()=>{F.ok=false};
  w.onmessage=e=>{const t=String(e.data); if(t==='readyok')F.ok=true; const m=t.match(/^bestmove (\S+)/); if(m&&!--open)F.move=m[1]};
  w.postMessage('uci'); w.postMessage('isready') }catch(e){}
return F})();
