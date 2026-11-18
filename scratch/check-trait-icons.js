async function checkTraitIcons() {
  const list = [
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_kda.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_truedamage.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_heartsteel.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_pentakill.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_jazz.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_edm.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_hyperpop.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_crowddiver.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_executioner.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_guardian.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_bruiser.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_spellweaver.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_rapidfire.png',
    'https://raw.communitydragon.org/latest/game/assets/ux/traiticons/trait_icon_10_bigshot.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_kda.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_truedamage.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_heartsteel.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_pentakill.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_jazz.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_edm.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_hyperpop.png',
    'https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/traits/spatula/set10/tft10_emblem_executioner.png'
  ];
  for (const u of list) {
    const res = await fetch(u, { method: 'HEAD' });
    console.log(res.status, u.split('/').pop());
  }
}
checkTraitIcons();
