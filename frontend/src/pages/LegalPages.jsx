import { useEffect, useRef } from 'react';
import BrandLogo from '../components/BrandLogo';
import LegalLink from '../components/LegalLink';

const contactEmail = 'somrajnandi@gmail.com';
const textLink = 'font-semibold text-(--clay) underline underline-offset-4 hover:text-(--forest)';

function PolicyPage({ title, relatedPolicy, children }) {
  const heading = useRef(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${title} | Unifye`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
    return () => { document.title = previousTitle; };
  }, [title]);

  return (
    <div className="min-h-screen bg-(--ivory)">
      <header className="border-b border-(--line)">
        <div className="mx-auto max-w-4xl px-5 py-5 sm:px-8">
          <BrandLogo />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-16">
        <article className="rounded-2xl border border-(--line) bg-white wrap-anywhere p-4 sm:p-10 lg:p-12">
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-extrabold tracking-tight text-(--forest) sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-(--muted)">
            Last updated <time dateTime="2026-12-14">14 December 2026</time>
          </p>

          <div className="mt-8 space-y-7 text-base leading-7 text-(--copy)">
            {children}
          </div>

          <footer className="mt-8 border-t border-(--line) pt-6 text-sm">
            <LegalLink policy={relatedPolicy} />
          </footer>
        </article>
      </main>
    </div>
  );
}

function PolicySection({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-(--forest)">{title}</h2>
      {children}
    </section>
  );
}

function ContactEmail() {
  return <a href={`mailto:${contactEmail}`} className={textLink}>{contactEmail}</a>;
}

export function TermsPage() {
  return (
    <PolicyPage title="Terms of Service" relatedPolicy="privacy">
      <p>These terms apply when you use Unifye, a platform for sharing campus updates,
        events, notes, marketplace listings and lost and found reports, and managing a personal schedule.</p>

      <PolicySection title="Your account">
        <p>Provide accurate information when you create an account and keep your password secure.
          Contact us if you think someone else has accessed your account.</p>
      </PolicySection>

      <PolicySection title="Community rules">
        <ul className="list-disc space-y-1 pl-5">
          <li>Treat others respectfully. Harassment, impersonation, scams and spam are prohibited.</li>
          <li>Share only material you have permission to share. Keep passwords, private records and
            other people’s personal information out of shared posts.</li>
          <li>Follow applicable laws and campus rules. Keep listings, event details and lost and found
            reports accurate. Do not list stolen or prohibited items.</li>
        </ul>
      </PolicySection>

      <PolicySection title="Content you share">
        <p>You keep ownership of your content. By posting it, you give Unifye permission to store and
          display it as needed to operate the service. Shared content may be seen by signed-in users
          from other colleges. We may remove content or restrict accounts that violate these terms.</p>
      </PolicySection>

      <PolicySection title="Listings, events and external links">
        <p>Users and organizers are responsible for their listings, arrangements and events. Verify
          details before paying, meeting a seller or attending an event. Unifye does not process
          marketplace payments or guarantee user listings. External services have their own terms.</p>
      </PolicySection>

      <PolicySection title="Changes and contact">
        <p>Features may change or be unavailable. We’ll post updates to these terms here with a revised
          date. For questions or to report a problem, email <ContactEmail />.</p>
      </PolicySection>
    </PolicyPage>
  );
}

export function PrivacyPage() {
  return (
    <PolicyPage title="Privacy Policy" relatedPolicy="terms">
      <p>This policy explains what information Unifye collects, where it appears and how you can manage it.</p>

      <PolicySection title="Information we collect and use">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Account details.</strong> We collect your name, email address, College ID,
            department and year to create your account and identify you in the app. We store a hashed
            password. An avatar and bio are optional.</li>
          <li><strong>Activity and uploads.</strong> We store the posts, comments, likes, events,
            notes, listings and reports you submit, including links and files you attach.</li>
          <li><strong>Sign-in and operation.</strong> We use a sign-in cookie and browser storage
            to manage sessions, and record basic request logs to troubleshoot the service.</li>
        </ul>
      </PolicySection>

      <PolicySection title="Who can see your information">
        <p>Shared activity and associated profile details, such as your name, avatar, department or
          year, can appear to signed-in users across colleges. Users with the same College ID may
          find profile details, including email addresses, through account search. Cloudinary hosts
          uploaded files. Someone who has a direct file link may be able to open it outside Unifye.</p>
      </PolicySection>

      <PolicySection title="Optional Google Calendar connection">
        <p>If you connect Google Calendar, Unifye reads events from your primary calendar for your
          personal Schedule. It sends event details to Google when you create, edit or delete an
          event. Schedule events are visible to you in Unifye. We store Google access and refresh
          tokens when provided so the connection can keep working. Calendar data is used for
          Schedule and is never published to the shared Feed.</p>
        <p>You can revoke access in your{' '}
          <a href="https://myaccount.google.com/connections" className={textLink}>Google Account connections</a>.
          Revoking access stops future syncing. Events stored in Google Calendar stay there until
          you remove them. Unifye uses Google data for the calendar features described here,
          consistent with the Limited Use requirements of the{' '}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" className={textLink}>
            Google API Services User Data Policy
          </a>.</p>
      </PolicySection>

      <PolicySection title="Storage, choices and requests">
        <p>Unifye stores account and app data in MongoDB and uses Cloudinary to store and deliver
          uploads. You can update your bio or avatar and remove your own content where the app
          provides those controls. Signing out ends your session.</p>
        <p>To ask for a copy or correction of your data, request deletion of your account,
          content or saved Google connection, or raise a privacy concern, email <ContactEmail />.
          We’ll post policy updates here with a revised date.</p>
      </PolicySection>
    </PolicyPage>
  );
}
