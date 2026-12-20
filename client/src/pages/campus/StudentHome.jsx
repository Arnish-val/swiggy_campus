/**
 * StudentHome.jsx
 * Student organiser portal dashboard (/campus/student): journey tracker, organiser
 * profile and next step. Events, proposals and totals are added in Phases B-D.
 */

import React from 'react';
import useApi from '../../lib/useApi';
import { JOURNEYS } from '../../lib/status';
import { Card, EmptyState, ErrorState, Skeleton, StatusChip, Stepper } from '../../components/ui';

export default function StudentHome() {
  const { data, error, loading, reload } = useApi('/sponsorship/me');
  const profile = data?.organiserProfile;

  return (
    <div className="container campus-page">
      <header className="campus-head">
        <p className="eyebrow">Campus Connect · Student Portal</p>
        <h1>Sponsorships for your college events</h1>
      </header>

      <Card>
        <Stepper steps={JOURNEYS.student} current={profile ? 1 : 0} label="Your sponsorship journey" />
      </Card>

      {loading && <Card><Skeleton /></Card>}
      {error && <Card><ErrorState message={error} onRetry={reload} /></Card>}

      {data && (
        <div className="campus-grid">
          <Card>
            <h2 className="section-title">Your organiser profile</h2>
            {profile ? (
              <dl className="kv">
                <dt>Club</dt>
                <dd>{profile.club_name}</dd>
                <dt>College</dt>
                <dd>
                  {profile.college_name}, {profile.city} <StatusChip status={profile.college_status} />
                </dd>
              </dl>
            ) : (
              <EmptyState icon="🎓" title="Set up your organiser profile">
                Add your college and club so sponsors know who you are. Profile setup is coming next.
              </EmptyState>
            )}
          </Card>

          <Card>
            <h2 className="section-title">My events</h2>
            <EmptyState icon="🎪" title="No events yet">
              Event creation is coming next. You will create an event, get it verified, then find sponsors.
            </EmptyState>
          </Card>
        </div>
      )}
    </div>
  );
}
