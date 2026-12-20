/**
 * StudentHome.jsx
 * Student organiser dashboard (/campus/student): journey tracker, next-step card,
 * organiser profile and "My events" with lifecycle status chips.
 * (Active proposals and sponsorship totals are added in Phases C-D.)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import useApi from '../../lib/useApi';
import { JOURNEYS } from '../../lib/status';
import CampusNav from '../../components/CampusNav';
import EventCard from '../../components/EventCard';
import { Card, EmptyState, ErrorState, Skeleton, StatusChip, Stepper } from '../../components/ui';

/** The one most useful next action, plus the journey step it maps to. */
function nextStep(profile, events) {
  if (!profile) return { step: 0, title: 'Set up your organiser profile', text: 'Add your college and club so sponsors know who you are.', to: '/campus/student/profile', cta: 'Set up profile' };
  if (events.length === 0) return { step: 1, title: 'Create your first event', text: 'Describe your event, audience and how much funding you need.', to: '/campus/student/events/new', cta: 'Create event' };
  const verified = events.find((e) => e.status === 'VERIFIED');
  if (verified) return { step: 5, title: `Find sponsors for ${verified.name}`, text: 'Your event is verified and visible to restaurants.', to: `/campus/sponsors?eventId=${verified.id}`, cta: 'Find sponsors' };
  const pending = events.find((e) => e.status === 'PENDING_VERIFICATION');
  if (pending) return { step: 3, title: `${pending.name} is being verified`, text: 'A Swiggy reviewer is checking your evidence. We will notify you.', to: `/campus/events/${pending.id}`, cta: 'View event' };
  const draft = events.find((e) => e.status === 'DRAFT');
  if (draft) {
    return draft.verifier_note
      ? { step: 2, title: `${draft.name} needs changes`, text: draft.verifier_note, to: `/campus/student/events/${draft.id}/edit`, cta: 'Fix and resubmit' }
      : { step: 2, title: `Your event needs verification`, text: `Add evidence and submit ${draft.name} for verification.`, to: `/campus/student/events/${draft.id}/edit`, cta: 'Continue' };
  }
  return { step: 1, title: 'Create an event', text: 'Plan your next event.', to: '/campus/student/events/new', cta: 'Create event' };
}

export default function StudentHome() {
  const me = useApi('/sponsorship/me');
  const events = useApi('/events/mine');
  const profile = me.data?.organiserProfile;
  const loading = me.loading || events.loading;
  const error = me.error || events.error;
  const next = me.data && events.data ? nextStep(profile, events.data) : null;

  return (
    <div className="container campus-page">
      <CampusNav />
      <header className="campus-head">
        <p className="eyebrow">Campus Connect · Student Portal</p>
        <h1>Sponsorships for your college events</h1>
      </header>

      <Card>
        <Stepper steps={JOURNEYS.student} current={next?.step ?? 0} label="Your sponsorship journey" />
      </Card>

      {loading && <Card><Skeleton /></Card>}
      {error && <Card><ErrorState message={error} onRetry={() => { me.reload(); events.reload(); }} /></Card>}

      {next && (
        <>
          <Card className="next-step">
            <div>
              <p className="eyebrow">Next step</p>
              <h2>{next.title}</h2>
              <p className="muted">{next.text}</p>
            </div>
            <Link className="btn btn-primary" to={next.to}>{next.cta}</Link>
          </Card>

          <div className="campus-grid">
            <Card>
              <h2 className="section-title">Your organiser profile</h2>
              {profile ? (
                <>
                  <dl className="kv">
                    <dt>Club</dt>
                    <dd>{profile.club_name}</dd>
                    <dt>College</dt>
                    <dd>{profile.college_name}, {profile.city} <StatusChip status={profile.college_status} /></dd>
                  </dl>
                  <Link className="btn btn-ghost btn-sm" to="/campus/student/profile">Edit profile</Link>
                </>
              ) : (
                <EmptyState icon="🎓" title="No profile yet" />
              )}
            </Card>
            <Card>
              <h2 className="section-title">Sponsorship totals</h2>
              <p className="muted">Secured sponsorships will appear here once a proposal is accepted.</p>
            </Card>
          </div>

          <section className="campus-page">
            <div className="section-head">
              <h2 className="section-title">My events</h2>
              {profile && <Link className="btn btn-outline btn-sm" to="/campus/student/events/new">+ Create event</Link>}
            </div>
            {events.data.length === 0 ? (
              <Card><EmptyState icon="🎪" title="No events yet">Create an event, get it verified, then find sponsors.</EmptyState></Card>
            ) : (
              <div className="card-grid">
                {events.data.map((e) => <EventCard key={e.id} event={e} showStatus />)}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
