// PROTOTYPE: fake data, no API.
export const myWishlist = {
  name: "Birthday 2027",
  shareUrl: "https://wishlist.localhost/s/k3Jd9xQ2mZ",
  wishes: [
    { id: "1", title: "Lego Botanical Bonsai", price: "€49.99", url: "lego.com", note: "The pink one if possible" },
    { id: "2", title: "Le Creuset dutch oven, 24 cm", price: "€289", url: "lecreuset.fr", note: "" },
    { id: "3", title: "A day of climbing lessons", price: "", url: "", note: "Anywhere near Lyon" },
    { id: "4", title: "Kindle Paperwhite", price: "€169.99", url: "amazon.fr", note: "" },
  ],
};

export const reservedOn = [
  {
    owner: "Alice Martin",
    wishlist: "Christmas 2026",
    wishes: [
      { id: "a", title: "Wool scarf, forest green", price: "€35" },
      { id: "b", title: "The Overstory (paperback)", price: "€12" },
    ],
  },
  {
    owner: "Hugo Bernard",
    wishlist: "30th birthday",
    wishes: [{ id: "c", title: "Aeropress Go", price: "€39" }],
  },
];

export const sharedWishlist = {
  owner: "Alice Martin",
  name: "Christmas 2026",
  wishes: [
    { id: "a", title: "Wool scarf, forest green", price: "€35", reservedBy: "You" },
    { id: "b", title: "The Overstory (paperback)", price: "€12", reservedBy: "Bob" },
    { id: "d", title: "Noise-cancelling headphones", price: "€249", reservedBy: null },
    { id: "e", title: "Pottery class for two", price: "€90", reservedBy: null },
  ],
};
