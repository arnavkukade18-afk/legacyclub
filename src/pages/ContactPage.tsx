import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, setDoc } from 'firebase/firestore';
import { Mail, MapPin } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { db } from '../lib/firebase';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input, Label, Textarea } from '../components/ui/input';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  subject: z.string().trim().min(3, 'Please enter a short subject.').max(200),
  message: z.string().trim().min(10, 'Please include at least 10 characters.').max(3000),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactPage() {
  const { settings } = useSiteData();
  const [submitted, setSubmitted] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (values: ContactFormValues) => {
    setSubmitError('');
    try {
      const id = `cti_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'contact_inquiries', id), {
        name: values.name,
        email: values.email,
        subject: values.subject,
        message: values.message,
        status: 'New',
        createdAt: new Date().toISOString(),
      });
      setSubmitted(true);
      reset();
    } catch (error) {
      console.error('Contact inquiry error:', error);
      setSubmitError('Could not save your message right now. Please email us directly.');
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-12">
        <h1 className="text-4xl sm:text-5xl font-semibold text-white">Contact us</h1>
        <p className="mt-4 text-base sm:text-lg text-[#94A0B4] leading-relaxed">
          Questions about competition tiers, mentorship, sponsorships, or community policies? Reach out directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <Card className="p-6 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs text-[#A3E635]">
              <Mail className="w-4 h-4" aria-hidden="true" />
              Email
            </div>
            <div className="text-base font-medium text-white break-all">
              <a href={`mailto:${settings.contactEmail}`} className="hover:underline underline-offset-4">
                {settings.contactEmail}
              </a>
            </div>
          </Card>

          <Card className="p-6 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs text-[#A3E635]">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              Legal Address
            </div>
            <div className="text-base font-medium text-white">{settings.legalAddress}</div>
          </Card>
        </div>

        <Card className="lg:col-span-7 p-6 sm:p-8">
          {submitted ? (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-white">Message saved to admin inbox</h2>
              <p className="text-sm text-[#94A0B4] leading-relaxed">
                Your inquiry is stored securely for admin review. Note: automated email confirmation is not configured on this deployment.
              </p>
              <Button variant="secondary" size="sm" onClick={() => setSubmitted(false)}>
                Write Another Message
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
                  <Label htmlFor="ct-name">Full Name</Label>
                  <Input id="ct-name" placeholder="Your name" {...register('name')} />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.name.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="ct-email">Email</Label>
                  <Input id="ct-email" type="email" placeholder="you@example.com" {...register('email')} />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.email.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="ct-subject">Subject</Label>
                <Input id="ct-subject" placeholder="Question about a hackathon" {...register('subject')} />
                {errors.subject && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.subject.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="ct-message">Message</Label>
                <Textarea id="ct-message" placeholder="How can we help?" {...register('message')} />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.message.message}</p>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
