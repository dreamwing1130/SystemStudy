/* Explicit-state pen board regression. Run with node tests/pen-state-rules.cjs */
'use strict';
const assert=require('node:assert/strict');
const rules=require('../src/gameplay/pens/pen-state-rules.js');
const helpers={
 sortBoard:chars=>chars.map(c=>[c]),
 makeBrushRecipes:()=>({甲:'乙'}),
 shuffleCards:chars=>chars.reverse(),
 makeChainBoard:chars=>chars
};
const game={pen:'ballpoint'};
assert.equal(rules.supports('fountain'),true);
assert.equal(rules.supports('dip'),true);
assert.equal(rules.supports('unknown'),false);
assert.equal(rules.select(game,'unknown'),false);
assert.equal(game.pen,'ballpoint');
assert.equal(rules.select(game,'fountain'),true);
assert.equal(game.pen,'fountain');
assert.equal(rules.select(game,'fountain'),false);

const fountain=rules.prepare(game,'fountain',['天','地'],helpers);
assert.equal(fountain.layoutVersion,2);
assert.deepEqual(fountain.board,['地','天']);
const saved=JSON.stringify(fountain);
assert.equal(rules.prepare(game,'fountain',['天','地'],helpers),fountain);
assert.equal(JSON.stringify(fountain),saved,'unchanged pool must not reset the board');
rules.prepare(game,'fountain',['天','玄'],helpers);
assert.deepEqual(fountain.board,['玄','天']);
assert.equal(fountain.signature,'天|玄');
const quill=rules.prepare(game,'quill',['風'],helpers);
assert.equal(quill.layoutVersion,4);
assert.deepEqual(quill.board,[['風']]);
quill.board=[[]];
rules.prepare(game,'quill',['風'],helpers);
assert.deepEqual(quill.board,[['風']],'cleared quill board should regenerate');
const brush=rules.prepare(game,'brush',['毛'],helpers);
assert.equal(brush.layoutVersion,3);
assert.equal(brush.board.length,30);
assert.equal(brush.recipes.甲,'乙');
brush.board[0]={c:'木'};
rules.prepare(game,'brush',['毛'],helpers);
assert.equal(brush.board[0].c,'木','brush board must not reset during render preparation');
assert.equal(game.penStates.fountain,fountain,'other pen boards remain intact');
assert.equal(game.penStates.quill,quill,'other pen boards remain intact');
const untouched=JSON.stringify(game);
assert.equal(rules.needsReset(brush,'brush',['毛']),false);
assert.equal(JSON.stringify(game),untouched,'pure reset predicate must not mutate state');
console.log('OK explicit pen-state rules for fountain, quill and brush');
