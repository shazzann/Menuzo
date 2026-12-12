import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/lib/adminAccess.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const module = { exports: {} };
vm.runInNewContext(outputText, { module, exports: module.exports, Set });
const { toAdminRole, canAccessSection, adminRoleLabel } = module.exports;

test('only an explicit superadmin role gets full access', () => {
  assert.equal(toAdminRole('superadmin'), 'superadmin');
  for (const role of ['admin', null, undefined, '', 'SuperAdmin', 'owner']) {
    assert.equal(toAdminRole(role), 'admin');
  }
});

test('super admin sees every section', () => {
  for (const section of ['dashboard', 'audit-logs', 'settings-general', 'blog', 'tickets', 'admin-team', 'accounts']) {
    assert.equal(canAccessSection('superadmin', section), true);
  }
});

test('admin sees only working sections', () => {
  for (const section of [
    'dashboard', 'payment-requests', 'payments', 'subscriptions', 'shop-urls', 'shops',
    'shop-detail', 'subscription-plans', 'promo-codes', 'theme-library', 'qr-generator',
  ]) {
    assert.equal(canAccessSection('admin', section), true, section);
  }
  for (const section of [
    'theme-marketplace', 'campaigns', 'notifications', 'revenue-reports', 'shop-reports',
    'usage-analytics', 'growth', 'tickets', 'live-chat', 'messages', 'blog', 'help-center',
    'faq', 'settings-general', 'settings-security', 'audit-logs', 'system-health',
    'admin-team', 'accounts',
  ]) {
    assert.equal(canAccessSection('admin', section), false, section);
  }
});

test('role labels', () => {
  assert.equal(adminRoleLabel('superadmin'), 'Super Admin');
  assert.equal(adminRoleLabel('admin'), 'Admin');
});

function loadService(rpc) {
  const source = readFileSync(new URL('../src/services/super-admin.service.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const mod = { exports: {} };
  const supabase = { rpc };
  vm.runInNewContext(outputText, {
    module: mod, exports: mod.exports,
    require(name) {
      if (name === '@/lib/supabase-lazy') return { getSupabase: async () => supabase };
      throw new Error(`unexpected import ${name}`);
    },
  });
  return mod.exports;
}

test('super admin service sends normalised arguments to guarded RPCs', async () => {
  const calls = [];
  const { SuperAdminService } = loadService(async (name, args) => { calls.push([name, JSON.parse(JSON.stringify(args ?? {}))]); return { data: null, error: null }; });
  assert.equal((await SuperAdminService.listAdmins()).length, 0);
  await SuperAdminService.addAdmin('  New@Example.com ', 'admin', '  Sam ');
  assert.deepEqual(calls.at(-1), ['admin_add_admin', { p_email: 'new@example.com', p_role: 'admin', p_display_name: 'Sam' }]);
  await SuperAdminService.updateAdmin('id-1', 'superadmin', false, ' ');
  assert.deepEqual(calls.at(-1), ['admin_update_admin', { p_admin_id: 'id-1', p_role: 'superadmin', p_is_active: false, p_display_name: '' }]);
  assert.equal((await SuperAdminService.listAccounts(' cafe ', 25)).length, 0);
  assert.deepEqual(calls.at(-1), ['admin_list_accounts', { p_query: 'cafe', p_offset: 25 }]);
  await SuperAdminService.setAccountDisabled('user-1', true, ' spam ');
  assert.deepEqual(calls.at(-1), ['admin_set_account_disabled', { p_user_id: 'user-1', p_disabled: true, p_reason: 'spam' }]);
});

test('super admin service propagates errors with readable messages', async () => {
  const error = { code: '42501' };
  const { SuperAdminService, superAdminError } = loadService(async () => ({ data: null, error }));
  await assert.rejects(() => SuperAdminService.listAdmins(), e => e === error);
  assert.match(superAdminError(error), /Only super admins/);
  assert.equal(superAdminError({ code: 'P0001', message: 'You cannot disable your own account.' }), 'You cannot disable your own account.');
  assert.match(superAdminError({ code: 'PGRST202' }), /migration/);
});
