export interface SparePart {
  id: string;
  name: string;
  fits: string;
  price: number;
  /** Pieces in the workshop. */
  stock: number;
}

export const spareParts: SparePart[] = [
  { id: "switch-linear-45", name: "Linear 45 switches, 10 pieces", fits: "All layouts", price: 5, stock: 86 },
  { id: "switch-linear-60", name: "Linear 60 switches, 10 pieces", fits: "All layouts", price: 5, stock: 41 },
  { id: "switch-silent-50", name: "Silent 50 switches, 10 pieces", fits: "All layouts", price: 7, stock: 23 },
  {
    id: "switch-tactile-55",
    name: "Tactile 55 switches, 10 pieces",
    fits: "All layouts",
    price: 5,
    stock: 112,
  },
  {
    id: "switch-tactile-67",
    name: "Tactile 67 switches, 10 pieces",
    fits: "All layouts",
    price: 7,
    stock: 12,
  },
  { id: "switch-clicky-60", name: "Clicky 60 switches, 10 pieces", fits: "All layouts", price: 5, stock: 38 },
  { id: "keycap", name: "One keycap, any legend", fits: "All layouts", price: 2, stock: 400 },
  { id: "plate-36", name: "Plate, one half", fits: "36 keys", price: 24, stock: 6 },
  { id: "plate-42", name: "Plate, one half", fits: "42 keys", price: 24, stock: 9 },
  { id: "plate-56", name: "Plate, one half", fits: "56 keys", price: 28, stock: 4 },
  { id: "board-36", name: "Circuit board, one half", fits: "36 keys", price: 46, stock: 3 },
  { id: "board-42", name: "Circuit board, one half", fits: "42 keys", price: 49, stock: 7 },
  { id: "board-56", name: "Circuit board, one half", fits: "56 keys", price: 56, stock: 0 },
  { id: "socket", name: "Hot-swap sockets, 5 pieces", fits: "All layouts", price: 3, stock: 60 },
  { id: "usb", name: "USB-C port with solder paste", fits: "All layouts", price: 6, stock: 18 },
  { id: "battery", name: "Battery, 1200 mAh", fits: "Wireless", price: 14, stock: 22 },
  { id: "knob", name: "Knob with encoder", fits: "Keyboards with a knob", price: 16, stock: 11 },
  { id: "foam", name: "Foam, both halves", fits: "All layouts", price: 8, stock: 15 },
  { id: "feet", name: "Set of 8 feet", fits: "All layouts", price: 9, stock: 34 },
  { id: "screws", name: "16 M2 screws and a hex key", fits: "All layouts", price: 4, stock: 52 },
  { id: "bridge", name: "Cable between the halves, 30 cm", fits: "Cable keyboards", price: 11, stock: 19 },
  {
    id: "bridge-long",
    name: "Cable between the halves, 80 cm",
    fits: "Cable keyboards",
    price: 14,
    stock: 0,
  },
];
