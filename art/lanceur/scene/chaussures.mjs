import { fitting } from "/lib/fitting.js";
window.prises = async () => {
  const canvas = document.querySelector("canvas"),
    room = fitting(canvas);
  canvas.style = "width:470px;height:265px";
  const result = document.createElement("canvas");
  result.width = 1980;
  result.height = 1400;
  const c = result.getContext("2d");
  c.fillStyle = "#14263d";
  c.fillRect(0, 0, 1980, 1400);
  const label = (title, x, y, size, color) => {
    c.fillStyle = color;
    c.font = "bold " + size + "px sans-serif";
    c.fillText(title, x, y);
  };
  label("PASTAGA CLUB     /     MON PERSO", 44, 58, 32, "#ffcf55");
  label("EXTÉRIEUR GAUCHE", 48, 120, 23, "#c0d8eb");
  label("EXTÉRIEUR DROIT", 1006, 120, 23, "#c0d8eb");
  for (const [j, pieds] of ["bouliste", "obtus"].entries()) {
    const y = 145 + j * 620;
    for (let i = 0; i < 2; i++) {
      await room.show({ pieds, bas: "short", haut: "mistral" }, !!i, "shoe");
      const x = 42 + i * 956;
      c.fillStyle = j ? "#cedeeb" : "#fdf1d9";
      c.fillRect(x, y, 940, 530);
      c.drawImage(canvas, x, y, 940, 530);
    }
    label(j ? "Baskets OBTUS" : "Espadrilles du bouliste", 44, y + 52 + 530, 34, "#ffffff");
    label(j ? "Un titre en tournoi à deux" : "Dès le départ", 1006, y + 52 + 530, 28, "#ffcf55");
  }
  await fetch("/chaussures.jpg", { method: "POST", body: await new Promise((ok) => result.toBlob(ok, "image/jpeg", 0.96)) });
  room.dispose();
  return "chaussures.jpg";
};
window.pret = true;
