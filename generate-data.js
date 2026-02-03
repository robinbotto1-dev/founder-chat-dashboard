#!/usr/bin/env node
/**
 * Generate static data.json for GitHub Pages deployment
 * Run this before pushing updates
 */

const fs = require('fs');
const path = require('path');

const programsPath = path.join(__dirname, '..', 'founder-chat', 'bot', 'data', 'programs.json');
const outputPath = path.join(__dirname, 'data.json');

function loadPrograms() {
  try {
    const data = JSON.parse(fs.readFileSync(programsPath, 'utf8'));
    return data.programs;
  } catch (e) {
    console.error('Failed to load programs:', e.message);
    return [];
  }
}

function getUpcomingDeadlines(programs, daysAhead = 60) {
  const now = new Date();
  const cutoff = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
  const upcoming = [];
  
  for (const program of programs) {
    for (const key in program.deadlines) {
      const d = program.deadlines[key];
      if (!d.deadline) continue;
      
      const deadlineDate = new Date(d.deadline);
      if (deadlineDate > now && deadlineDate <= cutoff) {
        const daysLeft = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));
        upcoming.push({
          program: program.name,
          programId: program.id,
          shortName: program.shortName,
          batch: d.batch,
          deadline: d.deadline,
          deadlineDisplay: d.deadlineDisplay,
          daysLeft,
          investment: program.investment,
          applyUrl: program.applyUrl,
          location: program.location,
        });
      }
    }
  }
  
  return upcoming.sort((a, b) => a.daysLeft - b.daysLeft);
}

function formatPrograms(programs) {
  const now = new Date();
  return programs.map(p => {
    let nextDeadline = null;
    
    for (const key in p.deadlines) {
      const d = p.deadlines[key];
      if (d.deadline) {
        const deadlineDate = new Date(d.deadline);
        if (deadlineDate > now) {
          if (!nextDeadline || deadlineDate < new Date(nextDeadline.deadline)) {
            nextDeadline = d;
          }
        }
      }
    }
    
    return {
      id: p.id,
      name: p.name,
      shortName: p.shortName,
      type: p.type,
      investment: p.investment,
      equity: p.equity,
      location: p.location,
      applyUrl: p.applyUrl,
      nextDeadline,
    };
  });
}

// Generate the data
const programs = loadPrograms();
const upcomingDeadlines = getUpcomingDeadlines(programs);

const data = {
  programs: formatPrograms(programs),
  upcomingDeadlines,
  stats: {
    totalPrograms: programs.length,
    activeDeadlines: upcomingDeadlines.length,
    lastUpdated: new Date().toISOString(),
  },
};

fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
console.log(`✅ Generated data.json with ${programs.length} programs and ${upcomingDeadlines.length} deadlines`);
