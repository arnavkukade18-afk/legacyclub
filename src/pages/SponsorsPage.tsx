import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, setDoc } from 'firebase/firestore';
import { Check } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { db } from '../lib/firebase';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input, Label, Select, Textarea } from '../components/ui/input';

const sponsorInquirySchema = z.object({
  organization: z.string().trim().min(2, 'Please enter your company or organization name.').max(160),
  contactName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  email: z.string().trim().email('Please enter a valid work email address.').max(160),
  packageName: z.string().min(1, 'Please select a sponsorship package.').max(120),
  message: z.string().trim().min(15, 'Please share a brief note (at least 15 characters).').max(3000),
});

type SponsorInquiryForm = z.infer<typeof sponsorInquirySchema>;

export function SponsorsPage() {
  const { settings, sponsorPackages, sponsors } = useSiteData();
  const [savedNotice, setSavedNotice] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SponsorInquiryForm>({
    resolver: zodResolver(sponsorInquirySchema),
    defaultValues: {
      packageName: sponsorPackages[0]?.name || 'Title Sponsor',
    },
  });

  const onSubmit = async (data: SponsorInquiryForm) => {
    setSubmitError('');
    try {
      const id = `spi_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'sponsor_inquiries', id), {
        organization: data.organization,
        name: data.contactName,
        email: data.email,
        packageName: data.packageName,
        message: data.message,
        status: 'New',
        createdAt: new Date().toISOString(),
      });
      setSavedNotice(true);
      reset({ packageName: sponsorPackages[0]?.name || 'Title Sponsor' });
    } catch (error) {
      console.error('Sponsor inquiry submit failed:', error);
      setSubmitError('Could not save your inquiry right now. Please try again or email us directly.');
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-14">
        <h1 className="text-4xl sm:text-5xl font-semibold text-white">
          Sponsors & partners
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
          Back emerging student engineers, designers, and early founders through prizes, infrastructure credits, or dedicated problem tracks.
        </p>
      </div>

      <section className="mb-16">
        <h2 className="text-2xl font-semibold text-white mb-6">Sponsorship packages</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sponsorPackages.map((pkg) => (
            <Card key={pkg.id} className="p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#94A0B4] mb-2.5">
                  <span>{pkg.tierLabel}</span>
                  <span className="font-mono text-[#A3E635]">{pkg.suggestedRange}</span>
                </div>
                <h3 className="text-2xl font-semibold text-white">{pkg.name}</h3>
                <p className="mt-2 text-sm text-[#94A0B4] leading-relaxed">{pkg.summary}</p>
                <ul className="mt-5 pt-5 border-t border-white/10 space-y-2.5 text-sm text-[#E2E8F0]">
                  {pkg.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#A3E635] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="mb-16">
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
          <h2 className="text-2xl font-semibold text-white">Featured sponsors</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {sponsors.map((sponsor) => (
            <Card key={sponsor.id} className="p-5 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#94A0B4]">
                <span>{sponsor.packageName}</span>
                <span className="text-[#A3E635]">{sponsor.isDemo ? 'Demo' : sponsor.status}</span>
              </div>
              <div className="text-lg font-semibold text-white">{sponsor.name}</div>
              <p className="text-sm text-[#94A0B4]">{sponsor.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="inquiry" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-10 border-t border-white/10">
        <div className="lg:col-span-5">
          <h2 className="text-3xl font-semibold text-white">Sponsor inquiry</h2>
          <p className="mt-3 text-sm sm:text-base text-[#94A0B4] leading-relaxed">
            Interested in sponsoring an upcoming cohort or donating API credits? Submit your inquiry directly to our admin pipeline or write to{' '}
            <a href={`mailto:${settings.contactEmail}`} className="text-white underline underline-offset-4">
              {settings.contactEmail}
            </a>
            .
          </p>
        </div>

        <Card className="lg:col-span-7 p-6 sm:p-8">
          {savedNotice ? (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white">Inquiry saved to admin pipeline</h3>
              <p className="text-sm text-[#94A0B4] leading-relaxed">
                Your sponsorship inquiry has been recorded securely in our database for admin review. Note: automated email confirmation is not configured on this deployment.
              </p>
              <Button variant="secondary" size="sm" onClick={() => setSavedNotice(false)}>
                Submit Another Inquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              {submitError && (
                <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-sm text-rose-200">
                  {submitError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sp-org">Organization</Label>
                  <Input id="sp-org" placeholder="Acme DevTools" {...register('organization')} />
                  {errors.organization && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.organization.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="sp-name">Contact Name</Label>
                  <Input id="sp-name" placeholder="Your full name" {...register('contactName')} />
                  {errors.contactName && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.contactName.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sp-email">Work Email</Label>
                  <Input id="sp-email" type="email" placeholder="you@company.com" {...register('email')} />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.email.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="sp-pkg">Package Interest</Label>
                  <Select id="sp-pkg" {...register('packageName')}>
                    {sponsorPackages.map((pkg) => (
                      <option key={pkg.id} value={pkg.name}>
                        {pkg.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="sp-msg">How would you like to collaborate?</Label>
                <Textarea
                  id="sp-msg"
                  placeholder="Tell us about your team, target track, or credits/swag you can offer."
                  {...register('message')}
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.message.message}</p>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting...' : 'Submit Inquiry'}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </section>
    </div>
  );
}
