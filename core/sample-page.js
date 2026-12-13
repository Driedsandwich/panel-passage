export const samplePage = {
  panels: [
    { id: "1", x: 0, y: 0, w: 200, h: 120 },
    { id: "2", x: 210, y: 0, w: 200, h: 120 },
    { id: "3", x: 0, y: 130, w: 200, h: 120 },
    { id: "4", x: 210, y: 130, w: 200, h: 120 },
  ],
  balloons: [
    { id: "ask", panelId: "1", speaker: "Turtle", text: "Can you reach that leaf?", x: 8, y: 8 },
    { id: "offer", panelId: "2", speaker: "Bird", text: "Here you go", x: 218, y: 8 },
    { id: "thanks", panelId: "3", speaker: "Turtle", text: "Thank you", x: 8, y: 138 },
    { id: "reply", panelId: "4", speaker: "Bird", text: "You're welcome", x: 218, y: 138 },
  ],
  authoredOrder: [
    { panelId: "1", balloonIds: ["ask"] },
    { panelId: "2", balloonIds: ["offer"] },
    { panelId: "4", balloonIds: ["reply"] },
    { panelId: "3", balloonIds: ["thanks"] },
  ],
};
