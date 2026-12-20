/**
 * RestaurantHome.jsx
 * Restaurant sponsor portal dashboard (/campus/restaurant): journey tracker and
 * budget card. Proposals, campaigns, analytics and recommendations arrive in Phases B-D.
 */

import React from 'react';
import useApi from '../../lib/useApi';
import { JOURNEYS } from '../../lib/status';
import { formatMoney } from '../../lib/format';
import { Card, EmptyState, ErrorState, Skeleton, Stepper } from '../../components/ui';

export default function RestaurantHome() {
  const me = useApi('/sponsorship/me');
  const config = useApi('/sponsorship/config');
  const sponsor = me.data?.sponsorProfile;

  return (
    <div className="container campus-page">
      <header className="campus-head">
        <p className="eyebrow">Campus Connect · Restaurant Portal</p>
        <h1>{me.data?.restaurant?.name || 'Your restaurant'}: campus sponsorships</h1>
      </header>

      <Card>
        <Stepper steps={JOURNEYS.restaurant} current={sponsor ? 1 : 0} label="Your sponsorship journey" />
      </Card>

      {me.loading && <Card><Skeleton /></Card>}
      {me.error && <Card><ErrorState message={me.error} onRetry={me.reload} /></Card>}

      {me.data && (
        <div className="campus-grid">
          <Card>
            <h2 className="section-title">Marketing budget</h2>
            {sponsor ? (
              <>
                <p className="big-number">
                  {formatMoney(sponsor.budget_min)} – {formatMoney(sponsor.budget_max)}
                </p>
                <p className="muted">per event</p>
                <div className="chip-row">
                  {sponsor.objectives.map((o) => (
                    <span key={o} className="chip chip-neutral">
                      {config.data?.OBJECTIVES?.[o] || o}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState icon="💰" title="Set your sponsorship budget">
                Tell us how much you want to spend per event. Budget setup is coming next.
              </EmptyState>
            )}
          </Card>

          <Card>
            <h2 className="section-title">Recommended events</h2>
            <EmptyState icon="🎟️" title="No events to show yet">
              Verified college events that fit your budget will appear here.
            </EmptyState>
          </Card>
        </div>
      )}
    </div>
  );
}
