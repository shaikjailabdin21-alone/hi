import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import {
  setupTestDatabase,
  clearTestDatabase,
  teardownTestDatabase,
} from '../setup.js';

const app = createApp();

async function getToken() {
  const email = 'ai-user@fullness.test';
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Nadia Patel',
    email,
    password: 'Password123',
    confirmPassword: 'Password123',
    acceptedTerms: true,
  });
  return regRes.body.data.accessToken;
}

describe('Templates, AI Assistant, ATS Checker, and User Profile API', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  }, 120000);

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('lists 10 resume templates and fetches single template details', async () => {
    const listRes = await request(app).get('/api/templates');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.templates).toHaveLength(10);

    const detailRes = await request(app).get('/api/templates/ats-friendly');
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.template.name).toBe('ATS-Friendly');
  });

  it('runs AI writing actions and ATS analysis cleanly with verification disclaimers', async () => {
    const token = await getToken();

    const summaryRes = await request(app)
      .post('/api/ai/improve-summary')
      .set('Authorization', `Bearer ${token}`)
      .send({
        text: 'I am responsible for building web dashboards and worked on SQL queries.',
        action: 'improve',
        category: 'data-analyst',
      });
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.improvedText).toBeTruthy();
    expect(summaryRes.body.data.verificationNotice).toBeTruthy();

    // Verify every single AI summary action transforms standard text meaningfully
    const cleanInput = 'Experienced software developer skilled in React, Node.js, and MongoDB APIs for SaaS products.';
    for (const action of ['improve', 'rewrite', 'shorten', 'expand', 'professionalize']) {
      const actRes = await request(app)
        .post('/api/ai/improve-summary')
        .set('Authorization', `Bearer ${token}`)
        .send({
          text: cleanInput,
          action,
          category: 'software-developer',
          targetRole: 'Full Stack Developer',
        });
      expect(actRes.status).toBe(200);
      expect(actRes.body.data.improvedText).toBeTruthy();
      expect(actRes.body.data.improvedText).not.toBe(cleanInput);
      if (action === 'shorten') {
        expect(actRes.body.data.improvedText.length).toBeLessThan(cleanInput.length);
      }
      if (action === 'expand') {
        expect(actRes.body.data.improvedText.length).toBeGreaterThan(cleanInput.length);
      }
    }

    const expRes = await request(app)
      .post('/api/ai/rewrite-experience')
      .set('Authorization', `Bearer ${token}`)
      .send({
        jobTitle: 'Data Analyst',
        company: 'FinEdge',
        text: 'Worked on Power BI dashboards\nHelped with weekly Excel reports',
        action: 'professionalize',
        category: 'data-analyst',
      });
    expect(expRes.status).toBe(200);
    expect(expRes.body.data.bullets.length).toBeGreaterThanOrEqual(2);

    const skillsRes = await request(app)
      .post('/api/ai/generate-suggestions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        mode: 'skills',
        category: 'data-analyst',
        existingSkills: ['SQL'],
      });
    expect(skillsRes.status).toBe(200);
    expect(skillsRes.body.data.suggestions).toContain('Python');
    expect(skillsRes.body.data.suggestions).not.toContain('SQL');

    const atsRes = await request(app)
      .post('/api/ai/ats-analysis')
      .set('Authorization', `Bearer ${token}`)
      .send({
        resume: {
          category: 'data-analyst',
          personalInformation: {
            fullName: 'Nadia Patel',
            email: 'nadia@example.com',
            phone: '+1 555-0192',
            location: 'Austin, TX',
            linkedin: 'linkedin.com/in/nadiapatel',
          },
          summary: {
            description: 'Analytical Data Analyst building Power BI and SQL dashboards.',
          },
          education: [{ id: 'e1', institution: 'UT Austin', degree: 'B.S. Statistics', startDate: '2019' }],
          experience: [
            {
              id: 'ex1',
              company: 'FinEdge',
              jobTitle: 'Data Analyst',
              startDate: '2023',
              responsibilities: 'Built SQL pipelines and Tableau reports reducing reporting time by 35%.',
            },
          ],
          skills: [
            { id: 's1', name: 'SQL', category: 'technical' },
            { id: 's2', name: 'Python', category: 'programming_language' },
            { id: 's3', name: 'Power BI', category: 'tool' },
            { id: 's4', name: 'Excel', category: 'tool' },
            { id: 's5', name: 'Tableau', category: 'tool' },
            { id: 's6', name: 'A/B Testing', category: 'analytical' },
          ],
        },
        jobDescription: 'Looking for a Data Analyst skilled in SQL, Python, Power BI, Tableau, and Snowflake.',
      });

    expect(atsRes.status).toBe(200);
    expect(atsRes.body.data.overallScore).toBeGreaterThan(65);
    expect(atsRes.body.data.keywordAnalysis.matchedKeywords).toContain('sql');
    expect(atsRes.body.data.keywordAnalysis.missingKeywords).toContain('snowflake');
    expect(atsRes.body.data.disclaimer).toContain('does not guarantee');
  });

  it('updates user profile, changes password, and deletes account cleanly', async () => {
    const token = await getToken();

    const updateRes = await request(app)
      .patch('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Nadia K. Patel',
        profile: { headline: 'Senior Data Analyst', location: 'Austin, TX' },
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.user.name).toBe('Nadia K. Patel');

    const pwRes = await request(app)
      .patch('/api/users/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'UpdatedPassword9',
        confirmPassword: 'UpdatedPassword9',
      });
    expect(pwRes.status).toBe(200);

    const delRes = await request(app)
      .delete('/api/users/account')
      .set('Authorization', `Bearer ${token}`)
      .send({
        password: 'UpdatedPassword9',
        confirmation: 'DELETE',
      });
    expect(delRes.status).toBe(200);

    const meAfterDel = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meAfterDel.status).toBe(401);
  });
});
