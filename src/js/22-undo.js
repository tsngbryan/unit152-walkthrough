/* ---------- undo ---------- */
let undoS=[],redoS=[];
const snapshot=()=>JSON.stringify([state.items,state.out,state.lay||'']),restore=t=>{const[items,out,lay]=JSON.parse(t),moved=out.join()!==state.out.join();state.items=items;state.out=out;if(lay!==(state.lay||'')){state.lay=lay;drawLay()}if(moved)rewall();else rebuildAll()};
const drawUndo=()=>{$('undo').disabled=!undoS.length;$('redo').disabled=!redoS.length;if(editing)drawCount()};
function pushUndo(s){undoS.push(s);if(undoS.length>60)undoS.shift();redoS=[];queueMicrotask(drawUndo)}
function undo(){if(!undoS.length)return;redoS.push(snapshot());restore(undoS.pop());persist();drawUndo()}
function redo(){if(!redoS.length)return;undoS.push(snapshot());restore(redoS.pop());persist();drawUndo()}

