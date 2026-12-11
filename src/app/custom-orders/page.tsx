'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ImagePlus, Trash2, UploadCloud } from 'lucide-react';

const TABS = [
  'Custom Bouquet',
  'Wedding Decoration',
  'Corporate Event',
  'Birthday Decoration',
  'Special Occasion',
] as const;

type EnquiryTab = (typeof TABS)[number];

const BUDGET_RANGES = [
  '₹1,500 – ₹3,500',
  '₹3,500 – ₹8,000',
  '₹8,000 – ₹25,000',
  '₹25,000 – ₹60,000',
  '₹60,000+',
];

function CustomOrdersForm() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<EnquiryTab>(
    TABS.includes(initialTab as EnquiryTab) ? (initialTab as EnquiryTab) : 'Custom Bouquet'
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [occasion, setOccasion] = useState('');
  const [preferredFlowers, setPreferredFlowers] = useState('');
  const [colorPalette, setColorPalette] = useState('');
  const [budgetRange, setBudgetRange] = useState(BUDGET_RANGES[0]);
  const [requiredDate, setRequiredDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [files, setFiles] = useState<{ file: File; previewUrl: string }[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      files.forEach((f) => URL.revokeObjectURL(f.previewUrl));
    };
  }, [files]);

  function addSelectedFiles(fileList: FileList | null) {
    if (!fileList) return;
    setUploadError(null);
    const incoming = Array.from(fileList);
    const valid: { file: File; previewUrl: string }[] = [];

    for (const f of incoming) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
        setUploadError(`"${f.name}" skipped: only JPG, PNG, and WebP photos are allowed.`);
        continue;
      }
      if (f.size > 5 * 1024 * 1024) {
        setUploadError(`"${f.name}" skipped: max file size is 5 MB.`);
        continue;
      }
      if (files.length + valid.length >= 4) {
        setUploadError('Maximum 4 reference photos allowed.');
        break;
      }
      valid.push({ file: f, previewUrl: URL.createObjectURL(f) });
    }
    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
    }
  }

  function removeFile(idx: number) {
    setFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const form = new FormData();
      form.append('enquiryType', activeTab);
      form.append('name', name);
      form.append('email', email);
      form.append('phone', phone);
      form.append('occasion', occasion || activeTab);
      form.append('preferredFlowers', preferredFlowers);
      form.append('colorPalette', colorPalette);
      form.append('budgetRange', budgetRange);
      form.append('requiredDate', requiredDate);
      form.append('instructions', instructions);
      form.append('honeypot', honeypot);
      files.forEach((f) => form.append('photos', f.file));

      const res = await fetch('/api/custom-orders', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit enquiry.');
        setSubmitting(false);
        return;
      }
      setSubmittedId(data.enquiry.id);
      setFiles([]);
      setName('');
      setEmail('');
      setPhone('');
      setOccasion('');
      setPreferredFlowers('');
      setColorPalette('');
      setInstructions('');
    } catch {
      setSubmitError('Network error while submitting enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Bespoke Studio Enquiries</p>
        <h1 className="mt-1 font-serif text-display-lg text-botanical">Create Your Custom Arrangement</h1>
        <p className="mt-2 text-sm sm:text-base text-botanical-charcoal/85">
          Share your event date, flower mood, and optional inspiration photos. Meera and our studio team respond with a custom quote within 2 hours.
        </p>
      </div>

      {/* Category Tabs */}
      <div role="tablist" aria-label="Custom enquiry types" className="flex flex-wrap justify-center gap-2 mb-8">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`min-h-[44px] px-5 rounded-pill text-sm font-medium border transition-all ${
              activeTab === tab
                ? 'bg-botanical text-white border-botanical shadow-sm'
                : 'bg-white text-botanical-charcoal border-beige-border hover:bg-blush/40'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {submittedId ? (
        <div className="rounded-card bg-white border border-sage/60 p-8 text-center shadow-soft space-y-4">
          <CheckCircle2 className="w-12 h-12 text-botanical mx-auto" />
          <h2 className="font-serif text-2xl text-botanical">Enquiry Received ({submittedId})</h2>
          <p className="text-sm text-botanical-charcoal/85 max-w-md mx-auto">
            Thank you! Your {activeTab} request has been logged in our studio dashboard and our florists have been notified.
          </p>
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium"
          >
            Submit Another Enquiry
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-card bg-white border border-beige-border p-6 sm:p-8 shadow-soft space-y-5">
          <input
            type="text"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          {submitError && (
            <div role="alert" className="rounded-xl bg-blush border border-rose-soft p-3 text-sm text-rose-deep">
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="enq-name" className="block text-xs font-semibold text-botanical mb-1.5">Your Name *</label>
              <input
                id="enq-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="enq-email" className="block text-xs font-semibold text-botanical mb-1.5">Email *</label>
              <input
                id="enq-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="enq-phone" className="block text-xs font-semibold text-botanical mb-1.5">Phone / WhatsApp *</label>
              <input
                id="enq-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9845012345"
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="enq-occasion" className="block text-xs font-semibold text-botanical mb-1.5">Occasion / Event *</label>
              <input
                id="enq-occasion"
                type="text"
                required
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder={`e.g. ${activeTab}`}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="enq-budget" className="block text-xs font-semibold text-botanical mb-1.5">Estimated Budget *</label>
              <select
                id="enq-budget"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              >
                {BUDGET_RANGES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="enq-date" className="block text-xs font-semibold text-botanical mb-1.5">Required Date *</label>
              <input
                id="enq-date"
                type="date"
                required
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="enq-flowers" className="block text-xs font-semibold text-botanical mb-1.5">Preferred Flowers</label>
              <input
                id="enq-flowers"
                type="text"
                value={preferredFlowers}
                onChange={(e) => setPreferredFlowers(e.target.value)}
                placeholder="Peonies, garden roses, mogra, lotuses..."
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="enq-colors" className="block text-xs font-semibold text-botanical mb-1.5">Colour Palette</label>
              <input
                id="enq-colors"
                type="text"
                value={colorPalette}
                onChange={(e) => setColorPalette(e.target.value)}
                placeholder="Blush pink, ivory, sage green..."
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="enq-notes" className="block text-xs font-semibold text-botanical mb-1.5">
              Arrangement Notes / Venue Details
            </label>
            <textarea
              id="enq-notes"
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Tell us about the vibe, vase preference, venue size, or delivery timing..."
              className="w-full rounded-xl border border-beige-border bg-cream p-3.5 text-sm"
            />
          </div>

          {/* Drag-and-Drop Reference Photo Upload */}
          <div>
            <p className="block text-xs font-semibold text-botanical mb-1.5">
              Reference Photos (Optional · JPG/PNG/WebP · max 4 files, 5 MB each)
            </p>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                addSelectedFiles(e.dataTransfer.files);
              }}
              className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                dragActive ? 'border-botanical bg-blush-50' : 'border-beige-border bg-cream/60'
              }`}
            >
              <UploadCloud className="w-7 h-7 text-botanical/70 mx-auto mb-2" />
              <p className="text-sm text-botanical-charcoal">
                Drag and drop inspiration photos here, or{' '}
                <label className="text-botanical font-semibold underline cursor-pointer">
                  browse files
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => addSelectedFiles(e.target.files)}
                    className="sr-only"
                  />
                </label>
              </p>
            </div>
            {uploadError && <p className="mt-1.5 text-xs text-rose-deep">{uploadError}</p>}

            {files.length > 0 && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {files.map((item, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-beige-border bg-white aspect-square">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.previewUrl} alt={`Reference preview ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() => removeFile(idx)}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/95 text-rose-deep flex items-center justify-center shadow"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] px-8 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-botanical-hover transition-colors disabled:opacity-50"
          >
            <ImagePlus className="w-4 h-4" />
            {submitting ? 'Submitting Enquiry...' : `Send ${activeTab} Enquiry`}
          </button>
        </form>
      )}
    </div>
  );
}

export default function CustomOrdersPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-botanical">Loading custom order studio...</div>}>
      <CustomOrdersForm />
    </Suspense>
  );
}
