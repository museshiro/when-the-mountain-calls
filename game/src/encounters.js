// encounters.js — ordinary encounter dengan pilihan taktis nyata.
// Setiap pilihan mengubah hasil (HP / gear / stamina), bukan kosmetik.

export function wolfEncounter(state) {
  const hasTorch = state.gear.torch;
  const hasRations = state.gear.rations > 0;
  return {
    id: "wolves",
    title: "WOLVES ON THE NARROW PASS",
    text: "A pack of grey wolves blocks the narrow pass ahead. Their eyes catch the light. They have not seen you yet — but the trail is the only way through.",
    options: [
      {
        key: "1",
        label: "Fight them off with your torch",
        detail: "Torch burns out. HP -10. The pack scatters.",
        enabled: hasTorch,
        disabledReason: "needs a torch",
      },
      {
        key: "2",
        label: "Throw rations as a decoy",
        detail: "Rations -1. The wolves feast while you slip past, unharmed.",
        enabled: hasRations,
        disabledReason: "needs rations",
      },
      {
        key: "3",
        label: "Sneak around the long way",
        detail: "Stamina -20. If spotted (50/50), the wolves attack: HP -15.",
        enabled: true,
        disabledReason: "",
      },
    ],
  };
}

export function resolveWolfChoice(state, key) {
  const log = state.log;
  if (key === "1" && state.gear.torch) {
    state.gear.torch = false;
    state.player.hp -= 10;
    state.wolfDone = true;
    log.push("You swing the burning torch. The wolves yelp and scatter. Torch lost. (-10 HP)");
    return "torch";
  }
  if (key === "2" && state.gear.rations > 0) {
    state.gear.rations -= 1;
    state.wolfDone = true;
    log.push("You toss your rations aside. The wolves tear into the food — you slip past untouched.");
    return "rations";
  }
  if (key === "3") {
    state.player.stamina -= 20;
    if (state.player.stamina < 0) state.player.stamina = 0;
    const spotted = state.rng.next() < 0.5;
    if (spotted) {
      state.player.hp -= 15;
      log.push("A wolf catches your scent! You sprint the long way round, bitten and bleeding. (-15 HP, -20 stamina)");
    } else {
      log.push("You crawl the long way round, silent as snowfall. The wolves never notice. (-20 stamina)");
    }
    state.wolfDone = true;
    return spotted ? "sneak-spotted" : "sneak-clean";
  }
  return null;
}

export function climberEncounter(state) {
  const hasRations = state.gear.rations > 0;
  return {
    id: "climber",
    title: "A STRANDED CLIMBER",
    text: "A climber sits against a boulder, ankle swollen, pack empty. 'Three days,' she rasps. 'I know this mountain. Help me, and I will help you.'",
    options: [
      {
        key: "1",
        label: "Share your rations",
        detail: "Rations -1. She gives you her old ward charm in thanks.",
        enabled: hasRations,
        disabledReason: "needs rations",
      },
      {
        key: "2",
        label: "Carry her to the lower trail",
        detail: "Stamina -25. She shows you a hidden rope cache: +1 rope if you lack one.",
        enabled: state.player.stamina > 25,
        disabledReason: "needs stamina",
      },
      {
        key: "3",
        label: "Leave her and press on",
        detail: "Nothing changes. The mountain remembers.",
        enabled: true,
        disabledReason: "",
      },
    ],
  };
}

export function resolveClimberChoice(state, key) {
  const log = state.log;
  if (key === "1" && state.gear.rations > 0) {
    state.gear.rations -= 1;
    if (!state.gear.charm) {
      state.gear.charm = true;
      log.push("You share your food. In thanks she presses her ward charm into your hand. (+Ward Charm)");
    } else {
      log.push("You share your food. She thanks you and points out a safe trail ahead. (+10 HP, warm meal)");
      state.player.hp = Math.min(100, state.player.hp + 10);
    }
    state.climberDone = true;
    return "share";
  }
  if (key === "2" && state.player.stamina > 25) {
    state.player.stamina -= 25;
    if (!state.gear.rope) {
      state.gear.rope = true;
      log.push("You carry her down. She shows you a rope cache hidden under the stones. (+Rope)");
    } else {
      log.push("You carry her down. She marks a shortcut on your map — you feel steadier. (+10 HP)");
      state.player.hp = Math.min(100, state.player.hp + 10);
    }
    state.climberDone = true;
    return "carry";
  }
  if (key === "3") {
    log.push("You leave her. Her eyes follow you down the trail.");
    state.climberDone = true;
    return "leave";
  }
  return null;
}
