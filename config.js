/*
 * EDIT THIS FILE to change what the invitation says.
 * If you change the date or place, also update wedding.ics and the
 * <meta> tags at the top of index.html (WhatsApp reads those for the preview).
 */
window.INVITE = {
  bride: { short: "Ashy", name: "Ashy Anna", full: "Ashy Anna Tharthiose" },
  groom: { short: "Thomas", name: "Thomas Eldho", full: "Thomas Eldho" },

  // Kerala time (+05:30)
  start: "2027-01-25T10:30:00+05:30",
  durationHours: 3,

  venue: {
    name: "Kothamangalam",
    address: "Kothamangalam, Ernakulam, Kerala",
    // Put the church or hall name here for an exact pin, e.g. "St Mary's Church, Kothamangalam"
    mapQuery: "Kothamangalam, Kerala",
  },

  // Add more rows when you know them, e.g.
  // { time: "12:00", meridiem: "noon", title: "Reception", note: "Lunch at ... hall" }
  schedule: [
    { time: "10:30", meridiem: "am", title: "Holy Matrimony", note: "The wedding ceremony, Kothamangalam" },
  ],

  // Optional sections. They stay hidden while empty.
  dressCode: [
    // { name: "Ruby", color: "#8f1426" }, { name: "Gold", color: "#c99b52" }
  ],
  notes: [
    // { title: "Unplugged ceremony", text: "Please keep phones away during the ceremony." }
  ],

  rsvp: {
    // Your WhatsApp number with country code, digits only, e.g. "9198XXXXXXXX".
    // Left empty, guests choose the chat in WhatsApp themselves.
    whatsapp: "",
  },

  // The soundtrack of the dance video plays by default.
  // To use your own song, add the file as assets/music.mp3 and change this line.
  music: "assets/dance.mp4",
};
