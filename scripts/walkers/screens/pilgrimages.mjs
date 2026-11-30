// Copied from the open-pilgrimages dataset, the catalog the app fetches (PilgrimageCatalogService), at release v1.13.0.
export const RELEASE = "v1.13.0";
export const CATALOG = [
  { name: "Camino de Santiago", routes: [
    { id: "camino-frances", name: "Camino de Santiago (Frances)", country: "ES", distanceKm: 764, stageCount: 33, sparse: true },
    { id: "camino-norte", name: "Camino del Norte (Northern Way)", country: "ES", distanceKm: 788, stageCount: 34, sparse: false }
  ] },
  { name: "Kumano Kodō", routes: [
    { id: "kumano-kodo-nakahechi", name: "Nakahechi (Central Route)", country: "JP", distanceKm: 36, stageCount: 4, sparse: false },
    { id: "kumano-kodo-kohechi", name: "Kohechi (Mountain Route)", country: "JP", distanceKm: 63, stageCount: 4, sparse: false }
  ] },
  { name: "Shikoku 88 Temple Pilgrimage", routes: [
    { id: "shikoku-88-awa", name: "Awa (Temples 1-23)", country: "JP", distanceKm: 154.5, stageCount: 5, sparse: false },
    { id: "shikoku-88-tosa", name: "Tosa (Temples 23-39)", country: "JP", distanceKm: 418.5, stageCount: 15, sparse: false },
    { id: "shikoku-88-iyo", name: "Iyo (Temples 39-65)", country: "JP", distanceKm: 365.7, stageCount: 14, sparse: false },
    { id: "shikoku-88-sanuki", name: "Sanuki (Temples 65-88, and the return to Temple 1)", country: "JP", distanceKm: 202.2, stageCount: 6, sparse: false }
  ] },
  { name: "St. Olav Ways", routes: [
    { id: "st-olav-ways-gudbrandsdalsleden", name: "Gudbrandsdalsleden", country: "NO", distanceKm: 643, stageCount: 24, sparse: false }
  ] }
];

export const ROUTES = {
  'camino-frances': {
    summary: "The most popular pilgrimage route to Santiago de Compostela, crossing the Pyrenees from France and traversing northern Spain for 764 km. Walked continuously since the 9th century.",
    stages: [
      ["Saint-Jean-Pied-de-Port to Roncesvalles", 24.2, 1419, 7, 9, "hard"],
      ["Roncesvalles to Zubiri", 21.4, 310, 5, 7, "moderate"],
      ["Zubiri to Pamplona", 20.4, 314, 5, 6, "easy"],
      ["Pamplona to Puente la Reina", 23.9, 414, 6, 7, "moderate"],
      ["Puente la Reina to Estella", 21.6, 399, 5, 7, "moderate"],
      ["Estella to Los Arcos", 21.3, 388, 5, 7, "moderate"],
      ["Los Arcos to Logroño", 27.6, 368, 6, 8, "moderate"],
      ["Logroño to Nájera", 28.5, 366, 6, 8, "moderate"],
      ["Nájera to Santo Domingo de la Calzada", 20.7, 327, 5, 6, "easy"],
      ["Santo Domingo de la Calzada to Belorado", 22, 328, 5, 7, "easy"],
      ["Belorado to San Juan de Ortega", 23.9, 430, 6, 7, "moderate"],
      ["San Juan de Ortega to Burgos", 25.8, 141, 6, 7, "moderate"],
      ["Burgos to Hornillos del Camino", 20.3, 103, 5, 6, "moderate"],
      ["Hornillos del Camino to Castrojeriz", 19.9, 174, 5, 6, "moderate"],
      ["Castrojeriz to Frómista", 24.7, 201, 6, 7, "moderate"],
      ["Frómista to Carrión de los Condes", 18.8, 73, 4, 5, "easy"],
      ["Carrión de los Condes to Terradillos de los Templarios", 26.3, 105, 6, 7, "moderate"],
      ["Terradillos de los Templarios to Bercianos del Real Camino", 23.2, 119, 5, 7, "moderate"],
      ["Bercianos del Real Camino to Mansilla de las Mulas", 26.3, 31, 6, 8, "moderate"],
      ["Mansilla de las Mulas to León", 18.4, 107, 4, 5, "easy"],
      ["León to San Martín del Camino", 24.6, 131, 6, 7, "moderate"],
      ["San Martín del Camino to Astorga", 23.7, 190, 5, 7, "moderate"],
      ["Astorga to Foncebadón", 25.8, 576, 6, 8, "moderate"],
      ["Foncebadón to Ponferrada", 26.8, 232, 7, 9, "hard"],
      ["Ponferrada to Villafranca del Bierzo", 23.2, 233, 5, 7, "moderate"],
      ["Villafranca del Bierzo to O Cebreiro", 27.8, 845, 8, 10, "hard"],
      ["O Cebreiro to Triacastela", 20.6, 273, 5, 7, "moderate"],
      ["Triacastela to Sarria", 17.8, 350, 4, 6, "moderate"],
      ["Sarria to Portomarín", 22.2, 398, 5, 7, "moderate"],
      ["Portomarín to Palas de Rei", 24.8, 519, 6, 7, "moderate"],
      ["Palas de Rei to Arzúa", 28.5, 491, 7, 8, "hard"],
      ["Arzúa to O Pedrouzo", 19.3, 351, 5, 6, "moderate"],
      ["O Pedrouzo to Santiago de Compostela", 19.4, 318, 5, 6, "moderate"]
    ]
  }
};

export const MORNINGS = {
  'camino-frances': {
    32: { theme: "Arrival", narrative: "The last day. Monte do Gozo — Mount of Joy — is where medieval pilgrims first saw the cathedral spires and wept. Today the view is partially blocked by buildings, but the emotional weight is the same. You walk through suburbs, past an airport, through parking lots. The Camino does not give you a cinematic ending. It gives you an ordinary one. And then, suddenly, you are standing in the Praza do Obradoiro, looking up at the cathedral, and everything you have walked crashes into this moment. Most pilgrims stand in the plaza and do not know what to do with themselves.", warnings: [], closing: "You have arrived. But have you arrived at what you were looking for?" }
  }
};
