/*
 * EDIT THIS FILE to change what the invitation says.
 * If you change the date or place, also update wedding.ics and the
 * <meta> tags at the top of index.html (WhatsApp reads those for the preview).
 */
window.INVITE = {
  bride: { short: "Dr. Ashy", name: "Dr. Ashy Anna", full: "Dr. Ashy Anna Tharthiose" },
  groom: { short: "Thomas", name: "Thomas Eldho", full: "Thomas Eldho" },

  // Kerala time (+05:30)
  start: "2027-01-25T14:30:00+05:30",
  durationHours: 3,

  venue: {
    name: "Martha Mariyam Cathedral Valiyapally",
    address: "Kothamangalam",
  },
  reception: {
    name: "Mar Basil Convention Centre",
    address: "Kothamangalam",
    mapUrl: "https://maps.app.goo.gl/x6aYf4zN61xXfP4YA",
    mapQuery: "Mar Basil Convention Centre, Kothamangalam",
  },

  schedule: [
    { time: "2:30", meridiem: "pm", title: "Holy Matrimony", note: "Martha Mariyam Cathedral Valiyapally, Kothamangalam" },
    { time: "6:30", meridiem: "pm onwards", title: "Reception", note: "Mar Basil Convention Centre, Kothamangalam" },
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

  // Background song (starts when the guest opens the invitation).
  music: "assets/perfect.aac",
};
