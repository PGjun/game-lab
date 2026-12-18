import { VARIANT_COUNT, VARIANT_KIND } from "./fishes";
import { silhouette } from "./silhouette";

type FishStudy = {
  species: number;
  body: string;
  fin: string;
  belly: string;
  profile: string;
  fins: string;
  underside: string;
  eye: readonly [number, number];
  marks: readonly [color: string, path: string][];
  details?: readonly [color: string, path: string][];
  /** 색변종이어도 원래 색으로 남길 무늬 (marks 번호): 달빛·무지개처럼 그 물고기의 특징인 것 */
  keep?: readonly number[];
  farEye?: readonly [number, number];
};

const studies: FishStudy[] = [
  {
    species: 2,
    body: "#b8a06a", fin: "#928358", belly: "#ead9a7",
    profile: "M-38 1 Q-31 -16 -13 -24 C7 -34 30 -25 40 -13 Q50 -5 51 3 Q46 7 50 10 Q39 23 14 25 Q-19 28 -38 8Z",
    fins: "M-36 -2 Q-48 -9 -62 -14 Q-62 -5 -54 2 Q-61 12 -59 18 Q-45 14 -35 6Z M-25 -17 Q-11 -35 13 -30 L24 -21Z M-4 20 Q-10 29 -18 29 Q-24 27 -19 21Z",
    underside: "M-35 7 Q-6 17 17 8 Q37 5 51 9 Q41 28 13 27 Q-23 29 -35 7Z",
    eye: [34, -9],
    marks: [["#9b8a60", "M-27 -10 Q-4 -23 25 -20 Q9 -28 -13 -23 Q-23 -19 -27 -10Z"], ["#a08a56", "M16 3 Q4 3 -3 12 Q6 16 18 9Z"], ["#d4be83", "M-24 -3 Q-17 -6 -11 -2 Q-17 1 -24 -3Z M-13 -10 Q-6 -13 0 -9 Q-7 -5 -13 -10Z M-10 1 Q-3 -2 3 2 Q-4 5 -10 1Z"]],
  },
  {
    species: 10,
    body: "#fff3df", fin: "#d8c5ad", belly: "#eaddcd",
    profile: "M-41 -1 C-24 -11 -12 -23 11 -23 C35 -22 48 -16 52 -4 Q57 7 49 14 C36 24 15 20 -2 16 Q-23 11 -41 6Z",
    fins: "M-38 -1 Q-51 -14 -63 -20 Q-65 -8 -56 2 Q-62 11 -65 21 Q-51 17 -38 6Z M-17 -17 Q-9 -30 14 -27 L24 -19Z M15 14 Q7 26 -4 24 Q0 18 6 13Z",
    underside: "M-37 8 Q-13 13 9 10 Q36 13 55 6 Q47 24 19 21 Q-16 19 -37 8Z",
    eye: [38, -8],
    marks: [["#da785b", "M-34 -8 Q-29 -9 -23 -17 Q-9 -23 -6 -13 Q-5 -6 -14 -3 Q-26 1 -34 -8Z M7 -25 Q26 -26 35 -17 Q37 -8 27 -6 Q13 -7 13 -14 Q14 -20 7 -25Z M46 1 Q58 0 54 13 Q46 18 38 13 Q38 7 46 1Z"], ["#777069", "M-20 9 Q-16 2 -8 2 Q0 3 -4 11 Q-9 17 -20 9Z M6 -7 Q10 -12 16 -8 Q19 -5 14 -2 Q7 0 6 -7Z"], ["#e5ae94", "M20 4 Q6 3 5 12 Q13 16 24 8Z"]],
  },
  {
    species: 13,
    body: "#729fa8", fin: "#53778a", belly: "#d7e7d9",
    profile: "M-44 0 Q-22 -13 1 -17 C20 -20 39 -12 55 -3 Q61 1 53 7 Q32 16 5 15 Q-23 13 -44 5Z",
    fins: "M-42 0 L-62 -16 Q-62 -5 -54 2 Q-61 8 -62 19 L-42 5Z M-17 -14 L-9 -27 Q-1 -23 4 -16Z M3 12 L-4 22 Q9 20 16 13Z",
    underside: "M-43 4 Q-22 3 -5 4 Q21 8 40 0 Q52 -2 59 2 Q45 16 8 16 Q-20 15 -43 4Z",
    eye: [42, -4],
    marks: [["#456e86", "M-37 -2 L-31 -11 -27 -12 -31 -5 -24 -4 -26 0Z M-22 -12 L-17 -16 -12 -17 -15 -11 -9 -7 -13 -4Z M-6 -17 L0 -18 2 -12 9 -8 5 -5 -2 -10Z M11 -18 L16 -17 17 -13 23 -8 18 -6 12 -11Z M26 -15 L32 -12 34 -7 30 -6Z"], ["#6b929c", "M24 3 Q12 3 7 10 Q18 12 29 7Z"]],
  },
  {
    species: 16,
    body: "#dc8886", fin: "#be696e", belly: "#f6c0a5",
    profile: "M-38 -2 Q-22 -16 -9 -23 C8 -33 31 -29 43 -14 Q48 -7 54 -2 L51 3 L56 5 Q52 12 45 12 Q31 27 6 25 Q-23 20 -38 6Z",
    fins: "M-36 0 Q-51 -13 -62 -17 L-58 1 -64 16 Q-50 17 -37 6Z M-25 -15 L-16 -28 -12 -25 -5 -35 0 -31 7 -37 12 -32 19 -34 28 -25Z M-7 18 Q-14 27 -3 28 L10 21Z",
    underside: "M-34 7 Q-10 12 14 7 Q39 10 56 5 Q43 27 13 26 Q-14 25 -34 7Z",
    eye: [38, -10],
    marks: [["#bd6e72", "M18 1 Q5 3 3 13 Q12 17 25 7Z"], ["#f3b59a", "M-21 -12 Q-16 -15 -12 -13 Q-16 -10 -21 -12Z M-8 -19 Q-3 -21 1 -19 Q-3 -16 -8 -19Z M1 -12 Q6 -15 11 -13 Q7 -10 1 -12Z M13 -19 Q18 -21 21 -18 Q16 -16 13 -19Z"]],
  },
  {
    species: 17,
    body: "#ad976f", fin: "#8e795c", belly: "#c8b48a",
    profile: "M-40 3 Q-24 -18 -7 -22 C8 -26 27 -22 44 -11 Q51 -10 57 -3 Q51 1 50 4 L56 7 Q44 13 35 13 Q13 26 -10 21 Q-25 16 -40 8Z",
    fins: "M-37 1 Q-52 -6 -59 -3 Q-66 2 -61 11 Q-53 16 -37 8Z M-32 -4 Q-9 -31 17 -25 Q34 -24 48 -12 Q25 -20 -8 -18Z M-38 8 Q-26 23 -11 25 Q17 29 39 13 Q11 21 -17 15Z",
    underside: "M-40 8 Q-15 14 9 10 Q32 12 54 6 Q40 17 20 23 Q-14 29 -40 8Z",
    eye: [38, -7], farEye: [28, -14],
    marks: [["#807055", "M-29 2 Q-24 -3 -20 0 Q-17 4 -22 6 Q-27 8 -29 2Z M-11 -12 Q-5 -17 0 -13 Q3 -7 -3 -7 Q-11 -6 -11 -12Z M5 2 Q12 -3 15 -1 Q20 4 13 7 Q5 8 5 2Z M-8 12 Q-4 8 1 11 Q2 15 -3 16 Q-8 15 -8 12Z M20 10 Q23 6 28 8 Q31 12 25 14 Q20 14 20 10Z"]],
  },
  {
    species: 20,
    body: "#5c86a2", fin: "#466880", belly: "#d4e1db",
    profile: "M-45 2 C-26 -7 -18 -18 6 -22 C24 -25 40 -17 53 -8 Q61 -4 61 1 Q57 7 48 10 C20 23 -13 19 -45 7Z",
    fins: "M-43 1 Q-50 -6 -62 -26 Q-66 -14 -56 4 Q-63 16 -64 26 Q-53 20 -43 7Z M0 -19 L15 -34 Q19 -31 16 -23Z M14 14 Q12 22 5 24 L4 16Z",
    underside: "M-45 7 Q-18 11 1 7 Q34 8 52 1 Q58 0 61 1 Q50 15 20 18 Q-14 20 -45 7Z",
    eye: [44, -8],
    marks: [["#486e8c", "M-38 1 Q-12 -13 18 -18 Q33 -17 44 -12 Q32 -23 10 -22 Q-14 -20 -38 1Z M25 3 Q8 2 -7 14 Q10 14 29 7Z"], ["#eac775", "M-31 -6 L-25 -12 -23 -8Z M-22 -10 L-16 -17 -14 -13Z M-12 -14 L-7 -21 -5 -17Z M-31 10 L-25 16 -24 11Z M-21 13 L-16 19 -14 14Z"]],
  },
  {
    species: 5,
    body: "#898277", fin: "#6d635f", belly: "#cabb9f",
    profile: "M-43 3 Q-23 -2 -5 -13 C13 -24 39 -21 51 -11 Q63 -3 57 4 Q53 13 38 15 C18 18 2 15 -11 10 Q-30 5 -43 9Z",
    fins: "M-40 3 Q-52 -13 -61 -8 Q-63 -2 -56 6 Q-60 11 -56 17 Q-48 17 -40 9Z M-6 -10 Q1 -22 11 -23 L17 -16Z M-19 7 Q7 21 27 16 Q2 12 -19 7Z",
    underside: "M-43 9 Q-19 1 4 8 Q31 12 59 2 Q57 13 37 17 Q10 20 -13 11Z",
    eye: [41, -8],
    marks: [["#716c65", "M23 2 Q12 2 8 15 Q15 14 27 6Z"], ["#a89c86", "M-23 1 Q-17 -2 -13 0 Q-17 4 -23 1Z M-10 -5 Q-4 -9 2 -8 Q1 -4 -10 -5Z"]],
    details: [["#665750", "M48 4 Q62 3 72 -6 Q74 -7 73 -5 Q61 8 49 6Z M45 8 Q57 11 62 19 Q62 21 60 19 Q51 12 44 10Z"]],
  },
  {
    species: 7,
    body: "#ef9a58", fin: "#df7951", belly: "#ffd49a",
    profile: "M-32 0 C-24 -12 -14 -25 7 -26 C30 -27 44 -15 46 2 Q47 16 33 24 C14 34 -17 25 -29 13Z",
    fins: "M-27 1 C-42 -2 -52 -31 -63 -25 Q-69 -16 -58 -5 Q-69 4 -64 15 Q-60 26 -50 24 C-39 19 -41 13 -26 10Z M-21 -14 Q-13 -34 4 -35 Q12 -35 17 -26Z M2 24 Q-4 33 -13 30 Q-17 27 -10 23Z",
    underside: "M-29 12 Q-9 16 7 12 Q26 13 45 8 Q41 24 27 28 Q-7 36 -29 12Z",
    eye: [31, -9],
    marks: [["#dd8352", "M12 2 Q2 0 -5 12 Q2 18 17 8Z"], ["#ffd097", "M-17 -6 Q-10 -12 -4 -8 Q-11 -4 -17 -6Z M-8 -16 Q-1 -22 8 -20 Q4 -16 -8 -16Z"]],
    details: [["#f6aa6b", "M-60 -20 Q-53 -16 -43 -4 Q-53 -9 -60 -20Z M-62 11 Q-54 14 -43 10 Q-56 19 -62 11Z"]],
  },
  {
    species: 15,
    body: "#d6a862", fin: "#9f805d", belly: "#fff0cc",
    profile: "M-35 -5 C-34 -19 -15 -32 5 -31 C26 -31 44 -19 50 -6 Q60 -2 53 5 Q50 24 29 30 C4 37 -23 28 -32 14 Q-38 6 -35 -5Z",
    fins: "M-33 -2 Q-47 -13 -57 -10 Q-53 -5 -52 0 Q-55 7 -57 12 Q-45 14 -33 7Z M-20 -19 L-21 -30 -11 -27 -6 -36 1 -31 10 -35 14 -29Z M-28 15 L-34 22 -24 23 -21 29 -13 27 -7 33 0 30Z",
    underside: "M-36 4 Q-18 -1 -4 7 Q17 18 36 5 Q49 0 56 4 Q52 23 30 30 Q4 38 -22 26 Q-32 20 -36 4Z",
    eye: [37, -10],
    marks: [["#9b794e", "M-25 -8 Q-22 -13 -18 -9 Q-15 -5 -20 -3 Q-25 -3 -25 -8Z M-11 -19 Q-9 -24 -4 -21 Q-1 -17 -5 -15 Q-10 -14 -11 -19Z M3 -11 Q5 -16 9 -13 Q13 -10 9 -7 Q5 -5 3 -11Z M12 -22 Q14 -25 19 -22 Q22 -18 18 -17 Q14 -16 12 -22Z M-11 1 Q-9 -4 -5 -1 Q-1 2 -5 5 Q-10 5 -11 1Z"], ["#c3a06c", "M20 4 Q10 0 5 8 Q11 12 23 9Z"]],
  },
  {
    species: 18,
    body: "#a7bfce", fin: "#779cba", belly: "#e2eced",
    profile: "M-65 13 Q-48 21 -24 7 C-5 -4 17 -13 38 -13 Q47 -15 54 -9 L65 -3 L61 0 L65 3 Q54 8 45 6 C21 3 3 11 -18 17 Q-49 29 -65 13Z",
    fins: "M-55 16 Q-42 17 -23 5 Q4 -16 34 -16 Q45 -22 51 -12 Q25 -12 4 -2 Q-34 22 -55 16Z M31 5 Q24 15 19 12 L25 5Z",
    underside: "M-65 13 Q-46 24 -17 12 Q11 0 37 0 Q50 3 63 -1 L62 4 Q52 8 45 6 C21 3 3 11 -18 17 Q-49 29 -65 13Z",
    eye: [50, -7],
    marks: [["#cddfe5", "M-43 16 Q-20 3 8 -7 Q27 -14 43 -11 Q15 -7 -4 4 Q-23 13 -43 16Z"]],
  },
  {
    species: 19,
    body: "#939383", fin: "#74796d", belly: "#b9b4a0",
    profile: "M-32 1 Q-25 -11 -7 -14 Q8 -20 22 -34 Q31 -26 39 -15 Q50 -8 53 0 Q47 12 38 16 Q27 24 22 34 Q4 21 -10 17 Q-27 12 -32 1Z",
    fins: "M-26 -4 Q-41 -4 -48 -11 Q-59 -20 -68 -17 Q-72 -16 -70 -14 Q-61 -16 -52 -7 Q-42 5 -29 6Z M-26 6 Q-22 22 -9 18 L-4 14Z",
    underside: "M-31 2 Q-15 2 3 11 Q17 18 22 34 Q9 25 -12 17 Q-26 12 -31 2Z M23 -34 Q31 -26 39 -15 Q45 -10 50 -5 Q39 -9 31 -15 Q24 -22 23 -34Z",
    eye: [38, -5], farEye: [30, -11],
    marks: [["#74796d", "M-23 1 Q-12 -1 1 -7 Q19 -12 31 -8 Q17 -5 8 0 Q-8 6 -23 1Z"], ["#a8aa91", "M5 11 Q9 6 14 10 Q16 15 11 16 Q7 16 5 11Z M14 -18 Q19 -22 22 -21 Q24 -18 20 -16 Q16 -14 14 -18Z"]],
  },
  {
    species: 23,
    body: "#8eb5c2", fin: "#81a5b7", belly: "#dee9e8",
    profile: "M-42 2 C-23 -3 -11 -14 10 -16 Q34 -16 55 -7 Q63 -4 58 1 Q49 8 37 8 Q-8 17 -42 7Z",
    fins: "M-41 2 Q-53 -5 -63 -13 Q-60 -4 -54 5 Q-62 15 -67 25 Q-56 23 -41 7Z M0 -11 Q-21 -18 -42 -33 Q-49 -36 -49 -31 Q-42 -11 -19 -2 L4 0Z M-14 10 Q-27 15 -31 22 Q-17 20 -9 13Z",
    underside: "M-42 5 Q-20 7 -5 3 Q20 6 35 0 Q51 -1 60 -2 Q57 9 29 12 Q-12 18 -42 7Z",
    eye: [44, -7],
    marks: [["#648fa9", "M-34 2 Q-12 -10 14 -12 Q29 -11 38 -8 Q28 -17 8 -16 Q-17 -13 -34 2Z"]],
    details: [["#b5d2dc", "M21 2 Q-5 4 -41 29 Q-50 35 -48 29 Q-40 7 -8 -2 Q4 -6 21 2Z"], ["#92b4c4", "M11 2 Q-10 9 -41 27 Q-30 15 -16 9 Q-6 4 11 2Z M4 1 Q-11 3 -30 10 Q-20 4 -8 1Z"]],
  },
  {
    species: 0,
    body: "#a9ba86", fin: "#879b70", belly: "#e8e3b5",
    profile: "M-36 1 Q-14 -7 6 -12 Q29 -16 47 -7 Q54 -6 57 -2 Q54 3 46 5 Q24 15 2 12 Q-20 10 -36 6Z",
    fins: "M-33 1 Q-48 -11 -58 -9 Q-64 -3 -59 2 Q-63 11 -57 15 Q-44 13 -33 6Z M-10 -8 Q-17 -16 -7 -18 L2 -11Z M-14 8 Q-12 17 3 17 L8 12Z",
    underside: "M-36 6 Q-12 5 5 6 Q30 8 56 -2 Q51 9 27 13 Q1 15 -36 6Z",
    eye: [43, -5],
    marks: [["#778d69", "M-30 1 Q-9 -6 10 -5 Q22 -5 29 -3 Q3 -3 -13 2 Q-22 4 -30 1Z"], ["#c9d4a5", "M22 0 Q11 0 9 6 Q14 9 25 4Z"]],
  },
  {
    species: 4,
    body: "#c19760", fin: "#986d4b", belly: "#e8c894",
    profile: "M-38 0 Q-23 -17 -5 -24 Q10 -30 29 -24 Q41 -21 47 -13 L59 -8 Q64 -4 56 0 L49 2 L57 6 Q52 14 41 16 Q17 31 -10 23 Q-28 17 -38 8Z",
    fins: "M-35 1 Q-50 -8 -61 -12 Q-64 1 -58 5 Q-62 12 -60 19 Q-48 20 -35 8Z M-28 -10 L-25 -25 -19 -21 -13 -32 -8 -28 -1 -37 3 -31 10 -37 16 -31 22 -31 30 -24Z M-4 20 L-18 28 Q-13 32 4 25Z",
    underside: "M-38 7 Q-15 10 1 7 Q21 12 39 4 L58 5 Q50 21 24 25 Q-12 33 -38 7Z",
    eye: [40, -12],
    marks: [["#895e48", "M-27 -1 Q-31 -7 -23 -12 Q-16 -15 -15 -8 Q-17 -2 -22 0Z M-12 -16 Q-14 -22 -7 -23 Q2 -25 1 -19 Q0 -14 -6 -13Z M3 -8 Q0 -14 9 -16 Q18 -17 15 -9 Q11 -4 6 -4Z M20 -20 Q25 -25 31 -21 Q38 -16 31 -14 Q24 -14 20 -20Z M-17 8 Q-14 2 -8 4 Q-1 8 -7 12 Q-13 14 -17 8Z M23 1 Q27 -6 34 -3 Q39 2 32 6 Q27 7 23 1Z"]],
  },
  {
    species: 6,
    body: "#8ba6a7", fin: "#9b7d83", belly: "#e6c9bb",
    profile: "M-43 0 Q-20 -11 -5 -17 C16 -22 39 -15 52 -8 Q58 -6 59 -1 Q57 5 48 8 C23 18 1 21 -20 13 L-43 6Z",
    fins: "M-40 1 L-61 -14 Q-61 -5 -55 2 Q-61 10 -60 17 L-40 6Z M-14 -12 Q-9 -24 -1 -25 Q6 -23 12 -17Z M-23 -9 Q-26 -15 -20 -14 L-16 -12Z M7 15 Q6 25 -3 22 L0 15Z",
    underside: "M-43 5 Q-19 5 0 7 Q28 10 49 -1 Q54 -2 59 -1 Q56 10 25 17 Q2 23 -20 13Z",
    eye: [44, -7],
    marks: [["#5f7e88", "M-29 -1 Q-26 -7 -23 -3 Q-21 0 -23 5 Q-27 8 -29 3Z M-18 -4 Q-15 -10 -12 -6 Q-9 -2 -12 4 Q-16 8 -18 3Z M-6 -6 Q-3 -13 0 -8 Q3 -4 0 3 Q-4 7 -6 2Z M7 -7 Q11 -12 14 -8 Q16 -2 12 3 Q9 6 7 1Z M21 -7 Q25 -12 28 -8 Q31 -4 27 2 Q23 5 21 0Z"], ["#c78687", "M-16 8 Q1 11 20 7 Q31 6 40 2 Q31 11 13 13 Q0 16 -16 8Z"]],
  },
  {
    species: 11,
    body: "#eab751", fin: "#cf8d3a", belly: "#f9dc90",
    profile: "M-43 2 Q-30 -6 -17 -16 C-1 -28 23 -26 39 -17 Q51 -10 55 0 Q55 7 49 12 C30 25 5 23 -12 16 Q-28 9 -43 7Z",
    fins: "M-40 2 Q-51 -15 -64 -17 Q-66 -8 -55 3 Q-61 12 -64 21 Q-52 21 -40 7Z M-20 -14 Q-11 -30 -1 -31 Q16 -34 27 -22 Z M5 17 Q-7 29 -17 26 Q-15 21 -6 17Z",
    underside: "M-44 7 Q-16 9 1 7 Q20 12 39 5 Q51 2 55 1 Q54 14 38 19 Q7 28 -13 17Z",
    eye: [40, -9],
    marks: [["#d09543", "M21 1 Q7 1 0 13 Q7 17 24 8Z"], ["#f8d77b", "M-25 -4 Q-19 -9 -14 -6 Q-18 -2 -25 -4Z M-15 -12 Q-8 -17 -3 -14 Q-8 -9 -15 -12Z M-8 -5 Q0 -9 5 -6 Q0 -1 -8 -5Z M4 -16 Q12 -20 18 -17 Q13 -12 4 -16Z M11 -9 Q19 -13 24 -10 Q20 -5 11 -9Z"]],
    details: [["#c38a3c", "M47 11 Q53 13 57 19 Q57 21 55 19 Q52 15 46 13Z"]],
  },
  {
    species: 21,
    body: "#a9bac7", fin: "#8198ae", belly: "#d9e0dd",
    profile: "M-41 -23 Q-27 -32 -4 -30 Q25 -35 44 -20 Q54 -12 54 -4 L59 0 Q60 4 53 6 Q47 26 25 30 Q-1 37 -32 24 Q-42 23 -45 16 L-43 9 Q-49 5 -45 -2 Q-50 -7 -44 -13Z",
    fins: "M-27 -21 Q-24 -40 -13 -44 Q-5 -39 2 -28Z M-27 22 Q-20 40 -10 43 Q-5 43 -2 32Z M-38 -20 Q-47 -24 -51 -19 Q-46 -13 -51 -10 Q-47 -5 -51 -2 Q-46 4 -50 8 Q-47 13 -46 20 Q-43 24 -38 21Z",
    underside: "M-44 9 Q-28 11 -9 5 Q13 13 32 3 Q49 3 58 1 Q53 26 28 31 Q-14 40 -45 19Z",
    eye: [41, -10],
    marks: [["#839bb0", "M27 1 Q15 -1 10 11 Q17 16 26 9Z"], ["#c1cfd4", "M-22 -15 Q-10 -24 0 -20 Q-10 -13 -22 -15Z M-10 -6 Q-1 -10 7 -8 Q1 -3 -10 -6Z"]],
  },
  {
    species: 31,
    body: "#678a9c", fin: "#507487", belly: "#c6d9d3",
    profile: "M-43 1 Q-28 -6 -16 -13 C5 -21 28 -21 48 -15 Q60 -12 63 -4 Q65 4 57 9 C42 17 16 13 2 13 Q-17 13 -43 7Z",
    fins: "M-40 1 Q-53 -7 -62 -22 Q-66 -14 -57 5 Q-64 13 -64 21 Q-52 17 -40 7Z M-18 -12 Q-13 -27 -5 -31 Q2 -25 7 -18Z M20 9 Q3 17 -3 29 Q13 27 26 13Z M-17 9 L-28 19 Q-17 19 -8 11Z",
    underside: "M-44 7 Q-16 10 5 5 Q25 9 38 3 Q55 3 63 -3 Q65 6 55 11 Q33 17 11 13 Q-19 14 -44 7Z",
    eye: [49, -8],
    marks: [["#c1d5ce", "M-27 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M-17 -6 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M-7 -9 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M3 -11 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M14 -11 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M26 -10 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M36 -9 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M-13 2 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M9 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M20 -1 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M31 -1 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0"]],
    details: [["#507487", "M21 8 Q8 13 -2 27 Q10 26 25 13Z"]],
  },
  {
    species: 1,
    body: "#93bac4", fin: "#bb8290", belly: "#f0c7b9",
    profile: "M-43 1 Q-26 -5 -13 -13 C4 -23 32 -17 49 -8 Q59 -5 58 0 Q51 8 35 12 C8 19 -18 11 -43 6Z",
    fins: "M-40 1 Q-51 -11 -63 -13 Q-63 -5 -56 3 Q-63 11 -62 18 Q-51 17 -40 6Z M-13 -11 Q-7 -23 1 -25 L10 -18Z M-11 10 Q-16 24 -9 27 Q7 24 16 16Z",
    underside: "M-43 5 Q-19 6 1 4 Q25 8 45 1 Q53 -1 59 -1 Q51 12 29 14 Q7 19 -15 12Z",
    eye: [43, -7],
    marks: [["#7499ab", "M-35 1 Q-9 -12 16 -13 Q31 -13 43 -8 Q18 -11 -3 -4 Q-17 0 -35 1Z"], ["#cf8390", "M-25 4 Q-10 0 0 3 Q11 5 24 2 Q34 0 38 2 Q24 9 12 8 Q-8 6 -25 4Z"], ["#83a5aa", "M22 4 Q11 3 2 11 Q12 14 25 8Z"]],
  },
  {
    species: 3,
    body: "#a6b8ab", fin: "#8f9d7b", belly: "#e7e8cb",
    profile: "M-44 0 Q-21 -8 -6 -13 C15 -20 39 -12 53 -6 Q60 -3 60 0 Q55 6 46 7 Q20 15 2 12 Q-24 10 -44 5Z",
    fins: "M-42 1 L-62 -16 Q-61 -6 -54 2 Q-60 10 -61 17 L-42 5Z M-7 -13 L1 -25 Q10 -24 14 -16Z M-24 -6 Q-25 -13 -19 -14 L-15 -9Z M1 10 Q-2 20 8 18 L15 13Z",
    underside: "M-44 5 Q-19 5 7 6 Q32 4 47 0 Q55 -1 60 0 Q50 9 36 11 Q10 17 -22 10Z",
    eye: [45, -5],
    marks: [["#cbb459", "M29 -6 Q34 -7 37 0 Q36 7 29 9 Q24 5 26 -2Z"], ["#829c8e", "M-33 1 Q-9 -10 12 -10 Q24 -10 34 -8 Q10 -8 -6 -3 Q-24 2 -33 1Z"], ["#a69d68", "M26 4 Q13 3 8 9 Q15 12 27 8Z"]],
  },
  {
    species: 9,
    body: "#758069", fin: "#535f50", belly: "#bfc097",
    profile: "M-44 -1 Q-31 -10 -11 -13 C4 -16 18 -14 30 -17 Q47 -21 57 -13 Q64 -8 63 -4 L57 1 L64 3 Q59 10 47 13 C27 20 4 13 -11 11 Q-30 9 -44 6Z",
    fins: "M-41 -1 Q-53 -12 -61 -10 Q-67 -5 -64 4 Q-66 12 -58 15 Q-49 13 -41 6Z M-34 -6 Q-22 -18 -6 -20 Q15 -22 28 -16 L15 -13 -24 -9Z M-36 7 Q-26 16 1 19 Q8 20 18 14 L3 12Z",
    underside: "M-45 5 Q-27 6 -14 3 Q4 5 20 7 Q40 8 63 3 Q55 13 38 15 Q14 20 -13 11Z",
    eye: [48, -8],
    marks: [["#505f50", "M-32 -2 Q-27 -10 -22 -7 Q-17 -4 -24 0 Q-28 4 -32 -2Z M-19 -6 Q-14 -15 -7 -11 Q-1 -8 -8 -3 Q-12 0 -19 -6Z M-4 0 Q1 -8 9 -7 Q17 -4 11 1 Q4 7 -4 0Z M14 -7 Q18 -14 26 -12 Q31 -9 26 -5 Q22 -2 14 -7Z M29 2 Q21 1 17 11 Q23 14 34 7Z"]],
  },
  {
    species: 14,
    body: "#c7b78f", fin: "#978964", belly: "#e8d9ae",
    profile: "M-38 0 Q-30 -7 -26 -16 Q-13 -35 8 -33 Q26 -34 33 -18 Q40 -7 50 -6 L55 -3 L55 2 Q47 5 43 10 Q25 32 5 29 Q-24 27 -35 9Z",
    fins: "M-35 0 Q-49 -9 -60 -7 Q-65 -3 -61 3 Q-64 11 -59 14 Q-47 14 -35 7Z M-19 -23 Q-8 -36 7 -35 L-7 -25Z M21 -25 L28 -41 Q32 -40 29 -32 L26 -22Z M-14 19 Q-8 33 11 33 L19 26Z",
    underside: "M-36 9 Q-19 12 -7 10 Q17 16 36 5 L55 2 Q45 13 35 21 Q17 37 -7 27 Q-23 24 -36 9Z",
    eye: [31, -13],
    marks: [["#9e9776", "M5 -25 Q12 -30 18 -23 Q21 -19 15 -17 Q8 -15 5 -25Z M-16 -12 Q-13 -18 -9 -16 Q-5 -14 -10 -10 Q-13 -8 -16 -12Z M-20 3 Q-17 -1 -13 2 Q-10 6 -16 7 Q-20 8 -20 3Z M2 3 Q8 -3 15 2 Q18 5 13 8 Q3 9 2 3Z M19 14 Q24 11 27 14 Q28 19 22 19 Q18 18 19 14Z"]],
  },
  {
    species: 30,
    body: "#648ead", fin: "#4a6e94", belly: "#cddfdb",
    profile: "M-46 1 Q-29 -6 -13 -12 C5 -22 25 -19 43 -11 Q48 -8 51 -5 L72 -4 L72 -2 L48 0 Q36 11 15 13 Q-13 14 -46 6Z",
    fins: "M-44 1 Q-53 -5 -64 -25 Q-66 -15 -56 4 Q-65 13 -63 24 Q-52 18 -44 6Z M-16 -11 L-5 -34 Q-1 -36 4 -31 L15 -18Z M18 8 Q1 10 -15 21 Q1 23 22 12Z",
    underside: "M-46 5 Q-22 8 3 5 Q29 6 46 -1 L53 -2 Q35 12 14 13 Q-9 17 -46 6Z",
    eye: [39, -7],
    marks: [["#486e96", "M-38 1 Q-12 -10 6 -13 Q28 -13 42 -8 Q29 -21 8 -19 Q-13 -17 -38 1Z"], ["#9fb9c2", "M-20 3 Q-16 -4 -14 -3 L-15 3Z M-8 3 Q-4 -7 -1 -6 L-3 3Z M5 3 Q10 -8 13 -7 L11 3Z M18 3 Q22 -8 25 -7 L23 3Z"]],
  },
  {
    species: 22,
    body: "#acb9df", fin: "#838fc8", belly: "#e3e5fa",
    profile: "M-37 1 Q-25 -18 -10 -25 C9 -36 35 -27 45 -13 Q53 -4 53 1 Q49 15 30 23 C4 33 -20 19 -37 7Z",
    fins: "M-34 1 Q-48 -3 -57 -23 Q-66 -24 -67 -17 Q-66 -7 -54 4 Q-66 15 -67 24 Q-65 29 -59 27 Q-45 24 -34 7Z M-21 -17 Q-15 -31 -3 -36 Q6 -36 12 -28Z M-12 20 Q-18 31 -28 32 Q-25 22 -17 16Z",
    underside: "M-37 7 Q-14 14 0 9 Q20 15 49 4 Q51 14 33 23 Q6 36 -19 20Z",
    eye: [37, -8],
    marks: [["#8c9acb", "M22 3 Q6 -1 -3 12 Q9 13 25 8Z"], ["#f7efd0", "M0 -18 C-7 -15 -7 -7 0 -4 Q4 -3 8 -6 C0 -5 -3 -12 0 -18Z M-17 -8 L-15 -11 -13 -8 -15 -6Z M13 -18 L15 -21 17 -18 15 -16Z M-8 1 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0"]],
    keep: [1], // 달과 별
    details: [["#b5bde6", "M-61 -19 Q-58 -12 -49 -1 Q-57 -5 -62 -15Z M-61 23 Q-55 21 -46 13 Q-50 22 -61 23Z"]],
  },
  {
    species: 8, // 잉어
    body: "#a7976f", fin: "#807457", belly: "#dccba2",
    profile: "M-42 0 Q-29 -8 -14 -17 C4 -28 29 -22 42 -14 Q52 -8 55 1 Q57 8 47 11 C24 24 -6 19 -23 12 L-42 6Z",
    fins: "M-39 1 Q-49 -12 -61 -15 Q-62 -5 -54 3 Q-61 12 -61 18 Q-50 18 -39 7Z M-24 -12 Q-16 -26 -2 -29 Q14 -28 26 -20Z M7 16 Q-6 28 -17 24 Q-12 18 -4 15Z",
    underside: "M-42 6 Q-17 9 2 7 Q19 11 36 6 Q48 3 55 1 Q52 16 24 20 Q0 23 -23 12Z",
    eye: [40, -8],
    marks: [["#877855", "M-25 -7 Q-13 -18 15 -19 Q4 -23 -14 -17Z M22 2 Q9 1 1 12 Q12 16 24 8Z"], ["#c8b58e", "M-18 -3 Q-12 -7 -7 -4 Q-10 0 -18 -3Z M-6 -10 Q0 -14 5 -11 Q2 -7 -6 -10Z M-3 -1 Q4 -5 9 -1 Q5 3 -3 -1Z"]],
    details: [["#8b7656", "M46 9 Q52 12 55 17 Q55 19 53 17 Q49 13 44 11Z"]],
  },
  {
    species: 12, // 전갱이
    body: "#9fb8bc", fin: "#b29e72", belly: "#deebe0",
    profile: "M-44 0 Q-20 -9 -4 -16 C17 -22 36 -13 56 -5 Q61 -3 60 0 Q57 6 46 8 C26 17 4 18 -16 11 L-44 5Z",
    fins: "M-42 1 L-61 -18 Q-61 -7 -54 2 Q-61 10 -61 17 L-42 5Z M-17 -12 L-10 -25 L-3 -16Z M5 -15 Q12 -23 21 -17 L26 -13Z M-3 13 Q0 20 11 17 L19 13Z",
    underside: "M-44 5 Q-14 4 5 7 Q30 6 49 0 Q55 -2 61 -2 Q57 9 39 11 Q14 20 -16 11Z",
    eye: [44, -6],
    marks: [["#769ca5", "M-36 0 Q-13 -12 11 -15 Q28 -14 42 -9 Q16 -12 -3 -5 Q-21 0 -36 0Z"], ["#d2c281", "M28 0 Q9 0 -1 10 Q13 13 30 6Z"], ["#c7d9d2", "M-33 4 Q-21 4 -15 3 L-14 5 Q-24 7 -33 4Z"]],
  },
  {
    species: 24, // 방어
    body: "#819bab", fin: "#d6ac58", belly: "#d8e3d9",
    profile: "M-44 0 C-26 -6 -16 -15 5 -20 C24 -24 43 -14 54 -9 Q62 -5 61 -1 Q57 7 46 11 Q19 20 -7 14 L-44 6Z",
    fins: "M-41 0 L-65 -20 Q-63 -5 -55 3 Q-65 12 -64 22 L-41 6Z M-20 -10 L-10 -25 Q-3 -26 3 -18Z M8 -17 Q22 -27 30 -17 L37 -13Z M15 12 Q5 23 -3 20 L0 13Z",
    underside: "M-44 6 Q-13 9 8 5 Q27 8 52 0 L61 -1 Q56 11 36 14 Q12 22 -15 13Z",
    eye: [44, -9],
    marks: [["#547b93", "M-36 0 Q-13 -15 9 -19 Q29 -21 47 -12 Q25 -16 4 -10 Q-13 -5 -36 0Z"], ["#e4bc64", "M-41 3 Q-14 1 7 -3 Q31 -5 49 -4 Q33 0 10 1 Q-14 6 -41 5Z"], ["#bfa46c", "M27 3 Q12 2 4 12 Q14 15 30 7Z"]],
  },
  {
    species: 25, // 삼치
    body: "#9eb4c6", fin: "#6488a0", belly: "#e1e8e5",
    profile: "M-47 0 Q-31 -4 -10 -12 C10 -19 33 -16 47 -9 Q53 -6 65 -4 L61 -1 L65 2 Q54 8 44 8 C20 15 -5 12 -24 8 L-47 5Z",
    fins: "M-44 0 L-65 -17 Q-63 -6 -55 2 Q-63 9 -64 18 L-44 5Z M-18 -10 L-10 -22 L-5 -13Z M1 -14 Q16 -21 28 -15 L36 -11Z M-10 10 L-15 18 Q-5 16 3 12Z",
    underside: "M-46 5 Q-25 2 -7 5 Q15 9 42 3 L65 2 Q50 13 23 13 Q-7 15 -26 8Z",
    eye: [48, -7],
    marks: [["#647f9e", "M-25 -3 a2.5 1.8 0 1 0 5 0 a2.5 1.8 0 1 0 -5 0 M-13 -6 a2.5 2 0 1 0 5 0 a2.5 2 0 1 0 -5 0 M0 -8 a2.7 2 0 1 0 5.4 0 a2.7 2 0 1 0 -5.4 0 M14 -8 a2.7 2 0 1 0 5.4 0 a2.7 2 0 1 0 -5.4 0 M27 -6 a2.2 1.8 0 1 0 4.4 0 a2.2 1.8 0 1 0 -4.4 0 M-7 0 a2.3 1.6 0 1 0 4.6 0 a2.3 1.6 0 1 0 -4.6 0 M8 -1 a2.4 1.7 0 1 0 4.8 0 a2.4 1.7 0 1 0 -4.8 0"], ["#849cae", "M28 3 Q15 2 10 8 Q18 10 32 6Z"]],
  },
  {
    species: 26, // 금눈돔
    body: "#d97571", fin: "#ba605f", belly: "#f3ab91",
    profile: "M-37 0 Q-25 -12 -10 -20 C6 -32 31 -29 43 -16 Q51 -10 53 -4 L57 1 L53 5 Q46 18 28 22 Q0 31 -26 15 L-37 7Z",
    fins: "M-35 0 Q-47 -13 -60 -17 Q-60 -6 -54 2 Q-59 13 -60 18 Q-47 16 -35 7Z M-22 -12 Q-16 -27 -5 -30 Q6 -35 22 -29 L31 -23Z M-3 19 Q-10 26 -17 28 Q-8 30 6 23Z",
    underside: "M-37 6 Q-12 10 10 9 Q38 11 57 1 Q51 15 33 20 Q2 31 -24 16Z",
    eye: [38, -10],
    marks: [["#b86367", "M21 0 Q7 3 2 13 Q15 17 24 7Z"], ["#f3ae93", "M-16 -11 Q-10 -17 -4 -14 Q-8 -10 -16 -11Z M0 -19 Q8 -24 15 -21 Q10 -16 0 -19Z"]],
    details: [["#f2c16a", "M31 -10 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0Z"]],
  },
  {
    species: 27, // 만새기
    body: "#79ae88", fin: "#4c9589", belly: "#e9d477",
    profile: "M-44 1 Q-28 -7 -13 -13 Q8 -20 21 -24 C33 -29 48 -28 53 -20 Q60 -11 59 -5 L64 0 Q60 8 45 10 Q16 18 -10 10 L-44 6Z",
    fins: "M-41 0 L-65 -21 Q-65 -10 -55 3 Q-62 11 -65 20 L-41 6Z M-38 -3 Q-20 -18 4 -23 Q22 -34 44 -29 L49 -25 Q30 -26 16 -18Z M-26 8 Q-11 21 15 17 L11 12Z",
    underside: "M-44 5 Q-16 2 2 5 Q31 6 49 -4 Q61 -7 64 0 Q61 9 42 11 Q18 18 -11 10Z",
    eye: [44, -12],
    marks: [["#448a87", "M-25 -3 a2 1.5 0 1 0 4 0 a2 1.5 0 1 0 -4 0 M-14 -5 a2 1.5 0 1 0 4 0 a2 1.5 0 1 0 -4 0 M-4 -8 a2 1.5 0 1 0 4 0 a2 1.5 0 1 0 -4 0 M7 -10 a2 1.6 0 1 0 4 0 a2 1.6 0 1 0 -4 0 M18 -13 a2 1.5 0 1 0 4 0 a2 1.5 0 1 0 -4 0 M27 -9 a2 1.5 0 1 0 4 0 a2 1.5 0 1 0 -4 0"], ["#719d79", "M27 3 Q13 2 5 11 Q15 15 28 8Z"]],
  },
  {
    species: 28, // 돗돔
    body: "#7d8178", fin: "#5b625e", belly: "#b8b19b",
    profile: "M-36 0 Q-21 -16 -9 -23 C8 -31 35 -27 44 -17 Q49 -12 52 -7 L61 -3 L59 2 L52 4 L58 8 Q53 16 39 18 C21 31 -10 23 -25 16 L-37 8Z",
    fins: "M-34 0 Q-50 -11 -59 -10 Q-64 -5 -59 2 Q-64 11 -58 17 Q-47 16 -34 7Z M-24 -13 L-18 -25 -13 -23 -7 -32 -3 -27 5 -35 11 -31 19 -31 30 -22Z M-8 18 Q-18 27 -11 28 Q0 30 7 23Z",
    underside: "M-37 8 Q-14 8 7 9 Q28 15 57 5 Q51 20 27 24 Q-5 30 -28 15Z",
    eye: [41, -11],
    marks: [["#61685e", "M-23 -9 Q-19 -14 -13 -16 Q-11 -11 -14 -2 Q-17 7 -19 9 Q-24 3 -23 -9Z M-8 -19 Q-2 -23 3 -24 Q4 -12 0 -1 Q-2 4 -7 6 Q-10 -5 -8 -19Z M10 -23 Q16 -26 22 -24 Q21 -15 16 -8 Q13 -5 11 -6Z M25 3 Q12 2 7 15 Q16 18 27 9Z"]],
  },
  {
    species: 29, // 상어
    body: "#82959e", fin: "#607888", belly: "#d8dfd9",
    profile: "M-44 0 Q-20 -11 5 -16 C25 -20 42 -13 54 -8 Q59 -5 61 0 Q60 6 50 7 L43 7 Q22 17 -3 12 L-44 5Z",
    fins: "M-42 0 Q-55 -9 -64 -27 Q-66 -17 -57 3 Q-63 13 -62 22 Q-50 16 -42 5Z M-1 -13 L10 -35 Q17 -26 20 -16Z M-31 -5 L-26 -14 L-21 -9Z M17 9 Q9 15 -6 26 Q-4 28 6 26 Q20 20 24 11Z",
    underside: "M-44 5 Q-21 6 2 3 Q18 7 31 2 Q41 -1 61 0 Q61 7 50 7 L43 7 Q22 17 -3 12Z",
    eye: [47, -5],
    marks: [["#627c88", "M29 -4 Q32 2 29 6 L27 6 Q29 0 27 -5Z M34 -4 Q36 1 34 5 L32 5 Q34 0 32 -5Z M38 -4 Q40 1 39 4 L37 4 Q38 0 36 -4Z"]],
  },
  {
    species: 32, // 무지개 물고기
    body: "#b7b9e4", fin: "#91bfcf", belly: "#eddef4",
    profile: "M-39 0 Q-25 -9 -12 -19 C1 -32 24 -30 42 -18 Q53 -12 56 -4 Q61 4 48 12 C30 24 9 27 -10 20 Q-29 13 -39 6Z",
    fins: "M-36 0 Q-51 -4 -59 -23 Q-64 -25 -65 -17 Q-64 -7 -55 3 Q-64 12 -61 22 Q-51 23 -36 7Z M-20 -14 Q-15 -29 -4 -33 Q9 -36 20 -26Z M-6 19 Q-13 30 -20 31 Q-18 22 -12 16Z",
    underside: "M-39 6 Q-15 12 7 7 Q25 13 49 2 L58 0 Q52 16 29 23 Q1 31 -22 16Z",
    eye: [42, -9],
    marks: [["#e5a2bc", "M-24 -6 Q-12 -17 1 -23 Q5 -20 2 -17 Q-14 -12 -20 -4Z"], ["#efd08e", "M-17 0 Q-2 -12 13 -17 Q17 -15 14 -12 Q-4 -5 -13 3Z"], ["#a4d3c0", "M-9 6 Q5 -5 22 -11 Q25 -8 22 -5 Q7 1 -4 9Z"], ["#85bfd0", "M0 12 Q16 2 28 -3 Q32 -1 29 2 Q15 7 4 15Z"], ["#fbefda", "M-13 -13 L-11 -17 -9 -13 -11 -10Z M22 -20 L24 -23 26 -20 24 -17Z M26 11 L28 8 30 11 28 14Z"]],
    keep: [0, 1, 2, 3, 4], // 무지개 줄과 반짝임
  },
  {
    species: 33, // 붕장어
    body: "#aa9075", fin: "#817568", belly: "#e6ccb1",
    profile: "M-65 10 Q-49 22 -32 8 Q-13 -10 8 -7 Q30 -4 44 -12 Q57 -18 63 -9 Q67 -5 61 -2 L55 0 L63 2 Q59 8 48 8 Q24 13 5 6 Q-11 1 -28 16 Q-50 32 -65 10Z",
    fins: "M-64 11 Q-46 13 -30 1 Q-14 -13 8 -11 Q32 -8 49 -14 L44 -9 Q28 -2 10 -5 Q-12 -8 -29 10 Q-48 25 -64 11Z M30 5 Q23 11 16 14 Q25 16 35 8Z",
    underside: "M-65 10 Q-50 25 -29 12 Q-12 -2 7 2 Q26 9 49 3 Q56 1 63 2 Q59 8 48 8 Q24 13 5 6 Q-11 1 -28 16 Q-50 32 -65 10Z",
    eye: [51, -9],
    marks: [["#dbc2a7", "M-27 9 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0 M-17 3 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0 M-5 -1 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0 M8 1 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0"]],
  },
  {
    species: 34, // 살오징어
    body: "#cba0aa", fin: "#966b88", belly: "#eed3cf",
    profile: "M-58 0 C-40 -11 -17 -22 9 -20 Q22 -19 29 -9 Q37 -7 37 0 Q34 8 27 9 Q19 19 6 18 C-19 17 -43 9 -58 0Z",
    fins: "M-60 0 Q-46 -20 -24 -26 Q-11 -30 -12 -17 L-18 -9 L-17 10 Q-14 22 -23 24 Q-45 20 -60 0Z M29 -8 Q47 -16 58 -6 Q49 -9 34 -2Z M31 -2 Q51 -6 64 2 Q67 5 63 6 Q51 0 34 3Z M30 4 Q46 6 51 15 Q50 17 47 15 Q40 10 29 9Z M25 8 Q39 15 39 22 Q37 23 35 20 L24 12Z",
    underside: "M-58 0 Q-39 7 -21 6 Q4 11 22 4 Q31 2 37 0 Q33 10 27 9 Q19 19 6 18 Q-35 16 -58 0Z",
    eye: [23, -5],
    marks: [["#a37991", "M-37 -7 Q-24 -16 -10 -17 Q3 -20 14 -15 Q1 -11 -12 -11 Q-25 -8 -37 -7Z M-11 -5 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M-1 -9 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M6 -4 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0"]],
  },
  {
    species: 35, // 문어
    body: "#c97e70", fin: "#ad645e", belly: "#eaa991",
    profile: "M-11 -3 Q-14 -18 2 -27 C22 -37 46 -24 49 -8 C50 8 34 16 20 15 Q11 18 1 16 Q-12 12 -11 -3Z",
    fins: "M3 0 Q-25 -17 -48 -10 Q-62 -8 -62 -20 Q-68 -12 -61 -5 Q-55 1 -46 -1 Q-30 -4 -10 6Z M4 4 Q-21 -3 -40 3 Q-54 8 -65 4 Q-69 12 -55 14 Q-44 14 -36 8 Q-23 4 -3 12Z M8 8 Q-10 7 -24 19 Q-39 34 -49 25 Q-51 24 -54 27 Q-53 36 -42 36 Q-33 36 -23 27 Q-13 18 3 17Z M17 11 Q1 13 -7 24 Q-18 37 -26 37 Q-29 41 -23 42 Q-12 42 -2 31 Q7 21 18 18Z M24 10 Q25 25 14 30 Q8 36 13 38 Q19 39 25 31 Q32 22 30 13Z M12 0 Q-3 -13 -17 -21 Q-23 -25 -20 -31 Q-27 -31 -28 -25 Q-28 -18 -19 -13 Q-9 -8 0 4Z M24 5 Q39 7 47 17 Q56 28 62 21 Q66 24 62 29 Q56 35 46 26 Q31 14 20 12Z M27 7 Q43 12 55 10 Q63 7 66 11 Q70 16 62 19 Q47 22 29 14Z",
    underside: "M-13 3 Q6 6 19 2 Q38 6 50 -2 Q49 13 32 16 Q12 22 -4 15Z",
    eye: [3, -4],
    marks: [["#edac96", "M10 -22 Q20 -27 34 -18 Q39 -14 34 -12 Q25 -15 14 -14 Q5 -14 10 -22Z"]],
    details: [["#e7a997", "M-36 23 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M-31 20 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M-54 10 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M-48 9 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M-42 7 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M48 24 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M53 27 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0"]],
  },
];

export const fishDesignOrder = studies.map((fish) => fish.species);
const designs = new Map(studies.map((fish) => [fish.species, fish]));

function prepare(fish: FishStudy) {
  const layers = (items: FishStudy["marks"] = []) =>
    items.map(([color, path]) => ({ color, path: new Path2D(path) }));
  return {
    ...fish,
    profile: new Path2D(fish.profile),
    fins: new Path2D(fish.fins),
    /** 몸 + 지느러미 (빛남을 이 안에만 그린다) */
    whole: new Path2D(`${fish.profile} ${fish.fins}`),
    underside: new Path2D(fish.underside),
    marks: layers(fish.marks),
    details: layers(fish.details),
  };
}

const art = new Map<number, ReturnType<typeof prepare>>();

/**
 * 색변종 색 묶음 (fishes.ts 의 COLOR_PALETTES 와 같은 수·순서, 새 것은 뒤에만).
 * 무늬의 밝고 어두움은 원래 그림을 따르고 색만 바꾼다: 몸·배·무늬는 hue, 지느러미·수염은 fin.
 * s: 진하기 (0~1), lift: 밝기를 이만큼 밝게(+)·어둡게(-). 지느러미는 finS·finLift (없으면 s 와 0.55 중 큰 것·lift).
 * 이름은 texts.ts 의 v1~v8
 */
const PALETTES: readonly { hue: number; fin: number; s: number; lift: number; finS?: number; finLift?: number }[] = [
  { hue: 14, fin: 44, s: 0.72, lift: 0 }, // 노을
  { hue: 192, fin: 214, s: 0.6, lift: 0.08 }, // 얼음
  { hue: 272, fin: 318, s: 0.5, lift: 0 }, // 보라
  { hue: 128, fin: 58, s: 0.48, lift: 0 }, // 숲
  { hue: 340, fin: 8, s: 0.62, lift: 0.1 }, // 벚꽃
  { hue: 214, fin: 172, s: 0.62, lift: -0.06 }, // 깊은 바다
  { hue: 236, fin: 44, s: 0.14, lift: -0.22, finS: 0.8, finLift: 0.15 }, // 흑요 (어두운 몸, 금빛 지느러미)
  { hue: 48, fin: 200, s: 0.2, lift: 0.2 }, // 백금 (밝은 몸)
];

export const PALETTE_COUNT = PALETTES.length;

/** #rrggbb 의 밝기 (0~1) */
function lightOf(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (Math.max(n >> 16, (n >> 8) & 255, n & 255) + Math.min(n >> 16, (n >> 8) & 255, n & 255)) / 510;
}

function recolor(fish: FishStudy, p: (typeof PALETTES)[number]): FishStudy {
  // 흑요처럼 진하기가 낮은 몸이어도 지느러미는 또렷하게
  const tint = (hex: string, hue: number, s: number, lift = p.lift) => {
    const l = Math.min(0.94, Math.max(0.1, lightOf(hex) + lift));
    return `hsl(${hue} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
  };
  const body = (hex: string) => tint(hex, p.hue, p.s);
  const fin = (hex: string) => tint(hex, p.fin, p.finS ?? Math.max(p.s, 0.55), p.finLift ?? p.lift);
  const layers = (items: FishStudy["marks"] = [], c: (hex: string) => string, keep: readonly number[] = []) =>
    items.map(([color, path], i): [string, string] => [keep.includes(i) ? color : c(color), path]);
  return {
    ...fish, body: body(fish.body), fin: fin(fish.fin), belly: tint(fish.belly, p.hue, p.s * 0.6),
    marks: layers(fish.marks, body, fish.keep), details: layers(fish.details, fin),
  };
}

/** 변종 그림 (v: fishes.ts 의 변종 번호, VARIANT_KIND 를 따른다) */
function design(sp: number, v: number): FishStudy | undefined {
  const base = designs.get(sp);
  if (!base || VARIANT_KIND[v] !== "color") return base;
  return recolor(base, PALETTES[v - 1]);
}

function fill(ctx: CanvasRenderingContext2D, color: string, path: Path2D) {
  ctx.fillStyle = color;
  ctx.fill(path);
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** 포획·가방·도감·상점에 쓰는 어종별 그림. 시안의 기준 길이는 126. */
/** 네 갈래 반짝이 (그림 단위) */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

const GLINTS = [[-25, -10], [6, -15], [25, 3], [-6, 8], [15, 13], [-35, 3]] as const;

/**
 * 빛나는 물고기 (몸·지느러미 안에만, 그림 단위 126): 파스텔 오색 물결이 천천히 흐르고, 4초에 한 번 옅은 빛 띠가 지나가고, 몸 위에 작은 별이 반짝인다.
 * t: 초 (멈춘 그림은 정해진 때)
 */
function drawShine(ctx: CanvasRenderingContext2D, clip: Path2D, t: number) {
  ctx.save();
  ctx.clip(clip);
  const prism = ctx.createLinearGradient(-70, 0, 70, 0);
  for (let i = 0; i <= 6; i++) prism.addColorStop(i / 6, `hsla(${(i * 60 + t * 45) % 360} 60% 78% / 0.2)`);
  ctx.fillStyle = prism;
  ctx.fillRect(-90, -70, 180, 140);
  const p = ((t % 4) / 2.6) * 1.6 - 0.3;
  if (p < 1.3) {
    const cx = (p - 0.5) * 176;
    const sheen = ctx.createLinearGradient(cx - 44, -40, cx + 44, -15);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.5, "rgba(255,255,245,0.32)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(-90, -70, 180, 140);
  }
  ctx.fillStyle = "#fffbe6";
  GLINTS.forEach(([gx, gy], i) => {
    const tw = Math.sin(t * 4 + i * 2.1);
    if (tw > 0.1) glint(ctx, gx, gy, 2.5 + 4.4 * tw);
  });
  ctx.restore();
}

/** 바다·가방 등 멈춘 그림에서 빛남을 그릴 때 (별 둘이 보이는 때) */
const STILL_SHINE = 0.35;

/** 물고기 하나. v: 변종 번호, shine: 빛나는 것, t: 빛남 움직임 초 (없으면 지금) */
export function drawFish(ctx: CanvasRenderingContext2D, sp: number, x: number, y: number, len: number, v = 0, shine = false, t?: number): void {
  const id = sp * VARIANT_COUNT + v;
  let fish = art.get(id);
  if (!fish) {
    const d = design(sp, v);
    if (!d) return;
    fish = prepare(d);
    art.set(id, fish);
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(len / 126, len / 126);
  fill(ctx, fish.fin, fish.fins);
  fill(ctx, fish.body, fish.profile);
  ctx.save();
  ctx.clip(fish.profile);
  fill(ctx, fish.belly, fish.underside);
  for (const { color, path } of fish.marks) fill(ctx, color, path);
  ctx.restore();
  for (const { color, path } of fish.details) fill(ctx, color, path);
  if (fish.farEye) {
    circle(ctx, ...fish.farEye, 4.4, "#e8d7aa");
    circle(ctx, ...fish.farEye, 2.5, "#4a4040");
  }
  const [ex, ey] = fish.eye;
  circle(ctx, ex, ey, 5.2, "#fff1d3");
  circle(ctx, ex + 0.5, ey, 3.3, "#423842");
  circle(ctx, ex + 1.3, ey - 1.2, 1.1, "#fffaf0");
  if (shine) drawShine(ctx, fish.whole, t ?? performance.now() / 1000 + sp * 0.37);
  ctx.restore();
}

/** 작은 캔버스에 물고기 하나 (카드·도감용, dark: 아직 못 잡은 그림자) */
export function fishCanvas(sp: number, w: number, h: number, dark = false, v = 0, shine = false): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  drawFish(ctx, sp, w / 2, h / 2, Math.min(w * 0.82, h * 1.38), v, shine, STILL_SHINE);
  if (dark) silhouette(ctx, w, h);
  return c;
}

