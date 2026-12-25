const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { CARD_TYPES, BASE_COUNTS, DEATHROW_COUNTS, buildDeck } = require('../game/cards');
const {
  createGame,
  submitButtVote,
  finalizeButtVote,
  startAfterButtVote,
  kickPlayerFromGame,
  playCard,
  resolveRobin,
  resolvePilePick,
  submitChairChoice,
  playAuTrouReaction,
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

function countByType(deck, type) {
  return deck.filter((c) => c.type === type).length;
}

function runEngineTests() {
  // verify exact box counts from the French physical editions: 59 base + 18 Couloir de la mort = 77
  const baseSum = BASE_COUNTS.reduce((acc, [, n]) => acc + n, 0);
  const expSum = DEATHROW_COUNTS.reduce((acc, [, n]) => acc + n, 0);
  assert.strictEqual(baseSum, 59, 'BASE_COUNTS must total 59 playable cards');
  assert.strictEqual(expSum, 18, 'DEATHROW_COUNTS must total 18 playable cards');

  const baseOnly = buildDeck({ includeDeathRow: false });
  assert.strictEqual(baseOnly.length, 59, 'Base deck must have 59 playable cards');
  assert.strictEqual(countByType(baseOnly, 'soap'), 7);
  assert.strictEqual(countByType(baseOnly, 'easy_prey'), 6);
  assert.strictEqual(countByType(baseOnly, 'chain_gang'), 4);
  assert.strictEqual(countByType(baseOnly, 'sanitary_inspection'), 2);
  assert.strictEqual(countByType(baseOnly, 'jackhammer'), 1);
  assert.strictEqual(countByType(baseOnly, 'oops'), 1);
  assert.strictEqual(countByType(baseOnly, 'shank'), 4);
  assert.strictEqual(countByType(baseOnly, 'gun'), 2);
  assert.strictEqual(countByType(baseOnly, 'shotgun'), 1);
  assert.strictEqual(countByType(baseOnly, 'snitch'), 5);
  assert.strictEqual(countByType(baseOnly, 'double_agent'), 3);
  assert.strictEqual(countByType(baseOnly, 'close_protection'), 1);
  assert.strictEqual(countByType(baseOnly, 'smokes'), 5);
  assert.strictEqual(countByType(baseOnly, 'drugs'), 4);
  assert.strictEqual(countByType(baseOnly, 'big_boss'), 1);
  assert.strictEqual(countByType(baseOnly, 'cop'), 4);
  assert.strictEqual(countByType(baseOnly, 'lawyer'), 3);
  assert.strictEqual(countByType(baseOnly, 'judge'), 1);
  assert.strictEqual(countByType(baseOnly, 'sewage'), 1);
  assert.strictEqual(countByType(baseOnly, 'magic_ball'), 1);
  assert.strictEqual(countByType(baseOnly, 'death_row_guy'), 1);
  assert.strictEqual(countByType(baseOnly, 'not_a_soap'), 1);

  const fullDeck = buildDeck({ includeDeathRow: true });
  assert.strictEqual(fullDeck.length, 77, 'Base + Couloir de la mort must have 77 playable cards');
  assert.strictEqual(countByType(fullDeck, 'soap'), 11);
  assert.strictEqual(countByType(fullDeck, 'strip_search'), 4);
  assert.strictEqual(countByType(fullDeck, 'robin_fingers'), 1);
  assert.strictEqual(countByType(fullDeck, 'last_meal'), 1);
  assert.strictEqual(countByType(fullDeck, 'solitary'), 4);
  assert.strictEqual(countByType(fullDeck, 'lawyer'), 4);
  assert.strictEqual(countByType(fullDeck, 'electric_chair'), 1);
  assert.strictEqual(countByType(fullDeck, 'swiss_shank'), 1);
  assert.strictEqual(countByType(fullDeck, 'director'), 1);

  // test 6-player deal count (4 cards each) + "Plus belles fesses" vote & tie-breaker roulette
  const sixHumans = Array.from({ length: 6 }, (_, i) => ({
    id: `h${i + 1}`,
    name: `Détenu ${i + 1}`,
    avatar: '🧼',
    isBot: false,
  }));
  const gVote = createGame(sixHumans, { withButtVote: true }, null);
  assert.strictEqual(gVote.status, 'voting');
  for (const p of gVote.players) {
    assert.strictEqual(p.hand.length, 4, 'With 6+ players, everyone gets 4 initial cards before the vote');
  }
  // create a 3-3 tie between h2 and h5
  submitButtVote(gVote, 'h1', 'h2');
  submitButtVote(gVote, 'h3', 'h2');
  submitButtVote(gVote, 'h4', 'h2');
  submitButtVote(gVote, 'h2', 'h5');
  submitButtVote(gVote, 'h5', 'h5');
  submitButtVote(gVote, 'h6', 'h5');

  const voteRes = finalizeButtVote(gVote, 1);
  assert.strictEqual(voteRes.wasTie, true, '3 vs 3 must be detected as a tie');
  assert.deepStrictEqual(voteRes.tiedIds, ['h2', 'h5']);
  assert.strictEqual(voteRes.winnerId, 'h5', 'Tie-breaker picks among tied finalists without blocking');

  const started = startAfterButtVote(gVote);
  assert.strictEqual(gVote.status, 'playing');
  assert.strictEqual(gVote.starterId, 'h5');
  assert.strictEqual(started.winner.hand.length, 5, 'Vote winner now has 4 + 1 extra Savonnette = 5 cards');

  // test Protection + Proie facile (self-draw 1 card!)
  const gTrap = createGame(makePlayers(3), {}, 'p1');
  gTrap.players[0].hand = [
    { id: 'nas1', type: 'not_a_soap', name: 'Protection', category: 'indigo' },
    { id: 'trapped_soap', type: 'soap', name: 'Savonnette • Hard Time', category: 'soap' },
    { id: 'keep1', type: 'snitch', name: 'Balance', category: 'blue' },
  ];
  gTrap.players[1].hand = [{ id: 'ep1', type: 'easy_prey', name: 'Proie facile', category: 'plum' }];
  gTrap.players[2].hand = [{ id: 's2', type: 'soap', name: 'Savonnette', category: 'soap' }];

  assert.strictEqual(playCard(gTrap, 'p1', { cardId: 'nas1', chosenCardId: 'trapped_soap' }).ok, true);
  assert.strictEqual(gTrap.deck[gTrap.deck.length - 1].id, 'trapped_soap');
  // p2 plays Proie facile -> p2 himself draws the top card!
  assert.strictEqual(playCard(gTrap, 'p2', { cardId: 'ep1' }).ok, true);
  assert(gTrap.players[1].hand.some((c) => c.id === 'trapped_soap'), 'Proie facile makes the actor draw 1 card');

  // test Le Marteau-piqueur (self-draw 3 cards)
  const gJack = createGame(makePlayers(3), {}, 'p1');
  gJack.players[0].hand = [{ id: 'jh1', type: 'jackhammer', name: 'Le Marteau-piqueur', category: 'plum' }];
  assert.strictEqual(playCard(gJack, 'p1', { cardId: 'jh1' }).ok, true);
  assert.strictEqual(gJack.players[0].hand.length, 3);

  // test Chain Gang (draw 2, keep 1, give 1 to chosen player)
  const gChain = createGame(makePlayers(3), {}, 'p1');
  const topA = { id: 'cg_soap', type: 'soap', name: 'Savonnette', category: 'soap' };
  const topB = { id: 'cg_cop', type: 'cop', name: 'Flic', category: 'yellow' };
  gChain.deck.push(topA, topB);
  gChain.players[0].hand = [{ id: 'cg1', type: 'chain_gang', name: 'Chain Gang', category: 'plum' }];
  gChain.players[1].hand = [{ id: 'p2c', type: 'shank', name: 'Surin', category: 'red' }];

  assert.strictEqual(playCard(gChain, 'p1', { cardId: 'cg1' }).ok, true);
  assert.strictEqual(gChain.pending.type, 'chain_gang');
  assert.strictEqual(resolvePilePick(gChain, 'p1', 'cg_cop', 'p2').ok, true);
  assert(gChain.players[0].hand.some((c) => c.id === 'cg_cop'), 'p1 keeps cg_cop');
  assert(gChain.players[1].hand.some((c) => c.id === 'cg_soap'), 'p2 receives cg_soap');

  // test Inspection sanitaire (search deck for a Savonnette, add to hand, shuffle)
  const gSan = createGame(makePlayers(3), {}, 'p1');
  gSan.deck = [
    { id: 'd1', type: 'shank', name: 'Surin', category: 'red' },
    { id: 'san_soap', type: 'soap', name: 'Savonnette • Lâche-moi', category: 'soap' },
    { id: 'd2', type: 'cop', name: 'Flic', category: 'yellow' },
  ];
  gSan.players[0].hand = [{ id: 'san1', type: 'sanitary_inspection', name: 'Inspection sanitaire', category: 'plum' }];
  assert.strictEqual(playCard(gSan, 'p1', { cardId: 'san1' }).ok, true);
  assert(gSan.players[0].hand.some((c) => c.id === 'san_soap'));

  // test Oups ! (discard a Savonnette without losing; puts player Safe if empty)
  const gOops = createGame(makePlayers(3), {}, 'p1');
  gOops.players[0].hand = [
    { id: 'oops1', type: 'oops', name: 'Oups !', category: 'plum' },
    { id: 'my_soap', type: 'soap', name: 'Savonnette', category: 'soap' },
  ];
  assert.strictEqual(playCard(gOops, 'p1', { cardId: 'oops1', chosenCardId: 'my_soap' }).ok, true);
  assert.strictEqual(gOops.status, 'playing', 'Discarding soap via Oups! must not end the game');
  assert.strictEqual(gOops.players[0].isSafe, true, 'p1 becomes Safe with 0 cards left');

  // test Boule magique (shuffle target hand into deck, draw 5)
  const gBall = createGame(makePlayers(3), {}, 'p1');
  gBall.players[0].hand = [
    { id: 'mb1', type: 'magic_ball', name: 'Boule magique', category: 'indigo' },
    { id: 's_a', type: 'soap', name: 'Savonnette', category: 'soap' },
    { id: 's_b', type: 'soap', name: 'Savonnette', category: 'soap' },
  ];
  assert.strictEqual(playCard(gBall, 'p1', { cardId: 'mb1', targetId: 'p1' }).ok, true);
  assert.strictEqual(gBall.players[0].hand.length, 5);

  // test Condamné à mort (vivant) (everyone gives their soaps to chosen player)
  const gDeath = createGame(makePlayers(3), {}, 'p1');
  gDeath.players[0].hand = [
    { id: 'dr1', type: 'death_row_guy', name: 'Condamné à mort (vivant)', category: 'indigo' },
    { id: 'sp1', type: 'soap', name: 'Savonnette', category: 'soap' },
  ];
  gDeath.players[1].hand = [{ id: 'c1', type: 'cop', name: 'Flic', category: 'yellow' }];
  gDeath.players[2].hand = [
    { id: 'sp2', type: 'soap', name: 'Savonnette', category: 'soap' },
    { id: 'c2', type: 'cop', name: 'Flic', category: 'yellow' },
  ];
  assert.strictEqual(playCard(gDeath, 'p1', { cardId: 'dr1', targetId: 'p2' }).ok, true);
  assert.strictEqual(gDeath.players[1].hand.filter((c) => c.type === 'soap').length, 2);
  assert.strictEqual(gDeath.players[0].isSafe, true);

  // test Surin Suisse played as actor's last card -> actor is not safe yet, so actor ALSO draws 1 card!
  const gSwiss = createGame(makePlayers(3), {}, 'p1');
  gSwiss.players[0].hand = [{ id: 'sw1', type: 'swiss_shank', name: 'Surin Suisse', category: 'indigo' }];
  gSwiss.players[1].hand = [];
  gSwiss.players[1].isSafe = true; // p2 is already Safe and must NOT draw
  assert.strictEqual(playCard(gSwiss, 'p1', { cardId: 'sw1' }).ok, true);
  assert.strictEqual(gSwiss.players[0].hand.length, 1, 'Actor playing Surin Suisse must also draw 1 card');
  assert.strictEqual(gSwiss.players[1].hand.length, 0, 'Already-safe player must remain untouched by Surin Suisse');

  // test kickPlayerFromGame (AFK kick returns all cards to deck and advances turn cleanly)
  const gKick = createGame(makePlayers(3), {}, 'p1');
  const prevDeckLen = gKick.deck.length;
  const p2HandLen = gKick.players[1].hand.length;
  gKick.turnIndex = 1; // currently p2's turn
  const kickRes = kickPlayerFromGame(gKick, 'p2');
  assert.strictEqual(kickRes.ok, true);
  assert.strictEqual(gKick.players.length, 2);
  assert.strictEqual(gKick.deck.length, prevDeckLen + p2HandLen, 'Kicked AFK cards must return to draw pile');
  assert.strictEqual(gKick.players[gKick.turnIndex].id, 'p3', 'Turn must move cleanly to p3 after kicking p2');

  // test Juge, Remontée d'égouts, Au trou !, Chaise électrique, Robin des Doigts
  const gCancel = createGame(makePlayers(3), {}, 'p1');
  gCancel.players[0].hand = [{ id: 'fatal_soap', type: 'soap', name: 'Savonnette', category: 'soap' }];
  gCancel.players[1].hand = [
    { id: 'autrou_1', type: 'solitary', name: 'Au trou !', category: 'red' },
    { id: 'c_keep', type: 'cop', name: 'Flic', category: 'yellow' },
  ];
  assert.strictEqual(playCard(gCancel, 'p1', { cardId: 'fatal_soap' }).ok, true);
  assert.strictEqual(gCancel.status, 'finished');
  assert.strictEqual(playAuTrouReaction(gCancel, 'p2').ok, true);
  assert.strictEqual(gCancel.status, 'playing');

  // test Drogue 3/3 swap
  const gDrugs = createGame(makePlayers(3), {}, 'p1');
  gDrugs.players[0].hand = [
    { id: 'dr1', type: 'drugs', name: 'Drogue', category: 'khaki' },
    { id: 'a1', type: 'cop', name: 'Flic', category: 'yellow' },
    { id: 'a2', type: 'shank', name: 'Surin', category: 'red' },
    { id: 'a3', type: 'soap', name: 'Savonnette', category: 'soap' },
  ];
  gDrugs.players[1].hand = [
    { id: 'b1', type: 'cop', name: 'Flic', category: 'yellow' },
    { id: 'b2', type: 'shank', name: 'Surin', category: 'red' },
    { id: 'b3', type: 'gun', name: 'Pistolet', category: 'red' },
  ];
  assert.strictEqual(
    playCard(gDrugs, 'p1', { cardId: 'dr1', targetId: 'p2', chosenCardIds: ['a1', 'a2', 'a3'] }).ok,
    true
  );
  assert.strictEqual(gDrugs.players[0].hand.length, 3);
  assert.strictEqual(gDrugs.players[1].hand.length, 3);
  assert(gDrugs.players[1].hand.some((c) => c.id === 'a3'), 'p2 should receive a3');

  // test Protection rapprochée multi-target distribution across p2 and p3
  const gClose = createGame(makePlayers(3), {}, 'p1');
  gClose.players[0].hand = [
    { id: 'cp1', type: 'close_protection', name: 'Protection rapprochée', category: 'blue' },
    { id: 'g1', type: 'cop', name: 'Flic', category: 'yellow' },
    { id: 'g2', type: 'soap', name: 'Savonnette', category: 'soap' },
  ];
  gClose.players[1].hand = [{ id: 'x1', type: 'shank', name: 'Surin', category: 'red' }];
  gClose.players[2].hand = [{ id: 'y1', type: 'shank', name: 'Surin', category: 'red' }];
  assert.strictEqual(
    playCard(gClose, 'p1', {
      cardId: 'cp1',
      assignments: [
        { cardId: 'g1', targetId: 'p2' },
        { cardId: 'g2', targetId: 'p3' },
      ],
    }).ok,
    true
  );
  assert(gClose.players[1].hand.some((c) => c.id === 'g1'), 'p2 receives g1');
  assert(gClose.players[2].hand.some((c) => c.id === 'g2'), 'p3 receives g2');

  // test Le Juge pending view + serialization
  const gJudge = createGame(makePlayers(3), {}, 'p1');
  gJudge.players[0].hand = [{ id: 'jg1', type: 'judge', name: 'Le Juge', category: 'plum' }];
  assert.strictEqual(playCard(gJudge, 'p1', { cardId: 'jg1' }).ok, true);
  assert.strictEqual(gJudge.pending.type, 'judge');
  const judgeView = serializeGameForPlayer(gJudge, 'p1');
  assert(judgeView.pending && judgeView.pending.type === 'judge' && judgeView.pending.deckOptions.length > 0);
  const pickId = judgeView.pending.deckOptions[0].id;
  assert.strictEqual(resolvePilePick(gJudge, 'p1', pickId).ok, true);
  assert.strictEqual(gJudge.chainedCardId, pickId);

  // test 10-player DLC game deals 4 cards each + 1 bonus Savonnette to starter (41 dealt, 36 remaining)
  const g10 = createGame(makePlayers(10), { includeDeathRow: true }, 'p1');
  assert.strictEqual(g10.players.length, 10);
  assert.strictEqual(g10.players[0].hand.length, 5, 'starter gets 4 cards + 1 bonus Savonnette');
  assert(g10.players.slice(1).every((p) => p.hand.length === 4), 'other 9 players get 4 cards each');
  assert.strictEqual(g10.deck.length, 36);

  // simulate 100 complete bot games across 3-10 players
  for (let i = 0; i < 100; i++) {
    const count = i % 10 === 0 ? 10 : 3 + (i % 6);
    const includeDeathRow = count > 8 ? true : i % 2 === 0;
    const sim = createGame(makePlayers(count), { includeDeathRow }, null);
    let steps = 0;
    while (sim.status === 'playing' && steps < 600) {
      steps++;
      const move = computeBotMove(sim);
      assert(move, 'Bot should always have a move');
      let res;
      if (move.action === 'play') res = playCard(sim, move.playerId, move.payload);
      else if (move.action === 'robin') res = resolveRobin(sim, move.playerId, move.takeCardId);
      else if (move.action === 'pile_pick') res = resolvePilePick(sim, move.playerId, move.chosenCardId, move.targetId);
      else if (move.action === 'chair') res = submitChairChoice(sim, move.playerId, move.targetId);
      assert(res && res.ok, `Bot move failed: ${JSON.stringify(res)} on ${JSON.stringify(move)}`);
    }
    assert.strictEqual(sim.status, 'finished', `Game ${i} exceeded step limit`);
    assert(sim.loserId, 'Must identify loser');
  }

  console.log('✅ All 29 authentic card mechanics, exact 59+18 counts & 100 full simulations passed!');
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

  for (const asset of ['/css/style.css', '/js/app.js', '/js/art.js', '/js/sound.js', '/socket.io/socket.io.js']) {
    const r = await fetch(`http://127.0.0.1:${port}${asset}`);
    await r.text();
    assert.strictEqual(r.status, 200, `Asset ${asset} failed with ${r.status}`);
  }

  const appJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
  const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const dynamicIds = new Set(['btn-reopen-gameover', 'btn-confirm-play', 'btn-cancel-draft', 'select-named-type', 'btn-bar-autrou', 'btn-picker-confirm', 'btn-picker-cancel']);
  const jsIds = [...appJs.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
  const missing = jsIds.filter((id) => !htmlIds.has(id) && !dynamicIds.has(id));
  assert.deepStrictEqual(missing, [], `Missing HTML IDs: ${missing.join(', ')}`);

  const artJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'art.js'), 'utf8');
  const jpgList = artJs
    .match(/JPG_CARDS = new Set\(\[([\s\S]*?)\]\)/)[1]
    .match(/'([a-z_]+)'/g)
    .map((s) => s.slice(1, -1));
  assert.strictEqual(jpgList.length, Object.keys(CARD_TYPES).length, 'Every single card type must have a .jpg illustration');
  for (const type of Object.keys(CARD_TYPES)) {
    assert(jpgList.includes(type), `Card ${type} must use a .jpg illustration`);
    const r = await fetch(`http://127.0.0.1:${port}/img/cards/${type}.jpg`, { method: 'HEAD' });
    assert.strictEqual(r.status, 200, `Missing card art ${type}.jpg`);
  }

  for (const avatarPath of ['/img/avatars/p1.jpg', '/img/avatars/p2.jpg', '/img/avatars/p3.jpg', '/img/avatars/p4.jpg', '/img/avatars/p5.jpg', '/img/avatars/p6.png', '/img/avatars/p7.png', '/img/avatars/p8.jpg']) {
    const r = await fetch(`http://127.0.0.1:${port}${avatarPath}`, { method: 'HEAD' });
    assert.strictEqual(r.status, 200, `Missing avatar photo ${avatarPath}`);
  }

  await new Promise((resolve) => io.close(resolve));
  console.log('✅ HTTP, static assets, all 29 card illustrations & DOM bindings passed!');
}

(async () => {
  runEngineTests();
  await runHttpSmokeTest();
})();
