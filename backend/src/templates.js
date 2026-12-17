export const templates = [
  ['modern', 'Modern Professional', 'Contemporary two-accent layout with a clean top banner and crisp spacing.', ['student', 'engineering', 'software', 'fresher', 'custom'], 'Modern'],
  ['corporate', 'Corporate Classic', 'Formal centered masthead with structured chronology for corporate & government roles.', ['professional', 'experienced', 'government', 'custom'], 'Professional'],
  ['minimal', 'The Minimalist', 'Editorial serif typography and generous white space.', ['academic', 'professional', 'student', 'custom'], 'Minimal'],
  ['creative', 'Creative Edge', 'Bold two-column layout with a tinted left sidebar for contact & skills.', ['software', 'student', 'fresher', 'custom'], 'Creative'],
  ['ats', 'ATS Friendly', 'Single-column machine-readable layout with strict horizontal section rules.', ['software', 'engineering', 'fresher', 'professional', 'experienced', 'government', 'internship'], 'ATS-Friendly'],
  ['executive', 'Executive Leadership', 'Elevated warm-accented layout tailored for senior roles and leadership.', ['experienced', 'professional', 'government'], 'Executive'],
  ['student', 'Campus & Early Career', 'Education-first and project-driven layout crafted for students & interns.', ['student', 'internship', 'fresher'], 'Modern'],
  ['technical', 'Tech Stack Architect', 'Highlights programming languages, frameworks, GitHub & systems architecture.', ['software', 'engineering', 'internship'], 'ATS-Friendly'],
  ['fresher', 'First Impressions', 'Vibrant accent band balancing coursework, skills, and starter projects.', ['fresher', 'student', 'internship'], 'Creative'],
  ['academic', 'Academic Curriculum Vitae', 'Formal scholarly structure putting education, projects, and awards up front.', ['academic', 'government'], 'Minimal'],
].map(([id, name, description, suitableFor, category]) => ({ id, name, description, suitableFor, category }));
