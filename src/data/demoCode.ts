/* Le petit programme utilisé dans les démos : le même texte sert à la scène 3D
   et à l'éditeur de la page « Copie éditée ». */
export type Kind = "" | "key" | "str" | "fn" | "num" | "dim";
export type Line = [text: string, kind: Kind][];

export const CODE: Line[] = [
  [["use ", "key"], ["std::env;", ""]],
  [["", ""]],
  [["fn ", "key"], ["main", "fn"], ["() {", ""]],
  [["    let ", "key"], ["name = env::args()", ""]],
  [["        .", ""], ["nth", "fn"], ["(", ""], ["1", "num"], [")", ""]],
  [["        .", ""], ["unwrap_or", "fn"], ["(", ""], ['"world"', "str"], [".into());", ""]],
  [["    println!", "fn"], ["(", ""], ['"Hello, {name}!"', "str"], [");", ""]],
  [["}", ""]],
];

export const TERMINAL = [
  "> cargo run -- Rekko",
  "   Compiling hello-rust v0.1.0",
  "    Finished `dev` profile in 1.42s",
  "     Running target/debug/hello-rust",
  "Hello, Rekko!",
];
