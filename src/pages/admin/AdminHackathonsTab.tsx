import * as React from 'react';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminOps';
import { formatDate, formatINR, sanitizeId } from '../../lib/utils';
import type {
  HackathonRecord,
  HackathonStatus,
  HackathonTier,
  HackathonType,
} from '../../types/db';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Dialog } from '../../components/ui/dialog';
import { Input, Label, Select, Textarea } from '../../components/ui/input';

interface Props {
  hackathons: HackathonRecord[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: HackathonRecord = {
  id: '',
  slug: '',
  title: '',
  shortDescription: '',
  fullDescription: '',
  tier: 'Beginner',
  type: 'Passive',
  status: 'Upcoming',
  published: true,
  entryFee: 99,
  prizePool: 5000,
  maxParticipants: 100,
  registeredCount: 0,
  teamSizeLabel: 'Solo or team of 2',
  registrationOpensAt: '2027-01-01T09:00:00Z',
  registrationDeadline: '2027-01-20T18:29:00Z',
  startDate: '2027-01-21T04:30:00Z',
  endDate: '2027-01-28T18:29:00Z',
  submissionDeadline: '2027-01-28T18:29:00Z',
  bannerImage: '',
  certificateTemplate: 'Legacy Obsidian Classic',
  isDemo: false,
  highlights: ['Structured sprint with clear judging rubric'],
  eligibility: ['Open to students and developers'],
  requiredSubmissionFields: ['Project title', 'Source code link', 'Live URL', 'Demo video URL'],
  prizes: [{ place: 'First Place', reward: '₹2,500', details: 'Winner certificate' }],
  judgingCriteria: [
    { id: 'c1', name: 'Functionality', weightPercent: 40, description: 'Working core features' },
    { id: 'c2', name: 'Design', weightPercent: 30, description: 'Clean responsive UI' },
    { id: 'c3', name: 'Innovation', weightPercent: 30, description: 'Practical creativity' },
  ],
  schedule: [{ label: 'Build Window', time: 'Jan 2027' }],
};

export function AdminHackathonsTab({ hackathons, onRefresh }: Props) {
  const [editing, setEditing] = React.useState<HackathonRecord | null>(null);
  const [meetingLink, setMeetingLink] = React.useState('');
  const [meetingNotes, setMeetingNotes] = React.useState('');
  const [highlightsText, setHighlightsText] = React.useState('');
  const [eligibilityText, setEligibilityText] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState('');

  const openEditor = async (hk: HackathonRecord | null) => {
    const base = hk ? { ...hk } : { ...EMPTY_FORM, id: `hk_${Date.now()}` };
    setEditing(base);
    setHighlightsText((base.highlights || []).join('\n'));
    setEligibilityText((base.eligibility || []).join('\n'));
    setMeetingLink('');
    setMeetingNotes('');
    if (hk) {
      try {
        const priv = await getDoc(doc(db, 'hackathon_private', hk.id));
        if (priv.exists()) {
          setMeetingLink(String(priv.data().meetingLink || ''));
          setMeetingNotes(String(priv.data().meetingNotes || ''));
        }
      } catch {
        // Ignore
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const slug = sanitizeId(editing.slug || editing.title);
      const id = sanitizeId(editing.id || slug) || `hk_${Date.now()}`;
      const now = new Date().toISOString();
      const record: HackathonRecord = {
        ...editing,
        id,
        slug,
        entryFee: Math.max(0, Number(editing.entryFee) || 0),
        prizePool: Math.max(0, Number(editing.prizePool) || 0),
        maxParticipants: Math.max(1, Number(editing.maxParticipants) || 100),
        highlights: highlightsText.split('\n').map((s) => s.trim()).filter(Boolean),
        eligibility: eligibilityText.split('\n').map((s) => s.trim()).filter(Boolean),
        updatedAt: now,
      };
      await setDoc(doc(db, 'hackathons', id), record);
      await setDoc(doc(db, 'hackathon_private', id), {
        hackathonId: id,
        meetingLink: meetingLink.trim(),
        meetingNotes: meetingNotes.trim(),
        updatedAt: now,
      });
      await logAdminAction({
        action: 'HACKATHON_SAVED',
        entityType: 'hackathon',
        entityId: id,
        summary: `Saved hackathon "${record.title}" (${record.tier}, ${formatINR(record.entryFee)}, ${record.status}).`,
      });
      await onRefresh();
      setEditing(null);
      setMessage(`Saved "${record.title}".`);
    } catch (err) {
      console.error('Save hackathon error:', err);
      setMessage('Failed to save hackathon.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (hk: HackathonRecord) => {
    const newId = `hk_${Date.now()}`;
    const copy: HackathonRecord = {
      ...hk,
      id: newId,
      slug: `${hk.slug}-copy-${Date.now().toString().slice(-4)}`,
      title: `${hk.title} (Copy)`,
      published: false,
      status: 'Upcoming',
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'hackathons', newId), copy);
    await logAdminAction({
      action: 'HACKATHON_DUPLICATED',
      entityType: 'hackathon',
      entityId: newId,
      summary: `Duplicated "${hk.title}" into unpublished draft.`,
    });
    await onRefresh();
  };

  const handleDelete = async (hk: HackathonRecord) => {
    await deleteDoc(doc(db, 'hackathons', hk.id));
    await logAdminAction({
      action: 'HACKATHON_DELETED',
      entityType: 'hackathon',
      entityId: hk.id,
      summary: `Deleted hackathon "${hk.title}".`,
    });
    await onRefresh();
  };

  const copyRegLink = async (slug: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/hackathons/${slug}`);
      setMessage('Registration link copied to clipboard.');
    } catch {
      setMessage('Could not copy link automatically.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Hackathon management</h2>
          <p className="text-sm text-[#94A0B4] mt-1">
            Create, edit fees, publish/unpublish, duplicate, archive, or update protected live meeting links.
          </p>
        </div>
        <Button size="sm" onClick={() => void openEditor(null)}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Hackathon
        </Button>
      </div>

      {message && (
        <div className="rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/25 px-4 py-2.5 text-sm text-[#ECFCCB]">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {hackathons.map((hk) => (
          <Card key={hk.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A0B4]">
                <span>{hk.tier}</span>
                <span aria-hidden="true">·</span>
                <span>{hk.type}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white">{hk.status}</span>
                <span aria-hidden="true">·</span>
                <span className={hk.published ? 'text-emerald-300' : 'text-amber-300'}>
                  {hk.published ? 'Published' : 'Hidden'}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white">{hk.title}</h3>
              <div className="text-xs text-[#6B7689] font-mono">
                Fee: {formatINR(hk.entryFee)} · Prize: {formatINR(hk.prizePool)} · Cap: {hk.maxParticipants} · Deadline: {formatDate(hk.registrationDeadline)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button size="sm" variant="secondary" onClick={() => void openEditor(hk)}>
                Edit Everything
              </Button>
              <Button size="sm" variant="outline" onClick={() => void copyRegLink(hk.slug)}>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Link
              </Button>
              <Button size="sm" variant="outline" onClick={() => void handleDuplicate(hk)}>
                Duplicate
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void handleDelete(hk)}>
                <Trash2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.title ? `Edit — ${editing.title}` : 'Create Hackathon'}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Title</Label>
                <Input
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                />
              </div>
              <div>
                <Label>URL Slug</Label>
                <Input
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="beginner-website-challenge"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <Label>Tier</Label>
                <Select
                  value={editing.tier}
                  onChange={(e) => setEditing({ ...editing, tier: e.target.value as HackathonTier })}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Medium">Medium</option>
                  <option value="Intermediate">Intermediate</option>
                </Select>
              </div>
              <div>
                <Label>Type</Label>
                <Select
                  value={editing.type}
                  onChange={(e) => setEditing({ ...editing, type: e.target.value as HackathonType })}
                >
                  <option value="Passive">Passive</option>
                  <option value="Live">Live</option>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as HackathonStatus })}
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Registration Open">Registration Open</option>
                  <option value="Ongoing">Ongoing</option>
                  <option value="Submission Open">Submission Open</option>
                  <option value="Completed">Completed</option>
                  <option value="Archived">Archived</option>
                </Select>
              </div>
              <div>
                <Label>Published</Label>
                <Select
                  value={editing.published ? 'yes' : 'no'}
                  onChange={(e) => setEditing({ ...editing, published: e.target.value === 'yes' })}
                >
                  <option value="yes">Visible</option>
                  <option value="no">Hidden Draft</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <Label>Entry Fee (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  value={editing.entryFee}
                  onChange={(e) => setEditing({ ...editing, entryFee: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Prize Pool (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  value={editing.prizePool}
                  onChange={(e) => setEditing({ ...editing, prizePool: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Max Builders</Label>
                <Input
                  type="number"
                  min={1}
                  value={editing.maxParticipants}
                  onChange={(e) => setEditing({ ...editing, maxParticipants: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Team Size</Label>
                <Input
                  value={editing.teamSizeLabel}
                  onChange={(e) => setEditing({ ...editing, teamSizeLabel: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Registration Deadline</Label>
                <Input
                  value={editing.registrationDeadline}
                  onChange={(e) => setEditing({ ...editing, registrationDeadline: e.target.value })}
                />
              </div>
              <div>
                <Label>Start Date (ISO)</Label>
                <Input
                  value={editing.startDate}
                  onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label>Submission Deadline</Label>
                <Input
                  value={editing.submissionDeadline}
                  onChange={(e) => setEditing({ ...editing, submissionDeadline: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label>Short Description</Label>
              <Input
                value={editing.shortDescription}
                onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
              />
            </div>

            <div>
              <Label>Full Description</Label>
              <Textarea
                value={editing.fullDescription}
                onChange={(e) => setEditing({ ...editing, fullDescription: e.target.value })}
                className="min-h-[90px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Highlights (1 per line)</Label>
                <Textarea
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  className="min-h-[90px]"
                />
              </div>
              <div>
                <Label>Eligibility Rules (1 per line)</Label>
                <Textarea
                  value={eligibilityText}
                  onChange={(e) => setEligibilityText(e.target.value)}
                  className="min-h-[90px]"
                />
              </div>
            </div>

            <div className="rounded-lg bg-[#090C10] border border-white/10 p-4 space-y-3">
              <div className="text-xs font-semibold text-[#A3E635]">
                Protected Live Session Link (Only for Verified Registrants)
              </div>
              <div>
                <Label>Google Meet / Zoom Link</Label>
                <Input
                  type="url"
                  placeholder="https://meet.google.com/..."
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                />
              </div>
              <div>
                <Label>Session Notes</Label>
                <Input
                  placeholder="Join 10 minutes early for kickoff briefing."
                  value={meetingNotes}
                  onChange={(e) => setMeetingNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Banner Image Path / URL</Label>
                <Input
                  value={editing.bannerImage}
                  onChange={(e) => setEditing({ ...editing, bannerImage: e.target.value })}
                />
              </div>
              <div>
                <Label>Certificate Template Name</Label>
                <Input
                  value={editing.certificateTemplate || ''}
                  onChange={(e) => setEditing({ ...editing, certificateTemplate: e.target.value })}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={Boolean(editing.isDemo)}
                onChange={(e) => setEditing({ ...editing, isDemo: e.target.checked })}
                className="accent-[#A3E635]"
              />
              Mark as Demo listing
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
              <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Hackathon'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
