import { useEffect, useState } from 'react';
import { Ban, ChevronLeft, ChevronRight, Pencil, Plus, RefreshCw, Search, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { adminRoleLabel, type AdminRole } from '@/lib/adminAccess';
import {
  ACCOUNTS_PAGE_SIZE, SuperAdminService, superAdminError, type AdminMember, type UserAccount,
} from '@/services/super-admin.service';

const inputClass = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-sm';
const day = (value: string | null) => value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Never';
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function Badge({ tone, children }: { tone: 'green' | 'amber' | 'red' | 'blue' | 'muted'; children: React.ReactNode }) {
  const style = {
    green: 'bg-emerald-500/10 text-emerald-600', amber: 'bg-amber-500/10 text-amber-600', red: 'bg-destructive/10 text-destructive',
    blue: 'bg-primary/10 text-primary', muted: 'bg-muted text-muted-foreground',
  }[tone];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>{children}</span>;
}

type AdminForm = { email: string; name: string; role: AdminRole; active: boolean };

function AdminsPanel() {
  const [admins, setAdmins] = useState<AdminMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<AdminMember | 'new' | null>(null);
  const [form, setForm] = useState<AdminForm>({ email: '', name: '', role: 'admin', active: true });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setError('');
      try {
        const data = await SuperAdminService.listAdmins();
        if (!cancelled) setAdmins(data);
      } catch (err) {
        if (!cancelled) setError(superAdminError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [version]);

  const openCreate = () => { setForm({ email: '', name: '', role: 'admin', active: true }); setFormError(''); setEditing('new'); };
  const openEdit = (admin: AdminMember) => {
    setForm({ email: admin.email, name: admin.display_name || '', role: admin.role, active: admin.is_active });
    setFormError(''); setEditing(admin);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || busy) return;
    if (editing === 'new' && !EMAIL.test(form.email.trim())) { setFormError('Enter a valid email address.'); return; }
    setBusy(true); setFormError('');
    try {
      if (editing === 'new') {
        await SuperAdminService.addAdmin(form.email, form.role, form.name);
        toast.success(`${form.email.trim().toLowerCase()} added as ${adminRoleLabel(form.role)}.`);
      } else {
        await SuperAdminService.updateAdmin(editing.id, form.role, form.active, form.name);
        toast.success('Admin updated.');
      }
      setEditing(null); setVersion(v => v + 1);
    } catch (err) { setFormError(superAdminError(err)); }
    finally { setBusy(false); }
  };

  const active = admins.filter(a => a.is_active);
  const stats: [string, number][] = [
    ['Active admins', active.length],
    ['Super admins', active.filter(a => a.role === 'superadmin').length],
    ['Inactive', admins.length - active.length],
  ];
  const isSelf = editing && editing !== 'new' && editing.is_self;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="h-6 w-6" />Admins</h1>
        <p className="mt-2 text-sm text-muted-foreground">Super admins see every page. Admins see only Dashboard, Billing, Shops, Plans, Promo Codes, Theme Library and QR Generator.</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setVersion(v => v + 1)} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Add admin</Button>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {stats.map(([label, value]) => <div key={label} className="rounded-2xl border border-border bg-card p-4">
        <p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p></div>)}
    </div>

    {error ? <div role="alert" className="rounded-xl border border-destructive/30 p-5 text-destructive">{error} <Button variant="outline" onClick={() => setVersion(v => v + 1)}>Retry</Button></div>
      : loading ? <p role="status" className="p-10 text-center text-muted-foreground">Loading admins…</p>
      : <div className="overflow-x-auto rounded-2xl border border-border bg-card"><table className="w-full text-left text-sm">
        <thead className="bg-muted/40 text-muted-foreground"><tr>
          <th className="p-4">Admin</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Last sign-in</th><th className="p-4">Added</th><th className="p-4">Actions</th>
        </tr></thead>
        <tbody>{admins.map(admin => <tr key={admin.id} className="border-t border-border">
          <td className="p-4"><p className="font-medium">{admin.display_name || admin.email}{admin.is_self && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}</p>
            {admin.display_name && <p className="text-xs text-muted-foreground">{admin.email}</p>}</td>
          <td className="p-4"><Badge tone={admin.role === 'superadmin' ? 'blue' : 'muted'}>{adminRoleLabel(admin.role)}</Badge></td>
          <td className="p-4">{!admin.is_active ? <Badge tone="muted">Inactive</Badge>
            : admin.has_account ? <Badge tone="green">Active</Badge>
            : <Badge tone="amber" >Awaiting sign-up</Badge>}</td>
          <td className="p-4 whitespace-nowrap text-xs">{day(admin.last_sign_in_at)}</td>
          <td className="p-4 whitespace-nowrap text-xs">{day(admin.created_at)}</td>
          <td className="p-4"><Button size="sm" variant="outline" aria-label={`Edit ${admin.email}`} onClick={() => openEdit(admin)}><Pencil className="h-3.5 w-3.5" /></Button></td>
        </tr>)}</tbody>
      </table></div>}

    <Dialog open={!!editing} onOpenChange={open => { if (!open && !busy) setEditing(null); }}><DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>{editing === 'new' ? 'Add admin' : 'Edit admin'}</DialogTitle>
        <DialogDescription>{editing === 'new'
          ? 'They sign in at /admin-login with this email, using a password or Google. Access starts once the email is confirmed.'
          : editing?.email}</DialogDescription></DialogHeader>
      {editing && <form className="space-y-4" onSubmit={submit} noValidate>
        {editing === 'new' && <label className="block text-sm font-medium">Email<input type="email" className={`${inputClass} mt-1`} value={form.email} disabled={busy} required
          placeholder="name@company.com" onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></label>}
        <label className="block text-sm font-medium">Name (optional)<input className={`${inputClass} mt-1`} value={form.name} disabled={busy} maxLength={80}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></label>
        <fieldset disabled={busy || !!isSelf}><legend className="text-sm font-medium">Role</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">{(['admin', 'superadmin'] as const).map(role =>
            <label key={role} className={`cursor-pointer rounded-xl border p-3 text-sm ${form.role === role ? 'border-primary bg-primary/5' : 'border-border'}`}>
              <input type="radio" name="role" className="mr-2" checked={form.role === role} onChange={() => setForm(f => ({ ...f, role }))} />
              <span className="font-medium">{adminRoleLabel(role)}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{role === 'superadmin' ? 'Every page, including this one.' : 'Working pages only.'}</span>
            </label>)}</div>
        </fieldset>
        {editing !== 'new' && <label className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
          <span><span className="font-medium">Active</span><span className="block text-xs text-muted-foreground">Inactive admins cannot open the admin portal.</span></span>
          <Switch checked={form.active} disabled={busy || !!isSelf} onCheckedChange={checked => setForm(f => ({ ...f, active: checked }))} /></label>}
        {isSelf && <p className="text-xs text-muted-foreground">You cannot change your own role or deactivate yourself.</p>}
        {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving…' : editing === 'new' ? 'Add admin' : 'Save changes'}</Button>
      </form>}
    </DialogContent></Dialog>
  </div>;
}

function AccountsPanel() {
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [target, setTarget] = useState<UserAccount | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => { setQuery(input); setOffset(0); }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setError('');
      try {
        const data = await SuperAdminService.listAccounts(query, offset);
        if (!cancelled) setAccounts(data);
      } catch (err) {
        if (!cancelled) setError(superAdminError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [query, offset, version]);

  const total = accounts[0]?.total_count ?? 0;
  const disabling = target ? !target.is_disabled : false;

  const confirm = async () => {
    if (!target || busy) return;
    if (reason.trim().length < 3) { setActionError('Enter a reason (at least 3 characters).'); return; }
    setBusy(true); setActionError('');
    try {
      await SuperAdminService.setAccountDisabled(target.id, disabling, reason);
      toast.success(`${target.email} ${disabling ? 'disabled' : 'enabled'}.`);
      setTarget(null); setVersion(v => v + 1);
    } catch (err) { setActionError(superAdminError(err)); }
    finally { setBusy(false); }
  };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Users className="h-6 w-6" />Accounts</h1>
        <p className="mt-2 text-sm text-muted-foreground">Every sign-up on Menuzo. Disable an account to block sign-in and end its sessions; its shops and menus stay as they are.</p>
      </div>
      <Button variant="outline" onClick={() => setVersion(v => v + 1)} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
    </div>

    <label className="relative block max-w-md"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
      <input aria-label="Search accounts" className={`${inputClass} pl-9`} placeholder="Email, username or shop name" value={input} onChange={e => setInput(e.target.value)} /></label>

    {error ? <div role="alert" className="rounded-xl border border-destructive/30 p-5 text-destructive">{error} <Button variant="outline" onClick={() => setVersion(v => v + 1)}>Retry</Button></div>
      : loading ? <p role="status" className="p-10 text-center text-muted-foreground">Loading accounts…</p>
      : accounts.length === 0 ? <div className="rounded-2xl border border-dashed p-12 text-center text-sm text-muted-foreground">{query ? 'No accounts match this search.' : 'No accounts yet.'}</div>
      : <>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card"><table className="w-full text-left text-sm">
          <thead className="bg-muted/40 text-muted-foreground"><tr>
            <th className="p-4">Account</th><th className="p-4">Plan</th><th className="p-4">Shops</th><th className="p-4">Status</th><th className="p-4">Joined</th><th className="p-4">Last sign-in</th><th className="p-4">Actions</th>
          </tr></thead>
          <tbody>{accounts.map(account => <tr key={account.id} className="border-t border-border">
            <td className="p-4"><p className="break-all font-medium">{account.email}</p>
              <p className="text-xs text-muted-foreground">{account.username ? `@${account.username}` : 'No username'}{account.is_admin && ' · Admin'}</p></td>
            <td className="p-4 text-xs capitalize">{account.subscription_plan || 'free'}{account.subscription_status && <span className="text-muted-foreground"> · {account.subscription_status}</span>}</td>
            <td className="p-4 tabular-nums">{account.shop_count}</td>
            <td className="p-4">{account.is_disabled ? <Badge tone="red">Disabled</Badge>
              : account.email_confirmed ? <Badge tone="green">Active</Badge> : <Badge tone="amber">Unconfirmed</Badge>}</td>
            <td className="p-4 whitespace-nowrap text-xs">{day(account.created_at)}</td>
            <td className="p-4 whitespace-nowrap text-xs">{day(account.last_sign_in_at)}</td>
            <td className="p-4">{account.is_disabled
              ? <Button size="sm" variant="outline" onClick={() => { setTarget(account); setReason(''); setActionError(''); }}><UserCheck className="mr-1.5 h-3.5 w-3.5" />Enable</Button>
              : <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" disabled={account.is_admin}
                  title={account.is_admin ? 'Deactivate this admin on the Admins page first.' : undefined}
                  onClick={() => { setTarget(account); setReason(''); setActionError(''); }}><Ban className="mr-1.5 h-3.5 w-3.5" />Disable</Button>}</td>
          </tr>)}</tbody>
        </table></div>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{offset + 1}–{offset + accounts.length} of {total}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - ACCOUNTS_PAGE_SIZE))}><ChevronLeft className="h-4 w-4" />Previous</Button>
            <Button size="sm" variant="outline" disabled={offset + accounts.length >= total} onClick={() => setOffset(o => o + ACCOUNTS_PAGE_SIZE)}>Next<ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </>}

    <Dialog open={!!target} onOpenChange={open => { if (!open && !busy) setTarget(null); }}><DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>{disabling ? 'Disable account' : 'Enable account'}</DialogTitle><DialogDescription>{target?.email}</DialogDescription></DialogHeader>
      <p className="text-sm">{disabling
        ? 'They will be signed out and cannot sign in again until you enable the account. Their shops and public menus are not changed.'
        : 'They will be able to sign in again.'}</p>
      <label className="block text-sm font-medium">Reason<textarea className={`${inputClass} mt-1`} rows={2} maxLength={1000} value={reason} disabled={busy}
        onChange={e => setReason(e.target.value)} placeholder={disabling ? 'e.g. Reported for spam' : 'e.g. Issue resolved'} /></label>
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={busy} onClick={() => setTarget(null)}>Cancel</Button>
        <Button variant={disabling ? 'destructive' : 'default'} disabled={busy} onClick={() => void confirm()}>{busy ? 'Saving…' : disabling ? 'Disable' : 'Enable'}</Button>
      </div>
    </DialogContent></Dialog>
  </div>;
}

export function CompanyAdminsAccounts({ section }: { section: 'admin-team' | 'accounts' }) {
  return section === 'admin-team' ? <AdminsPanel /> : <AccountsPanel />;
}
