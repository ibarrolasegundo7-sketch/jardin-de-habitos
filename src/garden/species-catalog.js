/**
 * Catálogo de 15 especies pixel art originales con silueta, paleta y coste de desbloqueo.
 */

export const SPECIES_CATALOG = Object.freeze({
  sunflower: { id: "sunflower", name: "Girasol",    cost: 0,  flowering: true,  petal: "#f4c430", center: "#6d411c", leaf: "#4e9a51", leafDark: "#367339", pot: "#c76b43", potRim: "#de8259" },
  lavender:  { id: "lavender",  name: "Lavanda",    cost: 0,  flowering: true,  petal: "#9b72cf", center: "#c3a6eb", leaf: "#5c9e72", leafDark: "#3e7852", pot: "#b87b5e", potRim: "#d19377" },
  cactus:    { id: "cactus",    name: "Cactus",     cost: 0,  flowering: true,  petal: "#e66c8c", center: "#ffd166", leaf: "#499f68", leafDark: "#2f784a", pot: "#c96f49", potRim: "#e28a64" },
  bonsai:    { id: "bonsai",    name: "Bonsái",     cost: 0,  flowering: true,  petal: "#eb8db5", center: "#f7c6db", leaf: "#4c9658", leafDark: "#326e3c", pot: "#5b7c8d", potRim: "#7699ab" },
  fresa:     { id: "fresa",     name: "Fresa",      cost: 0,  flowering: true,  petal: "#e34f5a", center: "#ffe184", leaf: "#54a24b", leafDark: "#397a32", pot: "#c26c4b", potRim: "#da8767" },
  margarita: { id: "margarita", name: "Margarita",  cost: 25, flowering: true,  petal: "#fff9eb", center: "#f2b705", leaf: "#56a354", leafDark: "#397537", pot: "#b57d56", potRim: "#cf966f" },
  rosa:      { id: "rosa",      name: "Rosa",       cost: 30, flowering: true,  petal: "#d9435f", center: "#ff8fa3", leaf: "#3f8748", leafDark: "#2a5e31", pot: "#8c6252", potRim: "#a87c6b" },
  trebol:    { id: "trebol",    name: "Trébol",     cost: 30, flowering: false, petal: "#88d47e", center: "#d4f5c4", leaf: "#48a856", leafDark: "#2d7838", pot: "#a6754b", potRim: "#c28e61" },
  tulipan:   { id: "tulipan",   name: "Tulipán",    cost: 35, flowering: true,  petal: "#f26b4f", center: "#ffbe76", leaf: "#58a662", leafDark: "#3a7842", pot: "#c77d58", potRim: "#df9772" },
  aloe:      { id: "aloe",      name: "Aloe vera",  cost: 35, flowering: false, petal: "#a3d977", center: "#d7f2ba", leaf: "#5aa676", leafDark: "#3c7a53", pot: "#829199", potRim: "#9eadb5" },
  bambu:     { id: "bambu",     name: "Bambú",      cost: 40, flowering: false, petal: "#98d468", center: "#c4eb9b", leaf: "#66ad49", leafDark: "#457d2f", pot: "#5e7a6d", potRim: "#789688" },
  helecho:   { id: "helecho",   name: "Helecho",    cost: 40, flowering: false, petal: "#7dc969", center: "#b4e8a2", leaf: "#48964f", leafDark: "#2e6b34", pot: "#996a4d", potRim: "#b58364" },
  orquidea:  { id: "orquidea",  name: "Orquídea",   cost: 45, flowering: true,  petal: "#c96bd1", center: "#ffd6ec", leaf: "#468f59", leafDark: "#2d633b", pot: "#726a87", potRim: "#8d84a3" },
  monstera:  { id: "monstera",  name: "Monstera",   cost: 50, flowering: false, petal: "#77c97e", center: "#b8ebb9", leaf: "#388751", leafDark: "#235c35", pot: "#bf7b54", potRim: "#d9946c" },
  sakura:    { id: "sakura",    name: "Sakura",     cost: 70, flowering: true,  petal: "#f7a8c4", center: "#ffe3ee", leaf: "#5ea369", leafDark: "#3f7548", pot: "#695a54", potRim: "#85746d" }
});
