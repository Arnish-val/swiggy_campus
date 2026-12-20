/**
 * RestaurantHome.jsx
 * Restaurant sponsor dashboard (/campus/restaurant): journey tracker, editable budget
 * card, proposals awaiting a response and the top recommended events.
 * (Live campaigns and analytics are added in Phase D.)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import useApi from '../../lib/useApi';
import useConfig from '../../lib/useConfig';
import { JOURNEYS } from '../../lib/status';
import { formatMoney } from '../../lib/format';
import CampusNav from '../../components/CampusNav';
import EventCard from '../../components/EventCard';
import ProposalRow from '../../components/ProposalRow';
import { Card, EmptyState, ErrorState, Skeleton, Stepper } from '../../components/ui';

export default function RestaurantHome() {
  const me = useApi('/sponsorship/me');
  const recommended = useApi('/events?sort=match&limit=3');
  const config = useConfig();
  const proposals = useApi('/proposals');
  const sponsor = me.data?.sponsorProfile;
  const list = proposals.data || [];
  const needsResponse = list.filter((p) => p.needs_action);
  const active = list.filter((p) => ['PROPOSAL_SENT', 'NEGOTIATION', 'ACCEPTED'].includes(p.status));
  // Journey: 0 budget, 1 discover, 3 review proposals, 4 negotiate, 5 confirm agreement
  const step = !sponsor ? 0
    : list.some((p) => p.status === 'ACCEPTED') ? 5
    : list.some((p) => p.status === 'NEGOTIATION') ? 4
    : needsResponse.length ? 3 : 1;

  return (
    <div className="container campus-page">
      <CampusNav />
      <header className="campus-head">
        <p className="eyebrow">Campus Connect · Restaurant Portal</p>
        <h1>{me.data?.restaurant?.name || 'Your restaurant'}: campus sponsorships</h1>
      </header>

      <Card>
        <Stepper steps={JOURNEYS.restaurant} current={step} label="Your sponsorship journey" />
      </Card>

      {me.loading && <Card><Skeleton /></Card>}
      {me.error && <Card><ErrorState message={me.error} onRetry={me.reload} /></Card>}

      {me.data && (
        <Card>
          <div className="section-head">
            <h2 className="section-title">Marketing budget</h2>
            <Link className="btn btn-ghost btn-sm" to="/campus/restaurant/budget">{sponsor ? 'Edit' : 'Set up'}</Link>
          </div>
          {sponsor ? (
            <>
              <p className="big-number">{formatMoney(sponsor.budget_min)} – {formatMoney(sponsor.budget_max)}</p>
              <p className="muted">per event{sponsor.preferred_cities.length ? ` · ${sponsor.preferred_cities.join(', ')}` : ''}</p>
              <div className="chip-row">
                {sponsor.objectives.map((o) => (
                  <span key={o} className="chip chip-neutral">{config?.OBJECTIVES?.[o] || o}</span>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon="💰" title="Set your sponsorship budget"
              action={<Link className="btn btn-primary" to="/campus/restaurant/budget">Set budget</Link>}>
              Tell us how much you want to spend per event so we can recommend events that fit.
            </EmptyState>
          )}
        </Card>
      )}

      {active.length > 0 && (
        <section className="campus-page">
          <div className="section-head">
            <h2 className="section-title">
              Proposals{needsResponse.length ? ` · ${needsResponse.length} need${needsResponse.length === 1 ? 's' : ''} your response` : ''}
            </h2>
            <Link className="btn btn-ghost btn-sm" to="/campus/proposals">See all</Link>
          </div>
          <ul className="proposal-list">
            {active.sort((a, b) => Number(b.needs_action) - Number(a.needs_action)).slice(0, 5)
              .map((p) => <ProposalRow key={p.id} proposal={p} />)}
          </ul>
        </section>
      )}

      <section className="campus-page">
        <div className="section-head">
          <h2 className="section-title">Recommended for you</h2>
          <Link className="btn btn-outline btn-sm" to="/campus/events">Browse all events</Link>
        </div>
        {recommended.loading && <Card><Skeleton /></Card>}
        {recommended.error && <Card><ErrorState message={recommended.error} onRetry={recommended.reload} /></Card>}
        {recommended.data?.events.length === 0 && (
          <Card>
            <EmptyState icon="🎟️" title="No events fit your budget right now"
              action={<Link className="btn btn-outline" to="/campus/events">See all events</Link>} />
          </Card>
        )}
        {recommended.data?.events.length > 0 && (
          <div className="card-grid">
            {recommended.data.events.map((e) => <EventCard key={e.id} event={e} />)}
          </div>
        )}
      </section>
    </div>
  );
}
