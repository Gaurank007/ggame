/* Shared simulation for the browser build and the authoritative WebSocket server. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NeonKites = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Every gameplay tuning value lives here. UI-only styling values stay in index.html.
  const SETTINGS = Object.freeze({
    gameTitle: 'NEON VANGUARD',
    version: '1.0.0',
    rosterSize: 8, teamSize: 4, playerSpeed: 280, acceleration: 7, worldSize: 3200,
    arenaStartSize: 2800, arenaEndSize: 620, arenaShrinkSeconds: 300,
    suddenDeathShrinkPerSecond: 28, zoneDamagePerSecond: 12,
    bulletSpeed: 760, bulletDamage: 14, fireInterval: 0.22, bulletRange: 820,
    bulletRadius: 5, kiteRadius: 19, shipScale: 1.7, baseHealth: 100, regenDelay: 25,
    regenMaxHealthPercentPerSecond: 0.01, skillPointRegenPerSecond: 1,
    skillReadyRingRadius: 35, skillReadyRingPulseSeconds: 1.2, skillReadyIconOffset: 68,
    skillHudMaxCostMultiplier: 2, droneOrbitRadius: 28, droneOrbitSpeed: 2.4,
    dronePulseInterval: 2, dronePulseDuration: 0.7, dronePulseRadius: 56,
    droneSize: 4, respawnSeconds: 3, spawnShieldSeconds: 2,
    bulwarkRadius: 329 * 0.7, bulwarkRadiusOld: 329, bulwarkShotgunRange: 360, bulwarkShotgunConeRadians: 0.22, maxSameClassPerTeam: 2,
    aegisTickIntervalSeconds: 0.1, aegisDoublingIntervalSeconds: 1, aegisMaxDoublings: Infinity,
    aegisAimAssist: 0.5, aegisLockedAimAssist: 0.8, aegisAcquireCone: 15,
    aegisLockRange: 574, aegisLockBreakAngle: 60, aegisRelockImmunity: 0.75,
    aegisHitMargin: 3, aegisBeamWidth: 6, aegisBeamMaxWidth: 16,
    aegisBeamWidthPerDoubling: 1.5, aegisHealRange: 300, aegisHealSelfPercent: 25,
    aegisHealSelfFallbackPercent: 50, aegisHealPulseSeconds: 0.75, aegisHealParticleCount: 14,
    aegisResetOnTargetChange: true,
    specterBindRange: 420, eclipseBurnDamagePerSecond: 2, eclipseBurnDuration: 4,
    eclipseWeaknessDuration: 4, weaknessMultipliers: Object.freeze({ aegis: 2, bulwark: 1.25, specter: 1.25, eclipse: 1.25 }),
    specterBulletDamagePercent: 15, bulwarkPelletDamagePercent: 6, bulwarkPellets: 6,
    bulwarkChargeTime: 3, aegisLaserDamagePercent: 1,
    energyEnabled: true, energyMax: 100, energyRegen: 45, emptyEnergyRecoveryThreshold: 10,
    energySpecterShot: 0.62, energyBulwarkShot: 0.9, energyAegisBeamPerSecond: 4,
    energyEclipseVolley: 5.5, energyDash: 0, energyRegenDelay: 0.25, emptyEnergyFireRate: 0.5,
    eclipseAutoAim: 0.5, eclipseAimCone: 30, eclipseHexLifetime: 1.5, eclipseHomingTurnRate: 2.5,
    eclipseVolleyDelaySeconds: 0.12, eclipseSkillRange: 320,
    assistWindow: 8, assistPoints: 0.25, killStreakWindow: 5,
    scoreTarget: 15, teamScoreTarget: 30, match5Seconds: 300, match10Seconds: 600,
    hillMoveSeconds: 30, hillRadius: 150, hillPointInterval: 1,
    botReactionSeconds: 0.26, botAimError: 0.16, botFireDiscipline: 0.72, botTargetFocusPenalty: 320,
    botEasyReaction: 0.62, botEasyAimError: 0.42, botEasyDiscipline: 0.48,
    botHardReaction: 0.12, botHardAimError: 0.055, botHardDiscipline: 0.92,
    dashSpeedMultiplier: 2.8, dashDuration: 0.18, dashCooldown: 1.5,
    damageNumberSeconds: 0.8, networkParticleLimit: 24,
    killFeedSeconds: 5, particleCap: 240, hitParticles: 7, deathParticles: 30,
    screenShakeHit: 6, screenShakeKill: 12, musicBaseBpm: 88, musicMaxBpm: 148,
    musicVolume: 0.12, soundVolume: 0.26, minimapSize: 154,
    passivesAffectOwner: false,
    serverTickRate: 30, snapshotRate: 20,
    spawnSafeDistance: 440, spawnShieldAlpha: 0.45,
    worldEdgeMargin: 80, safeSpawnMargin: 260, spawnSearchAttempts: 24,
    botReactionJitterMinimum: 0.7, botReactionJitterMaximum: 1.3,
    botBorderMargin: 220, botFarTargetDistance: 420, botCloseTargetDistance: 220,
    botRetreatAmount: 0.7, botStrafeAmount: 0.75, botStrafeChangeChance: 0.18,
    botAttackRange: 680, bulletMuzzleOffset: 28, muzzleFlashSeconds: 0.065,
    damageAmplificationCap: 2.5, movementSlowCap: 0.85, attackSpeedReductionCap: 0.5,
    energyModifierCap: 0.5, shipCollisionRadii: Object.freeze({
      specter: 16, bulwark: 25, aegis: 18, eclipse: 19, phantom: 16, nexus: 21, onslaught: 19, surge: 18
    }),
    phantomSpreadRadians: 0.14, phantomProjectileSpeed: 900, phantomAfterimageSeconds: 0.75,
    phantomArraySeconds: 4, phantomCopyCount: 2, phantomCopyDelay: 0.18, phantomSwapSeconds: 0.35,
    phantomTargetDisruptionSeconds: 0.5, phantomAimReduction: 0.15,
    nexusProjectileDamagePercent: 9, nexusEnergyCost: 4, nexusProjectileSpeed: 525, nexusProjectileRange: 1300,
    nexusSlowPercent: 0.2, nexusSlowSeconds: 1.5, nexusFieldRange: 350, nexusFieldRadius: 300,
    nexusFieldSeconds: 4, nexusPullMaxSpeed: 180, nexusPullStrengthMultiplier: 4, nexusDashPullFactor: 0.4,
    nexusPassivePullSeconds: 0.75, nexusPassiveSpeedPerStack: 0.03, nexusPassiveAttackPerStack: 0.03,
    nexusPassiveStacks: 3, nexusPassiveSeconds: 2,
    onslaughtChargeMinimum: 0.5, onslaughtChargeMaximum: 2, onslaughtDamageMinimum: 8,
    onslaughtDamageMaximum: 22, onslaughtProjectileSpeed: 900, onslaughtProjectileRange: 3200 * Math.SQRT2,
    onslaughtEnergyMinimum: 4, onslaughtEnergyMaximum: 12, onslaughtLongRange: 800,
    onslaughtLongRangeBonus: 0.1, onslaughtPrecisionRadius: 8, onslaughtPrecisionBonus: 0.15,
    onslaughtDeadeyeSeconds: 2, onslaughtDeadeyeRoundInterval: 0.5, onslaughtDeadeyeRoundCount: 4,
    onslaughtDeadeyeRoundDamageMinimum: 50, onslaughtDeadeyeRoundDamageMaximum: 60,
    onslaughtDeadeyeSplashMultiplier: 0.4, onslaughtDeadeyeSplashRadius: 120,
    onslaughtOverchargeSeconds: 2, onslaughtOverchargeAttackSpeed: 0.1,
    onslaughtEnergyDiscount: 0.2,
    surgeProjectileDamagePercent: 1.5, surgeProjectileInterval: 0.12, surgeProjectileSpeed: 650,
    surgeProjectileRange: 500, surgeEnergyCost: 1.1, surgeHitBonusEvery: 5,
    surgeHitBonusDamagePercent: 3, surgeEnergyRestoreEvery: 10, surgeEnergyRestore: 4,
    surgeBonusEnergyRestore: 2, surgeBonusEnergyLimit: 2, surgeFieldRadius: 340, surgeFieldSeconds: 5,
    surgeEnemyEnergyCostIncrease: 0.4, surgeEnemyRegenReduction: 0.3, surgeEnemyAttackSpeedReduction: 0.2,
    surgeAllyEnergyCostReduction: 0.1, surgeAllyRegenIncrease: 0.2,
    particleMinimumSpeed: 50, particleSpeedRange: 260, particleMinimumLife: 0.35,
    particleLifeRange: 0.5, particleMaximumLife: 0.85, killFeedLimit: 5,
    damageNumberYOffset: 30, damageNumberRiseSpeed: 24, speedBoostMultiplier: 1.45,
    trailLifeSeconds: 0.4, trailPointLimit: 8, suddenDeathMinimumSize: 180,
    hillSpawnMargin: 420, minimumTeamSize: 2, maximumTeamSize: 4,
    minimumTargetScore: 3, maximumTargetScore: 100
  });
  const CLASSES = Object.freeze({
    specter: Object.freeze({ id: 'specter', name: 'Specter', icon: 'S', archetype: 'Fast skirmisher / disruptor', color: '#b778ff', healthMultiplier: 0.5, movementMultiplier: 1.5, attackMultiplier: 1.2, resistancePercent: 0, attackSpeedMultiplier: 1.5, weapon: 'standard', weaponDamagePercent: SETTINGS.specterBulletDamagePercent, skillCost: 15, skill: 'bind', skillDurationSeconds: 4, passiveAttackSpeedPerStack: 0.05 }),
    bulwark: Object.freeze({ id: 'bulwark', name: 'Bulwark', icon: 'B', archetype: 'Tank / close-range area control', color: '#ff9b45', healthMultiplier: 4, movementMultiplier: 0.6, attackMultiplier: 1, resistancePercent: 0, attackSpeedMultiplier: 1, weapon: 'shotgun', weaponDamagePercent: SETTINGS.bulwarkPelletDamagePercent, pellets: SETTINGS.bulwarkPellets, shotgunRange: SETTINGS.bulwarkShotgunRange, shotgunConeRadians: SETTINGS.bulwarkShotgunConeRadians, skillCost: 30, skill: 'nuclear', skillRadius: SETTINGS.bulwarkRadius, skillChargeSeconds: SETTINGS.bulwarkChargeTime, skillSlowMultiplier: 0.2, passiveSpawnShieldLayers: 1 }),
    aegis: Object.freeze({ id: 'aegis', name: 'Aegis', icon: 'A', archetype: 'Support / sustained single-target damage', color: '#52f3d0', healthMultiplier: 1, movementMultiplier: 1.1, attackMultiplier: 0.7, resistancePercent: 20, attackSpeedMultiplier: 1, weapon: 'laser', laserTickIntervalSeconds: SETTINGS.aegisTickIntervalSeconds, laserBaseDamagePercent: SETTINGS.aegisLaserDamagePercent, laserDamageDoublingPerSecond: 1, laserMaxDoublings: SETTINGS.aegisMaxDoublings, skillCost: 15, skill: 'heal', skillHealPercent: 50, passiveSkillPointRegenPerStack: 0.1 }),
    eclipse: Object.freeze({ id: 'eclipse', name: 'Eclipse', icon: 'E', archetype: 'Volley attacker / debuffer', color: '#ff4fd8', healthMultiplier: 1, movementMultiplier: 0.85, attackMultiplier: 0.9, resistancePercent: 20, attackSpeedMultiplier: 1, weapon: 'hex-volley', volleyProjectiles: 4, volleyDamageBase: 2, volleyDelaySeconds: SETTINGS.eclipseVolleyDelaySeconds, skillCost: 20, skill: 'nanobot-hex', skillRange: SETTINGS.eclipseSkillRange, skillTargetCount: 2, nanoDamagePercentPerSecond: SETTINGS.eclipseBurnDamagePerSecond, nanoDurationSeconds: SETTINGS.eclipseBurnDuration, passiveKillInvisibilitySeconds: 3, passiveKillSpeedMultiplier: 1.15 }),
    phantom: Object.freeze({ id: 'phantom', name: 'Phantom', icon: 'P', archetype: 'Deception / precision assassin', color: '#b8a1ff', healthMultiplier: 0.7, movementMultiplier: 1.3, attackMultiplier: 1.3, resistancePercent: 0, attackSpeedMultiplier: 1, weapon: 'phase-needles', weaponDamagePercent: 2, pellets: 3, skillCost: 20, skill: 'phantom-array', passive: 'afterimage' }),
    nexus: Object.freeze({ id: 'nexus', name: 'Nexus', icon: 'N', archetype: 'Spatial control specialist', color: '#67d8ff', healthMultiplier: 1.3, movementMultiplier: 0.8, attackMultiplier: 1, resistancePercent: 15, attackSpeedMultiplier: 0.8, weapon: 'gravity-orb', weaponDamagePercent: SETTINGS.nexusProjectileDamagePercent, skillCost: 25, skill: 'singularity' }),
    onslaught: Object.freeze({ id: 'onslaught', name: 'Onslaught', icon: 'O', archetype: 'Precision siege attacker', color: '#ff795e', healthMultiplier: 0.65, movementMultiplier: 0.7, attackMultiplier: 1.45, resistancePercent: 0, attackSpeedMultiplier: 0.45, weapon: 'rail-lance', weaponDamagePercent: SETTINGS.onslaughtDamageMinimum, skillCost: 30, skill: 'deadeye' }),
    surge: Object.freeze({ id: 'surge', name: 'Surge', icon: 'U', archetype: 'Energy manipulation specialist', color: '#62f0a5', healthMultiplier: 0.9, movementMultiplier: 1, attackMultiplier: 1.15, resistancePercent: 10, attackSpeedMultiplier: 1.1, weapon: 'arc-repeater', weaponDamagePercent: SETTINGS.surgeProjectileDamagePercent, skillCost: 20, skill: 'overload-network' })
  });
  const SHIP_COLORS = Object.freeze([
    Object.freeze({ id: 'ion-cyan', name: 'Ion Cyan', value: '#32dcff' }),
    Object.freeze({ id: 'solar-amber', name: 'Solar Amber', value: '#ffb52e' }),
    Object.freeze({ id: 'plasma-violet', name: 'Plasma Violet', value: '#b58cff' }),
    Object.freeze({ id: 'reactor-lime', name: 'Reactor Lime', value: '#b7f34a' }),
    Object.freeze({ id: 'flare-coral', name: 'Flare Coral', value: '#ff684f' }),
    Object.freeze({ id: 'pulse-blue', name: 'Pulse Blue', value: '#548dff' }),
    Object.freeze({ id: 'nova-pink', name: 'Nova Pink', value: '#ff5fa8' }),
    Object.freeze({ id: 'star-white', name: 'Star White', value: '#f1f5ff' })
  ]);
  const TEAM_COLORS = ['#00f0ff', '#ff286f'];
  function normalizeShipColor(color) {
    return SHIP_COLORS.some(option => option.value === color) ? color : SHIP_COLORS[0].value;
  }
  function fireDeadeyeRound(game, owner, target) {
    const angle = Math.atan2(target.y - owner.y, target.x - owner.x);
    const x = owner.x + Math.cos(angle) * SETTINGS.bulletMuzzleOffset;
    const y = owner.y + Math.sin(angle) * SETTINGS.bulletMuzzleOffset;
    const directDamage = Math.floor(Math.random() *
      (SETTINGS.onslaughtDeadeyeRoundDamageMaximum -
        SETTINGS.onslaughtDeadeyeRoundDamageMinimum + 1)) +
      SETTINGS.onslaughtDeadeyeRoundDamageMinimum;
    const splashDamage = directDamage * SETTINGS.onslaughtDeadeyeSplashMultiplier;
    game.bullets.push({
      type: PROJECTILE_TYPES.EXPLOSIVE, x, y,
      vx: Math.cos(angle) * SETTINGS.onslaughtProjectileSpeed,
      vy: Math.sin(angle) * SETTINGS.onslaughtProjectileSpeed,
      angle, owner: owner.id, classId: 'onslaught', team: owner.team, color: owner.color,
      distance: 0, range: SETTINGS.onslaughtProjectileRange, globalRange: true,
      bounces: 0, damage: directDamage, areaDamage: splashDamage,
      explosionRadius: SETTINGS.onslaughtDeadeyeSplashRadius,
      homingTargetId: target.id, homingTurnRate: SETTINGS.eclipseHomingTurnRate,
      deadeyeRound: true
    });
    owner.shots++;
  }
  const HULL_POINTS = Object.freeze({
    specter: Object.freeze([[18, 0], [4, 4], [-10, 6], [-14, 2], [-14, -2], [-10, -6], [4, -4]]),
    bulwark: Object.freeze([[16, 0], [8, 8], [-6, 10], [-14, 6], [-16, 0], [-14, -6], [-6, -10], [8, -8]]),
    aegis: Object.freeze([[14, 0], [9, 5], [2, 8], [-8, 7], [-12, 0], [-8, -7], [2, -8], [9, -5]]),
    eclipse: Object.freeze([[16, 0], [6, 6], [-4, 8], [-10, 4], [-12, 0], [-10, -4], [-4, -8], [6, -6]]),
    phantom: Object.freeze([[20, 0], [5, 5], [-10, 4], [-15, 0], [-10, -4], [5, -5]]),
    nexus: Object.freeze([[17, 0], [9, 7], [0, 10], [-10, 8], [-15, 0], [-10, -8], [0, -10], [9, -7]]),
    onslaught: Object.freeze([[22, 0], [4, 4], [-10, 4], [-17, 2], [-17, -2], [-10, -4], [4, -4]]),
    surge: Object.freeze([[18, 0], [7, 7], [-8, 7], [-14, 0], [-8, -7], [7, -7]])
  });
  const PROJECTILE_TYPES = Object.freeze({ DIRECT: 'direct', PIERCING: 'piercing', BEAM: 'beam', EXPLOSIVE: 'explosive', AREA: 'area' });
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const wrapAngle = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const randomPoint = (game, margin = SETTINGS.worldEdgeMargin) => {
    const h = Math.max(40, game.arenaSize / 2 - margin);
    return { x: (Math.random() * 2 - 1) * h, y: (Math.random() * 2 - 1) * h };
  };
  const enemy = (a, b, mode) => mode === 'ffa' ? a.id !== b.id : a.team !== b.team;
  const maxSP = player => (CLASSES[player.classId] || CLASSES.specter).skillCost;
  function startingSP(game, player) {
    const cls = CLASSES[player.classId] || CLASSES.specter;
    const aegisAllies = game.players.filter(q => q.alive && q.id !== player.id && q.team === player.team && q.classId === 'aegis').length;
    return cls.skillCost * (0.2 + aegisAllies * 0.05);
  }
  function refreshTeamShields(game, team) {
    const layers = game.players.filter(player => player.alive && player.team === team && player.classId === 'bulwark').length *
      CLASSES.bulwark.passiveSpawnShieldLayers;
    for (const player of game.players) {
      if (player.team === team) player.shieldLayers = player.classId === 'bulwark'
        ? 0 : Math.min(SETTINGS.maxSameClassPerTeam, layers);
    }
  }
  function addTimedEffect(player, effect) {
    if (!Array.isArray(player.effects)) player.effects = [];
    const current = player.effects.find(item => item.type === effect.type && item.sourceId === effect.sourceId);
    if (current) Object.assign(current, effect);
    else player.effects.push(effect);
  }
  function removeTimedEffects(player, predicate) {
    if (Array.isArray(player.effects)) player.effects = player.effects.filter(effect => !predicate(effect));
  }
  function activeEffects(player, time, category = null) {
    return (player.effects || []).filter(effect => effect.expiresAt > time && (!category || effect.category === category));
  }
  function movementSlow(player, time) {
    let total = activeEffects(player, time, 'movementSlow').reduce((sum, effect) => sum + effect.amount, 0);
    if (player.slowUntil > time && !activeEffects(player, time, 'movementSlow').length) total += 0.8;
    return clamp(total, 0, SETTINGS.movementSlowCap);
  }
  function energyModifiers(game, player) {
    let costChange = activeEffects(player, game.time, 'energyCost').reduce((sum, effect) => sum + effect.amount, 0);
    let regenChange = activeEffects(player, game.time, 'energyRegen').reduce((sum, effect) => sum + effect.amount, 0);
    const fields = game.fields.filter(field => field.type === 'overload-network' && field.expiresAt > game.time &&
      field.ownerId !== player.id && distance(field, player) <= field.radius).sort((a, b) => distance(a, player) - distance(b, player));
    const field = fields[0];
    if (field) {
      if (field.team === player.team) {
        costChange -= SETTINGS.surgeAllyEnergyCostReduction;
        regenChange += SETTINGS.surgeAllyRegenIncrease;
      } else {
        costChange += SETTINGS.surgeEnemyEnergyCostIncrease;
        regenChange -= SETTINGS.surgeEnemyRegenReduction;
      }
    }
    return {
      cost: clamp(1 + costChange, 1 - SETTINGS.energyModifierCap, 1 + SETTINGS.energyModifierCap),
      regen: Math.max(0, 1 + Math.max(-SETTINGS.energyModifierCap, regenChange))
    };
  }
  function surgeMovementInverted(game, player) {
    return game.fields.some(field => field.type === 'overload-network' && field.expiresAt > game.time &&
      field.ownerId !== player.id && enemy(field, player, game.config.mode) &&
      distance(field, player) <= field.radius);
  }
  function damageAmplification(game, victim, attacker, modifiers = []) {
    let multiplier = modifiers.reduce((product, value) => product * value, 1);
    if (attacker) {
      const effects = activeEffects(victim, game.time, 'damageAmplification');
      for (const effect of effects) {
        multiplier *= effect.classMultipliers?.[attacker.classId] || effect.multiplier || 1;
      }
      if (victim.weaknessUntil > game.time && !effects.some(effect => effect.type === 'eclipse-weakness')) {
        multiplier *= SETTINGS.weaknessMultipliers[attacker.classId] || SETTINGS.weaknessMultipliers.eclipse;
      }
    }
    return clamp(multiplier, 1, SETTINGS.damageAmplificationCap);
  }
  function attackRate(game, player, cls) {
    const specters = game.players.filter(other => other.alive && other.team === player.team &&
      other.id !== player.id && other.classId === 'specter').length;
    const reductions = activeEffects(player, game.time, 'attackSpeedReduction')
      .reduce((sum, effect) => sum + effect.amount, 0);
    let multiplier = cls.attackSpeedMultiplier *
      (1 + Math.min(SETTINGS.maxSameClassPerTeam, specters) * CLASSES.specter.passiveAttackSpeedPerStack) *
      (1 + (player.classId === 'nexus' ? player.nexusStacks : 0) * SETTINGS.nexusPassiveAttackPerStack);
    if (player.classId === 'onslaught' && player.onslaughtOverchargeUntil > game.time) {
      multiplier *= 1 + SETTINGS.onslaughtOverchargeAttackSpeed;
    }
    if (game.fields.some(field => field.type === 'overload-network' && field.expiresAt > game.time &&
        enemy(field, player, game.config.mode) && distance(field, player) <= field.radius)) {
      multiplier *= 1 - SETTINGS.surgeEnemyAttackSpeedReduction;
    }
    return multiplier * (1 - clamp(reductions, 0, SETTINGS.attackSpeedReductionCap));
  }
  function aimAssistForTarget(target, base, time) {
    if (target.classId !== 'phantom') return base;
    if ((target.phantomDisruptedUntil || 0) > time) return 0;
    if ((target.phantomAfterimageUntil || 0) > time) return base * (1 - SETTINGS.phantomAimReduction);
    return base;
  }
  function isInSingularity(game, target) {
    return game.fields.some(field => field.type === 'singularity' && field.expiresAt > game.time &&
      enemy(field, target, game.config.mode) && distance(field, target) <= field.radius);
  }
  function cancelOnslaughtCharge(game, player, refundFraction = 0) {
    if (player.onslaughtChargeStartedAt == null) return false;
    player.energy = Math.min(SETTINGS.energyMax, player.energy + player.onslaughtChargeEnergySpent * refundFraction);
    player.onslaughtChargeStartedAt = null;
    player.onslaughtChargeTime = 0;
    player.onslaughtChargeEnergySpent = 0;
    player.onslaughtChargeBlockedUntilRelease = true;
    if (player.energy >= SETTINGS.emptyEnergyRecoveryThreshold) player.emptyEnergyMode = false;
    return true;
  }
  function cancelBulwarkCharge(game, player) {
    if (!(player.nuclearAt > game.time)) return false;
    player.nuclearAt = 0;
    for (const target of game.players) {
      removeTimedEffects(target, effect => effect.type === 'bulwark-slow' && effect.sourceId === player.id);
      target.slowUntil = Math.max(0, ...(target.effects || []).filter(effect => effect.category === 'movementSlow')
        .map(effect => effect.expiresAt));
    }
    return true;
  }
  function interruptActiveActions(game, player, type) {
    let interrupted = false;
    if ((type === 'damage' || type === 'heavy' || type === 'displacement') &&
        player.onslaughtChargeStartedAt != null) {
      interrupted = cancelOnslaughtCharge(game, player, type === 'damage' ? 0.5 : 0) || interrupted;
    }
    if ((type === 'heavy' || type === 'displacement') && player.nuclearAt > game.time) {
      interrupted = cancelBulwarkCharge(game, player) || interrupted;
    }
    return interrupted;
  }
  function targetableShips(game) {
    return game.players.filter(player => player.alive).concat(
      game.decoys.filter(decoy => decoy.expiresAt > game.time && decoy.alive)
    );
  }
  function nearestOnslaughtTarget(game, owner) {
    return targetableShips(game).filter(target => target.alive && enemy(owner, target, game.config.mode) &&
      (target.invisibleUntil || 0) <= game.time &&
      distance(owner, target) <= SETTINGS.onslaughtProjectileRange)
      .sort((a, b) => distance(owner, a) - distance(owner, b))[0] || null;
  }
  function resolveDecoyHit(game, decoy) {
    if (!decoy?.id) return false;
    game.decoys = game.decoys.filter(item => item.id !== decoy.id);
    addParticles(game, decoy.x, decoy.y, decoy.color, SETTINGS.hitParticles);
    return true;
  }
  function hullVertices(player, scale = SETTINGS.shipScale) {
    const points = HULL_POINTS[player.classId] || HULL_POINTS.specter;
    const angle = player.angle + (player.bank || 0), cos = Math.cos(angle), sin = Math.sin(angle);
    return points.map(([x, y]) => ({ x: player.x + (x * cos - y * sin) * scale, y: player.y + (x * sin + y * cos) * scale }));
  }
  function pointInPolygon(point, vertices) {
    let inside = false;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
      const a = vertices[i], b = vertices[j];
      if ((a.y > point.y) !== (b.y > point.y) &&
          point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function segmentIntersectionParameter(start, end, a, b) {
    const rx = end.x - start.x, ry = end.y - start.y, sx = b.x - a.x, sy = b.y - a.y;
    const denominator = rx * sy - ry * sx;
    if (Math.abs(denominator) < 1e-10) return null;
    const qx = a.x - start.x, qy = a.y - start.y;
    const t = (qx * sy - qy * sx) / denominator, u = (qx * ry - qy * rx) / denominator;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
  }
  function segmentNearPoint(startX, startY, endX, endY, point, radius) {
    return point.x >= Math.min(startX, endX) - radius &&
      point.x <= Math.max(startX, endX) + radius &&
      point.y >= Math.min(startY, endY) - radius &&
      point.y <= Math.max(startY, endY) + radius;
  }
  function projectPointToSegment(point, start, end) {
    const dx = end.x - start.x, dy = end.y - start.y, lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared ? clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1) : 0;
    const x = start.x + dx * t, y = start.y + dy * t;
    return { t, distanceSquared: (point.x - x) ** 2 + (point.y - y) ** 2 };
  }
  function segmentPolygonHit(start, end, vertices, margin = 0) {
    if (pointInPolygon(start, vertices)) return 0;
    let nearest = null;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    for (let i = 0; i < vertices.length; i++) {
      const a = vertices[i], b = vertices[(i + 1) % vertices.length];
      const intersection = segmentIntersectionParameter(start, end, a, b);
      if (intersection != null) {
        nearest = nearest == null ? intersection : Math.min(nearest, intersection);
        continue;
      }
      if (margin <= 0) continue;
      const candidates = [
        { t: 0, d2: projectPointToSegment(start, a, b).distanceSquared },
        { t: 1, d2: projectPointToSegment(end, a, b).distanceSquared },
        { t: projectPointToSegment(a, start, end).t, d2: projectPointToSegment(a, start, end).distanceSquared },
        { t: projectPointToSegment(b, start, end).t, d2: projectPointToSegment(b, start, end).distanceSquared }
      ].sort((x, y) => x.d2 - y.d2);
      if (candidates[0].d2 <= margin * margin) {
        const t = length ? Math.max(0, candidates[0].t - margin / length) : 0;
        nearest = nearest == null ? t : Math.min(nearest, t);
      }
    }
    return nearest;
  }

  function normalizeConfig(config = {}) {
    let mode = config.mode === 'teams' || config.mode === 'team' ? 'teams' : 'ffa';
    const kind = ['last-kite', 'last-team', 'koth', 'training'].includes(config.kind) ? config.kind : 'deathmatch';
    if (kind === 'last-team' || kind === 'koth' || kind === 'training') mode = 'teams';
    if (kind === 'last-kite') mode = 'ffa';
    const length = ['5', '10', 'score'].includes(String(config.length)) ? String(config.length) : '5';
    const defaultScoreTarget = mode === 'teams' ? SETTINGS.teamScoreTarget : SETTINGS.scoreTarget;
    return { mode, kind, length, difficulty: ['easy', 'normal', 'hard'].includes(config.difficulty) ? config.difficulty : 'normal',
      teamSize: clamp(Number(config.teamSize) || SETTINGS.teamSize, SETTINGS.minimumTeamSize, SETTINGS.maximumTeamSize), targetScore: clamp(Number(config.targetScore) || defaultScoreTarget, SETTINGS.minimumTargetScore, SETTINGS.maximumTargetScore),
      shipScale: clamp(Number(config.shipScale) || SETTINGS.shipScale, 1, 2.4),
      botsEnabled: config.botsEnabled !== false, energyEnabled: config.energyEnabled !== false,
      botCount: config.botCount != null && Number.isFinite(Number(config.botCount)) ? clamp(Math.floor(Number(config.botCount)), 0, SETTINGS.rosterSize - 1) : null };
  }

  function createPlayer(id, name, team, isBot, color, difficulty, classId = 'specter') {
    const cls = CLASSES[classId] || CLASSES.specter;
    return { id, name, team, isBot, color, difficulty, x: 0, y: 0, vx: 0, vy: 0, angle: 0, bank: 0,
      classId: cls.id, maxHealth: SETTINGS.baseHealth * cls.healthMultiplier, health: SETTINGS.baseHealth * cls.healthMultiplier, alive: true, respawnAt: 0, shieldUntil: 0, lastDamageAt: 0,
      lastFireAt: -99, kills: 0, deaths: 0, assists: 0, shots: 0, hits: 0,
      energy: SETTINGS.energyMax, dashReadyAt: 0, dashUntil: 0, eclipseNextVolleyAt: 0,
      muzzleUntil: 0,
      sp: 0, droneTargetId: null, dronePulseTargetId: null, dronePulseAt: -Infinity, droneNextPulseAt: SETTINGS.dronePulseInterval,
      eclipseAimTargetId: null,
      boundUntil: 0, slowUntil: 0, nanobotUntil: 0, weaknessUntil: 0, nanoSourceId: null, lastNanoParticleAt: -Infinity,
      shieldLayers: 0, invisibleUntil: 0,
      effects: [], damageOverTime: [], nexusStacks: 0, nexusStacksUntil: 0,
      phantomArrayUntil: 0, phantomSwap: null, phantomSwapUsed: false, phantomNextVolleyBonus: 0,
      phantomAfterimageUntil: 0, phantomDisruptedUntil: 0, poseHistory: [],
      onslaughtChargeStartedAt: null, onslaughtChargeTime: 0, onslaughtChargeEnergySpent: 0,
      onslaughtChargeBlockedUntilRelease: false,
      onslaughtDeadeyeUntil: 0, onslaughtOverchargeUntil: 0, onslaughtEnergyDiscount: false,
      onslaughtMarkedTargetId: null, onslaughtMarkUntil: 0,
      onslaughtDeadeyeNextRoundAt: 0, onslaughtDeadeyeRoundsFired: 0,
      onslaughtLockTargetId: null, onslaughtLockUntil: 0,
      surgeHitTargetId: null, surgeConsecutiveHits: 0, surgeBonusEnergyRestores: 0,
      skillWasDown: false,
      damageBy: {}, streak: 0, lastKillAt: -99, regenPulseAt: -99, trail: [],
      botThinkAt: 0, botAim: 0, botMove: { x: 0, y: 0 }, botStrafe: Math.random() < 0.5 ? -1 : 1, botTargetId: null,
      overheated: false, emptyEnergyMode: false, energyCooldownAt: 0, emptyEnergyNextFireAt: 0, aegisMultiplier: 1, aegisContinuousHitTime: 0, aegisLastHitTargetId: null,
      aegisLastHitAt: null, aegisLockTargetId: null, aegisLockTargetHealth: null, aegisBeamCurve: null,
      aegisRelockImmunityUntil: {}, aegisLockBrokenTargetId: null, aegisLockBrokenAt: -Infinity };
  }

  function spawnPlayer(game, p, now = game.time) {
    let point = randomPoint(game, SETTINGS.safeSpawnMargin);
    for (let tries = 0; tries < SETTINGS.spawnSearchAttempts; tries++) {
      const candidate = randomPoint(game, SETTINGS.safeSpawnMargin);
      if (game.players.every(q => q === p || !q.alive || distance(q, candidate) > SETTINGS.spawnSafeDistance)) { point = candidate; break; }
    }
    Object.assign(p, { x: point.x, y: point.y, vx: 0, vy: 0, health: p.maxHealth,
      alive: true, respawnAt: 0, shieldUntil: now + SETTINGS.spawnShieldSeconds,
      lastDamageAt: now, damageBy: {}, energy: SETTINGS.energyMax, energyCooldownAt: now, emptyEnergyNextFireAt: now,
      dashReadyAt: now, dashUntil: 0, boundUntil: 0, slowUntil: 0, nanobotUntil: 0, weaknessUntil: 0,
      lastFireAt: now - 1, eclipseNextVolleyAt: now, muzzleUntil: 0, botThinkAt: now,
      botInputNextAt: now, botInputCache: null, botTargetId: null, dronePulseAt: -Infinity,
      droneNextPulseAt: now + SETTINGS.dronePulseInterval, nanoSourceId: null,
      lastNanoParticleAt: -Infinity, invisibleUntil: 0, nuclearAt: 0, nuclearX: 0, nuclearY: 0,
      sp: startingSP(game, p), trail: [], droneTargetId: null, dronePulseTargetId: null,
      effects: [], damageOverTime: [], nexusStacks: 0, nexusStacksUntil: 0,
      phantomArrayUntil: 0, phantomSwap: null, phantomSwapUsed: false, phantomNextVolleyBonus: 0,
      phantomAfterimageUntil: 0, phantomDisruptedUntil: 0, poseHistory: [],
      onslaughtChargeStartedAt: null, onslaughtChargeTime: 0, onslaughtChargeEnergySpent: 0,
      onslaughtChargeBlockedUntilRelease: false,
      onslaughtDeadeyeUntil: 0, onslaughtOverchargeUntil: 0, onslaughtEnergyDiscount: false,
      onslaughtMarkedTargetId: null, onslaughtMarkUntil: 0,
      onslaughtDeadeyeNextRoundAt: 0, onslaughtDeadeyeRoundsFired: 0,
      onslaughtLockTargetId: null, onslaughtLockUntil: 0,
      surgeHitTargetId: null, surgeConsecutiveHits: 0, surgeBonusEnergyRestores: 0,
      skillWasDown: false,
      overheated: false, emptyEnergyMode: false, aegisMultiplier: 1, aegisContinuousHitTime: 0, aegisLastHitTargetId: null,
      aegisLastHitAt: null, aegisLockTargetId: null, aegisLockTargetHealth: null, aegisBeamCurve: null,
      aegisRelockImmunityUntil: {}, aegisLockBrokenTargetId: null, aegisLockBrokenAt: -Infinity,
      bank: 0, eclipseAimTargetId: null });
    game.decoys = game.decoys.filter(decoy => decoy.ownerId !== p.id);
    p.angle = Math.atan2(-point.y, -point.x);
    refreshTeamShields(game, p.team);
  }

  function createGame(config = {}, humans = [{ id: 'local', name: 'YOU', team: 0 }]) {
    const randomizeSinglePlayerBots = config.randomizeSinglePlayerBots === true;
    const cfg = normalizeConfig(config);
    const teamMode = cfg.mode === 'teams';
    const maxRoster = teamMode ? cfg.teamSize * 2 : SETTINGS.rosterSize;
    const game = { config: cfg, time: 0, elapsed: 0, arenaSize: SETTINGS.arenaStartSize,
      players: [], bullets: [], lasers: [], particles: [], damageNumbers: [], healEffects: [], killFeed: [], volleyHits: {},
      phantomVolleyHits: {}, decoys: [], fields: [],
      scores: teamMode ? [0, 0] : {}, over: false, winner: null, suddenDeath: false, isTraining: cfg.kind === 'training',
      humanInputs: {}, nextHillAt: SETTINGS.hillMoveSeconds,
      hill: { x: 0, y: 0, radius: SETTINGS.hillRadius, scoreClock: 0 },
      lastKillEvent: null, lastDeathEvent: null, lastSkillFailureEvent: null, eventId: 0, timeLimit: cfg.length === '5' ? SETTINGS.match5Seconds : cfg.length === '10' ? SETTINGS.match10Seconds : 0,
      scoreLimit: cfg.length === 'score' ? cfg.targetScore : (teamMode ? SETTINGS.teamScoreTarget : SETTINGS.scoreTarget) };
    const humansById = new Map(humans.map((h, i) => [String(h.id), { ...h, id: String(h.id),
      classId: CLASSES[h.classId] ? h.classId : 'specter', team: h.team ?? (teamMode ? i % 2 : i) }]));
    const humanPlayers = [...humansById.values()].slice(0, maxRoster);
    const teamCounts = [0, 0];
    if (teamMode) {
      for (const human of humanPlayers) {
        let team = human.team === 1 ? 1 : 0;
        if (cfg.kind !== 'training' && teamCounts[team] >= cfg.teamSize) team = teamCounts[0] <= teamCounts[1] ? 0 : 1;
        human.team = team;
        teamCounts[team]++;
      }
    }
    const rosterCount = cfg.botsEnabled
      ? teamMode ? maxRoster : Math.min(maxRoster, humanPlayers.length + (cfg.botCount ?? maxRoster - humanPlayers.length))
      : humanPlayers.length;
    const randomizeSoloFfaBots = randomizeSinglePlayerBots && !teamMode && humanPlayers.length === 1;
    const soloBotClassPool = Object.keys(CLASSES);
    let soloBotClassDeck = [], lastSoloBotClass = null;
    function nextSoloBotClass() {
      if (!soloBotClassDeck.length) {
        soloBotClassDeck = soloBotClassPool.slice();
        for (let i = soloBotClassDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [soloBotClassDeck[i], soloBotClassDeck[j]] = [soloBotClassDeck[j], soloBotClassDeck[i]];
        }
        if (soloBotClassDeck.length > 1 && soloBotClassDeck[soloBotClassDeck.length - 1] === lastSoloBotClass) {
          const replacement = soloBotClassDeck.findIndex(classId => classId !== lastSoloBotClass);
          [soloBotClassDeck[replacement], soloBotClassDeck[soloBotClassDeck.length - 1]] =
            [soloBotClassDeck[soloBotClassDeck.length - 1], soloBotClassDeck[replacement]];
        }
      }
      lastSoloBotClass = soloBotClassDeck.pop();
      return lastSoloBotClass;
    }
    const classCounts = new Map();
    for (let i = 0; i < rosterCount; i++) {
      const human = humanPlayers[i];
      let team = teamMode ? human?.team : i;
      if (teamMode && !human) {
        team = teamCounts[0] <= teamCounts[1] ? 0 : 1;
        teamCounts[team]++;
      }
      const id = human?.id ?? `bot-${i}`;
      const used = classCounts.get(team) || {};
      const allowedClasses = Object.keys(CLASSES).filter(key => !teamMode || (used[key] || 0) < SETTINGS.maxSameClassPerTeam);
      const classId = human && CLASSES[human.classId] && (!teamMode || (used[human.classId] || 0) < 2)
        ? human.classId : randomizeSoloFfaBots && !human
          ? nextSoloBotClass() : (isFinite(i) ? allowedClasses[Math.floor(Math.random() * allowedClasses.length)] : 'specter');
      used[classId] = (used[classId] || 0) + 1; classCounts.set(team, used);
      let color = TEAM_COLORS[team];
      if (!teamMode) {
        if (human) color = normalizeShipColor(human.color);
        else {
          const usedColors = new Set(humanPlayers.map(player => normalizeShipColor(player.color)));
          const availableColors = SHIP_COLORS.map(option => option.value).filter(value => !usedColors.has(value));
          color = availableColors[(i - humanPlayers.length) % Math.max(1, availableColors.length)] || SHIP_COLORS[i % SHIP_COLORS.length].value;
        }
      }
      const p = createPlayer(id, human?.name ?? (teamMode ? (team === 0 ? 'ALLY' : 'RIVAL') : 'BOT') + ' ' + (i + 1), team,
        !human, color, cfg.difficulty, classId);
      game.players.push(p);
    }
    game.players.forEach(p => spawnPlayer(game, p, 0));
    game.players.forEach(p => { p.sp = startingSP(game, p); });
    return game;
  }

  function changePlayerClass(game, playerId, classId) {
    const player = game.players.find(p => p.id === playerId);
    if (!player || !CLASSES[classId]) return false;
    if (game.config.mode === 'teams' &&
        game.players.filter(p => p !== player && p.team === player.team && p.classId === classId).length >= SETTINGS.maxSameClassPerTeam) return false;
    const hadAegis = player.classId === 'aegis';
    player.classId = classId;
    player.maxHealth = SETTINGS.baseHealth * CLASSES[classId].healthMultiplier;
    spawnPlayer(game, player);
    const hasAegis = player.classId === 'aegis';
    if (hadAegis !== hasAegis) {
      for (const ally of game.players) {
        if (ally === player || ally.team !== player.team) continue;
        const passiveSP = CLASSES[ally.classId].skillCost * 0.05;
        ally.sp = clamp(ally.sp + (hasAegis ? passiveSP : -passiveSP), 0, maxSP(ally));
      }
    }
    refreshTeamShields(game, player.team);
    return true;
  }

  function botInput(game, p) {
    if (game.time < p.botInputNextAt && p.botInputCache) return p.botInputCache;
    p.botInputNextAt = game.time + 1 / 12;
    const difficulty = p.difficulty;
    const reaction = difficulty === 'easy' ? SETTINGS.botEasyReaction : difficulty === 'hard' ? SETTINGS.botHardReaction : SETTINGS.botReactionSeconds;
    const error = difficulty === 'easy' ? SETTINGS.botEasyAimError : difficulty === 'hard' ? SETTINGS.botHardAimError : SETTINGS.botAimError;
    const discipline = difficulty === 'easy' ? SETTINGS.botEasyDiscipline : difficulty === 'hard' ? SETTINGS.botHardDiscipline : SETTINGS.botFireDiscipline;
    if (game.time >= p.botThinkAt) {
      p.botThinkAt = game.time + reaction * (SETTINGS.botReactionJitterMinimum + Math.random() * (SETTINGS.botReactionJitterMaximum - SETTINGS.botReactionJitterMinimum));
      const targets = targetableShips(game).filter(q => q.alive && enemy(p, q, game.config.mode) &&
        (q.invisibleUntil || 0) <= game.time);
      const target = targets.sort((a, b) => {
        const score = candidate => distance(p, candidate) + game.players.reduce((count, bot) =>
          count + (bot !== p && bot.isBot && bot.alive && bot.botTargetId === candidate.id ? 1 : 0), 0) * SETTINGS.botTargetFocusPenalty;
        return score(a) - score(b);
      })[0];
      p.botTargetId = target?.id ?? null;
      if (target) {
        const aim = Math.atan2(target.y - p.y, target.x - p.x);
        p.botAim = aim + (Math.random() * 2 - 1) * error;
        const d = distance(p, target);
        const centerAngle = Math.atan2(-p.y, -p.x);
        const borderClose = Math.abs(p.x) > game.arenaSize / 2 - SETTINGS.botBorderMargin || Math.abs(p.y) > game.arenaSize / 2 - SETTINGS.botBorderMargin;
        const toward = borderClose ? centerAngle : aim;
        const radial = borderClose ? 1 : d > SETTINGS.botFarTargetDistance ? 1 : d < SETTINGS.botCloseTargetDistance ? -SETTINGS.botRetreatAmount : 0;
        p.botMove = { x: Math.cos(toward) * radial - Math.sin(toward) * p.botStrafe * SETTINGS.botStrafeAmount,
          y: Math.sin(toward) * radial + Math.cos(toward) * p.botStrafe * SETTINGS.botStrafeAmount };
      } else {
        p.botAim = Math.atan2(-p.y, -p.x);
        p.botMove = { x: Math.cos(p.botAim), y: Math.sin(p.botAim) };
      }
      if (Math.random() < SETTINGS.botStrafeChangeChance) p.botStrafe *= -1;
    }
    const target = targetableShips(game).find(q => q.id === p.botTargetId && q.alive &&
      enemy(p, q, game.config.mode) && (q.invisibleUntil || 0) <= game.time);
    const cls = CLASSES[p.classId], allies = game.players.filter(q => q.alive && q.team === p.team && q.id !== p.id);
    const inRange = target && distance(p, target) <
      (cls.weapon === 'rail-lance' ? SETTINGS.onslaughtProjectileRange : SETTINGS.botAttackRange);
    const skill = p.sp >= maxSP(p) && (cls.skill === 'heal'
      ? p.health < p.maxHealth || allies.some(q => q.health < q.maxHealth * .5 && distance(p, q) <= SETTINGS.aegisHealRange)
      : cls.skill === 'nuclear' ? game.players.filter(q => q.alive && enemy(p, q, game.config.mode) && distance(p, q) < cls.skillRadius).length >= 2
      : cls.skill === 'bind' ? game.players.some(q => q.alive && enemy(p, q, game.config.mode) && distance(p, q) <= SETTINGS.specterBindRange)
      : cls.skill === 'phantom-array' ? Boolean(target && p.phantomArrayUntil <= game.time)
      : cls.skill === 'singularity' ? game.players.some(q => q.alive && enemy(p, q, game.config.mode) && distance(p, q) <= SETTINGS.nexusFieldRange + SETTINGS.nexusFieldRadius)
      : cls.skill === 'deadeye' ? Boolean(target && p.onslaughtDeadeyeUntil <= game.time)
      : cls.skill === 'overload-network' ? game.players.some(q => q.alive && enemy(p, q, game.config.mode) && distance(p, q) <= SETTINGS.surgeFieldRadius) : false);
    const canShoot = cls.weapon !== 'rail-lance' || Boolean(inRange && target);
    const canDash = game.time >= p.dashReadyAt;
    return p.botInputCache = { moveX: p.botMove.x, moveY: p.botMove.y, aim: p.botAim,
      shoot: Boolean(inRange && Math.random() < discipline && canShoot), dash: canDash && Math.random() < 0.2, skill };
  }

  function activateSkill(game, p) {
    const cls = CLASSES[p.classId], cost = cls.skillCost;
    if (cls.skill === 'phantom-array' && p.phantomArrayUntil > game.time) {
      if (p.phantomSwapUsed) return;
      const copy = game.decoys.find(decoy => decoy.ownerId === p.id && decoy.type === 'phantom-copy' && decoy.expiresAt > game.time);
      if (!copy) return;
      const playerStart = { x: p.x, y: p.y };
      p.phantomSwap = {
        startedAt: game.time, duration: SETTINGS.phantomSwapSeconds, copyId: copy.id,
        playerStart, playerEnd: { x: copy.x, y: copy.y },
        copyStart: { x: copy.x, y: copy.y }, copyEnd: playerStart
      };
      p.phantomSwapUsed = true;
      p.phantomDisruptedUntil = game.time + SETTINGS.phantomTargetDisruptionSeconds;
      return;
    }
    if (p.sp < maxSP(p)) { game.lastSkillFailureEvent = { id: ++game.eventId, playerId: p.id, at: game.time }; return; }
    const enemies = game.players.filter(q => q.alive && enemy(p, q, game.config.mode)).sort((a, b) => distance(p, a) - distance(p, b));
    const allies = game.players.filter(q => q.alive && q.team === p.team && q.id !== p.id).sort((a, b) => distance(p, a) - distance(p, b));
    if (cls.skill === 'bind') {
      const targets = enemies.filter(q => distance(p, q) <= SETTINGS.specterBindRange);
      if (!targets.length) {
        game.lastSkillFailureEvent = { id: ++game.eventId, playerId: p.id, reason: 'no-targets', at: game.time };
        return;
      }
      for (const target of targets) {
        target.boundUntil = Math.max(target.boundUntil, game.time + cls.skillDurationSeconds);
        interruptActiveActions(game, target, 'heavy');
      }
      addFeed(game, `${p.name} bound ${targets.length} ${targets.length === 1 ? 'enemy' : 'enemies'}`, p.color);
    }
    else if (cls.skill === 'heal') {
      const target = allies.find(q => distance(p, q) <= SETTINGS.aegisHealRange);
      if (target) {
        healPlayer(game, target, cls.skillHealPercent);
        healPlayer(game, p, SETTINGS.aegisHealSelfPercent);
        addFeed(game, `${p.name} healed ${target.name} and self`, '#5dff9d');
      } else {
        healPlayer(game, p, SETTINGS.aegisHealSelfFallbackPercent);
        addFeed(game, `${p.name} healed self`, '#5dff9d');
      }
    }
    else if (cls.skill === 'nanobot-hex') {
      const targets = enemies.filter(q => distance(p, q) <= cls.skillRange).slice(0, cls.skillTargetCount);
      if (!targets.length) {
        game.lastSkillFailureEvent = { id: ++game.eventId, playerId: p.id, reason: 'no-targets', at: game.time };
        return;
      }
      for (const target of targets) {
        target.nanobotUntil = game.time + SETTINGS.eclipseBurnDuration;
        target.weaknessUntil = game.time + SETTINGS.eclipseWeaknessDuration;
        target.nanoSourceId = p.id;
        if (!Array.isArray(target.damageOverTime)) target.damageOverTime = [];
        const existingBurn = target.damageOverTime.find(effect => effect.type === 'eclipse-burn' && effect.sourceId === p.id);
        if (existingBurn) existingBurn.expiresAt = game.time + SETTINGS.eclipseBurnDuration;
        else target.damageOverTime.push({ type: 'eclipse-burn', sourceId: p.id, damagePerSecond: SETTINGS.baseHealth * CLASSES.eclipse.nanoDamagePercentPerSecond / 100, expiresAt: game.time + SETTINGS.eclipseBurnDuration });
        addTimedEffect(target, { type: 'eclipse-weakness', category: 'damageAmplification', sourceId: p.id,
          classMultipliers: SETTINGS.weaknessMultipliers, expiresAt: game.time + SETTINGS.eclipseWeaknessDuration });
        target.lastNanoParticleAt = -Infinity;
        addParticles(game, target.x, target.y, '#ff4fd8', 8);
      }
    }
    else if (cls.skill === 'nuclear') {
      p.nuclearAt = game.time + cls.skillChargeSeconds; p.nuclearX = p.x; p.nuclearY = p.y;
      game.players.filter(q => q.alive && enemy(p, q, game.config.mode) && distance(p, q) <= cls.skillRadius).forEach(q => {
        q.slowUntil = Math.max(q.slowUntil, p.nuclearAt);
        addTimedEffect(q, { type: 'bulwark-slow', category: 'movementSlow', sourceId: p.id, amount: 0.8, expiresAt: p.nuclearAt });
      });
    }
    else if (cls.skill === 'phantom-array') {
      p.phantomArrayUntil = game.time + SETTINGS.phantomArraySeconds;
      p.phantomSwapUsed = false;
      for (const decoy of game.decoys) if (decoy.ownerId === p.id && decoy.type === 'phantom-copy') decoy.expiresAt = game.time;
      for (let i = 0; i < SETTINGS.phantomCopyCount; i++) {
        const angle = Math.random() * Math.PI * 2, radius = Math.random() * 100;
        const x = clamp(p.x + Math.cos(angle) * radius, -SETTINGS.worldSize / 2, SETTINGS.worldSize / 2);
        const y = clamp(p.y + Math.sin(angle) * radius, -SETTINGS.worldSize / 2, SETTINGS.worldSize / 2);
        game.decoys.push({ id: `decoy-${p.id}-${game.eventId + 1}-${i}`, ownerId: p.id, type: 'phantom-copy',
          classId: 'phantom', team: p.team, color: p.color, x, y, vx: 0, vy: 0, angle: p.angle,
          offsetX: x - p.x, offsetY: y - p.y, delay: SETTINGS.phantomCopyDelay * (i + 1),
          expiresAt: p.phantomArrayUntil, alive: true, health: 1 });
      }
    }
    else if (cls.skill === 'singularity') {
      const x = clamp(p.x + Math.cos(p.angle) * SETTINGS.nexusFieldRange,
        -Math.max(0, game.arenaSize / 2 - SETTINGS.nexusFieldRadius), Math.max(0, game.arenaSize / 2 - SETTINGS.nexusFieldRadius));
      const y = clamp(p.y + Math.sin(p.angle) * SETTINGS.nexusFieldRange,
        -Math.max(0, game.arenaSize / 2 - SETTINGS.nexusFieldRadius), Math.max(0, game.arenaSize / 2 - SETTINGS.nexusFieldRadius));
      game.fields.push({ id: `singularity-${p.id}-${game.eventId + 1}`, type: 'singularity',
        ownerId: p.id, team: p.team, x, y, radius: SETTINGS.nexusFieldRadius, expiresAt: game.time + SETTINGS.nexusFieldSeconds,
        pullProgress: {} });
    }
    else if (cls.skill === 'deadeye') {
      if (!enemies.length) {
        game.lastSkillFailureEvent = { id: ++game.eventId, playerId: p.id, reason: 'no-targets', at: game.time };
        return;
      }
      p.onslaughtDeadeyeUntil = game.time + SETTINGS.onslaughtDeadeyeSeconds;
      p.onslaughtMarkedTargetId = enemies[0]?.id ?? null;
      p.onslaughtMarkUntil = p.onslaughtDeadeyeUntil;
      p.onslaughtDeadeyeNextRoundAt = game.time + SETTINGS.onslaughtDeadeyeRoundInterval;
      p.onslaughtDeadeyeRoundsFired = 0;
    }
    else if (cls.skill === 'overload-network') game.fields.push({ id: `overload-${p.id}-${game.eventId + 1}`,
      type: 'overload-network', ownerId: p.id, team: p.team, x: p.x, y: p.y,
      radius: SETTINGS.surgeFieldRadius, expiresAt: game.time + SETTINGS.surgeFieldSeconds, disruptedPlayerIds: [] });
    else return;
    p.sp -= cost;
    game.lastSkillEvent = { id: ++game.eventId, playerId: p.id, skill: cls.skill, phase: cls.skill === 'nuclear' ? 'charge' : 'activate', at: game.time };
  }

  function clearHarmfulEffects(player) {
    player.boundUntil = 0;
    player.slowUntil = 0;
    player.nanobotUntil = 0;
    player.weaknessUntil = 0;
    player.invisibleUntil = 0;
    player.nanoSourceId = null;
    player.nuclearAt = 0;
    player.damageOverTime = [];
    player.effects = (player.effects || []).filter(effect =>
      effect.category !== 'movementSlow' && effect.category !== 'damageAmplification' &&
      effect.category !== 'attackSpeedReduction' && effect.category !== 'energyCost' &&
      effect.category !== 'energyRegen');
  }
  function healPlayer(game, player, percent) {
    player.health = Math.min(player.maxHealth, player.health + player.maxHealth * percent / 100);
    player.lastDamageAt = game.time;
    clearHarmfulEffects(player);
    game.healEffects.push({ x: player.x, y: player.y, life: SETTINGS.aegisHealPulseSeconds, maxLife: SETTINGS.aegisHealPulseSeconds });
    addParticles(game, player.x, player.y, '#5dff9d', SETTINGS.aegisHealParticleCount);
  }

  function addParticles(game, x, y, color, count) {
    const room = Math.max(0, SETTINGS.particleCap - game.particles.length);
    for (let i = 0; i < Math.min(count, room); i++) {
      const a = Math.random() * Math.PI * 2, speed = SETTINGS.particleMinimumSpeed + Math.random() * SETTINGS.particleSpeedRange;
      game.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: SETTINGS.particleMinimumLife + Math.random() * SETTINGS.particleLifeRange, maxLife: SETTINGS.particleMaximumLife, color });
    }
  }
  function addFeed(game, text, color = '#fff') { game.killFeed.unshift({ text, color, at: game.time }); game.killFeed.length = Math.min(game.killFeed.length, SETTINGS.killFeedLimit); }
  function dealDamage(game, victim, amount, attacker, ignoreResistance = false, ignoreWeakness = false, modifiers = []) {
    if (!victim.alive || game.time < victim.shieldUntil) return false;
    if (victim.shieldLayers > 0) { victim.shieldLayers--; victim.lastDamageAt = game.time; return false; }
    if (!Number.isFinite(amount) || amount <= 0) { victim.lastDamageAt = game.time; return false; }
    interruptActiveActions(game, victim, 'damage');
    amount *= ignoreWeakness
      ? clamp(modifiers.reduce((product, value) => product * value, 1), 1, SETTINGS.damageAmplificationCap)
      : damageAmplification(game, victim, attacker, modifiers);
    const victimClass = CLASSES[victim.classId] || CLASSES.specter;
    if (!ignoreResistance) amount *= 1 - victimClass.resistancePercent / 100;
    victim.health = Math.max(0, victim.health - amount); victim.lastDamageAt = game.time;
    if (attacker && attacker.id !== victim.id) victim.damageBy[attacker.id] = game.time;
    game.damageNumbers.push({ x: victim.x, y: victim.y - SETTINGS.damageNumberYOffset, value: Math.round(amount), color: '#fff', life: SETTINGS.damageNumberSeconds, sourceId: attacker?.id ?? null, targetId: victim.id });
    if (victim.health > 0) return false;
    interruptActiveActions(game, victim, 'heavy');
    victim.alive = false; victim.deaths++; victim.streak = 0; victim.nuclearAt = 0; victim.respawnAt = game.time + SETTINGS.respawnSeconds;
    victim.phantomSwap = null;
    game.decoys = game.decoys.filter(decoy => decoy.ownerId !== victim.id);
    refreshTeamShields(game, victim.team);
    game.lastDeathEvent = { id: ++game.eventId, playerId: victim.id, at: game.time };
    addParticles(game, victim.x, victim.y, victim.color, SETTINGS.deathParticles);
    if (attacker && attacker.id !== victim.id) {
      attacker.kills++; attacker.streak = game.time - attacker.lastKillAt < SETTINGS.killStreakWindow ? attacker.streak + 1 : 1; attacker.lastKillAt = game.time;
      if (attacker.classId === 'eclipse') game.players.filter(q => q.team === attacker.team && q.id !== attacker.id && q.alive).forEach(q => { q.invisibleUntil = game.time + CLASSES.eclipse.passiveKillInvisibilitySeconds; });
      if (game.config.mode === 'ffa') game.scores[attacker.id] = (game.scores[attacker.id] || 0) + 1;
      else game.scores[attacker.team]++;
      const assists = game.players.filter(p => p.id !== attacker.id && victim.damageBy[p.id] != null && game.time - victim.damageBy[p.id] <= SETTINGS.assistWindow);
      assists.forEach(p => { p.assists++; if (game.config.mode === 'ffa') game.scores[p.id] = (game.scores[p.id] || 0) + SETTINGS.assistPoints; else game.scores[p.team] += SETTINGS.assistPoints; });
      const killText = `${attacker.name} eliminated ${victim.name}`;
      addFeed(game, killText, attacker.color);
      game.lastKillEvent = { id: ++game.eventId, attacker: attacker.id, victim: victim.id, streak: attacker.streak, at: game.time };
    } else addFeed(game, `${victim.name} was lost to the zone`, victim.color);
    return true;
  }

  function resetAegisLock(p) {
    p.aegisLockTargetId = null;
    p.aegisLockTargetHealth = null;
    p.aegisBeamCurve = null;
    p.aegisLastHitTargetId = null;
    p.aegisLastHitAt = null;
    p.aegisContinuousHitTime = 0;
    p.aegisMultiplier = 1;
  }

  function aegisCurve(start, end, rawAngle, aimAssist = SETTINGS.aegisAimAssist) {
    const targetAngle = Math.atan2(end.y - start.y, end.x - start.x);
    const effectiveAngle = rawAngle + wrapAngle(targetAngle - rawAngle) * aimAssist;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    const control = {
      x: start.x + Math.cos(effectiveAngle) * length * 0.5,
      y: start.y + Math.sin(effectiveAngle) * length * 0.5
    };
    const points = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, inv = 1 - t;
      points.push({
        x: inv * inv * start.x + 2 * inv * t * control.x + t * t * end.x,
        y: inv * inv * start.y + 2 * inv * t * control.y + t * t * end.y
      });
    }
    return { points, effectiveAngle };
  }

  function isAegisTargetDashing(game, target, inputs = {}) {
    const pending = inputs[target.id];
    return target.dashUntil > game.time ||
      Boolean(pending?.dash && game.time >= target.dashReadyAt && target.boundUntil <= game.time);
  }

  function traceAegisBeam(game, p, points, inputs = {}) {
    let nearest = null;
    for (let i = 0; i < points.length - 1; i++) {
      for (const q of targetableShips(game)) {
        if (!q.alive || !enemy(p, q, game.config.mode) || q.invisibleUntil > game.time || q.boundUntil > game.time ||
            (p.aegisRelockImmunityUntil[q.id] || 0) > game.time ||
            (p.aegisLockBrokenAt === game.time && p.aegisLockBrokenTargetId === q.id) ||
            isAegisTargetDashing(game, q, inputs)) continue;
        if (!segmentNearPoint(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, q,
          20 * game.config.shipScale + SETTINGS.aegisHitMargin)) continue;
        const t = segmentPolygonHit(points[i], points[i + 1], hullVertices(q, game.config.shipScale), SETTINGS.aegisHitMargin);
        if (t == null) continue;
        const distanceAlong = i + t;
        if (!nearest || distanceAlong < nearest.distanceAlong) {
          nearest = {
            q, distanceAlong, segmentIndex: i, segmentT: t,
            x: points[i].x + (points[i + 1].x - points[i].x) * t,
            y: points[i].y + (points[i + 1].y - points[i].y) * t
          };
        }
      }
      if (nearest && nearest.distanceAlong < i + 1) break;
    }
    return nearest;
  }

  function validateAegisLock(game, p, inputs = {}) {
    const target = targetableShips(game).find(q => q.id === p.aegisLockTargetId);
    if (target && isAegisTargetDashing(game, target, inputs)) {
      p.aegisRelockImmunityUntil[target.id] = game.time + SETTINGS.aegisRelockImmunity;
      p.aegisLockBrokenTargetId = target.id;
      p.aegisLockBrokenAt = game.time;
      resetAegisLock(p);
      return null;
    }
    if (!target || !target.alive || target.invisibleUntil > game.time || target.boundUntil > game.time ||
        distance(p, target) > SETTINGS.aegisLockRange * 1.1 ||
        Math.abs(wrapAngle(Math.atan2(target.y - p.y, target.x - p.x) - p.angle)) >
          SETTINGS.aegisLockBreakAngle * Math.PI / 180 ||
        (p.aegisLockTargetHealth != null && target.health > p.aegisLockTargetHealth + 1e-5)) {
      if (target) {
        p.aegisLockBrokenTargetId = target.id;
        p.aegisLockBrokenAt = game.time;
      }
      resetAegisLock(p);
      return null;
    }
    p.aegisLockTargetHealth = target.health;
    return target;
  }

  function acquireAegisTarget(game, p, inputs = {}) {
    const cone = SETTINGS.aegisAcquireCone * Math.PI / 180;
    return targetableShips(game).filter(target => {
      if (!target.alive || !enemy(p, target, game.config.mode) || target.invisibleUntil > game.time ||
          target.boundUntil > game.time || isAegisTargetDashing(game, target, inputs) ||
          (p.aegisRelockImmunityUntil[target.id] || 0) > game.time ||
          (p.aegisLockBrokenAt === game.time && p.aegisLockBrokenTargetId === target.id) ||
          distance(p, target) > SETTINGS.aegisLockRange) return false;
      const angle = Math.atan2(target.y - p.y, target.x - p.x);
      return Math.abs(wrapAngle(angle - p.angle)) <= cone;
    }).sort((a, b) => distance(p, a) - distance(p, b))[0] || null;
  }

  function makeAegisCurve(p, target, aimAssist = SETTINGS.aegisAimAssist, time = 0) {
    const start = { x: p.x + Math.cos(p.angle) * SETTINGS.bulletMuzzleOffset, y: p.y + Math.sin(p.angle) * SETTINGS.bulletMuzzleOffset };
    return aegisCurve(start, target, p.angle, aimAssistForTarget(target, aimAssist, time));
  }

  function spendEnergy(game, player, amount) {
    if (!game.config.energyEnabled) return;
    player.energy = Math.max(0, player.energy - amount * energyModifiers(game, player).cost);
    if (player.energy <= 0) player.emptyEnergyMode = true;
  }
  function railChargeCost(seconds) {
    if (seconds <= SETTINGS.onslaughtChargeMinimum) return SETTINGS.onslaughtEnergyMinimum * seconds / SETTINGS.onslaughtChargeMinimum;
    return SETTINGS.onslaughtEnergyMinimum + (seconds - SETTINGS.onslaughtChargeMinimum) *
      (SETTINGS.onslaughtEnergyMaximum - SETTINGS.onslaughtEnergyMinimum) /
      (SETTINGS.onslaughtChargeMaximum - SETTINGS.onslaughtChargeMinimum);
  }
  function makeShot(game, p, input, dt = 1/60, allInputs = {}) {
    const cls = CLASSES[p.classId] || CLASSES.specter;
    if (input.shoot && p.invisibleUntil > game.time) p.invisibleUntil = 0;
    if (input.shoot) p.muzzleUntil = game.time + SETTINGS.muzzleFlashSeconds;
    const rate = attackRate(game, p, cls);
    const fireRate = game.config.energyEnabled && p.emptyEnergyMode ? SETTINGS.emptyEnergyFireRate : 1;
    const baseCooldown = cls.weapon === 'laser' ? cls.laserTickIntervalSeconds :
      cls.weapon === 'arc-repeater' ? SETTINGS.surgeProjectileInterval : SETTINGS.fireInterval / rate;
    const cooldown = baseCooldown / fireRate;
    if (cls.weapon === 'rail-lance') {
      if (input.shoot) {
        if (p.onslaughtChargeBlockedUntilRelease) return;
        const lockTarget = nearestOnslaughtTarget(game, p);
        p.onslaughtLockTargetId = lockTarget?.id ?? null;
        p.onslaughtLockUntil = lockTarget ? game.time + 0.2 : 0;
        if (p.onslaughtChargeStartedAt == null) {
          if (game.time - p.lastFireAt < cooldown) return;
          p.onslaughtChargeStartedAt = game.time;
          p.onslaughtChargeTime = 0;
          p.onslaughtChargeEnergySpent = 0;
        }
        const previousCharge = p.onslaughtChargeTime;
        p.onslaughtChargeTime = Math.min(SETTINGS.onslaughtChargeMaximum, p.onslaughtChargeTime + dt);
        if (game.config.energyEnabled) {
          const discount = p.onslaughtEnergyDiscount ? 1 - SETTINGS.onslaughtEnergyDiscount : 1;
          const modifier = energyModifiers(game, p).cost * discount;
          const delta = Math.max(0, (railChargeCost(p.onslaughtChargeTime) - railChargeCost(previousCharge)) * modifier);
          const paid = Math.min(p.energy, delta);
          p.energy -= paid;
          p.onslaughtChargeEnergySpent += paid;
          if (p.energy <= 0) p.emptyEnergyMode = true;
        }
        return;
      }
      if (p.onslaughtChargeBlockedUntilRelease) {
        p.onslaughtChargeBlockedUntilRelease = false;
        return;
      }
      if (p.onslaughtChargeStartedAt == null) return;
      const chargeTime = p.onslaughtChargeTime;
      const spent = p.onslaughtChargeEnergySpent;
      const discount = p.onslaughtEnergyDiscount;
      p.onslaughtChargeStartedAt = null;
      p.onslaughtChargeTime = 0;
      p.onslaughtChargeEnergySpent = 0;
      if (chargeTime < SETTINGS.onslaughtChargeMinimum) return;
      p.onslaughtEnergyDiscount = false;
      const chargeRatio = clamp((chargeTime - SETTINGS.onslaughtChargeMinimum) /
        (SETTINGS.onslaughtChargeMaximum - SETTINGS.onslaughtChargeMinimum), 0, 1);
      const percent = SETTINGS.onslaughtDamageMinimum +
        (SETTINGS.onslaughtDamageMaximum - SETTINGS.onslaughtDamageMinimum) * chargeRatio;
      const target = nearestOnslaughtTarget(game, p);
      const angle = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.angle;
      const damage = SETTINGS.baseHealth * percent / 100 * cls.attackMultiplier;
      p.onslaughtLockTargetId = target?.id ?? null;
      p.onslaughtLockUntil = target ? game.time + 0.8 : 0;
      const x = p.x + Math.cos(angle) * SETTINGS.bulletMuzzleOffset;
      const y = p.y + Math.sin(angle) * SETTINGS.bulletMuzzleOffset;
      game.bullets.push({ type: PROJECTILE_TYPES.DIRECT, x, y,
        vx: Math.cos(angle) * SETTINGS.onslaughtProjectileSpeed, vy: Math.sin(angle) * SETTINGS.onslaughtProjectileSpeed,
        angle, owner: p.id, classId: cls.id, team: p.team, color: p.color, distance: 0,
        range: SETTINGS.onslaughtProjectileRange, globalRange: true, bounces: 0, damage, chargeRatio,
        fullyCharged: chargeRatio >= 1, homingTargetId: target?.id ?? null,
        homingTurnRate: 5, onslaughtLock: true,
        energyDiscountUsed: discount, energySpent: spent });
      p.lastFireAt = game.time;
      p.muzzleUntil = game.time + SETTINGS.muzzleFlashSeconds;
      p.shots++;
      return;
    }
    if (!input.shoot) {
      if (cls.weapon === 'laser') resetAegisLock(p);
      return;
    }
    let aegisTarget = null;
    if (cls.weapon === 'laser') {
      aegisTarget = validateAegisLock(game, p, allInputs);
      if (!aegisTarget) aegisTarget = acquireAegisTarget(game, p, allInputs);
      if (aegisTarget && !p.aegisLockTargetId) {
        p.aegisLockTargetId = aegisTarget.id;
        p.aegisLockTargetHealth = aegisTarget.health;
      }
      p.aegisBeamCurve = aegisTarget ? makeAegisCurve(p, aegisTarget, SETTINGS.aegisLockedAimAssist, game.time).points : null;
    }
    if (game.time - p.lastFireAt < cooldown) return;
    if (cls.weapon === 'hex-volley' && game.time < p.emptyEnergyNextFireAt) return;
    const a = p.angle;
    if (cls.weapon === 'laser') {
      p.lastFireAt = game.time;
      const start = { x: p.x + Math.cos(a) * SETTINGS.bulletMuzzleOffset, y: p.y + Math.sin(a) * SETTINGS.bulletMuzzleOffset };
      let trace = aegisTarget ? makeAegisCurve(p, aegisTarget, SETTINGS.aegisLockedAimAssist, game.time) : null;
      if (!aegisTarget) {
        const end = { x: p.x + Math.cos(a) * SETTINGS.bulletRange, y: p.y + Math.sin(a) * SETTINGS.bulletRange };
        const hit = traceAegisBeam(game, p, [start, end], allInputs);
        if (hit) {
          p.aegisLockTargetId = hit.q.id;
          p.aegisLockTargetHealth = hit.q.health;
          aegisTarget = hit.q;
          trace = makeAegisCurve(p, aegisTarget, SETTINGS.aegisLockedAimAssist, game.time);
        }
      }
      let hit = trace ? traceAegisBeam(game, p, trace.points, allInputs) : null;
      p.aegisBeamCurve = trace?.points ?? null;
      if (hit && hit.q.id === p.aegisLockTargetId) p.aegisLockTargetHealth = hit.q.health;
      if (hit && hit.q.type !== 'phantom-copy' && hit.q.type !== 'phantom-afterimage') {
        if (SETTINGS.aegisResetOnTargetChange && p.aegisLastHitTargetId && p.aegisLastHitTargetId !== hit.q.id) {
          p.aegisContinuousHitTime = 0;
          p.aegisMultiplier = 1;
        }
        if (p.aegisLastHitAt != null) p.aegisContinuousHitTime += game.time - p.aegisLastHitAt;
        else p.aegisContinuousHitTime = cls.laserTickIntervalSeconds;
        p.aegisLastHitAt = game.time;
        p.aegisLastHitTargetId = hit.q.id;
        const doublings = Math.min(SETTINGS.aegisMaxDoublings, Math.floor(p.aegisContinuousHitTime / SETTINGS.aegisDoublingIntervalSeconds));
        p.aegisMultiplier = Math.pow(2, doublings);
        const damage = SETTINGS.baseHealth * cls.laserBaseDamagePercent / 100 * p.aegisMultiplier * cls.attackMultiplier;
        p.hits++;
        dealDamage(game, hit.q, damage, p);
      } else if (hit) {
        if (hit.q.type === 'phantom-copy' || hit.q.type === 'phantom-afterimage') resolveDecoyHit(game, hit.q);
        p.aegisContinuousHitTime = 0;
        p.aegisMultiplier = 1;
        p.aegisLastHitAt = null;
        p.aegisLastHitTargetId = null;
      } else resetAegisLock(p);
      const end = hit
        ? { x: hit.x, y: hit.y }
        : { x: p.x + Math.cos(a) * SETTINGS.bulletRange, y: p.y + Math.sin(a) * SETTINGS.bulletRange };
      const beamPoints = hit && trace
        ? trace.points.slice(0, hit.segmentIndex + 1).concat([{ x: hit.x, y: hit.y }])
        : trace?.points ?? null;
      game.lasers.push({ type: PROJECTILE_TYPES.BEAM, x1: start.x, y1: start.y, x2: end.x, y2: end.y, points: beamPoints,
        color: p.color, life: dt * 1.5, multiplier: p.aegisMultiplier, rawAngle: a,
        effectiveAngle: trace?.effectiveAngle ?? a, targetId: p.aegisLockTargetId,
        width: Math.min(SETTINGS.aegisBeamMaxWidth,
          SETTINGS.aegisBeamWidth + Math.log2(p.aegisMultiplier) * SETTINGS.aegisBeamWidthPerDoubling) });
      p.shots++;
      return;
    }
    if (cls.weapon === 'hex-volley') {
      if (game.time < p.eclipseNextVolleyAt) return;
      const hasActiveVolley = game.bullets.some(b => b.classId === 'eclipse' && b.owner === p.id && b.hexVolley && b.lifetime > game.time);
      if (hasActiveVolley) return;
      spendEnergy(game, p, SETTINGS.energyEclipseVolley);
      p.lastFireAt = game.time;
      p.eclipseNextVolleyAt = game.time + SETTINGS.eclipseHexLifetime;
      if (game.config.energyEnabled && p.energy <= 0) p.emptyEnergyNextFireAt = game.time + SETTINGS.eclipseHexLifetime / SETTINGS.emptyEnergyFireRate;
      const volleyId = `${p.id}:${game.time}:${p.shots}`;
      game.volleyHits[volleyId] = 0;
      for (let i = 0; i < cls.volleyProjectiles; i++) {
        const fireAt = game.time + i * cls.volleyDelaySeconds;
        let aimAngle = a;
        const cone = SETTINGS.eclipseAimCone * Math.PI / 180;
        const candidates = targetableShips(game).filter(q => q.alive && enemy(p, q, game.config.mode) &&
        (q.invisibleUntil || 0) <= game.time && distance(p, q) <= SETTINGS.bulletRange)
          .map(q => ({ q, ang: Math.atan2(q.y - p.y, q.x - p.x) }))
          .map(candidate => ({ ...candidate, diff: Math.abs(wrapAngle(candidate.ang - aimAngle)) }))
          .filter(candidate => candidate.diff <= cone)
          .sort((x, y) => x.diff - y.diff);
        const best = candidates[0];
        p.eclipseAimTargetId = best?.q.id ?? null;
        if (best) aimAngle += wrapAngle(best.ang - aimAngle) *
          aimAssistForTarget(best.q, SETTINGS.eclipseAutoAim, game.time);
        game.bullets.push({ type: PROJECTILE_TYPES.DIRECT,
          x: p.x + Math.cos(aimAngle) * SETTINGS.bulletMuzzleOffset, y: p.y + Math.sin(aimAngle) * SETTINGS.bulletMuzzleOffset,
          vx: Math.cos(aimAngle) * SETTINGS.bulletSpeed, vy: Math.sin(aimAngle) * SETTINGS.bulletSpeed,
          angle: aimAngle, owner: p.id, classId: cls.id, team: p.team, color: cls.color, distance: 0,
          range: SETTINGS.bulletRange, bounces: 0, damage: 0, fireAt, volleyId, hexVolley: true,
          homingTargetId: best?.q.id ?? null, lifetime: game.time + SETTINGS.eclipseHexLifetime });
        p.shots++;
      }
      return;
    }

    const count = cls.weapon === 'shotgun' ? cls.pellets : cls.weapon === 'phase-needles' ? 3 : 1;
    const volleyId = cls.weapon === 'phase-needles' ? `${p.id}:${game.time}:${p.shots}` : null;
    let damage = SETTINGS.baseHealth * cls.weaponDamagePercent / 100 * cls.attackMultiplier;
    if (cls.weapon === 'phase-needles') {
      if (p.phantomNextVolleyBonus > 0) damage *= 1 + p.phantomNextVolleyBonus;
      p.phantomNextVolleyBonus = 0;
      game.phantomVolleyHits[volleyId] = { targetId: null, hits: 0, remaining: count };
    }
    let energyCost = cls.weapon === 'shotgun' ? SETTINGS.energyBulwarkShot :
      cls.weapon === 'standard' ? SETTINGS.energySpecterShot :
      cls.weapon === 'phase-needles' ? 0.45 :
      cls.weapon === 'gravity-orb' ? SETTINGS.nexusEnergyCost :
      cls.weapon === 'arc-repeater' ? SETTINGS.surgeEnergyCost : 0;
    if (cls.weapon === 'gravity-orb') {
      spendEnergy(game, p, energyCost);
      p.lastFireAt = game.time;
      const angle = p.angle;
      game.bullets.push({ type: PROJECTILE_TYPES.DIRECT,
        x: p.x + Math.cos(angle) * SETTINGS.bulletMuzzleOffset, y: p.y + Math.sin(angle) * SETTINGS.bulletMuzzleOffset,
        vx: Math.cos(angle) * SETTINGS.nexusProjectileSpeed, vy: Math.sin(angle) * SETTINGS.nexusProjectileSpeed,
        angle, owner: p.id, classId: cls.id, team: p.team, color: p.color, distance: 0,
        range: SETTINGS.nexusProjectileRange, bounces: 0, damage, appliesSlow: true });
      p.shots++;
      return;
    }
    spendEnergy(game, p, energyCost * (cls.weapon === 'phase-needles' ? count : 1));
    p.lastFireAt = game.time;
    for (let i = 0; i < count; i++) {
      let spread = 0, projectileSpeed = SETTINGS.bulletSpeed, range = cls.weapon === 'shotgun' ? cls.shotgunRange : SETTINGS.bulletRange;
      if (cls.weapon === 'shotgun') spread = ((i / (count - 1)) - 0.5) * cls.shotgunConeRadians;
      else if (cls.weapon === 'phase-needles') {
        spread = ((i / (count - 1)) - 0.5) * SETTINGS.phantomSpreadRadians;
        projectileSpeed = SETTINGS.phantomProjectileSpeed;
      } else if (cls.weapon === 'arc-repeater') {
        projectileSpeed = SETTINGS.surgeProjectileSpeed;
        range = SETTINGS.surgeProjectileRange;
      }
      const angle = a + spread;
      const shotDamage = cls.weapon === 'arc-repeater'
        ? SETTINGS.baseHealth * SETTINGS.surgeProjectileDamagePercent / 100 * cls.attackMultiplier
        : damage;
      game.bullets.push({ type: PROJECTILE_TYPES.DIRECT,
        x: p.x + Math.cos(angle) * SETTINGS.bulletMuzzleOffset, y: p.y + Math.sin(angle) * SETTINGS.bulletMuzzleOffset,
        vx: Math.cos(angle) * projectileSpeed, vy: Math.sin(angle) * projectileSpeed,
        angle, owner: p.id, classId: cls.id, team: p.team, color: p.color, distance: 0,
        range, bounces: 0, damage: shotDamage, ...(volleyId ? { phantomVolleyId: volleyId } : {}) });
      p.shots++;
    }
  }

  function updateDrone(game, p) {
    if (!p.alive) { p.droneTargetId = null; return; }
    const target = game.players.filter(q => q.alive && q.id !== p.id && enemy(p, q, game.config.mode) && q.invisibleUntil <= game.time)
      .sort((a, b) => distance(p, a) - distance(p, b))[0];
    p.droneTargetId = target?.id ?? null;
    if (target && game.time >= p.droneNextPulseAt) {
      p.dronePulseTargetId = target.id;
      p.dronePulseAt = game.time;
      p.droneNextPulseAt = game.time + SETTINGS.dronePulseInterval;
    }
  }

  function resolvePhantomVolley(game, projectile, target = null) {
    if (!projectile.phantomVolleyId) return;
    const record = game.phantomVolleyHits[projectile.phantomVolleyId];
    if (!record) return;
    if (target) {
      if (record.targetId == null) record.targetId = target.id;
      else if (record.targetId !== target.id) record.targetId = false;
      if (record.targetId === target.id) record.hits++;
    }
    record.remaining--;
    if (record.remaining <= 0) {
      const owner = game.players.find(player => player.id === projectile.owner);
      if (owner?.alive && record.hits === 3 && record.targetId) owner.phantomNextVolleyBonus = 0.25;
      else if (owner?.alive && record.hits === 0) owner.phantomNextVolleyBonus = 0;
      delete game.phantomVolleyHits[projectile.phantomVolleyId];
    }
  }
  function resetSurgeCombo(player) {
    player.surgeHitTargetId = null;
    player.surgeConsecutiveHits = 0;
    player.surgeBonusEnergyRestores = 0;
  }
  function resolveSurgeHit(game, owner, target, projectile) {
    if (!owner?.alive || owner.classId !== 'surge') return;
    if (owner.surgeHitTargetId !== target.id) {
      resetSurgeCombo(owner);
      owner.surgeHitTargetId = target.id;
    }
    owner.surgeConsecutiveHits++;
    const hitCount = owner.surgeConsecutiveHits;
    if (hitCount % SETTINGS.surgeHitBonusEvery === 0) {
      projectile.bonusDamage = SETTINGS.baseHealth * SETTINGS.surgeHitBonusDamagePercent / 100 *
        CLASSES.surge.attackMultiplier;
      if (owner.surgeBonusEnergyRestores < SETTINGS.surgeBonusEnergyLimit) {
        owner.energy = Math.min(SETTINGS.energyMax, owner.energy + SETTINGS.surgeBonusEnergyRestore);
        owner.surgeBonusEnergyRestores++;
      }
    }
    if (hitCount % SETTINGS.surgeEnergyRestoreEvery === 0) {
      owner.energy = Math.min(SETTINGS.energyMax, owner.energy + SETTINGS.surgeEnergyRestore);
    }
  }
  function updateDecoys(game, dt) {
    game.decoys = game.decoys.filter(decoy => {
      const owner = game.players.find(player => player.id === decoy.ownerId);
      return owner?.alive && decoy.expiresAt > game.time &&
        (decoy.type !== 'phantom-copy' || owner.phantomArrayUntil > game.time);
    });
    for (const player of game.players) {
      if (player.phantomSwap) {
        const swap = player.phantomSwap, copy = game.decoys.find(decoy => decoy.id === swap.copyId);
        const t = clamp((game.time - swap.startedAt) / swap.duration, 0, 1);
        player.x = swap.playerStart.x + (swap.playerEnd.x - swap.playerStart.x) * t;
        player.y = swap.playerStart.y + (swap.playerEnd.y - swap.playerStart.y) * t;
        if (copy) {
          copy.x = swap.copyStart.x + (swap.copyEnd.x - swap.copyStart.x) * t;
          copy.y = swap.copyStart.y + (swap.copyEnd.y - swap.copyStart.y) * t;
        }
        if (t >= 1) {
          if (copy) {
            copy.offsetX = copy.x - player.x;
            copy.offsetY = copy.y - player.y;
            copy.justSwapped = true;
          }
          player.phantomSwap = null;
        }
      }
    }
    for (const decoy of game.decoys) {
      if (decoy.type === 'phantom-afterimage') {
        decoy.x = clamp(decoy.x + decoy.vx * dt, -SETTINGS.worldSize / 2, SETTINGS.worldSize / 2);
        decoy.y = clamp(decoy.y + decoy.vy * dt, -SETTINGS.worldSize / 2, SETTINGS.worldSize / 2);
        continue;
      }
      if (decoy.type !== 'phantom-copy') continue;
      const owner = game.players.find(player => player.id === decoy.ownerId);
      if (!owner || owner.phantomSwap?.copyId === decoy.id || decoy.justSwapped) {
        decoy.justSwapped = false;
        continue;
      }
      const targetTime = game.time - decoy.delay;
      const pose = [...owner.poseHistory].reverse().find(item => item.time <= targetTime) || owner.poseHistory[0];
      if (!pose) continue;
      const tx = pose.x + decoy.offsetX, ty = pose.y + decoy.offsetY;
      decoy.vx = (tx - decoy.x) * Math.min(1, dt * 8);
      decoy.vy = (ty - decoy.y) * Math.min(1, dt * 8);
      decoy.x = clamp(decoy.x + decoy.vx, -SETTINGS.worldSize / 2, SETTINGS.worldSize / 2);
      decoy.y = clamp(decoy.y + decoy.vy, -SETTINGS.worldSize / 2, SETTINGS.worldSize / 2);
      decoy.angle = pose.angle;
      decoy.muzzleUntil = pose.muzzleUntil || 0;
    }
    for (const player of game.players) {
      player.poseHistory = (player.poseHistory || []).filter(pose => game.time - pose.time <= 1);
      if (player.classId === 'phantom' && player.alive) {
        player.poseHistory.push({ time: game.time, x: player.x, y: player.y, angle: player.angle,
          muzzleUntil: player.muzzleUntil });
      }
    }
  }
  function applySingularityFields(game) {
    const pullEvents = [];
    for (const field of game.fields) {
      if (field.type !== 'singularity' || field.expiresAt <= game.time) continue;
      if (!field.pullProgress) field.pullProgress = {};
      for (const target of game.players) {
        if (!target.alive || !enemy(field, target, game.config.mode)) continue;
        const dx = field.x - target.x, dy = field.y - target.y, d = Math.hypot(dx, dy);
        if (d >= field.radius) {
          delete field.pullProgress[target.id];
          continue;
        }
        const progress = field.pullProgress[target.id] || (field.pullProgress[target.id] = { seconds: 0 });
        const pullSpeed = SETTINGS.nexusPullMaxSpeed * (1 - d / field.radius) *
            SETTINGS.nexusPullStrengthMultiplier * (target.dashUntil > game.time ? SETTINGS.nexusDashPullFactor : 1);
        const amount = Math.min(d, pullSpeed * game.stepDelta);
        if (amount > 0) {
          target.x += dx / d * amount;
          target.y += dy / d * amount;
        }
        pullEvents.push({ field, target, progress });
      }
    }
    return pullEvents;
  }
  function collisionRadius(player, shipScale) {
    return (SETTINGS.shipCollisionRadii[player.classId] || 18) * shipScale;
  }
  function resolveAreaDamage(game, center, radius, damage, attacker, options = {}) {
    const excluded = new Set(options.excludedIds || []);
    for (const target of game.players) {
      if (!target.alive || excluded.has(target.id) || !enemy(attacker || { id: null, team: null }, target, game.config.mode) ||
          distance(center, target) > radius) continue;
      if (target.shieldLayers > 0) {
        target.shieldLayers--;
        target.lastDamageAt = game.time;
        continue;
      }
      const amount = typeof damage === 'function' ? damage(target) : damage;
      dealDamage(game, target, amount, attacker, options.ignoreResistance === true, options.ignoreWeakness === true);
    }
  }
  function resolveShipCollisions(game, previousPositions) {
    const scale = game.config.shipScale || SETTINGS.shipScale;
    const players = game.players.filter(player => player.alive);
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < players.length; i++) {
        const a = players[i], startA = previousPositions.get(a.id) || { x: a.x, y: a.y };
        for (let j = i + 1; j < players.length; j++) {
          const b = players[j], startB = previousPositions.get(b.id) || { x: b.x, y: b.y };
          const radius = collisionRadius(a, scale) + collisionRadius(b, scale);
          let dx = a.x - b.x, dy = a.y - b.y, dist = Math.hypot(dx, dy);
          if (a.team === b.team) {
            const softRange = radius + 24;
            if (pass === 0 && dist > 0 && dist < softRange) {
              const strength = (1 - dist / softRange) * 55;
              a.vx += dx / dist * strength * game.stepDelta;
              a.vy += dy / dist * strength * game.stepDelta;
              b.vx -= dx / dist * strength * game.stepDelta;
              b.vy -= dy / dist * strength * game.stepDelta;
            }
            continue;
          }
          const startDx = startA.x - startB.x, startDy = startA.y - startB.y;
          const relStart = { x: startDx, y: startDy };
          const relMove = { x: (a.x - startA.x) - (b.x - startB.x), y: (a.y - startA.y) - (b.y - startB.y) };
          const qa = relMove.x * relMove.x + relMove.y * relMove.y;
          const qb = 2 * (relStart.x * relMove.x + relStart.y * relMove.y);
          const qc = relStart.x * relStart.x + relStart.y * relStart.y - radius * radius;
          let hitTime = null;
          if (qc <= 0) hitTime = 0;
          else if (qa > 1e-8) {
            const discriminant = qb * qb - 4 * qa * qc;
            if (discriminant >= 0) {
              const t = (-qb - Math.sqrt(discriminant)) / (2 * qa);
              if (t >= 0 && t <= 1) hitTime = t;
            }
          }
          if (hitTime != null && (dist >= radius || hitTime > 0)) {
            const ax = startA.x + (a.x - startA.x) * hitTime;
            const ay = startA.y + (a.y - startA.y) * hitTime;
            const bx = startB.x + (b.x - startB.x) * hitTime;
            const by = startB.y + (b.y - startB.y) * hitTime;
            dx = ax - bx; dy = ay - by; dist = Math.hypot(dx, dy);
            if (dist < 1e-6) { dx = i < j ? 1 : -1; dy = 0; dist = 1; }
            const nx = dx / dist, ny = dy / dist;
            let remAx = a.x - ax, remAy = a.y - ay, remBx = b.x - bx, remBy = b.y - by;
            const closing = (remAx - remBx) * nx + (remAy - remBy) * ny;
            if (closing < 0) {
              remAx -= nx * closing * 0.5; remAy -= ny * closing * 0.5;
              remBx += nx * closing * 0.5; remBy += ny * closing * 0.5;
            }
            a.x = ax + remAx; a.y = ay + remAy;
            b.x = bx + remBx; b.y = by + remBy;
          }
          dx = a.x - b.x; dy = a.y - b.y; dist = Math.hypot(dx, dy);
          if (dist < radius) {
            if (dist < 1e-6) { dx = i < j ? 1 : -1; dy = 0; dist = 1; }
            const nx = dx / dist, ny = dy / dist, push = (radius - dist) * 0.5;
            a.x += nx * push; a.y += ny * push; b.x -= nx * push; b.y -= ny * push;
            const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (closing < 0) {
              a.vx -= nx * closing * 0.5; a.vy -= ny * closing * 0.5;
              b.vx += nx * closing * 0.5; b.vy += ny * closing * 0.5;
            }
          }
          const limit = SETTINGS.worldSize / 2;
          a.x = clamp(a.x, -limit + collisionRadius(a, scale), limit - collisionRadius(a, scale));
          a.y = clamp(a.y, -limit + collisionRadius(a, scale), limit - collisionRadius(a, scale));
          b.x = clamp(b.x, -limit + collisionRadius(b, scale), limit - collisionRadius(b, scale));
          b.y = clamp(b.y, -limit + collisionRadius(b, scale), limit - collisionRadius(b, scale));
        }
      }
    }
  }

  function checkEnd(game) {
    if (game.config.kind === 'last-kite' || game.config.kind === 'last-team') {
      const living = game.players.filter(p => p.alive);
      if (game.config.kind === 'last-kite' && living.length <= 1) { game.over = true; game.winner = living[0]?.id ?? null; }
      if (game.config.kind === 'last-team' && new Set(living.map(p => p.team)).size <= 1) { game.over = true; game.winner = living[0]?.team ?? null; }
      return;
    }
    if (game.timeLimit && game.elapsed >= game.timeLimit) {
      const values = game.config.mode === 'ffa' ? game.players.map(p => game.scores[p.id] || 0) : game.scores;
      const best = Math.max(...values);
      const winners = game.config.mode === 'ffa' ? game.players.filter(p => (game.scores[p.id] || 0) === best) : values.map((v, i) => v === best ? i : -1).filter(i => i >= 0);
      game.winner = winners.length === 1 ? (game.config.mode === 'ffa' ? winners[0].id : winners[0]) : null;
      game.over = true;
    } else if (game.config.length === 'score' && (game.config.mode === 'ffa' ? game.players.some(p => (game.scores[p.id] || 0) >= game.scoreLimit) : game.scores.some(s => s >= game.scoreLimit))) {
      const values = game.config.mode === 'ffa' ? game.players.map(p => game.scores[p.id] || 0) : game.scores;
      const best = Math.max(...values); const wi = values.indexOf(best);
      game.winner = game.config.mode === 'ffa' ? game.players[wi].id : wi; game.over = true;
    }
  }

  function step(game, inputs = {}, dt = 1 / 60) {
    if (game.over) return game;
    dt = clamp(dt, 0, 0.05); game.elapsed += dt; game.time += dt;
    game.stepDelta = dt;
    const previousPositions = new Map(game.players.map(player => [player.id, { x: player.x, y: player.y }]));
    game.fields = game.fields.filter(field => field.expiresAt > game.time);
    const pullEvents = applySingularityFields(game), successfulPulls = new Set();
    for (const field of game.fields) {
      if (field.type !== 'overload-network') continue;
      if (!Array.isArray(field.disruptedPlayerIds)) field.disruptedPlayerIds = [];
      for (const target of game.players) {
        if (!target.alive || !enemy(field, target, game.config.mode) ||
            distance(field, target) > field.radius || field.disruptedPlayerIds.includes(target.id)) continue;
        field.disruptedPlayerIds.push(target.id);
        interruptActiveActions(game, target, 'heavy');
      }
    }
    const shrinkDuration = game.timeLimit || SETTINGS.arenaShrinkSeconds;
    game.arenaSize = Math.max(SETTINGS.arenaEndSize, SETTINGS.arenaStartSize - (SETTINGS.arenaStartSize - SETTINGS.arenaEndSize) * Math.min(game.elapsed / shrinkDuration, 1));
    if (!game.isTraining && !game.timeLimit && game.elapsed >= SETTINGS.arenaShrinkSeconds && !game.suddenDeath && game.config.length === 'score') {
      const scores = game.config.mode === 'ffa' ? game.players.map(p => game.scores[p.id] || 0) : game.scores;
      if (Math.max(...scores) < game.scoreLimit) game.suddenDeath = true;
    }
    if (game.suddenDeath) game.arenaSize = Math.max(SETTINGS.suddenDeathMinimumSize, game.arenaSize - SETTINGS.suddenDeathShrinkPerSecond * dt);

    if (game.config.kind === 'koth' && game.time >= game.nextHillAt) {
      const pt = randomPoint(game, SETTINGS.hillSpawnMargin); game.hill.x = pt.x; game.hill.y = pt.y; game.hill.scoreClock = 0; game.nextHillAt = game.time + SETTINGS.hillMoveSeconds;
    }

    for (const p of game.players) {
      if (p.classId === 'onslaught' && p.onslaughtDeadeyeUntil > game.time && p.alive) {
        p.onslaughtMarkedTargetId = game.players.filter(q => q.alive && enemy(p, q, game.config.mode) &&
          (q.invisibleUntil || 0) <= game.time)
          .sort((a, b) => distance(p, a) - distance(p, b))[0]?.id ?? null;
        p.onslaughtMarkUntil = p.onslaughtDeadeyeUntil;
      } else if (!p.alive || (p.onslaughtMarkUntil <= game.time &&
          p.onslaughtDeadeyeRoundsFired >= SETTINGS.onslaughtDeadeyeRoundCount)) {
        p.onslaughtMarkedTargetId = null;
        p.onslaughtMarkUntil = 0;
      }
      if (p.alive && p.classId === 'onslaught' &&
          p.onslaughtDeadeyeRoundsFired < SETTINGS.onslaughtDeadeyeRoundCount &&
          p.onslaughtDeadeyeNextRoundAt > 0 && game.time >= p.onslaughtDeadeyeNextRoundAt) {
        const target = game.players.find(q => q.id === p.onslaughtMarkedTargetId && q.alive);
        if (target) fireDeadeyeRound(game, p, target);
        p.onslaughtDeadeyeRoundsFired++;
        p.onslaughtDeadeyeNextRoundAt += SETTINGS.onslaughtDeadeyeRoundInterval;
      }
      p.effects = (p.effects || []).filter(effect => effect.expiresAt > game.time);
      p.damageOverTime = (p.damageOverTime || []).filter(effect => effect.expiresAt > game.time);
      p.nexusStacks = p.classId === 'nexus' && p.nexusStacksUntil > game.time
        ? clamp(p.nexusStacks || 0, 0, SETTINGS.nexusPassiveStacks) : 0;
      const activeSlowEffects = p.effects.filter(effect => effect.category === 'movementSlow');
      if (activeSlowEffects.length) p.slowUntil = Math.max(...activeSlowEffects.map(effect => effect.expiresAt));
      const activeAmplificationEffects = p.effects.filter(effect => effect.category === 'damageAmplification');
      if (activeAmplificationEffects.length) p.weaknessUntil = Math.max(...activeAmplificationEffects.map(effect => effect.expiresAt));
      if (p.damageOverTime.length) p.nanobotUntil = Math.max(...p.damageOverTime.map(effect => effect.expiresAt));
      p.sp = Math.min(maxSP(p), p.sp + (SETTINGS.skillPointRegenPerSecond + game.players.filter(q => q.alive && q.team === p.team && q.id !== p.id && q.classId === 'aegis').length * CLASSES.aegis.passiveSkillPointRegenPerStack) * dt);
      updateDrone(game, p);
      if (p.nuclearAt > game.time && p.alive) {
        for (const q of game.players) {
          if (!q.alive || !enemy(p, q, game.config.mode) ||
              Math.hypot(q.x - p.nuclearX, q.y - p.nuclearY) > CLASSES.bulwark.skillRadius) continue;
          q.slowUntil = Math.max(q.slowUntil, p.nuclearAt);
          addTimedEffect(q, { type: 'bulwark-slow', category: 'movementSlow', sourceId: p.id,
            amount: 0.8, expiresAt: p.nuclearAt });
        }
      }
      if (p.nuclearAt && p.alive && game.time >= p.nuclearAt) {
        resolveAreaDamage(game, { x: p.nuclearX, y: p.nuclearY }, CLASSES.bulwark.skillRadius,
          target => target.health + 1, p, { ignoreResistance: true, ignoreWeakness: true });
        addFeed(game, `${p.name} detonated a nuclear blast`, p.color);
        game.lastSkillEvent = { id: ++game.eventId, playerId: p.id, skill: 'nuclear', phase: 'detonate', at: game.time };
        p.nuclearAt=0;
      }
      const activeBurns = p.damageOverTime.filter(effect => effect.expiresAt > game.time);
      if (p.alive) {
        for (const effect of activeBurns) {
          dealDamage(game, p, effect.damagePerSecond * dt,
            game.players.find(q => q.id === effect.sourceId) || null, true, true);
        }
        if (p.nanobotUntil > game.time && !activeBurns.some(effect => effect.sourceId === p.nanoSourceId)) {
          dealDamage(game, p, SETTINGS.baseHealth * CLASSES.eclipse.nanoDamagePercentPerSecond / 100 * dt,
            game.players.find(q => q.id === p.nanoSourceId) || null, true, true);
        }
        if (activeBurns.length && game.time - (p.lastNanoParticleAt || -Infinity) >= 0.5) {
          p.lastNanoParticleAt = game.time;
          addParticles(game, p.x, p.y, '#ff4fd8', 2);
        }
      }
      if (!p.alive) {
        if (game.config.kind !== 'last-kite' && game.config.kind !== 'last-team' && game.time >= p.respawnAt) spawnPlayer(game, p);
        continue;
      }
      const input = p.isBot ? botInput(game, p) : (inputs[p.id] || {});
      if (input.skill && p.boundUntil <= game.time && p.alive &&
          (p.classId !== 'phantom' || !p.skillWasDown)) {
        if (p.invisibleUntil > game.time) p.invisibleUntil = 0;
        activateSkill(game, p);
      }
      p.skillWasDown = Boolean(input.skill);
      let mx = clamp(Number(input.moveX) || 0, -1, 1), my = clamp(Number(input.moveY) || 0, -1, 1);
      if (surgeMovementInverted(game, p)) { mx *= -1; my *= -1; }
      const norm = Math.hypot(mx, my) || 1;
      const previousAngle = p.angle;
      if (Number.isFinite(input.aim)) p.angle = input.aim;
      else if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
      p.angle = wrapAngle(p.angle);
      const targetBank = clamp(wrapAngle(p.angle - previousAngle) * 2, -0.18, 0.18);
      p.bank = (p.bank || 0) + (targetBank - (p.bank || 0)) * Math.min(1, dt * 8);
      const canAct = p.boundUntil <= game.time;
      if (game.config.energyEnabled) {
        if (input.shoot && canAct) {
          p.energyCooldownAt = game.time + SETTINGS.energyRegenDelay;
          if (p.energy <= 0) p.emptyEnergyMode = true;
          if (CLASSES[p.classId].weapon === 'laser') {
            p.energy = Math.max(0, p.energy - SETTINGS.energyAegisBeamPerSecond * dt);
            if (p.energy <= 0) p.emptyEnergyMode = true;
          }
        } else if (game.time >= p.energyCooldownAt) {
          p.energy = Math.min(SETTINGS.energyMax, p.energy + SETTINGS.energyRegen * energyModifiers(game, p).regen * dt);
          if (p.emptyEnergyMode && p.energy >= SETTINGS.emptyEnergyRecoveryThreshold) p.emptyEnergyMode = false;
        }
      } else {
        p.energy = SETTINGS.energyMax;
        p.emptyEnergyMode = false;
      }
      if (input.dash && game.time >= p.dashReadyAt && canAct && p.onslaughtChargeStartedAt == null) {
        const dashStart = { x: p.x, y: p.y };
        p.dashReadyAt = game.time + SETTINGS.dashCooldown; p.dashUntil = game.time + SETTINGS.dashDuration;
        if (p.classId === 'aegis') resetAegisLock(p);
        let dx = mx / norm, dy = my / norm;
        if (!mx && !my) {
          const velocity = Math.hypot(p.vx, p.vy);
          dx = velocity > 1e-6 ? p.vx / velocity : Math.cos(p.angle);
          dy = velocity > 1e-6 ? p.vy / velocity : Math.sin(p.angle);
        }
        if (mx || my) {
          const slowMultiplier = Math.max(0, 1 - movementSlow(p, game.time));
          p.vx = dx * SETTINGS.playerSpeed * (CLASSES[p.classId]?.movementMultiplier || 1) *
            SETTINGS.dashSpeedMultiplier * slowMultiplier;
          p.vy = dy * SETTINGS.playerSpeed * (CLASSES[p.classId]?.movementMultiplier || 1) *
            SETTINGS.dashSpeedMultiplier * slowMultiplier;
        }
        if (p.classId === 'phantom') {
          p.phantomAfterimageUntil = game.time + SETTINGS.phantomAfterimageSeconds;
          game.decoys.push({ id: `afterimage-${p.id}-${game.time}`, ownerId: p.id, type: 'phantom-afterimage',
            classId: 'phantom', team: p.team, color: p.color, x: dashStart.x, y: dashStart.y,
            vx: dx * SETTINGS.playerSpeed * CLASSES.phantom.movementMultiplier * SETTINGS.dashSpeedMultiplier,
            vy: dy * SETTINGS.playerSpeed * CLASSES.phantom.movementMultiplier * SETTINGS.dashSpeedMultiplier,
            angle: p.angle, expiresAt: p.phantomAfterimageUntil, alive: true, health: 1 });
        }
      }
      const cls = CLASSES[p.classId] || CLASSES.specter;
      const speed = SETTINGS.playerSpeed * cls.movementMultiplier * (p.trainingSpeedMultiplier || 1) *
        (canAct ? Math.max(0, 1 - movementSlow(p, game.time)) : 0) *
        (p.invisibleUntil > game.time ? CLASSES.eclipse.passiveKillSpeedMultiplier : 1) *
        (1 + (p.classId === 'nexus' ? p.nexusStacks : 0) * SETTINGS.nexusPassiveSpeedPerStack);
      const accel = Math.min(1, SETTINGS.acceleration * dt);
      if (!canAct) { p.vx=0; p.vy=0; }
      else if (game.time >= p.dashUntil) { p.vx += (mx / norm * (mx || my ? speed : 0) - p.vx) * accel; p.vy += (my / norm * (mx || my ? speed : 0) - p.vy) * accel; }
      const worldLimit = SETTINGS.worldSize / 2 - collisionRadius(p, game.config.shipScale || SETTINGS.shipScale);
      p.x = clamp(p.x + p.vx * dt, -worldLimit, worldLimit);
      p.y = clamp(p.y + p.vy * dt, -worldLimit, worldLimit);
      if (game.time - p.lastDamageAt >= SETTINGS.regenDelay && p.health < p.maxHealth) {
        if (p.regenPulseAt < p.lastDamageAt + SETTINGS.regenDelay) p.regenPulseAt = game.time;
        p.health = Math.min(p.maxHealth, p.health + p.maxHealth * SETTINGS.regenMaxHealthPercentPerSecond * dt);
      }
      if (Math.abs(p.x) > game.arenaSize / 2 || Math.abs(p.y) > game.arenaSize / 2) dealDamage(game, p, SETTINGS.zoneDamagePerSecond * dt, null);
      if (p.alive && cls.weapon === 'rail-lance' && canAct) makeShot(game, p, input, dt, inputs);
      else if (p.alive && input.shoot && canAct) makeShot(game, p, input, dt, inputs);
      else if (cls.weapon === 'laser') resetAegisLock(p);
      p.trail.push({ x: p.x, y: p.y, life: SETTINGS.trailLifeSeconds }); if (p.trail.length > SETTINGS.trailPointLimit) p.trail.shift();
    }

    resolveShipCollisions(game, previousPositions);
    for (const event of pullEvents) {
      if (distance(event.target, event.field) < event.field.radius) {
        interruptActiveActions(game, event.target, 'displacement');
        successfulPulls.add(`${event.field.id}:${event.target.id}`);
        const owner = game.players.find(player => player.id === event.field.ownerId &&
          player.alive && player.classId === 'nexus');
        if (!owner) { event.progress.seconds = 0; continue; }
        event.progress.seconds += dt;
        while (event.progress.seconds >= SETTINGS.nexusPassivePullSeconds) {
          event.progress.seconds -= SETTINGS.nexusPassivePullSeconds;
          if (owner) {
            owner.nexusStacks = Math.min(SETTINGS.nexusPassiveStacks, owner.nexusStacks + 1);
            owner.nexusStacksUntil = game.time + SETTINGS.nexusPassiveSeconds;
          }
        }
      } else event.progress.seconds = 0;
    }
    for (const field of game.fields) {
      for (const [targetId, progress] of Object.entries(field.pullProgress || {})) {
        if (!successfulPulls.has(`${field.id}:${targetId}`)) progress.seconds = 0;
      }
    }
    updateDecoys(game, dt);

    for (const b of game.bullets) {
      if (b.fireAt != null && game.time < b.fireAt) continue;
      const owner = game.players.find(p => p.id === b.owner);
      if (b.lifetime != null && game.time >= b.lifetime) {
        if (b.type === PROJECTILE_TYPES.AREA) {
          resolveAreaDamage(game, b, b.explosionRadius || 0, b.areaDamage ?? b.damage ?? 0, owner);
        }
        resolvePhantomVolley(game, b);
        if (b.classId === 'surge') resetSurgeCombo(owner);
        b.distance = (b.range || SETTINGS.bulletRange) + 1;
        continue;
      }
      if ((b.hexVolley || b.deadeyeRound || b.onslaughtLock) && b.homingTargetId) {
        const target = targetableShips(game).find(p => p.id === b.homingTargetId);
        if (target?.alive && (target.invisibleUntil || 0) <= game.time) {
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          const delta = wrapAngle(desired - b.angle);
          const turnRate = b.homingTurnRate || SETTINGS.eclipseHomingTurnRate;
          b.angle = wrapAngle(b.angle + clamp(delta, -turnRate * dt, turnRate * dt));
          const projectileSpeed = b.deadeyeRound || b.onslaughtLock
            ? SETTINGS.onslaughtProjectileSpeed : SETTINGS.bulletSpeed;
          b.vx = Math.cos(b.angle) * projectileSpeed;
          b.vy = Math.sin(b.angle) * projectileSpeed;
        }
      }
      const oldX = b.x, oldY = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
      b.distance += Math.hypot(b.x - oldX, b.y - oldY);
      let outOfArena = false;
      const boundary = b.globalRange ? SETTINGS.worldSize / 2 : game.arenaSize / 2;
      if (b.bounces > 0 && (Math.abs(b.x) > boundary || Math.abs(b.y) > boundary)) {
        if (Math.abs(b.x) > game.arenaSize / 2) { b.vx *= -1; b.x = clamp(b.x, -game.arenaSize / 2, game.arenaSize / 2); }
        if (Math.abs(b.y) > game.arenaSize / 2) { b.vy *= -1; b.y = clamp(b.y, -game.arenaSize / 2, game.arenaSize / 2); }
        b.bounces--;
      } else if (Math.abs(b.x) > boundary || Math.abs(b.y) > boundary) outOfArena = true;
      if (outOfArena || b.distance > (b.range || SETTINGS.bulletRange)) {
        if (b.type === PROJECTILE_TYPES.AREA) {
          resolveAreaDamage(game, b, b.explosionRadius || 0, b.areaDamage ?? b.damage ?? 0, owner);
        }
        resolvePhantomVolley(game, b);
        if (b.classId === 'surge') resetSurgeCombo(owner);
        b.distance = (b.range || SETTINGS.bulletRange) + 1;
        continue;
      }
      const hitPlayerIds = b.hitPlayerIds || (b.hitPlayerIds = []);
      const hits = [];
      if (b.type !== PROJECTILE_TYPES.AREA) for (const p of targetableShips(game)) {
        if (!p.alive || (p.invisibleUntil > game.time && owner?.team !== p.team) || !enemy(owner || { id: b.owner, team: b.team }, p, game.config.mode)) continue;
        if (hitPlayerIds.includes(p.id)) continue;
        if (!segmentNearPoint(oldX, oldY, b.x, b.y, p, 20 * game.config.shipScale + SETTINGS.bulletRadius)) continue;
        const t = segmentPolygonHit({ x: oldX, y: oldY }, { x: b.x, y: b.y }, hullVertices(p, game.config.shipScale), SETTINGS.bulletRadius);
        if (t != null) {
          hits.push({ p, t, x: oldX + (b.x - oldX) * t, y: oldY + (b.y - oldY) * t });
        }
      }
      hits.sort((a, b) => a.t - b.t);
      const resolvedHits = b.type === PROJECTILE_TYPES.PIERCING ? hits : hits.slice(0, 1);
      for (const hit of resolvedHits) {
        hitPlayerIds.push(hit.p.id);
        if (owner) owner.hits++;
        if (hit.p.type === 'phantom-copy' || hit.p.type === 'phantom-afterimage') {
          resolveDecoyHit(game, hit.p);
          if (b.type === PROJECTILE_TYPES.EXPLOSIVE) {
            resolveAreaDamage(game, hit, b.explosionRadius || 0, b.areaDamage ?? b.damage ?? 0, owner,
              b.deadeyeRound ? {} : { excludedIds: [hit.p.id] });
            if (b.deadeyeRound) addParticles(game, hit.x, hit.y, '#ff795e', SETTINGS.hitParticles * 2);
          }
          if (b.type !== PROJECTILE_TYPES.PIERCING) {
            b.distance = (b.range || SETTINGS.bulletRange) + 1;
            break;
          }
          continue;
        }
        if (b.hexVolley) {
          game.volleyHits[b.volleyId] = (game.volleyHits[b.volleyId] || 0) + 1;
          b.damage = SETTINGS.baseHealth * CLASSES.eclipse.volleyDamageBase / 100 *
            Math.pow(2, game.volleyHits[b.volleyId] - 1) * CLASSES.eclipse.attackMultiplier;
        }
        if (b.classId === 'surge') resolveSurgeHit(game, owner, hit.p, b);
        const modifiers = [];
        if (b.classId === 'nexus' && isInSingularity(game, hit.p)) modifiers.push(1.15);
        if (b.classId === 'onslaught') {
          if (owner && distance(owner, hit.p) > SETTINGS.onslaughtLongRange) modifiers.push(1 + SETTINGS.onslaughtLongRangeBonus);
          const vx = b.x - oldX, vy = b.y - oldY, lengthSquared = vx * vx + vy * vy;
          const t = lengthSquared > 0 ? clamp(((hit.p.x - oldX) * vx + (hit.p.y - oldY) * vy) / lengthSquared, 0, 1) : 0;
          const precisionDistance = Math.hypot(hit.p.x - (oldX + vx * t), hit.p.y - (oldY + vy * t));
          if (b.fullyCharged && precisionDistance <= SETTINGS.onslaughtPrecisionRadius) {
            modifiers.push(1 + SETTINGS.onslaughtPrecisionBonus);
          }
          if (b.fullyCharged && owner) {
            owner.onslaughtOverchargeUntil = game.time + SETTINGS.onslaughtOverchargeSeconds;
            owner.onslaughtEnergyDiscount = true;
          }
        }
        const damage = (b.damage ?? SETTINGS.bulletDamage) + (b.bonusDamage || 0);
        addParticles(game, hit.x, hit.y, hit.p.color, SETTINGS.hitParticles);
        dealDamage(game, hit.p, damage, owner, false, false, modifiers);
        if (b.appliesSlow && hit.p.alive) {
          addTimedEffect(hit.p, { type: 'nexus-orb-slow', category: 'movementSlow',
            sourceId: b.owner, amount: SETTINGS.nexusSlowPercent, expiresAt: game.time + SETTINGS.nexusSlowSeconds });
          hit.p.slowUntil = Math.max(hit.p.slowUntil, game.time + SETTINGS.nexusSlowSeconds);
        }
        if (b.phantomVolleyId) resolvePhantomVolley(game, b, hit.p);
        if (b.type === PROJECTILE_TYPES.EXPLOSIVE) {
          resolveAreaDamage(game, hit, b.explosionRadius || 0, b.areaDamage ?? b.damage ?? 0, owner,
            b.deadeyeRound ? {} : { excludedIds: [hit.p.id] });
          if (b.deadeyeRound) addParticles(game, hit.x, hit.y, '#ff795e', SETTINGS.hitParticles * 2);
        }
        if (b.type !== PROJECTILE_TYPES.PIERCING) {
          b.distance = (b.range || SETTINGS.bulletRange) + 1;
          break;
        }
      }
      if (resolvedHits.length === 0 && b.classId === 'surge' && b.distance > (b.range || SETTINGS.bulletRange)) resetSurgeCombo(owner);
      if (b.type === PROJECTILE_TYPES.AREA && (b.lifetime == null || b.lifetime <= game.time)) {
        resolveAreaDamage(game, b, b.explosionRadius || 0, b.areaDamage ?? b.damage ?? 0, owner);
        b.distance = (b.range || SETTINGS.bulletRange) + 1;
      }
    }
    game.bullets = game.bullets.filter(b => b.distance <= (b.range || SETTINGS.bulletRange) && (b.lifetime == null || b.lifetime > game.time));
    for(const id of Object.keys(game.volleyHits)) if(!game.bullets.some(b=>b.volleyId===id)) delete game.volleyHits[id];
    game.lasers.forEach(l=>l.life-=dt); game.lasers=game.lasers.filter(l=>l.life>0);
    game.particles.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }); game.particles = game.particles.filter(q => q.life > 0);
    game.damageNumbers.forEach(q => { q.y -= SETTINGS.damageNumberRiseSpeed * dt; q.life -= dt; }); game.damageNumbers = game.damageNumbers.filter(q => q.life > 0);
    game.healEffects.forEach(effect => { effect.life -= dt; }); game.healEffects = game.healEffects.filter(effect => effect.life > 0);
    if (game.config.kind === 'koth') {
      const present = game.players.filter(p => p.alive && Math.hypot(p.x - game.hill.x, p.y - game.hill.y) <= game.hill.radius);
      const teams = [...new Set(present.map(p => p.team))];
      if (teams.length === 1) { game.hill.scoreClock += dt; while (game.hill.scoreClock >= SETTINGS.hillPointInterval) { game.hill.scoreClock -= SETTINGS.hillPointInterval; game.scores[teams[0]]++; } }
      if (game.scores.some(s => s >= game.scoreLimit)) { const wi = game.scores.indexOf(Math.max(...game.scores)); game.winner = wi; game.over = true; }
    }
    game.killFeed = game.killFeed.filter(k => game.time - k.at < SETTINGS.killFeedSeconds);
    if (!game.isTraining) checkEnd(game);
    return game;
  }

  function scoreboard(game) {
    return [...game.players].sort((a, b) => (game.config.mode === 'ffa' ? (game.scores[b.id] || 0) - (game.scores[a.id] || 0) : game.scores[b.team] - game.scores[a.team]) || b.kills - a.kills);
  }
  function accuracy(p) { return p.shots ? Math.round(p.hits / p.shots * 100) : 0; }
  function serializeBase(game) {
    const snapshot = JSON.parse(JSON.stringify(game));
    snapshot.particles = snapshot.particles.slice(-SETTINGS.networkParticleLimit);
    delete snapshot.stepDelta;
    for (const p of snapshot.players) {
      p.trail = p.trail.slice(-2);
      delete p.poseHistory;
      delete p.damageBy;
      delete p.botThinkAt;
      delete p.botAim;
      delete p.botMove;
      delete p.botStrafe;
      delete p.botTargetId;
    }
    return snapshot;
  }
  function serialize(game, viewerId = null, baseSnapshot = null) {
    const base = baseSnapshot || serializeBase(game);
    const snapshot = { ...base, players: base.players.map(player => ({ ...player })) };
    snapshot.damageNumbers = base.damageNumbers.filter(number => number.sourceId === viewerId || number.targetId === viewerId);
    for (const player of snapshot.players) {
      if (player.id !== viewerId) {
        delete player.droneTargetId;
        delete player.dronePulseTargetId;
        delete player.dronePulseAt;
        delete player.droneNextPulseAt;
      }
    }
    return snapshot;
  }
  return { SETTINGS, CLASSES, TEAM_COLORS, SHIP_COLORS, PROJECTILE_TYPES, normalizeShipColor, HULL_POINTS,
    clamp, wrapAngle, maxSP, hullVertices, targetableShips, aimAssistForTarget, normalizeConfig, createGame, changePlayerClass,
    spawnPlayer, step, scoreboard, accuracy, serializeBase, serialize };
});
