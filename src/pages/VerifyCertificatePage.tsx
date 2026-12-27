import * as React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle2, Download, Search, XCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { useSiteData } from '../contexts/SiteDataContext';
import { downloadCertificatePdf } from '../lib/pdfGenerator';
import type { CertificateRecord } from '../types/db';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';

export function VerifyCertificatePage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { settings } = useSiteData();

  const [inputCode, setInputCode] = React.useState(code || '');
  const [cert, setCert] = React.useState<CertificateRecord | null>(null);
  const [searched, setSearched] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const verifyCode = React.useCallback(async (raw: string) => {
    const clean = raw.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    try {
      const snap = await getDoc(doc(db, 'certificates', clean));
      setCert(snap.exists() ? (snap.data() as CertificateRecord) : null);
    } catch {
      setCert(null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (code) {
      setInputCode(code);
      void verifyCode(code);
    }
  }, [code, verifyCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    if (!clean) return;
    navigate(`/verify/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="max-w-[780px] mx-auto px-5 sm:px-8 py-16 lg:py-24">
      <div className="text-center max-w-xl mx-auto mb-10">
        <h1 className="text-3xl sm:text-5xl font-semibold text-white">
          Verify certificate
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#94A0B4]">
          Enter the unique verification ID printed on any {settings.brandName} PDF certificate to confirm authenticity.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-10">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B7689] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <Input
            placeholder="e.g., LC-2027-ABCD1234"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            className="pl-10 font-mono"
            required
          />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify'}
        </Button>
      </form>

      {searched && !loading && (
        cert ? (
          <Card className="p-6 sm:p-8 space-y-6 border-white/15">
            <div className="flex items-start gap-3">
              {cert.revoked ? (
                <XCircle className="w-7 h-7 text-rose-400 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" aria-hidden="true" />
              )}
              <div>
                <h2 className="text-xl font-semibold text-white">
                  {cert.revoked ? 'Certificate Revoked' : 'Authentic Certificate Verified'}
                </h2>
                <p className="text-sm text-[#94A0B4] font-mono mt-0.5">
                  ID: {cert.verificationId}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-4 border-t border-white/10">
              <div>
                <dt className="text-xs text-[#6B7689]">Participant Name</dt>
                <dd className="text-white font-medium mt-0.5">{cert.participantName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Certificate Type</dt>
                <dd className="text-white mt-0.5">{cert.certificateType}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Hackathon</dt>
                <dd className="text-white mt-0.5">{cert.hackathonTitle}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7689]">Tier</dt>
                <dd className="text-white mt-0.5">{cert.tier}</dd>
              </div>
              {cert.projectTitle && (
                <div>
                  <dt className="text-xs text-[#6B7689]">Project</dt>
                  <dd className="text-white mt-0.5">{cert.projectTitle}</dd>
                </div>
              )}
              {cert.rankLabel && (
                <div>
                  <dt className="text-xs text-[#6B7689]">Rank / Award</dt>
                  <dd className="text-[#A3E635] font-medium mt-0.5">{cert.rankLabel}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-[#6B7689]">Issue Date</dt>
                <dd className="text-white font-mono mt-0.5">{cert.issueDate}</dd>
              </div>
            </dl>

            {!cert.revoked && (
              <div className="pt-2">
                <Button size="sm" onClick={() => downloadCertificatePdf(cert, settings)}>
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download Official PDF
                </Button>
              </div>
            )}
          </Card>
        ) : (
          <Card className="p-8 text-center space-y-2">
            <XCircle className="w-8 h-8 text-rose-400 mx-auto" aria-hidden="true" />
            <h2 className="text-xl font-semibold text-white">No certificate found</h2>
            <p className="text-sm text-[#94A0B4]">
              Please double-check the verification ID and try again.
            </p>
          </Card>
        )
      )}
    </div>
  );
}
