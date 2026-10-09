import type { ModalRenderer } from "../modal";

interface SkillDef {
  icon: string;
  name: string;
}

interface BranchDef {
  id: string;
  title: string;
  note: string;
  skills: SkillDef[];
}

const BRANCHES: BranchDef[] = [
  {
    id: "factions",
    title: "Facciones",
    note: "Habilidades que las facciones pueden adquirir.",
    skills: [
      { icon: "🧭", name: "Exploración I" },
      { icon: "🍖", name: "Estómago de Acero I" },
      { icon: "❤️", name: "Reproducción I" },
      { icon: "⚔️", name: "Combate I" },
      { icon: "🪓", name: "Armas rudimentarias" },
      { icon: "🐎", name: "Domesticación" },
      { icon: "⛏️", name: "Minería" },
      { icon: "🪙", name: "Comercio" },
      { icon: "📜", name: "Escritura" },
      { icon: "🌿", name: "Medicina" },
    ],
  },
  {
    id: "environment",
    title: "Entorno",
    note: "Efectos sobre el mundo físico.",
    skills: [
      { icon: "🌧️", name: "Lluvia fértil" },
      { icon: "☀️", name: "Clima templado" },
      { icon: "🍂", name: "Estaciones benignas" },
      { icon: "🌱", name: "Regeneración de suelo" },
      { icon: "🏞️", name: "Ríos navegables" },
      { icon: "🦌", name: "Migración estacional" },
      { icon: "🌳", name: "Flora resistente" },
      { icon: "🐇", name: "Fauna pacífica" },
      { icon: "🌋", name: "Volcanes fértiles" },
      { icon: "🌌", name: "Aurora curativa" },
    ],
  },
  {
    id: "scientist",
    title: "Científico",
    note: "Mejoras permanentes del jugador.",
    skills: [
      { icon: "🧬", name: "Multiplicador de ADN I" },
      { icon: "👁️", name: "Visión aumentada" },
      { icon: "📊", name: "Métricas de facción" },
      { icon: "🍀", name: "Cartas buenas" },
      { icon: "🔬", name: "Velocidad de investigación" },
      { icon: "🧲", name: "Radio de herramientas +1" },
      { icon: "💥", name: "Catástrofes dirigidas" },
      { icon: "💚", name: "Curación instantánea" },
      { icon: "🏔️", name: "Terreno a voluntad" },
      { icon: "✨", name: "Prestigio acelerado" },
    ],
  },
];

export const renderDnaTree: ModalRenderer = (container) => {
  container.innerHTML = "";

  const intro = document.createElement("p");
  intro.className = "modal-intro";
  intro.textContent = "Investiga habilidades y viértelas en la placa de Petri.";
  container.appendChild(intro);

  const grid = document.createElement("div");
  grid.className = "dna-branches";

  for (const branch of BRANCHES) {
    const col = document.createElement("div");
    col.className = "dna-branch";
    col.dataset.branch = branch.id;

    const h = document.createElement("h3");
    h.className = "dna-branch-title";
    h.textContent = branch.title;
    col.appendChild(h);

    const note = document.createElement("p");
    note.className = "dna-branch-note";
    note.textContent = branch.note;
    col.appendChild(note);

    const list = document.createElement("div");
    list.className = "dna-skill-list";

    for (const skill of branch.skills) {
      const btn = document.createElement("button");
      btn.className = "dna-skill-btn";
      btn.type = "button";
      btn.disabled = true;

      const icon = document.createElement("span");
      icon.className = "dna-skill-icon";
      icon.textContent = skill.icon;

      const body = document.createElement("div");
      body.className = "dna-skill-body";

      const name = document.createElement("span");
      name.className = "dna-skill-name";
      name.textContent = skill.name;

      const status = document.createElement("span");
      status.className = "dna-skill-status";
      status.textContent = "Próximamente";

      body.appendChild(name);
      body.appendChild(status);
      btn.appendChild(icon);
      btn.appendChild(body);
      list.appendChild(btn);
    }

    col.appendChild(list);
    grid.appendChild(col);
  }

  container.appendChild(grid);
};
