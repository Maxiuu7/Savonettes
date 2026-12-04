const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { buildDeck } = require('../game/cards');
const {
  createGame,
  playCard,
  resolveParloir,
  submitSewageChoice,
  serializeGameForPlayer,
  computeBotMove,
} = require('../game/engine');
const { server, io } = require('../server');

function makePlayers(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Joueur ${i + 1}`,
    avatar: '🧼',
    isBot: true,
  }));
}

function runEngineTests() {
  // deck sizes match official counts
  const baseOnly = buildDeck({ includeDeathRow: false, includeDirector: false });
  assert.strictEqual(baseOnly.length, 59, 'Base deck should have 59 cards');
  assert.strictEqual(baseOnly.filter((c) => c.type === 'soap').length, 6, 'Base deck should have 6 soaps');

  const withExp = buildDeck({ includeDeathRow: true, includeDirector: false });
  assert.strictEqual(withExp.length, 77, 'Base + Couloir de la mort should have 77 cards');
  assert.strictEqual(withExp.filter((c) => c.type === 'soap').length, 10, 'Should have 10 soaps with expansion');

  const fullXl = buildDeck({ includeDeathRow: true, includeDirector: true });
  assert.strictEqual(fullXl.length, 78, 'Full XL + Director should have 78 cards');

  // 4 players = 5 cards each + 1 extra soap for starter
  const g4 = createGame(makePlayers(4), {}, null);
  for (const p of g4.players) {
    const expected = p.id === g4.starterId ? 6 : 5;
    assert.strictEqual(p.hand.length, expected);
  }

  // 6 players = 4 cards each + 1 extra soap for starter
  const g6 = createGame(makePlayers(6), {}, 'p5');
  assert.strictEqual(g6.starterId, 'p5', 'Previous loser must start next round with extra soap');
  for (const p of g6.players) {
    const expected = p.id === 'p5' ? 5 : 4;
    assert.strictEqual(p.hand.length, expected);
  }

  // soap card blocked while another card is in hand
  const starter = g6.players.find((p) => p.id === 'p5');
  starter.hand = [
    { id: 's1', type: 'soap', name: 'Savonnette', category: 'danger' },
    { id: 'a1', type: 'alibi', name: 'Alibi béton', category: 'tactic' },
  ];
  const illegalSoap = playCard(g6, 'p5', { cardId: 's1' });
  assert.strictEqual(illegalSoap.ok, false, 'Should forbid playing soap when holding non-soap');

  // playing last non-soap makes player safe, then lawyer drags them back with 5 cards
  const gLaw = createGame(makePlayers(3), {}, 'p1');
  gLaw.players[0].hand = [{ id: 'a1', type: 'alibi', name: 'Alibi béton', category: 'tactic' }];
  gLaw.players[1].hand = [
    { id: 'law1', type: 'lawyer', name: 'Avocat', category: 'special' },
    { id: 'a2', type: 'alibi', name: 'Alibi béton', category: 'tactic' },
  ];
  gLaw.players[2].hand = [{ id: 's2', type: 'soap', name: 'Savonnette', category: 'danger' }];

  assert.strictEqual(playCard(gLaw, 'p1', { cardId: 'a1' }).ok, true);
  assert.strictEqual(gLaw.players[0].isSafe, true, 'p1 should be safe with 0 cards');
  assert.strictEqual(gLaw.turnIndex, 1);

  // normal attacks cannot target safe p1
  gLaw.players[1].hand.push({ id: 'ep1', type: 'easy_prey', name: 'Proie facile', category: 'attack' });
  const illegalTargetSafe = playCard(gLaw, 'p2', { cardId: 'ep1', targetId: 'p1' });
  assert.strictEqual(illegalTargetSafe.ok, false, 'Regular attack must not target safe player');

  // lawyer CAN target safe p1 and forces 5 drawn cards
  const legalLawyer = playCard(gLaw, 'p2', { cardId: 'law1', targetId: 'p1' });
  assert.strictEqual(legalLawyer.ok, true);
  assert.strictEqual(gLaw.players[0].isSafe, false);
  assert.strictEqual(gLaw.players[0].hand.length, 5);

  // anti-cheat check: serializeGameForPlayer hides opponent hands during active play
  const viewForP1 = serializeGameForPlayer(gLaw, 'p1');
  assert.strictEqual(viewForP1.myHand.length, 5);
  for (const opp of viewForP1.players) {
    assert.strictEqual(opp.revealedEndHand, null);
    assert.strictEqual(opp.hand, undefined);
  }

  // sewage simultaneous pass test
  const gSew = createGame(makePlayers(3), {}, 'p1');
  gSew.players[0].hand = [
    { id: 'sew1', type: 'sewage', name: "Remontée d'égouts", category: 'chaos' },
    { id: 'gift1', type: 'soap', name: 'Savonnette', category: 'danger' },
  ];
  gSew.players[1].hand = [{ id: 'gift2', type: 'alibi', name: 'Alibi béton', category: 'tactic' }];
  gSew.players[2].hand = [{ id: 'gift3', type: 'maton', name: 'Maton corrompu', category: 'tactic' }];

  assert.strictEqual(playCard(gSew, 'p1', { cardId: 'sew1' }).ok, true);
  assert.strictEqual(gSew.pending.type, 'sewage');
  assert.strictEqual(submitSewageChoice(gSew, 'p1', 'gift1').waiting, true);
  assert.strictEqual(submitSewageChoice(gSew, 'p2', 'gift2').waiting, true);
  assert.strictEqual(submitSewageChoice(gSew, 'p3', 'gift3').waiting, false);
  assert.strictEqual(gSew.pending, null);
  assert.strictEqual(gSew.players[1].hand[0].id, 'gift1', 'p2 should receive p1 card');
  assert.strictEqual(gSew.players[2].hand[0].id, 'gift2', 'p3 should receive p2 card');
  assert.strictEqual(gSew.players[0].hand[0].id, 'gift3', 'p1 should receive p3 card');

  // parloir swap test
  const gPar = createGame(makePlayers(3), {}, 'p1');
  gPar.players[0].hand = [
    { id: 'par1', type: 'parloir', name: 'Parloir', category: 'exchange' },
    { id: 'bad1', type: 'soap', name: 'Savonnette', category: 'danger' },
  ];
  gPar.players[1].hand = [{ id: 'good1', type: 'alibi', name: 'Alibi béton', category: 'tactic' }];
  assert.strictEqual(playCard(gPar, 'p1', { cardId: 'par1', targetId: 'p2' }).ok, true);
  assert.strictEqual(gPar.pending.type, 'parloir');
  assert.strictEqual(serializeGameForPlayer(gPar, 'p1').pending.targetHand.length, 1);
  assert.strictEqual(serializeGameForPlayer(gPar, 'p3').pending.targetHand, null, 'Third party must not see parloir hand');
  assert.strictEqual(resolveParloir(gPar, 'p1', { giveCardId: 'bad1', takeCardId: 'good1' }).ok, true);
  assert.strictEqual(gPar.players[0].hand[0].id, 'good1');
  assert.strictEqual(gPar.players[1].hand[0].id, 'bad1');

  // simulate 60 full games with 3 to 6 bots to verify zero deadlocks or crashes
  for (let i = 0; i < 60; i++) {
    const count = 3 + (i % 4);
    const sim = createGame(makePlayers(count), { includeDeathRow: i % 2 === 0, includeDirector: true }, null);
    let safetySteps = 0;
    while (sim.status === 'playing' && safetySteps < 500) {
      safetySteps++;
      const move = computeBotMove(sim);
      assert(move, 'Bot should always have a valid move');
      let res;
      if (move.action === 'play') res = playCard(sim, move.playerId, move.payload);
      else if (move.action === 'parloir') res = resolveParloir(sim, move.playerId, move.payload);
      else if (move.action === 'sewage') res = submitSewageChoice(sim, move.playerId, move.cardId);
      assert(res && res.ok, `Bot move failed: ${JSON.stringify(res)} on ${JSON.stringify(move)}`);
    }
    assert.strictEqual(sim.status, 'finished', `Game ${i} did not finish within 500 moves`);
    assert(sim.loserId, 'Finished game must identify the single loser');
  }

  console.log('✅ Engine & 60 full game simulations passed!');
}

async function runHttpSmokeTest() {
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
  const health = await healthRes.json();
  assert.strictEqual(health.ok, true);

  const pageRes = await fetch(`http://127.0.0.1:${port}/`);
  const html = await pageRes.text();
  assert(html.includes('LÂCHE PAS LA SAVONNETTE'));

  // verify static assets & socket.io client bundle serve 200
  for (const asset of ['/css/style.css', '/js/app.js', '/js/art.js', '/js/sound.js', '/socket.io/socket.io.js']) {
    const r = await fetch(`http://127.0.0.1:${port}${asset}`);
    assert.strictEqual(r.status, 200, `Asset ${asset} failed with ${r.status}`);
  }

  // verify every DOM id referenced in app.js exists in index.html or dynamic templates
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
  const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const dynamicIds = new Set(['btn-reopen-gameover', 'btn-confirm-play', 'btn-cancel-draft']);
  const jsIds = [...appJs.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
  const missing = jsIds.filter((id) => !htmlIds.has(id) && !dynamicIds.has(id));
  assert.deepStrictEqual(missing, [], `Missing HTML IDs: ${missing.join(', ')}`);

  await new Promise((resolve) => io.close(resolve));
  console.log('✅ HTTP, static assets, Socket.IO bundle & DOM bindings passed!');
}

(async () => {
  runEngineTests();
  await runHttpSmokeTest();
})();
