// ── Comprehensive Skills Database ────────────────────────────────────────────
const SKILLS_DB = {
  languages:   ["Python","Java","C","C++","JavaScript","TypeScript","Go","Rust","PHP","Ruby","Swift","Kotlin","R","MATLAB","Scala","Dart","Perl","Haskell"],
  web:         ["React","Angular","Vue","Next.js","Nuxt","Svelte","Node.js","Express","Django","Flask","FastAPI","Spring Boot","Laravel","HTML","CSS","Bootstrap","Tailwind","jQuery","Redux","GraphQL","REST API"],
  mobile:      ["React Native","Flutter","Android","iOS","Ionic","Xamarin"],
  database:    ["MySQL","PostgreSQL","MongoDB","Redis","Oracle","SQLite","Firebase","DynamoDB","Elasticsearch","Cassandra","Neo4j","MariaDB"],
  cloud:       ["AWS","Azure","GCP","Docker","Kubernetes","CI/CD","Jenkins","Terraform","Ansible","Nginx","Linux","Shell Scripting","Bash"],
  ml_ai:       ["TensorFlow","PyTorch","Scikit-learn","Keras","OpenCV","Pandas","NumPy","Matplotlib","Seaborn","NLP","Machine Learning","Deep Learning","Data Science","Computer Vision","LLM","Transformers"],
  tools:       ["Git","GitHub","GitLab","Jira","Postman","VS Code","IntelliJ","Eclipse","Figma","Canva","Excel","Power BI","Tableau","Jupyter"],
  concepts:    ["Data Structures","Algorithms","OOP","Design Patterns","Microservices","System Design","Agile","Scrum","DevOps","REST","SOAP","OAuth"],
};

const ALL_SKILLS = Object.values(SKILLS_DB).flat();

// ── Extractors ────────────────────────────────────────────────────────────────

function extractEmail(text) {
  const m = text.match(/[\w.+\-]+@[\w\-]+\.[\w.]+/);
  return m ? m[0].toLowerCase() : null;
}

function extractPhone(text) {
  const m = text.match(/(?:\+91[\s\-]?)?[6-9]\d{9}/);
  return m ? m[0].replace(/\s/g, "") : "";
}

function extractName(text) {
  const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 1 && l.length < 55);
  for (const line of lines.slice(0, 8)) {
    // Skip lines with special chars, emails, URLs, numbers
    if (line.includes("@") || line.includes("http") || /\d{4,}/.test(line)) continue;
    if (/[|•·,;]/.test(line)) continue;
    // Looks like a name: 2-4 words, mostly letters
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every(w => /^[A-Za-z.'-]+$/.test(w))) {
      return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    }
  }
  return lines[0] || "Unknown Candidate";
}

function extractCGPA(text) {
  const patterns = [
    /(?:CGPA|GPA|C\.G\.P\.A)[:\s]*(\d+\.?\d*)\s*(?:\/\s*(?:10|4))?/i,
    /(\d+\.\d+)\s*\/\s*10/,
    /(\d+\.\d+)\s*\/\s*4\.0/,
    /(?:Percentage|Marks)[:\s]*(\d{2,3})(?:\.\d+)?%?/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) {
      let val = parseFloat(m[1]);
      if (val > 10 && val <= 100) val = (val / 10).toFixed(2); // percentage to 10-scale
      if (val <= 10) return parseFloat(val);
    }
  }
  return null;
}

function extractSkills(text) {
  return ALL_SKILLS.filter(skill => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[\\s,/|\\-])${escaped}(?:$|[\\s,/|.\\-\\d])`, "i").test(text);
  });
}

function extractDegree(text) {
  const degrees = [
    { pattern: /B\.?\s*Tech|Bachelor\s+of\s+Technology/i,     label: "B.Tech" },
    { pattern: /B\.?\s*E\.?|Bachelor\s+of\s+Engineering/i,    label: "B.E"    },
    { pattern: /M\.?\s*Tech|Master\s+of\s+Technology/i,       label: "M.Tech" },
    { pattern: /M\.?\s*B\.?\s*A/i,                            label: "MBA"    },
    { pattern: /B\.?\s*C\.?\s*A/i,                            label: "BCA"    },
    { pattern: /M\.?\s*C\.?\s*A/i,                            label: "MCA"    },
    { pattern: /B\.?\s*Sc|Bachelor\s+of\s+Science/i,          label: "B.Sc"   },
    { pattern: /M\.?\s*Sc|Master\s+of\s+Science/i,            label: "M.Sc"   },
    { pattern: /B\.?\s*Com|Bachelor\s+of\s+Commerce/i,        label: "B.Com"  },
    { pattern: /Ph\.?\s*D/i,                                  label: "Ph.D"   },
  ];
  const found = degrees.find(d => d.pattern.test(text));
  return found ? found.label : "Graduate";
}

function extractBranch(text) {
  const branches = [
    { p: /Computer\s+Science(?:\s+(?:and|&)\s+Engineering)?/i,         label: "Computer Science Engineering" },
    { p: /Information\s+Technology/i,                                    label: "Information Technology"       },
    { p: /Electronics(?:\s+(?:and|&)\s+Communication(?:\s+Eng)?)?/i,   label: "Electronics & Communication"  },
    { p: /Electrical(?:\s+(?:and|&)\s+Electronics)?/i,                  label: "Electrical Engineering"       },
    { p: /Mechanical\s+Engineering/i,                                    label: "Mechanical Engineering"       },
    { p: /Civil\s+Engineering/i,                                         label: "Civil Engineering"            },
    { p: /Data\s+Science/i,                                              label: "Data Science"                 },
    { p: /Artificial\s+Intelligence|AI\s+&\s+ML/i,                      label: "AI & Machine Learning"        },
    { p: /Finance|Accounting/i,                                          label: "Finance"                      },
  ];
  const found = branches.find(b => b.p.test(text));
  return found ? found.label : "";
}

function extractCollege(text) {
  const lines = text.split("\n");
  for (const line of lines) {
    const l = line.trim();
    if (/university|institute|college|iit|nit|bits|vit|srm|amity|manipal|lpu|mit|iiit/i.test(l) && l.length < 80) {
      return l.replace(/[,|•]/g, "").trim();
    }
  }
  return "";
}

function extractGradYear(text) {
  const m = text.match(/(?:20\d{2})\s*[-–]\s*(20\d{2}|Present|Pursuing)/i);
  if (m) return m[1] === "Present" || m[1] === "Pursuing" ? "2025" : m[1];
  const single = text.match(/(?:Graduating|Passout|Batch)[:\s]*(20\d{2})/i);
  return single ? single[1] : "2024";
}

function extractExperience(text) {
  const expYears = text.match(/(\d+)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i);
  if (expYears) return parseInt(expYears[1]);
  const internCount = (text.match(/intern(?:ship)?|trainee|apprentice/gi) || []).length;
  return internCount > 0 ? 1 : 0;
}

function extractProjects(text) {
  const section = text.match(/PROJECTS?[\s\S]*?(?=\n[A-Z]{3,}|\n$)/i);
  if (!section) return 0;
  const bullets = (section[0].match(/^[-•*]\s+/gm) || []).length;
  const numbered = (section[0].match(/^\d+\.\s+/gm) || []).length;
  return Math.max(bullets, numbered, section[0].split("\n").filter(l => l.trim().length > 10).length - 1);
}

function extractAchievements(text) {
  const keywords = ["first","winner","rank","award","scholarship","hackathon","olympiad","topper","gold","silver","merit","selected"];
  const matches = keywords.filter(k => new RegExp(k, "i").test(text));
  return matches.length;
}

// ── Score Calculator ──────────────────────────────────────────────────────────
function calculateScore({ cgpa, skills, experience, projects, achievements }) {
  let score = 0;

  // CGPA: 30 pts max
  if (cgpa) score += Math.min((cgpa / 10) * 30, 30);
  else score += 12; // default for no CGPA

  // Skills: 35 pts max
  score += Math.min((skills.length / 12) * 35, 35);

  // Experience/Internships: 15 pts max
  score += Math.min(experience * 8, 15);

  // Projects: 12 pts max
  score += Math.min((projects / 5) * 12, 12);

  // Achievements: 8 pts max
  score += Math.min(achievements * 2, 8);

  return Math.round(Math.min(Math.max(score, 45), 99));
}

// ── Main Parser ───────────────────────────────────────────────────────────────
function parseResumeText(text) {
  const cleanText = text.replace(/\r/g, "").replace(/\t/g, " ").trim();

  const name        = extractName(cleanText);
  const email       = extractEmail(cleanText);
  const phone       = extractPhone(cleanText);
  const cgpa        = extractCGPA(cleanText);
  const skills      = extractSkills(cleanText);
  const degree      = extractDegree(cleanText);
  const branch      = extractBranch(cleanText);
  const college     = extractCollege(cleanText);
  const grad_year   = extractGradYear(cleanText);
  const experience  = extractExperience(cleanText);
  const projects    = extractProjects(cleanText);
  const achievements = extractAchievements(cleanText);

  const score = calculateScore({ cgpa, skills, experience, projects, achievements });

  // Infer role from branch/skills
  let role = "Software Engineer";
  if (/data science|ml|ai/i.test(branch)) role = "Data Scientist";
  else if (/mechanical/i.test(branch)) role = "Mechanical Engineer";
  else if (/civil/i.test(branch)) role = "Civil Engineer";
  else if (/electrical/i.test(branch)) role = "Electrical Engineer";
  else if (/finance|commerce|mba/i.test(branch + degree)) role = "Business Analyst";
  else if (skills.some(s => ["React","Vue","Angular","Next.js"].includes(s))) role = "Frontend Developer";
  else if (skills.some(s => ["Node.js","Django","Spring Boot","Express"].includes(s))) role = "Backend Developer";
  else if (skills.some(s => ["TensorFlow","PyTorch","Scikit-learn"].includes(s))) role = "ML Engineer";

  return {
    name:       name || "Unknown Candidate",
    email:      email || `candidate_${Date.now()}@placeholder.com`,
    phone,
    cgpa,
    skills,
    degree,
    branch,
    college,
    grad_year,
    experience,
    role,
    score,
    raw_skills_count: skills.length,
    projects_count:   projects,
    achievements_count: achievements,
  };
}

module.exports = { parseResumeText };
