const request = require('supertest');
const { app, createUserWithToken } = require('./helpers');
const Lead = require('../models/Lead');

describe('Public lead capture flow', () => {
  test('POST /api/public/leads creates a lead with status "new" and no auth required', async () => {
    const res = await request(app).post('/api/public/leads').send({
      name: 'Jane Prospect',
      email: 'jane@prospect.com',
      company: 'Acme Co',
      message: 'Interested in a demo',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const lead = await Lead.findOne({ email: 'jane@prospect.com' });
    expect(lead).not.toBeNull();
    expect(lead.status).toBe('new');
  });

  test('POST /api/public/leads rejects an invalid payload (missing email) with 400', async () => {
    const res = await request(app).post('/api/public/leads').send({ name: 'No Email' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe('Lead listing: pagination and filtering', () => {
  let admin;
  let member;

  beforeEach(async () => {
    admin = await createUserWithToken({ name: 'Admin', email: 'admin@co.com', role: 'admin' });
    member = await createUserWithToken({ name: 'Member', email: 'member@co.com', role: 'member' });

    const statuses = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
    for (let i = 0; i < 15; i += 1) {
      await Lead.create({
        name: `Lead ${i}`,
        email: `lead${i}@test.com`,
        status: statuses[i % statuses.length],
        assignedTo: i % 3 === 0 ? member.user._id : null,
      });
    }
  });

  test('GET /api/leads returns paginated results with correct metadata', async () => {
    const res = await request(app)
      .get('/api/leads?page=1&limit=10')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.leads).toHaveLength(10);
    expect(res.body.data.pagination).toMatchObject({
      page: 1,
      limit: 10,
      total: 15,
      totalPages: 2,
      hasNextPage: true,
      hasPrevPage: false,
    });
  });

  test('GET /api/leads?status=won filters correctly', async () => {
    const res = await request(app)
      .get('/api/leads?status=won&limit=50')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.leads.every((l) => l.status === 'won')).toBe(true);
    expect(res.body.data.leads.length).toBeGreaterThan(0);
  });

  test('A member only ever sees leads assigned to them, even if they request page/limit for all leads', async () => {
    const res = await request(app)
      .get('/api/leads?limit=50')
      .set('Authorization', `Bearer ${member.token}`);

    expect(res.status).toBe(200);
    const ids = res.body.data.leads.map((l) => l.assignedTo && l.assignedTo._id);
    expect(ids.every((id) => id === member.user._id.toString())).toBe(true);
    expect(res.body.data.leads.length).toBe(5); // 15 leads, i % 3 === 0 -> 5 assigned to member
  });
});

describe('Lead assignment, status updates, notes, and activity trail', () => {
  let admin;
  let member;
  let otherMember;
  let lead;

  beforeEach(async () => {
    admin = await createUserWithToken({ name: 'Admin', email: 'admin@co.com', role: 'admin' });
    member = await createUserWithToken({ name: 'Member', email: 'member@co.com', role: 'member' });
    otherMember = await createUserWithToken({ name: 'Other', email: 'other@co.com', role: 'member' });
    lead = await Lead.create({ name: 'Test Lead', email: 'testlead@test.com', status: 'new' });
  });

  test('A member cannot reassign a lead (403), only an admin can', async () => {
    const memberAttempt = await request(app)
      .patch(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ assignedTo: member.user._id.toString() });
    expect(memberAttempt.status).toBe(403);

    // admin assigns to member first so member has access, then admin reassigns again
    const adminAssign = await request(app)
      .patch(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ assignedTo: member.user._id.toString() });
    expect(adminAssign.status).toBe(200);
    expect(adminAssign.body.data.lead.assignedTo._id).toBe(member.user._id.toString());
  });

  test('A member cannot access or modify a lead not assigned to them (403)', async () => {
    await Lead.findByIdAndUpdate(lead._id, { assignedTo: member.user._id });

    const res = await request(app)
      .get(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${otherMember.token}`);

    expect(res.status).toBe(403);
  });

  test('An assigned member CAN update the status of their own lead', async () => {
    await Lead.findByIdAndUpdate(lead._id, { assignedTo: member.user._id });

    const res = await request(app)
      .patch(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ status: 'contacted' });

    expect(res.status).toBe(200);
    expect(res.body.data.lead.status).toBe('contacted');
  });

  test('Adding a note stamps it with the author and a timestamp, and it is retrievable on the lead', async () => {
    await Lead.findByIdAndUpdate(lead._id, { assignedTo: member.user._id });

    const res = await request(app)
      .post(`/api/leads/${lead._id}/notes`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ text: 'Called, left voicemail' });

    expect(res.status).toBe(201);
    const note = res.body.data.lead.notes[0];
    expect(note.text).toBe('Called, left voicemail');
    expect(note.author._id).toBe(member.user._id.toString());
    expect(note.createdAt).toEqual(expect.any(String));
  });

  test('Status changes and assignments are recorded in the activity trail in order', async () => {
    await request(app)
      .patch(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ assignedTo: member.user._id.toString() });

    await request(app)
      .patch(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ status: 'contacted' });

    const res = await request(app)
      .get(`/api/leads/${lead._id}/activity`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    const actions = res.body.data.activity.map((a) => a.action).reverse();
    expect(actions).toEqual(['assigned', 'status_changed']);
  });

  test('Only an admin can delete a lead; a member gets 403', async () => {
    const memberAttempt = await request(app)
      .delete(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${member.token}`);
    expect(memberAttempt.status).toBe(403);

    const adminAttempt = await request(app)
      .delete(`/api/leads/${lead._id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminAttempt.status).toBe(200);
  });
});
