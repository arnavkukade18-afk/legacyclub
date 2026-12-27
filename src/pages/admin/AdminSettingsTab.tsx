import * as React from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Database, Plus, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminOps';
import { useAuth } from '../../contexts/AuthContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import type { AdminRecord, PlatformSettingsRecord } from '../../types/db';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input, Label, Textarea } from '../../components/ui/input';
import { VideoUploadField } from '../../components/admin/VideoUploadField';

interface Props {
  admins: AdminRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminSettingsTab({ admins, onRefresh }: Props) {
  const { user } = useAuth();
  const { settings, refreshSiteData, seedInitialCmsToFirestore, isUsingSeedFallback } = useSiteData();

  const [draft, setDraft] = React.useState<PlatformSettingsRecord>(settings);
  const [saving, setSaving] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);
  const [msg, setMsg] = React.useState('');

  const [newAdminUid, setNewAdminUid] = React.useState('');
  const [newAdminEmail, setNewAdminEmail] = React.useState('');
  const [newAdminName, setNewAdminName] = React.useState('');

  React.useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    if (!/^[a-zA-Z0-9.\-_]+@[a-zA-Z0-9.\-_]+$/.test(draft.payeeUpiId.trim())) {
      setMsg('Please enter a valid UPI ID format (e.g., 9270496084@fam).');
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'platform'), {
        ...draft,
        payeeUpiId: draft.payeeUpiId.trim(),
        payeeName: draft.payeeName.trim(),
        contactEmail: draft.contactEmail.trim(),
        updatedAt: new Date().toISOString(),
      });
      await logAdminAction({
        action: 'SETTINGS_UPDATED',
        entityType: 'settings',
        entityId: 'platform',
        summary: `Updated platform settings (UPI: ${draft.payeeUpiId}, Payee: ${draft.payeeName}).`,
      });
      await refreshSiteData();
      setMsg('Platform settings saved and live across all pages and dynamic QR codes.');
    } catch (err) {
      console.error('Save settings error:', err);
      setMsg('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setMsg('');
    try {
      await seedInitialCmsToFirestore();
      await logAdminAction({
        action: 'DATABASE_SEEDED',
        entityType: 'settings',
        entityId: 'platform',
        summary: 'Initialized default Legacy Club CMS records, tiers, 3 demo hackathons, guides, hacks, FAQs, and sponsors in Firestore.',
      });
      await onRefresh();
      setMsg('Database initialized cleanly! All hackathons, tiers, settings, and guides are now live and editable in Firestore.');
    } catch (err) {
      console.error('Seed error:', err);
      setMsg('Failed to seed initial records.');
    } finally {
      setSeeding(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    await setDoc(doc(db, 'admins', newAdminUid.trim()), {
      uid: newAdminUid.trim(),
      email: newAdminEmail.trim(),
      name: newAdminName.trim() || 'Admin',
      designation: 'Administrator',
      addedBy: user?.uid || '',
      createdAt: new Date().toISOString(),
    });
    await logAdminAction({
      action: 'ADMIN_ADDED',
      entityType: 'admin',
      entityId: newAdminUid.trim(),
      summary: `Granted admin access to ${newAdminEmail.trim()}.`,
    });
    setNewAdminUid('');
    setNewAdminEmail('');
    setNewAdminName('');
    await onRefresh();
    setMsg('Admin added.');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Platform Settings</h2>
          <p className="text-sm text-[#94A0B4] mt-1">
            Control UPI payment details, branding, homepage text, announcements, legal copy, and admin access.
          </p>
        </div>
        <Button variant="secondary" size="sm" disabled={seeding} onClick={() => void handleSeed()}>
          <Database className="w-4 h-4" aria-hidden="true" />
          {seeding
            ? 'Initializing...'
            : isUsingSeedFallback
            ? 'Initialize Database Content'
            : 'Re-Sync Default Seed'}
        </Button>
      </div>

      {msg && (
        <div className="rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/25 px-4 py-3 text-sm text-[#ECFCCB]">
          {msg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Payment & UPI Config */}
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">UPI Payment Configuration</h3>
          <p className="text-xs text-[#94A0B4]">
            Updating Payee Name or UPI ID automatically regenerates all future dynamic registration QRs and the static donation QR on Support.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Payee Name</Label>
              <Input
                required
                value={draft.payeeName}
                onChange={(e) => setDraft({ ...draft, payeeName: e.target.value })}
              />
            </div>
            <div>
              <Label>Payee UPI ID</Label>
              <Input
                required
                className="font-mono"
                value={draft.payeeUpiId}
                onChange={(e) => setDraft({ ...draft, payeeUpiId: e.target.value })}
              />
            </div>
            <div>
              <Label>Currency</Label>
              <Input disabled value="INR" className="font-mono" />
            </div>
          </div>
        </Card>

        {/* Brand & Homepage Copy */}
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">Branding, Hero & Homepage Copy</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Brand Name</Label>
              <Input
                required
                value={draft.brandName}
                onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              />
            </div>
            <div>
              <Label>Positioning Line</Label>
              <Input
                value={draft.positioning}
                onChange={(e) => setDraft({ ...draft, positioning: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Main Hero Headline</Label>
              <Input
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Hero Supporting Text</Label>
              <Textarea
                className="min-h-[75px]"
                value={draft.heroDescription}
                onChange={(e) => setDraft({ ...draft, heroDescription: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Homepage About Section Title</Label>
              <Input
                value={draft.whatIsTitle}
                onChange={(e) => setDraft({ ...draft, whatIsTitle: e.target.value })}
              />
            </div>
            <div>
              <Label>About Paragraph 1</Label>
              <Textarea
                className="min-h-[90px]"
                value={draft.whatIsParagraph1}
                onChange={(e) => setDraft({ ...draft, whatIsParagraph1: e.target.value })}
              />
            </div>
            <div>
              <Label>About Paragraph 2</Label>
              <Textarea
                className="min-h-[90px]"
                value={draft.whatIsParagraph2}
                onChange={(e) => setDraft({ ...draft, whatIsParagraph2: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <label className="flex items-center gap-2 text-sm text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={Boolean(draft.announcementEnabled)}
                onChange={(e) => setDraft({ ...draft, announcementEnabled: e.target.checked })}
                className="accent-[#A3E635]"
              />
              Show live announcement banner on homepage
            </label>
            <Input
              placeholder="e.g., Beginner Website Challenge submissions close 19 Jan!"
              value={draft.announcementText}
              onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
            />
          </div>
        </Card>

        {/* Front Page Featured Video */}
        <Card className="p-6 space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Front Page Featured Video</h3>
            <p className="text-xs text-[#94A0B4] mt-1">
              Upload a video file or paste a YouTube, Vimeo, Loom, or direct MP4 link to display prominently on the front page.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Video Section Title</Label>
              <Input
                placeholder="e.g., Inside Legacy Club: How Builders Ship"
                value={draft.heroVideoTitle || ''}
                onChange={(e) => setDraft({ ...draft, heroVideoTitle: e.target.value })}
              />
            </div>
            <div>
              <Label>Short Caption</Label>
              <Input
                placeholder="e.g., Watch a 2-minute walkthrough of our hackathons and courses"
                value={draft.heroVideoCaption || ''}
                onChange={(e) => setDraft({ ...draft, heroVideoCaption: e.target.value })}
              />
            </div>
          </div>
          <VideoUploadField
            label="Front Page Video"
            folder="hero"
            value={draft.heroVideoUrl || ''}
            onChange={(url) => setDraft({ ...draft, heroVideoUrl: url })}
            helperText="Save Platform Settings below after uploading or pasting a link to publish it live on the homepage."
          />
        </Card>

        {/* Contact & Legal Copy */}
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">Contact & Legal Policies</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Contact Email</Label>
              <Input
                type="email"
                required
                value={draft.contactEmail}
                onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
              />
            </div>
            <div>
              <Label>Legal Address</Label>
              <Input
                value={draft.legalAddress}
                onChange={(e) => setDraft({ ...draft, legalAddress: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label>Terms and Conditions</Label>
            <Textarea
              className="min-h-[90px]"
              value={draft.termsText}
              onChange={(e) => setDraft({ ...draft, termsText: e.target.value })}
            />
          </div>
          <div>
            <Label>Privacy Policy</Label>
            <Textarea
              className="min-h-[90px]"
              value={draft.privacyText}
              onChange={(e) => setDraft({ ...draft, privacyText: e.target.value })}
            />
          </div>
          <div>
            <Label>Refund Policy</Label>
            <Textarea
              className="min-h-[90px]"
              value={draft.refundText}
              onChange={(e) => setDraft({ ...draft, refundText: e.target.value })}
            />
          </div>
        </Card>

        <Button type="submit" size="lg" disabled={saving}>
          {saving ? 'Saving All Settings...' : 'Save Platform Settings'}
        </Button>
      </form>

      {/* Admin Allowlist Management */}
      <Card className="p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white">Admin Accounts</h3>
        <p className="text-xs text-[#94A0B4]">
          Authorized admins are enforced at the Firestore security rules layer via <code className="font-mono">/admins/&#123;uid&#125;</code>.
        </p>
        <div className="space-y-2">
          {admins.map((a) => (
            <div
              key={a.uid}
              className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#090C10] border border-white/10 text-sm"
            >
              <div>
                <div className="text-white font-medium">{a.name} — {a.email}</div>
                <div className="font-mono text-xs text-[#6B7689]">{a.uid}</div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await deleteDoc(doc(db, 'admins', a.uid));
                  await onRefresh();
                }}
              >
                <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <Input
            placeholder="Firebase User UID"
            value={newAdminUid}
            onChange={(e) => setNewAdminUid(e.target.value)}
            required
          />
          <Input
            type="email"
            placeholder="Admin Email"
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            required
          />
          <div className="flex gap-2">
            <Input
              placeholder="Name"
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
            />
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
