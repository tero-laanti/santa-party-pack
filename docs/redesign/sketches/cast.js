/* The sixteen made-up players every sketch uses, in the order they joined.
   The first eight wear the eight hat colours plain. The next eight wear the same
   colours with two pale stripes. The six digits are the six lobby answers that
   cut each tonttu: trousers, star, buttons, beard, bobble hat, snow brim. */
const CAST = (() => {
  const colours = Paper.PLAYER_COLOURS.map(c => c.key);
  const rows = [
    ['Aino', '000001'], ['Antti', '111100'], ['Jari', '100111'], ['Sanna', '011010'],
    ['Riikka', '001000'], ['Mikko', '110011'], ['Kaisa', '010001'], ['Laura', '000011'],
    ['Noora', '011001'], ['Henna', '011001'], ['Olli', '111011'], ['Marja-Liisa', '000110'],
    ['Emilia', '001010'], ['Juha', '101101'], ['Teemu', '110110'], ['Ville', '100000'],
  ];
  const firsts = rows.map(r => r[0][0]);
  return rows.map(([name, bits], i) => {
    const b = [...bits].map(Number);
    return {
      name, n: i + 1, colour: colours[i % 8], striped: i >= 8,
      // one letter when it is enough to tell people apart, two when it is not
      initials: firsts.filter(f => f === name[0]).length > 1 ? name.slice(0, 2) : name[0],
      cut: { trousers: !!b[0], star: !!b[1], buttons: !!b[2], beard: !!b[3] }, bobble: !!b[4], brim: !!b[5],
    };
  });
})();
