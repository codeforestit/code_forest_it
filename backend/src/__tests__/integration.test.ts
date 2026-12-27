import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { CmsItem } from '../models/CmsItem';
import { Lead } from '../models/Lead';
import { User, UserRole } from '../models/User';
import { ACCESS_COOKIE_NAME, signAccessToken } from '../utils/tokens';

let replSet: MongoMemoryReplSet;
const app = createApp();

async function createUserWithCookie(email: string, role: UserRole) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await User.create({
    name: `Test ${role}`,
    email,
    passwordHash,
    role,
    status: 'active',
  });
  const token = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    email: user.email,
  });
  return { user, cookie: `${ACCESS_COOKIE_NAME}=${token}` };
}

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await replSet.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

describe('Code Forest IT Backend Integration Tests', () => {
  it('enforces RBAC 403 guards across super_admin, content_editor, and sales_rep', async () => {
    const editor = await createUserWithCookie('editor@codeforestit.com', 'content_editor');
    const sales = await createUserWithCookie('sales@codeforestit.com', 'sales_rep');

    // content_editor cannot access Mini-CRM leads or Security endpoints
    const editorLeadsRes = await request(app)
      .get('/api/v1/admin/leads')
      .set('Cookie', editor.cookie);
    expect(editorLeadsRes.status).toBe(403);
    expect(editorLeadsRes.body.error.code).toBe('FORBIDDEN');

    const editorSecurityRes = await request(app)
      .get('/api/v1/admin/security/events')
      .set('Cookie', editor.cookie);
    expect(editorSecurityRes.status).toBe(403);
    expect(editorSecurityRes.body.error.code).toBe('FORBIDDEN');

    // sales_rep cannot create CMS items
    const salesCmsRes = await request(app)
      .post('/api/v1/admin/cms')
      .set('Cookie', sales.cookie)
      .send({
        entityType: 'service',
        slug: 'test-service',
        title: { en: 'Test Service' },
      });
    expect(salesCmsRes.status).toBe(403);
    expect(salesCmsRes.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 409 VERSION_CONFLICT on stale optimistic lock version in PATCH /admin/cms/:id', async () => {
    const editor = await createUserWithCookie('editor2@codeforestit.com', 'content_editor');

    const item = await CmsItem.create({
      entityType: 'service',
      slug: 'roi-web-package',
      status: 'draft',
      title: { en: 'ROI Web Package', bn: '' },
      version: 2,
    });

    const conflictRes = await request(app)
      .patch(`/api/v1/admin/cms/${item._id.toString()}`)
      .set('Cookie', editor.cookie)
      .send({
        status: 'published',
        version: 1, // stale version
      });

    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error.code).toBe('VERSION_CONFLICT');
  });

  it('validates POST /public/leads (email/phone required, referenceId generated, duplicate flagged)', async () => {
    // Missing both email and phone -> 400 VALIDATION_ERROR
    const invalidRes = await request(app).post('/api/v1/public/leads').send({
      type: 'service_quote',
      market: 'BD',
      name: 'No Contact User',
      turnstileToken: 'test-turnstile-pass',
      website_hp: '',
    });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');

    // First valid lead
    const firstRes = await request(app).post('/api/v1/public/leads').send({
      type: 'service_quote',
      market: 'BD',
      name: 'Tariqul Islam',
      email: 'tariq@example.com',
      phone: '+8801711000000',
      serviceType: 'Productized E-Commerce',
      turnstileToken: 'test-turnstile-pass',
      website_hp: '',
    });
    expect(firstRes.status).toBe(201);
    expect(firstRes.body.data.referenceId).toMatch(/^CF-\d{4}-\d{4}$/);

    // Repeat submission -> succeeds AND sets possibleDuplicateOf
    const secondRes = await request(app).post('/api/v1/public/leads').send({
      type: 'service_quote',
      market: 'BD',
      name: 'Tariqul Islam',
      email: 'tariq@example.com',
      turnstileToken: 'test-turnstile-pass',
      website_hp: '',
    });
    expect(secondRes.status).toBe(201);

    const secondLead = await Lead.findOne({ referenceId: secondRes.body.data.referenceId }).lean();
    expect(secondLead?.possibleDuplicateOf).toBeTruthy();
  });

  it('verifies Calendly webhook signature (401 on invalid) and enforces externalEventId idempotency', async () => {
    const payload = {
      event: 'invitee.created',
      payload: {
        uri: 'https://api.calendly.com/scheduled_events/evt_1/invitees/inv_1',
        name: 'John Global',
        email: 'john@global.io',
        scheduled_event: {
          name: 'Discovery Call',
          start_time: '2026-12-15T10:00:00Z',
        },
      },
    };
    const rawBody = JSON.stringify(payload);
    const timestamp = '1700000000';
    const sig = crypto
      .createHmac('sha256', process.env.CALENDLY_WEBHOOK_SECRET!)
      .update(`${timestamp}.${rawBody}`)
      .digest('hex');

    // Invalid signature -> 401
    const badSigRes = await request(app)
      .post('/api/v1/webhooks/calendly')
      .set('Calendly-Webhook-Signature', `t=${timestamp},v1=deadbeef`)
      .send(payload);
    expect(badSigRes.status).toBe(401);
    expect(badSigRes.body.error.code).toBe('INVALID_WEBHOOK_SIGNATURE');

    // Valid signature -> 200 creates lead
    const okRes1 = await request(app)
      .post('/api/v1/webhooks/calendly')
      .set('Calendly-Webhook-Signature', `t=${timestamp},v1=${sig}`)
      .send(payload);
    expect(okRes1.status).toBe(200);
    expect(okRes1.body.data.synced).toBe(true);

    // Replayed identical webhook -> idempotent, no duplicate lead
    const okRes2 = await request(app)
      .post('/api/v1/webhooks/calendly')
      .set('Calendly-Webhook-Signature', `t=${timestamp},v1=${sig}`)
      .send(payload);
    expect(okRes2.status).toBe(200);
    expect(okRes2.body.data.idempotent).toBe(true);
    expect(await Lead.countDocuments()).toBe(1);
  });

  it('blocks Super Admin from blocking their own active IP (400 SELF_IP_BLOCK_FORBIDDEN)', async () => {
    const admin = await createUserWithCookie('super@codeforestit.com', 'super_admin');

    const res = await request(app)
      .post('/api/v1/admin/security/blocked-ips')
      .set('Cookie', admin.cookie)
      .send({
        cidrOrIp: '127.0.0.1',
        reason: 'Accidental self block test',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SELF_IP_BLOCK_FORBIDDEN');
  });
});
