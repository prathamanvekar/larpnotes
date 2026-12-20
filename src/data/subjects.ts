/** Add a route only when a subject's notes are ready. No placeholder pages. */
export interface Subject {
  id: string;
  name: string;
  lines: string[];
  route?: string;
}
export const subjects: Subject[] = [
  { id: "dsa", name: "DSA", lines: ["Data Structures", "& Algorithms"], route: "data-structures-and-algorithms/" },
  {
    id: "operating-systems",
    name: "Operating Systems",
    lines: ["Operating", "Systems"],
    route: "operating-systems/",
  },
  {
    id: "computer-networks",
    name: "Computer Networks",
    lines: ["Computer", "Networks"],
    route: "computer-networks/",
  },
  { id: "oops", name: "OOPs", lines: ["Object-Oriented", "Programming"], route: "object-oriented-programming/" },
  { id: "dbms", name: "DBMS", lines: ["Database Management", "Systems"], route: "database-management-systems/" },
  { id: "system-design", name: "System Design", lines: ["System", "Design"] },
];
