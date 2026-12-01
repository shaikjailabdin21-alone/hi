import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import {
  setupTestDatabase,
  clearTestDatabase,
  teardownTestDatabase,
} from '../setup.js';

const app = createApp();

async function createVerifiedUser(name, email) {
  const regRes = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
    confirmPassword: 'Password123',
    acceptedTerms: true,
  });

  return {
    token: regRes.body.data.accessToken,
    user: regRes.body.data.user,
  };
}

describe('Resume CRUD & Ownership Security Integration', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  }, 120000);

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('creates, lists, retrieves, updates, duplicates, deletes, and blocks cross-user access', async () => {
    const userA = await createVerifiedUser('User A', 'usera@fullness.test');
    const userB = await createVerifiedUser('User B', 'userb@fullness.test');

    // Create resume as User A
    const createRes = await request(app)
      .post('/api/resumes')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        title: 'Senior Full Stack Engineer Resume',
        category: 'full-stack-developer',
        templateId: 'modern-professional',
        status: 'draft',
        personalInformation: {
          fullName: 'User A',
          professionalTitle: 'Full Stack Developer',
          email: 'usera@fullness.test',
        },
        skills: [
          { id: 's1', name: 'React', category: 'framework' },
          { id: 's2', name: 'Node.js', category: 'technical' },
        ],
      });

    expect(createRes.status).toBe(201);
    const resumeId = createRes.body.data.resume._id;

    // List resumes as User A
    const listRes = await request(app)
      .get('/api/resumes')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.resumes).toHaveLength(1);
    expect(listRes.body.data.stats.totalResumes).toBe(1);
    expect(listRes.body.data.stats.draftResumes).toBe(1);

    // Retrieve by ID
    const getRes = await request(app)
      .get(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.resume.title).toBe('Senior Full Stack Engineer Resume');

    // Update resume
    const patchRes = await request(app)
      .patch(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        status: 'completed',
        templateId: 'technical',
        summary: {
          headline: 'Full Stack Web Architect',
          description: 'Built resilient web applications using React and Node.js.',
        },
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.resume.status).toBe('completed');
    expect(patchRes.body.data.resume.templateId).toBe('technical');

    // Reject cross-user access from User B on GET, PATCH, DUPLICATE, DELETE
    const userBGet = await request(app)
      .get(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(userBGet.status).toBe(403);

    const userBPatch = await request(app)
      .patch(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ title: 'Hijacked' });
    expect(userBPatch.status).toBe(403);

    const userBDup = await request(app)
      .post(`/api/resumes/${resumeId}/duplicate`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(userBDup.status).toBe(403);

    const userBDelete = await request(app)
      .delete(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(userBDelete.status).toBe(403);

    // Duplicate as User A
    const dupRes = await request(app)
      .post(`/api/resumes/${resumeId}/duplicate`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(dupRes.status).toBe(201);
    expect(dupRes.body.data.resume.title).toContain('(Copy)');
    expect(dupRes.body.data.resume.status).toBe('draft');

    // Delete original as User A
    const delRes = await request(app)
      .delete(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(delRes.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(afterDelete.status).toBe(404);
  });
});
